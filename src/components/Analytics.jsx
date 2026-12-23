import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  analyticsAllowed,
  applyAnalyticsConsent,
  trackEvent, quoteRequested, selectTrip,
  trackPageView,
} from "../lib/analytics";
export default function Analytics() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  useEffect(() => {
    applyAnalyticsConsent(analyticsAllowed());
    const handleClick = (event) => {
      const a = event.target.closest?.("a[href]");
      if (!a) return;
      const method = a.protocol === "tel:" ? "phone" : a.protocol === "mailto:" ? "email" :
        ["wa.me", "api.whatsapp.com"].includes(a.hostname) ? "whatsapp" : null;
      if (method) {
        trackEvent("contact_click", { method });
        trackEvent(`click_${method}`);
      } else if (a.origin === location.origin) {
        if (/^\/(packages|paquetes)\//.test(a.pathname)) selectTrip(a.pathname);
        if (/^\/contacto?$/.test(a.pathname) && a.search) quoteRequested();
      } else if (a.relList.contains("sponsored")) {
        trackEvent("affiliate_click", { partner_domain: a.hostname });
      }
    };
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);
  useEffect(() => {
    if (previousPath.current !== pathname) {
      trackPageView();
      previousPath.current = pathname;
    }
  }, [pathname]);
  return null;
}
