// Boot without the "Loading…" flash.
//
// Every indexable page is prerendered to static HTML. Instead of letting React
// wipe that HTML and show spinners while data loads, React renders into a hidden
// container; once the new tree is complete (page heading present, no pending CMS
// queries, no [data-loading] markers) it is swapped in place of the static HTML.
// During that phase scroll-to-top effects are ignored so a reader is never moved.

let booting = false;
const pending = { count: 0 };

export const isBooting = () => booting;

/** Scroll to top unless the app is still booting behind the static HTML. */
export function scrollToTop() {
  if (booting) return;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

/** Wrap a promise so boot knows when CMS requests are in flight. */
export function trackRequest(promise) {
  pending.count++;
  return promise.finally(() => {
    pending.count--;
  });
}

/**
 * Returns the element React should render into.
 * If #root holds prerendered HTML, a hidden sibling container is used and
 * swapped in once ready; otherwise #root itself.
 */
export function prepareBoot() {
  const root = document.getElementById("root");
  const hasStaticHtml = root.firstElementChild && !window.__PRERENDER__;
  if (!hasStaticHtml) return root;

  booting = true;
  const app = document.createElement("div");
  app.id = "app";
  app.setAttribute("aria-hidden", "true");
  // Fixed & invisible: same viewport size (so in-view animations run) but it
  // does not change the page height or receive clicks.
  app.style.cssText =
    "position:fixed;inset:0;overflow:hidden;visibility:hidden;pointer-events:none;z-index:-1;";
  root.after(app);

  // The heading must exist and be fully opaque (entrance animations finished),
  // otherwise the swap would briefly show a fading/invisible title.
  const headingVisible = () => {
    const h1 = app.querySelector("h1");
    if (!h1) return false;
    for (let el = h1; el && el !== app; el = el.parentElement)
      if (getComputedStyle(el).opacity !== "1") return false;
    return true;
  };
  const isReady = () =>
    pending.count === 0 &&
    headingVisible() &&
    !app.querySelector('[data-loading="true"]');

  let stableSince = 0;
  const started = performance.now();
  const swap = () => {
    const scrollY = window.scrollY;
    root.remove();
    app.removeAttribute("aria-hidden");
    app.removeAttribute("style");
    app.id = "root";
    booting = false;
    window.scrollTo(0, scrollY);
  };
  const tick = () => {
    const now = performance.now();
    if (isReady()) {
      stableSince ||= now;
      // stay ready for a moment so chained requests (page -> related) can start
      if (now - stableSince >= 150) return swap();
    } else stableSince = 0;
    // safety net: never keep the static page frozen for long
    if (now - started > 6000) return swap();
    setTimeout(tick, 50);
  };
  setTimeout(tick, 50);
  return app;
}
