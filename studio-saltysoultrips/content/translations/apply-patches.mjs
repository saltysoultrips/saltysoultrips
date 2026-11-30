// Applies content/translations/patches.json to Sanity (only "set" of the listed fields).
// Run from studio-saltysoultrips/:  npx sanity exec content/translations/apply-patches.mjs --with-user-token
import fs from "node:fs";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2024-02-18" });
const patches = JSON.parse(fs.readFileSync("content/translations/patches.json", "utf8"));

const tx = client.transaction();
for (const p of patches) {
  // ifRevisionId: abort if the post was edited after the patches were built
  tx.patch(p.id, (patch) => patch.ifRevisionId(p.rev).set(p.set));
}
const res = await tx.commit();
console.log(`Updated ${res.results.length} posts:`, res.results.map((r) => r.id).join(", "));
