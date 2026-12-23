import React, { lazy, Suspense } from "react";
import {
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import Hero from "./components/sections/Hero";
import FeaturedPackages from "./components/sections/FeaturedPackages";
import HowItWorks from "./components/sections/HowItWorks";
import About from "./components/sections/About";
import HomeReviews from "./components/sections/HomeReviews";
import SEOHead from "./components/SEOHead";
import { organizationSchema, websiteSchema } from "./lib/schema";
import Analytics from "./components/Analytics";
import DeferredChat from "./components/DeferredChat";

// Lazy load new pages
const Resources = lazy(() => import("./pages/Resources"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const PackagesPage = lazy(() => import("./pages/PackagesPage"));
const PackageDetailPage = lazy(() => import("./pages/PackageDetailPage"));
const TestimonialsPage = lazy(() => import("./pages/TestimonialsPage"));
const DiscountsPage = lazy(() => import("./pages/DiscountsPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DestinationsPage = lazy(() => import("./pages/DestinationsPage"));
const DestinationPage = lazy(() => import("./pages/DestinationPage"));
const BlogList = lazy(() => import("./pages/blog/BlogList"));
const BlogPost = lazy(() => import("./pages/blog/BlogPost"));

// Cookie Consent
import CookieConsent from "./components/ui/CookieConsent";
import { scrollToTop } from "./lib/boot";

// Simple loading fallback
const LoadingFallback = () => (
  <div className="flex items-center justify-center py-20">
    <div className="w-12 h-12 border-4 border-sand-400 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

// Disable browser automatic scroll restoration
if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

// Global scroll to top on any route change
function ScrollToTop() {
  const { pathname } = useLocation();
  React.useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    scrollToTop();
    requestAnimationFrame(() => {
      html.style.scrollBehavior = prev || '';
    });
  }, [pathname]);
  return null;
}

// Wrapper that scrolls to top instantly before rendering children
function ScrollToTopWrapper({ children }) {
  const location = useLocation();
  React.useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    scrollToTop();
    requestAnimationFrame(() => {
      html.style.scrollBehavior = prev || '';
    });
  }, [location.pathname]);
  return children;
}

// Keep track if it's the very first load of the application
let isInitialLoad = true;

// Home page component with all sections
function HomePage() {
  const { hash } = useLocation();
  const navType = useNavigationType(); // "POP", "PUSH", "REPLACE"
  const { t, i18n } = useTranslation();

  React.useEffect(() => {
    // Check if it's a browser reload
    const navEntry = performance.getEntriesByType("navigation")[0];
    const isBrowserReload = navEntry?.type === "reload";

    // Only block scroll if it's the initial load AND a reload AND a POP event
    if (isInitialLoad) {
      isInitialLoad = false;
      if (isBrowserReload && navType === "POP" && hash) {
        window.history.replaceState(null, "", window.location.pathname);
        window.scrollTo(0, 0);
        return;
      }
    }

    if (hash) {
      setTimeout(() => {
        const element = document.querySelector(hash);
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
          // Clear hash from URL after scrolling to keep it clean
          setTimeout(() => {
            window.history.replaceState(null, "", window.location.pathname);
          }, 1000);
        }
      }, 100);
    }
  }, [hash, navType]);

  const homeSchema = [
    organizationSchema(i18n.language),
    websiteSchema(i18n.language),
  ];

  return (
    <div className="font-sans antialiased text-brand-dark bg-sand-100 selection:bg-sand-400 selection:text-white">
      <SEOHead
        title={t(
          "seo.home.title",
          "Viajes Personalizados a Medida | SaltySoulTrips - Itinerarios Únicos",
        )}
        description={t(
          "seo.home.description",
          "Viajes personalizados a cualquier destino: Japón, Italia, Tailandia, Maldivas, Grecia, Tanzania y más. Itinerarios 100% a medida a precios asequibles. ⭐ 5 estrellas. ¡Diseñamos tu viaje soñado!",
        )}
        canonicalUrl={`https://www.saltysoultrips.com${i18n.language === "en" ? "/en" : "/"}`}
        esUrl="https://www.saltysoultrips.com/"
        enUrl="https://www.saltysoultrips.com/en"
        schemaData={homeSchema}
      />
      <Header />
      <main>
        <Hero />
        <div id="filosofia">
          <About />
        </div>
        <FeaturedPackages />
        <HowItWorks />
        <HomeReviews />
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/en" element={<HomePage />} />

        {["/planificador-de-viaje", "/en/trip-planner", "/sobre-angela", "/en/about-angela"].map(path =>
          <Route key={path} path={path} element={<Resources />} />
        )}

        <Route
          path="/descuentos"
          element={
            <ScrollToTopWrapper>
              <DiscountsPage />
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/discounts"
          element={
            <ScrollToTopWrapper>
              <DiscountsPage />
            </ScrollToTopWrapper>
          }
        />

        <Route
          path="/contacto"
          element={
            <ScrollToTopWrapper>
              <ContactPage />
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/contact"
          element={
            <ScrollToTopWrapper>
              <ContactPage />
            </ScrollToTopWrapper>
          }
        />

        <Route
          path="/paquetes"
          element={
            <ScrollToTopWrapper>
              <PackagesPage />
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/packages"
          element={
            <ScrollToTopWrapper>
              <PackagesPage />
            </ScrollToTopWrapper>
          }
        />

        <Route
          path="/experiencias"
          element={
            <ScrollToTopWrapper>
              <TestimonialsPage />
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/experiences"
          element={
            <ScrollToTopWrapper>
              <TestimonialsPage />
            </ScrollToTopWrapper>
          }
        />

        {/* Blog Routes */}
        <Route
          path="/:lang?/blog"
          element={
            <ScrollToTopWrapper>
              <div className="font-sans antialiased text-brand-dark bg-sand-100 selection:bg-sand-400 selection:text-white">
                <Header />
                <BlogList />
                <Footer />
              </div>
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/:lang?/blog/:slug"
          element={
            <ScrollToTopWrapper>
              <div className="font-sans antialiased text-brand-dark bg-sand-100 selection:bg-sand-400 selection:text-white">
                <Header />
                <BlogPost />
                <Footer />
              </div>
            </ScrollToTopWrapper>
          }
        />

        {/* Destination guides */}
        {["/destinos", "/destinations"].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <ScrollToTopWrapper>
                <DestinationsPage />
              </ScrollToTopWrapper>
            }
          />
        ))}
        {["/destinos/:slug", "/destinations/:slug"].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <ScrollToTopWrapper>
                <DestinationPage />
              </ScrollToTopWrapper>
            }
          />
        ))}

        {/* Dynamic Package Pages */}
        <Route
          path="/paquetes/:slug"
          element={
            <ScrollToTopWrapper>
              <PackageDetailPage />
            </ScrollToTopWrapper>
          }
        />
        <Route
          path="/packages/:slug"
          element={
            <ScrollToTopWrapper>
              <PackageDetailPage />
            </ScrollToTopWrapper>
          }
        />

        {/* 404 Catch-all */}
        <Route
          path="*"
          element={
            <ScrollToTopWrapper>
              <div className="font-sans antialiased text-brand-dark bg-sand-100 selection:bg-sand-400 selection:text-white">
                <Header />
                <NotFound />
                <Footer />
              </div>
            </ScrollToTopWrapper>
          }
        />
      </Routes>
      <Analytics />
      <CookieConsent />
      <DeferredChat />
    </Suspense>
  );
}

export default App;
