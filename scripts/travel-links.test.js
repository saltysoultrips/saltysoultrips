import test from "node:test";
import assert from "node:assert/strict";
import { articleGuides, matchesTrip, relatedArticles } from "../src/lib/travelLinks.js";
import { packageSeo } from "../src/lib/packageSeo.js";

const madeira = { _id: "island", name: "Madeira" };
const portugal = { _id: "country", name: "Portugal", matchTerms: ["Madeira"] };
const london = { _id: "uk", name: "Londres", name_en: "London" };
const list = [portugal, madeira, london];

test("specific guides outrank parent aliases and references override generic words", () => {
  assert.deepEqual(articleGuides({ title: "Cómo alquilar coche en Madeira" }, list), [madeira]);
  assert.deepEqual(articleGuides({ title_en: "London in 3 days" }, list), [london]);
  assert.equal(matchesTrip({ title: "Dubái 5 días", destinations: [{ _ref: "dubai" }] }, london), false);
  assert.equal(matchesTrip({ destinations: [{ _ref: "island" }] }, madeira), true);
});

test("calendar headings and car rental articles link without self-links", () => {
  assert.deepEqual(articleGuides({ headings: ["Mayo en Londres"] }, list), [london]);
  const post = { _id: "a", title: "Alquilar coche en Madeira" };
  const other = { _id: "b", title: "Alquiler de coche en Cerdeña" };
  assert.deepEqual(relatedArticles(post, [other, post], [madeira]), [other]);
});

test("titles use the advertised starting price and respect total and departure qualifiers", () => {
  const pkg = { title: "Aragón", seoTitle: "Aragón en tren", seoReviewed: true,
    seoDescription: "Viaja a Zaragoza.", priceInfo: "Desde 852 € / pers." };
  assert.match(packageSeo(pkg).title, /desde 852 €/);
  assert.doesNotMatch(packageSeo({...pkg, priceInfo: "3.999 € total (5 pers)"}).title, /€/);
  assert.doesNotMatch(packageSeo({...pkg, seoTitle: "Aragón desde Madrid"}).title, /desde.*desde/);
  assert.equal(packageSeo({...pkg, priceInfo: "Desde 900 € / pers."}).description, "Viaja a Zaragoza. Desde 900 € / pers.");
});
