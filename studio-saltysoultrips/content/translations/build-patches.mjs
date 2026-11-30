// Builds the English content (content_en) of each post from its current Spanish
// content plus the translations in posts-en.mjs, validating every block.
// Usage (from studio-saltysoultrips/):
//   node content/translations/build-patches.mjs     -> writes content/translations/patches.json
//   npx sanity exec content/translations/apply-patches.mjs --with-user-token
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import translations from "./posts-en.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ids = Object.keys(translations);
const query = `*[_id in $ids]{_id, _rev, excerpt, seoTitle, content}`;
const url = `https://wzn5s2a9.api.sanity.io/v2024-02-18/data/query/production?query=${encodeURIComponent(query)}&$ids=${encodeURIComponent(JSON.stringify(ids))}`;
const { result } = await (await fetch(url)).json();

const errors = [];
const patches = result.map((post) => {
  const t = translations[post._id];
  const content_en = post.content.map((block) => {
    if (block._type === "image") {
      const tr = t.images?.__byAlt__?.[block.alt];
      return tr ? { ...block, ...tr } : block;
    }
    if (block._type !== "block") return block;
    const spans = block.children || [];
    const tr = t.blocks[block._key];
    if (!tr) {
      if (spans.every((s) => !String(s.text || "").trim())) return block; // empty paragraph
      errors.push(`${post._id} ${block._key}: missing translation for «${spans.map((s) => s.text).join("")}»`);
      return block;
    }
    if (tr.length !== spans.length) {
      errors.push(`${post._id} ${block._key}: ${tr.length} spans translated, ${spans.length} in Spanish: ${JSON.stringify(spans.map((s) => s.text))}`);
      return block;
    }
    return { ...block, children: spans.map((s, i) => ({ ...s, text: tr[i] })) };
  });
  const unused = Object.keys(t.blocks).filter((k) => !post.content.some((b) => b._key === k));
  if (unused.length) errors.push(`${post._id}: translations for unknown blocks ${unused.join(", ")}`);

  const set = {
    title_en: t.title_en,
    slug_en: { _type: "slug", current: t.slug_en },
    excerpt_en: t.excerpt_en,
    seoTitle_en: t.seoTitle_en,
    seoDescription_en: t.seoDescription_en,
    content_en,
  };
  // Spanish fields are only filled when empty, never overwritten.
  for (const [k, v] of Object.entries(t.es || {})) if (!String(post[k] || "").trim()) set[k] = v;
  for (const k of ["seoTitle_en"]) if (set[k].length > 65) errors.push(`${post._id}: ${k} too long (${set[k].length})`);
  for (const k of ["excerpt_en", "seoDescription_en", "excerpt"]) if (set[k] && set[k].length > 158) errors.push(`${post._id}: ${k} too long (${set[k].length})`);
  return { id: post._id, rev: post._rev, set };
});

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
fs.writeFileSync(path.join(here, "patches.json"), JSON.stringify(patches, null, 1));
for (const p of patches)
  console.log(`${p.id}: ${p.set.content_en.length} blocks, fields: ${Object.keys(p.set).join(", ")}`);
