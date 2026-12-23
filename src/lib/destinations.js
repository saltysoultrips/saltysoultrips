import { useEffect, useState } from "react";
import { client } from "./sanity";
import { matchesTrip, articleScore, articleGuides, postFields } from "./travelLinks";
import {
  postPath,
  hasEnglishPost,
  isLiveDestination,
  destinationTerms,
  activePackage,
} from "./routes";

export const GUIDE_INDEX = `_id,showOnWeb,slug,slug_en,name,name_en,matchTerms,
  intro,intro_en,"about_en":about_en[0...1]`;
export const DESTINATION_FIELDS = `_id, _updatedAt, showOnWeb, slug, slug_en, name, name_en,
  title, title_en, heroImage, matchTerms, region, continent, intro, intro_en, about, about_en,
  highlights, tips, tips_en, bestTime, idealDays, idealDays_en, budget, budget_en,
  routes, faqs, seoTitle, seoTitle_en, metaDescription, metaDescription_en, heroSubtitle`;

// Spanish place names that take the article ("viajes al País Vasco").
const WITH_ARTICLE = new Set(["País Vasco"]);
const FEMININE_ARTICLE = new Set(["Costa del Sol", "Ribeira Sacra"]);
/** "a" + name → "a Japón" / "al País Vasco"; "en" + name → "en el País Vasco". */
export const esPrep = (prep, name) =>
  WITH_ARTICLE.has(name)
    ? prep === "a"
      ? `al ${name}`
      : prep === "de"
        ? `del ${name}`
        : `${prep} el ${name}`
    : `${prep} ${FEMININE_ARTICLE.has(name) ? "la " : ""}${name}`;

/** Bilingual field picker with Spanish fallback. */
export const pickLang = (obj, field, en) =>
  (en && obj?.[`${field}_en`]) || obj?.[field];

export { destinationTerms };


let liveDestinationsPromise;
/** Published destinations (cached for the session). */
export function fetchLiveDestinations() {
  liveDestinationsPromise ??= client
    .fetch(`*[_type == "destination" && showOnWeb == true]{${GUIDE_INDEX}}`)
    .then((list) => list.filter(isLiveDestination))
    .catch(() => {
      liveDestinationsPromise = undefined;
      return [];
    });
  return liveDestinationsPromise;
}

/** React hook: live destinations, or null while loading. */
export function useLiveDestinations() {
  const [list, setList] = useState(null);
  useEffect(() => {
    let active = true;
    fetchLiveDestinations().then((l) => active && setList(l));
    return () => {
      active = false;
    };
  }, []);
  return list;
}

/** Packages and blog posts that mention the destination (for internal links). */
export async function fetchDestinationLinks(d, lang) {
  const en = lang === "en";
  const [guides, { packages, posts }] = await Promise.all([fetchLiveDestinations(), client.fetch(`{
    "packages": *[_type == "package" && defined(slug.current) && ${activePackage()} ${en ? "&& defined(title_en) && defined(longDescription_en)" : ""}]{
      _id, destinations, "id": slug.current, title, title_en, country, country_en, countries,
      countries_en, priceInfo, priceInfo_en, shortDescription, shortDescription_en, image
    },
    "posts": *[_type == "post" && defined(slug.current)] | order(date desc){
      ${postFields}, excerpt, excerpt_en, coverImage
    }
  }`)]);
  return {
    packages: packages.filter(p => matchesTrip(p, d)),
    posts: posts
      .filter(p => (!en || hasEnglishPost(p)) && articleGuides(p, guides).some(g => g._id === d._id))
      .sort((a,b) => articleScore(b,d) - articleScore(a,d))
      .map((p) => ({
        id: p._id,
        title: pickLang(p, "title", en),
        excerpt: pickLang(p, "excerpt", en),
        coverImage: p.coverImage,
        path: postPath(p, lang),
      })),
  };
}
