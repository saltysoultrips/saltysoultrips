import { destinationTerms, mentionsAny, packageMatchesGuide, placeWords } from "./routes.js";
import { getPackageCountries } from "../data/countryMap.js";

// Keep the same signals in each direction without loading whole articles into lists.
export const postFields = `
  _id, slug, slug_en, title, title_en, seoTitle, seoTitle_en,
  "content_en": content_en[0...1],
  "headings": content[style in ["h2","h3"]].children[].text
`;

export function articleScore(post, guide) {
  const terms = destinationTerms(guide);
  const title = [post.title, post.title_en, post.seoTitle, post.seoTitle_en].join(" ");
  const names = destinationTerms({ name: guide.name, name_en: guide.name_en });
  if (mentionsAny(title, names)) return 4;
  if (mentionsAny(title, terms)) return 3;
  const headings = post.headings || post.content?.filter(b => ["h2","h3"].includes(b.style))
    .flatMap(b => b.children?.map(c => c.text) || []) || [];
  return headings.some(h => mentionsAny(h, terms)) ? 1 : 0;
}

// A specific destination (Madeira) outranks a broader alias (Portugal).
export function articleGuides(post, guides) {
  const ranked = guides.map(d => ({ d, score: articleScore(post,d) }))
    .filter(x => x.score).sort((a,b) => b.score - a.score);
  return ranked.filter(x => x.score === ranked[0].score).map(x => x.d);
}

export function matchesTrip(trip, guide) {
  return packageMatchesGuide(trip, guide, [
    ...getPackageCountries(trip, false), ...getPackageCountries(trip, true),
  ]);
}

export function relatedArticles(post, posts, guides) {
  const topics = ["alquiler de coche", "alquilar coche", "alquilar un coche", "car hire", "car rental", "renting a car"].map(placeWords);
  const carHire = p => mentionsAny([p.title,p.title_en,p.seoTitle,p.seoTitle_en].join(" "), topics);
  return posts.filter(p => p._id !== post._id)
    .map(p => ({ p, score: Math.max(carHire(post) && carHire(p) ? 2 : 0,
      ...guides.map(d => articleScore(p, d))) }))
    .filter(x => x.score > 0)
    .sort((a,b) => b.score - a.score)
    .slice(0, 3).map(x => x.p);
}
