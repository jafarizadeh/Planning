import test from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const root=path.dirname(fileURLToPath(import.meta.url));
test("public build changes PWA release fingerprint whenever a public asset changes",()=>{
 const temporary=fs.mkdtempSync(path.join(os.tmpdir(),"planning-release-test-"));
 try{
  const source=fs.readFileSync(path.join(root,"prepare_publish.mjs"),"utf8");
  const list=source.match(/export const PUBLIC_ASSETS=\[([\s\S]*?)\];/);
  assert.ok(list,"Public asset allowlist missing");
  const names=[...list[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]);
  assert.ok(names.includes("pwa-updater.mjs"));
  assert.ok(names.includes("pwa-update-translations.mjs"));
  assert.ok(!names.some(x=>/backup|test|sqlite|secret/i.test(x)));
  fs.copyFileSync(path.join(root,"prepare_publish.mjs"),path.join(temporary,"prepare_publish.mjs"));
  for(const name of names)fs.copyFileSync(path.join(root,name),path.join(temporary,name));
  const build=()=>{
   const result=spawnSync(process.execPath,["prepare_publish.mjs"],{cwd:temporary,encoding:"utf8"});
   assert.equal(result.status,0,result.stderr);
   return JSON.parse(fs.readFileSync(path.join(temporary,"publish/version.json"),"utf8")).revision;
  };
  const initial=build();
  assert.match(initial,/^[a-f0-9]{18}$/);
  const firstWorker=fs.readFileSync(path.join(temporary,"publish/service-worker.js"),"utf8");
  assert.ok(firstWorker.includes("planning-offline-"+initial));
  assert.ok(!firstWorker.includes("const CACHE_NAME = "+JSON.stringify("planning-offline-v17-safe-updates")));
  const same=build();
  assert.equal(same,initial,"Repeated builds of the same public files must be reproducible");
  fs.appendFileSync(path.join(temporary,"styles.css"),"\n/* New public CSS version for test */\n");
  const changed=build();
  assert.notEqual(changed,initial,"A CSS change must trigger a new Service Worker");
  const changedWorker=fs.readFileSync(path.join(temporary,"publish/service-worker.js"),"utf8");
  assert.ok(changedWorker.includes("planning-offline-"+changed));
  assert.ok(!changedWorker.includes("planning-offline-"+initial));
  assert.ok(changedWorker.includes('type==="SKIP_WAITING"'),"The update requires explicit approval");
  assert.ok(!changedWorker.includes("then(()=>self.skipWaiting())"),"No unconditional skipWaiting");
  const pub=fs.readdirSync(path.join(temporary,"publish")).sort();
  assert.deepEqual(pub,[...names,"version.json"].sort());
 }finally{fs.rmSync(temporary,{recursive:true,force:true});}
});

test("production analytics emits only the canonical page, without app data",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const code=html.split('<script id="web-analytics">')[1].split('</script>')[0];
 const home="https://planning-xi-ruby.vercel.app/";
 function load(url,{onLine=true,referrer="",globalPrivacyControl=false}={}){
  const scripts=[];
  const window={addEventListener:(event,handler)=>{assert.equal(event,"load");window.load=handler;}};
  const document={referrer,head:{append:node=>scripts.push(node)},createElement:name=>({name})};
  const location=new URL(url);
  vm.runInNewContext(code,{URL,document,window,location,navigator:{onLine,globalPrivacyControl}});
  window.load();
  return {scripts,filter:window.vaq?.[0]?.[1],location};
 }
 for(const url of [home,home+"index.html"]){
  const {scripts,filter,location}=load(url);
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,"/_vercel/insights/script.js");
  assert.equal(scripts[0].referrerPolicy,"no-referrer");
  assert.equal(scripts[0].async,true);
  const event={type:"pageview",url,extra:{shift:"morning",amount:600}};
  assert.deepEqual({...filter(event)},{type:"pageview",url:home});
  assert.equal(filter({type:"event",url,name:"shift"}),null);
  assert.equal(filter({...event,url:home+"?amount=600"}),null);
  location.hash="private";
  assert.equal(filter(event),null);
 }
 for(const url of [home+"?name=sample",home+"#private",home+"history","http://localhost:8080/","https://preview.vercel.app/"]){
  assert.equal(load(url).scripts.length,0);
 }
 assert.equal(load(home,{onLine:false}).scripts.length,0);
 assert.equal(load(home,{globalPrivacyControl:true}).scripts.length,0);
 assert.equal(load(home,{referrer:"https://example.com/orders/123"}).scripts.length,0);
});

test("the offline worker neither caches nor intercepts Vercel Analytics",()=>{
 const handlers={};
 const origin="https://planning-xi-ruby.vercel.app";
 const worker=fs.readFileSync(path.join(root,"service-worker.js"),"utf8");
 vm.runInNewContext(worker,{URL,self:{location:{origin},addEventListener:(name,fn)=>handlers[name]=fn}});
 for(const [method,path] of [["GET","script.js"],["POST","view"]]){
  handlers.fetch({request:{method,url:origin+"/_vercel/insights/"+path},respondWith:()=>assert.fail("analytics intercepted")});
 }
 assert.ok(!worker.split("self.addEventListener")[0].includes("insights"));
});

import {installationCount, registrationId} from "./server/install-counter.mjs";
import {randomUUID} from "node:crypto";

test("installation requests accept only a same-origin random receipt",()=>{
 const id=randomUUID();
 const headers={"content-type":"application/json",host:"planning.example",origin:"https://planning.example"};
 assert.equal(registrationId({headers,body:{id}}),id);
 for(const body of [{id,amount:55},{id:""},null,{name:"sample"},[id]]) {
  assert.equal(registrationId({headers,body}),null);
 }
 for(const change of [{origin:"https://elsewhere.example"},{"content-type":"text/plain"},{"content-length":"999"}]){
  assert.equal(registrationId({headers:{...headers,...change},body:{id}}),null);
 }
});

test("unique installation total survives concurrent creation, write collisions and lost acknowledgments",async()=>{
 let content=null, version=0;
 const path="test.json";
 class Conflict extends Error {}
 const storage={
  BlobPreconditionFailedError:Conflict,
  async get(key, options){
   assert.equal(key,path);
   assert.deepEqual(options,{access:"private",useCache:false});
   return content===null ? null : {stream:new Response(content).body,blob:{etag:String(version)}};
  },
  async put(key,value,options){
   assert.equal(key,path);
   assert.equal(options.access,"private");
   assert.equal(options.addRandomSuffix,false);
   if(content===null)assert.equal(options.allowOverwrite,false);
   else if(options.ifMatch!==String(version))throw new Conflict();
   content=value;
   version++;
  }
 };
 const count=id=>installationCount(storage,path,id);
 const a=randomUUID(),b=randomUUID(),c=randomUUID(),d=randomUUID();
 assert.equal(await count(),0);
 await Promise.all([count(a),count(a),count(b)]);
 assert.equal(await count(),2);
 await Promise.all([count(c),count(d)]);
 assert.equal(await count(c),4);
 assert.equal(version,4);
 assert.equal(JSON.parse(content).length,4);
 for(const id of [a,b,c,d])assert.ok(!content.includes(id));
 content='{"bad":1}';
 await assert.rejects(count(randomUUID()),/Invalid installation ledger/);
 assert.equal(version,4);
});
