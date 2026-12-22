import {
  BASE_URL,
  staticPairs,
  destinationListPair,
  hasEnglishPost,
  postPath,
  postRedirects,
  isLiveDestination,
  hasEnglishDestination,
  destinationPath,
  isExpiredPackage,
  bestDestinationFor,
} from "../src/lib/routes.js";
import { getPackageCountries } from "../src/data/countryMap.js";

/** Destination guide that best matches a package, or null. */
const guideForPackage = (pkg, destinations) =>
  bestDestinationFor(pkg, destinations, [
    ...getPackageCountries(pkg, false),
    ...getPackageCountries(pkg, true),
  ]);

export async function buildManifest() {
  const query = `{
    "packages": *[_type == "package" && defined(slug.current)]{destinations,slug,title,title_en,longDescription_en,country,country_en,countries,countries_en,validUntil,_updatedAt},
    "posts": *[_type == "post" && defined(slug.current)]{slug,slug_en,title_en,content_en,_updatedAt},
    "destinations": *[_type == "destination" && showOnWeb == true]{_id,showOnWeb,slug,slug_en,name,name_en,matchTerms,intro,intro_en,about_en,_updatedAt}
  }`;
  const response = await fetch(
    `https://wzn5s2a9.api.sanity.io/v2024-02-18/data/query/production?query=${encodeURIComponent(query)}`,
  );
  if (!response.ok) throw new Error(`CMS unavailable: ${response.status}`);
  const { result, error } = await response.json();
  if (error || !result?.packages || !result?.posts || !result?.destinations)
    throw new Error("Invalid CMS response: refusing incomplete sitemap");
  const entries = staticPairs.map(([es, en]) => ({ es, en }));
  const destinations = result.destinations.filter(isLiveDestination);
  if (destinations.length) {
    const [es, en] = destinationListPair;
    entries.push({ es, en: destinations.some(hasEnglishDestination) ? en : null });
  }
  for (const d of destinations)
    entries.push({
      es: destinationPath(d, "es"),
      en: hasEnglishDestination(d) ? destinationPath(d, "en") : null,
      lastmod: d._updatedAt,
    });

  // Packages whose last departure has passed are retired: no page, no sitemap
  // entry, and a 301 from both language URLs to the destination guide.
  const retired = [];
  const packageRedirects = [];
  for (const p of result.packages) {
    if (isExpiredPackage(p)) {
      const guide = guideForPackage(p, destinations);
      const esTarget = guide ? destinationPath(guide, "es") : "/paquetes";
      const enTarget = guide ? destinationPath(guide, "en") : "/packages";
      packageRedirects.push(
        { source: `/paquetes/${p.slug.current}`, target: esTarget },
        { source: `/packages/${p.slug.current}`, target: enTarget },
      );
      retired.push({ slug: p.slug.current, validUntil: p.validUntil, target: esTarget });
      continue;
    }
    entries.push({
      es: `/paquetes/${p.slug.current}`,
      en:
        p.title_en && p.longDescription_en
          ? `/packages/${p.slug.current}`
          : null,
      lastmod: p._updatedAt,
    });
  }
  // Keep legacy package slugs pointing directly to a live page, even after expiry.
  const aliases = [
    ["aragon-en-tren-7-dias-2027", "aragon-de-norte-a-sur-en-tren"],
    ["ny-orlando", "new-york-and-disney"],
    ["laponia", "laponia-en-familia"],
  ];
  const isLive = (path) => entries.some(e => e.es === path || e.en === path);
  for (const prefix of ["/paquetes/", "/packages/"]) {
    for (const [oldSlug, newSlug] of aliases) {
      const source = prefix + oldSlug;
      const current = prefix + newSlug;
      const target = isLive(current) ? current :
        packageRedirects.find(r => r.source === current)?.target;
      if (target && !isLive(source) && !packageRedirects.some(r => r.source === source))
        packageRedirects.push({ source, target });
    }
  }
  for (const p of result.posts)
    entries.push({
      es: postPath(p, "es"),
      en: hasEnglishPost(p) ? postPath(p, "en") : null,
      lastmod: p._updatedAt,
    });
  for (const e of entries)
    for (const route of [e.es, e.en].filter(Boolean)) {
      if (!/^\/[a-z0-9/-]*$/.test(route) || route.includes(".."))
        throw new Error(`Unsafe route: ${route}`);
    }
  for (const { source } of packageRedirects)
    if (!/^\/[a-z0-9/-]*$/.test(source)) throw new Error(`Unsafe redirect: ${source}`);
  return {
    entries,
    redirects: [...postRedirects(result.posts), ...packageRedirects],
    retired,
    routes: [...new Set(entries.flatMap((e) => [e.es, e.en].filter(Boolean)))],
    base: BASE_URL,
  };
}
