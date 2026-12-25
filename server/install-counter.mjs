import {createHash} from "node:crypto";

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function registrationId(req) {
  const {origin,host} = req.headers;
  if (!host || origin !== "https://" + host || (req.headers["sec-fetch-site"] || "same-origin") !== "same-origin") return null;
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) return null;
  if (Number(req.headers["content-length"]) > 128) return null;
  const body = req.body;
  if (!body || Object.keys(body).length !== 1 || typeof body.id !== "string" || !uuidV4.test(body.id)) return null;
  return body.id.toLowerCase();
}

// One private, versioned set for this small app. Conditional writes prevent
// simultaneous installations from overwriting one another. Only its size is public.
export async function installationCount(storage, path, id = null) {
  const digest = id && createHash("sha256").update(id).digest("hex");
  for (let attempt = 0; attempt < 5; attempt++) {
    const current = await storage.get(path, {access:"private", useCache:false});
    const ids = current ? await new Response(current.stream).json() : [];
    if (!Array.isArray(ids) || !ids.every(key => typeof key === "string" && /^[0-9a-f]{64}$/.test(key))) {
      throw new Error("Invalid installation ledger");
    }
    if (!digest || ids.includes(digest)) return ids.length;
    if (current && !current.blob.etag) throw new Error("Missing installation ledger version");
    ids.push(digest);
    try {
      await storage.put(path, JSON.stringify(ids), {
        access:"private", addRandomSuffix:false, contentType:"application/json",
        ...(current ? {ifMatch:current.blob.etag} : {allowOverwrite:false})
      });
      return ids.length;
    } catch (error) {
      // The first writer creates the file, with concurrent creators retrying a fresh read.
      if (attempt === 4 || (current && !(error instanceof storage.BlobPreconditionFailedError))) throw error;
      await new Promise(resolve => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
}
