export const BASE_URL = "https://www.saltysoultrips.com";
export const staticPairs = [
  ["/", "/en"],
  ["/paquetes", "/packages"],
  ["/contacto", "/contact"],
  ["/experiencias", "/experiences"],
  ["/descuentos", "/discounts"],
  ["/blog", "/en/blog"],
  ["/planificador-de-viaje", "/en/trip-planner"],
  ["/sobre-angela", "/en/about-angela"],
];
// Listing pages that only exist when at least one destination is published.
export const destinationListPair = ["/destinos", "/destinations"];
export function languageForPath(path) {
  return /^\/(en|packages|contact|experiences|discounts|destinations)(\/|$)/.test(
    path,
  )
    ? "en"
    : "es";
}
export function translatedPath(path, language) {
  const normalized = path.replace(/\/$/, "") || "/";
  const pair = [...staticPairs, destinationListPair].find((p) =>
    p.includes(normalized),
  );
  if (pair) return pair[language === "en" ? 1 : 0];
  if (/^\/(packages|paquetes)\//.test(path))
    return path.replace(
      /^\/(packages|paquetes)/,
      language === "en" ? "/packages" : "/paquetes",
    );
  // Destination slugs differ per language: DestinationPage resolves either
  // slug and redirects to the canonical one.
  if (/^\/(destinos|destinations)\//.test(path))
    return path.replace(
      /^\/(destinos|destinations)/,
      language === "en" ? "/destinations" : "/destinos",
    );
  if (/^\/(en\/)?blog\//.test(path))
    return path.replace(
      /^\/(en\/)?blog/,
      language === "en" ? "/en/blog" : "/blog",
    );
  return language === "en" ? "/en" : "/";
}
export const hasEnglishPost = (post) =>
  Boolean(post.title_en?.trim() && post.content_en?.length);
export const englishPostSlug = (post) => (post.slug_en?.current || post.slug.current)
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const postPath = (post, language) => {
  const english = language === "en" && hasEnglishPost(post);
  const slug = english ? englishPostSlug(post) : post.slug.current;
  return `${english ? "/en" : ""}/blog/${slug}`;
};
export function postRedirects(posts) {
  return posts.filter(hasEnglishPost).flatMap((post) => {
    const target = postPath(post, "en");
    return [...new Set([
      `/en/blog/${post.slug.current}`,
      post.slug_en?.current && /^[a-z0-9-]+$/.test(post.slug_en.current) && post.slug_en.current !== post.slug.current
        ? `/blog/${post.slug_en.current}` : null,
    ])].filter((source) => source && source !== target)
      .map((source) => ({ source, target }));
  });
}

// ---- Destinations -------------------------------------------------------
const filled = (v) =>
  Array.isArray(v)
    ? v.some((x) => String(x || "").trim())
    : Boolean(String(v || "").trim());
export const isLiveDestination = (d) =>
  Boolean(d?.showOnWeb && d.slug?.current && filled(d.name) && filled(d.intro));
export const hasEnglishDestination = (d) =>
  isLiveDestination(d) && filled(d.name_en) && filled(d.intro_en) && filled(d.about_en);
export const englishDestinationSlug = (d) =>
  (d.slug_en?.current || d.slug.current)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const destinationPath = (d, language) =>
  language === "en" && hasEnglishDestination(d)
    ? `/destinations/${englishDestinationSlug(d)}`
    : `/destinos/${d.slug.current}`;

// ---- Package expiry -------------------------------------------------------
// Packages with a fixed departure have `validUntil` (last departure date).
// They stay live through that day and are retired from the next day on.
const madridDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
});
export const todayISO = (date = new Date()) => madridDate.format(date);
// Include the local calendar day in the Sanity CDN cache key.
export const activePackage = () =>
  `(!defined(validUntil) || validUntil >= "${todayISO()}")`;
export const isExpiredPackage = (pkg, today = todayISO()) =>
  Boolean(pkg?.validUntil && pkg.validUntil < today);

// ---- Matching places in text (destinations <-> packages / posts) ----------
export const placeWords = (s) =>
  ` ${String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
export const destinationTerms = (d) =>
  [...(d.matchTerms || []), d.name, d.name_en]
    .map(placeWords)
    .filter((t) => t.trim().length >= 3);
export const mentionsAny = (text, terms) => {
  const haystack = placeWords(text);
  return terms.some((t) => haystack.includes(t));
};

// Explicit links take precedence over place names in legacy titles.
export function packageMatchesGuide(pkg, guide, countries = []) {
  if (pkg.destinations?.length)
    return pkg.destinations.some(ref => ref._ref === guide._id);
  return mentionsAny([pkg.title, pkg.title_en, ...countries].join(" "), destinationTerms(guide));
}

/**
 * Best destination guide for a package: the destination named earliest in the
 * package title wins ("Riviera Mexicana + Los Ángeles" -> México); otherwise
 * the first one matching its countries. Returns null if none matches.
 */
export function bestDestinationFor(pkg, destinations, countries = []) {
  for (const ref of pkg.destinations || []) {
    const guide = destinations.find(d => d._id === ref._ref);
    if (guide) return guide;
  }
  const title = placeWords(`${pkg.title || ""} ${pkg.title_en || ""}`);
  const countryText = placeWords(countries.join(" "));
  let best = null;
  let bestScore = Infinity;
  for (const d of destinations) {
    const terms = destinationTerms(d);
    const titleIndex = Math.min(
      ...terms.map((t) => title.indexOf(t)).filter((i) => i >= 0),
      Infinity,
    );
    const score =
      titleIndex !== Infinity
        ? titleIndex
        : terms.some((t) => countryText.includes(t))
          ? 100000
          : Infinity;
    if (score < bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}
