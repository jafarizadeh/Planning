import * as blob from "@vercel/blob";
import {installationCount, registrationId} from "../server/install-counter.mjs";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }
  const register = req.method === "POST";
  const id = register ? registrationId(req) : null;
  if (register && !id) return res.status(400).end();
  const production = process.env.VERCEL_ENV === "production";
  const path = production ? "planning/installs-v1.json" : "preview/installs-v1.json";
  try {
    const count = await installationCount(blob, path, id);
    if (!register) res.setHeader("Vercel-CDN-Cache-Control", "public, max-age=30");
    return res.status(200).json({count});
  } catch {
    // A storage error is not an empty ledger. Let the client show its cached total.
    res.setHeader("Retry-After", "60");
    return res.status(503).end();
  }
}
