const ID = "G-0PCZ01VTG4";
export const CONSENT_KEY = "saltysoultrips_cookie_consent";
let loaded = false;
let lastView;
let quoteSource;
const detail = /^\/(paquetes|packages|destinos|destinations|blog|en\/blog)\/([a-z0-9-]+)$/;
export function sourceFor(path) {
  const match = detail.exec(path);
  return match && match[2].length <= 100 ? match[2] : undefined;
}
export function quoteRequested() {
  if (!analyticsAllowed()) return;
  quoteSource = sourceFor(location.pathname);
  trackEvent("request_quote");
}
export function selectTrip(path) {
  const id = sourceFor(path);
  if (id) trackEvent("select_item", { items: [{ item_id: id }] });
}

export function analyticsAllowed() {
  try {
    return (
      JSON.parse(localStorage.getItem(CONSENT_KEY) || "{}").analytics === true
    );
  } catch {
    return false;
  }
}
export function applyAnalyticsConsent(allowed) {
  window[`ga-disable-${ID}`] = !allowed;
  if (!allowed) {
    lastView = quoteSource = undefined;
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
    return;
  }
  if (window.__PRERENDER__) return;
  if (loaded) window.gtag?.("consent", "update", { analytics_storage: "granted" });
  if (!loaded) {
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("js", new Date());
    // Explicit SPA page views below, with query parameters omitted.
    window.gtag("config", ID, { send_page_view: false, page_location: location.origin + location.pathname, page_referrer: document.referrer.split(/[?#]/)[0] });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    document.head.append(script);
  }
  trackPageView();
}
export function trackEvent(name, params = {}) {
  if (!analyticsAllowed() || window.__PRERENDER__ || !loaded) return;
  const path = location.pathname;
  const trip = sourceFor(path) || (/^\/contacto?$/.test(path) ? quoteSource : undefined);
  window.gtag?.("event", name, {
    page_location: location.origin + path,
    page_referrer: document.referrer.split(/[?#]/)[0],
    content_language: /^\/(en|contact|packages|destinations|experiences|discounts)(\/|$)/.test(path) ? "en" : "es",
    ...(trip ? { trip_slug: trip } : {}),
    ...params,
  });
}
export function trackPageView() {
  if (!analyticsAllowed() || window.__PRERENDER__ || !loaded) return;
  const path = location.pathname;
  if (lastView === path) return;
  lastView = path;
  if (!/^\/contacto?$/.test(path)) quoteSource = undefined;
  trackEvent("page_view");
  const id = sourceFor(path);
  if (!id) return;
  if (/^\/(packages|paquetes)\//.test(path))
    trackEvent("view_item", { items: [{ item_id: id }] });
  if (/^\/(destinos|destinations)\//.test(path)) trackEvent("view_destination");
}
