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
