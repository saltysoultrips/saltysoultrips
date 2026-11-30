// Sets `validUntil` on packages from content/package-dates.mjs (only that field).
// Run from studio-saltysoultrips/:
//   npx sanity exec content/apply-package-dates.mjs --with-user-token            (apply)
//   npx sanity exec content/apply-package-dates.mjs --with-user-token -- --dry   (preview)
import { getCliClient } from "sanity/cli";
import dates from "./package-dates.mjs";

const dry = process.argv.includes("--dry");
const client = getCliClient({ apiVersion: "2024-02-18" });
const packages = await client.fetch(
  `*[_type == "package" && defined(slug.current) && !(_id in path("drafts.**"))]{_id, _rev, "slug": slug.current, validUntil}`,
);

const missing = packages.filter((p) => !(p.slug in dates)).map((p) => p.slug);
const unknown = Object.keys(dates).filter((s) => !packages.some((p) => p.slug === s));
if (missing.length || unknown.length) {
  console.error("Packages without a date entry:", missing.join(", ") || "-");
  console.error("Date entries without a package:", unknown.join(", ") || "-");
  process.exit(1);
}

const tx = client.transaction();
let changes = 0;
for (const p of packages) {
  const value = dates[p.slug];
  if ((p.validUntil || null) === value) continue;
  changes++;
  console.log(`${p.slug}: ${p.validUntil || "—"} -> ${value || "sin caducidad"}`);
  tx.patch(p._id, (patch) =>
    value ? patch.ifRevisionId(p._rev).set({ validUntil: value }) : patch.ifRevisionId(p._rev).unset(["validUntil"]),
  );
}
if (!changes) console.log("Nothing to change.");
else if (dry) console.log(`(dry run) ${changes} packages would change`);
else {
  const res = await tx.commit();
  console.log(`Updated ${res.results.length} packages`);
}
