import imageUrlBuilder from "@sanity/image-url";
import { trackRequest } from "./boot";

// Lightweight read-only Sanity client.
// The site only runs public GROQ queries, so a plain fetch to the HTTP API
// replaces @sanity/client (and its rxjs/get-it dependencies) in the bundle.
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID || "wzn5s2a9";
const dataset = import.meta.env.VITE_SANITY_DATASET || "production";
const apiVersion = "2024-02-18";
// CDN in production (fast, cached), live API in development (fresh data)
const host = import.meta.env.PROD ? "apicdn.sanity.io" : "api.sanity.io";

function queryUrl(query, params = {}) {
  const search = new URLSearchParams({ query });
  for (const [key, value] of Object.entries(params))
    search.set(`$${key}`, JSON.stringify(value));
  return `https://${projectId}.${host}/v${apiVersion}/data/query/${dataset}?${search}`;
}

async function runQuery(query, params) {
  const response = await fetch(queryUrl(query, params));
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error)
    throw new Error(body.error?.description || `Sanity query failed (${response.status})`);
  return body.result;
}

export const client = {
  fetch: (query, params) => trackRequest(runQuery(query, params)),
};

const builder = imageUrlBuilder({ projectId, dataset });

export function urlFor(source) {
  return builder.image(source);
}
