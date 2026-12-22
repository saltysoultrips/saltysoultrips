import fs from "node:fs";
import { buildManifest } from "./route-manifest.js";
const manifest = await buildManifest();
function shouldRefresh() {
  if (!process.argv.includes("--expiry-only")) return true;
  // Vercel reads routes before building. Ship redirects and sitemap together.
  const previous = fs.readFileSync("public/sitemap.xml", "utf8");
  if (!manifest.retired.some(({ slug }) =>
    previous.includes(`<loc>${manifest.base}/paquetes/${slug}</loc>`))) {
    console.log("No newly expired trips");
    return false;
  }
  for (const prefix of ["/paquetes/", "/destinos/", "/blog/"])
    if (!manifest.entries.some(e => e.es.startsWith(prefix)))
      throw new Error("Incomplete CMS inventory");
  return true;
}
const refresh = shouldRefresh();
const escape = (value) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const entries = manifest.entries.flatMap((e) =>
  [e.es, e.en].filter(Boolean).map((path) => {
    const alternates = e.en
      ? [
          ["es", e.es],
          ["en", e.en],
          ["x-default", e.es],
        ]
          .map(
            ([lang, p]) =>
              `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escape(manifest.base + p)}"/>`,
          )
          .join("\n")
      : "";
    return `  <url>\n    <loc>${escape(manifest.base + path)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ""}\n${alternates}\n  </url>`;
  }),
);
fs.mkdirSync(".cache", { recursive: true });
if (refresh) fs.writeFileSync(".cache/seo-routes.json", JSON.stringify(manifest, null, 2));
if (refresh) fs.writeFileSync(
  "public/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`,
);
console.log(`Sitemap validated: ${manifest.routes.length} URLs`);
// Generate redirects alongside the sitemap from published Sanity slugs.
const config = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
const redirects = (manifest.redirects || []).map(({source, target}) => ({
  src: "^" + source + "/?$",
  status: 301,
  headers: { Location: target },
}));
// A manual redirect must never hide a page that now exists (e.g. an old
// /destinos/... URL redirected to a package until the destination is published).
const shadowsLiveRoute = (route) => {
  if (!route.headers?.Location || route.src === "^/(.+)/$") return false;
  const pattern = new RegExp(route.src);
  const hit = manifest.routes.find((path) => pattern.test(path));
  if (hit) console.log(`Dropping redirect ${route.src}: ${hit} is now a live page`);
  return Boolean(hit);
};
// Package redirects are regenerated on every build from the expiry dates.
const isGeneratedPackageRedirect = (route) =>
  route.status === 301 && /^\^\/(paquetes|packages)\//.test(route.src || "");
config.routes = [
  ...redirects,
  ...config.routes.filter(
    (route) =>
      !route.headers?.Location?.startsWith("/en/blog/") &&
      !isGeneratedPackageRedirect(route) &&
      !shadowsLiveRoute(route),
  ),
];
if (manifest.retired?.length) {
  console.log(`Retired packages (last departure passed): ${manifest.retired.length}`);
  for (const r of manifest.retired) console.log(`  /paquetes/${r.slug} (${r.validUntil}) -> ${r.target}`);
}
if (refresh) fs.writeFileSync("vercel.json", JSON.stringify(config, null, 2) + "\n");
