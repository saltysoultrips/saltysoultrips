import { quoteRequested } from "../lib/analytics";
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { packageSeo } from "../lib/packageSeo";
import {
  Breadcrumbs,
  breadcrumbSchema,
  homeCrumb,
  ORG_ID,
} from "../lib/schema";
import RelatedPackages from "../components/sections/RelatedPackages";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import SEOHead from "../components/SEOHead";
import { continents, packageTypes } from "../data/constants";
import { getPackageCountry, getPackageCountries } from "../data/countryMap";
import { client, urlFor } from "../lib/sanity";
import { motion, AnimatePresence } from "framer-motion";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import Globe from "lucide-react/dist/esm/icons/globe";
import MapPin from "lucide-react/dist/esm/icons/map-pin";
import Compass from "lucide-react/dist/esm/icons/compass";
import X from "lucide-react/dist/esm/icons/x";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import { scrollToTop } from "../lib/boot";
import { isExpiredPackage, destinationPath, bestDestinationFor } from "../lib/routes";
import { fetchLiveDestinations } from "../lib/destinations";
import ChevronDown from "lucide-react/dist/esm/icons/chevron-down";

const Accordion = ({ title, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-sand-200">
      <h2 className="m-0 font-serif">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between py-4 text-left group focus:outline-none"
        >
          <span className="text-lg sm:text-xl font-serif text-brand-dark group-hover:text-sand-700 transition-colors pr-4">
            {title}
          </span>
          <span className={`p-1 rounded-full transition-transform duration-300 ${isOpen ? 'rotate-180 bg-brand-sage/10 text-sand-700' : 'text-brand-dark/50 group-hover:bg-sand-200 bg-sand-100'}`}>
            <ChevronDown size={20} />
          </span>
        </button>
      </h2>
      {/* Content stays in the DOM (indexable); collapsed visually via grid rows */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden" inert={!isOpen ? true : undefined}>
          <div className="pb-6 text-base font-sans text-brand-dark/80 whitespace-pre-line leading-[1.8]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function PackageDetailPage() {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isEn = i18n.language === "en";
  const [isImageOpen, setIsImageOpen] = useState(false);

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);

  // Scroll to top instantly when package slug changes
  useEffect(() => {
    scrollToTop();
  }, [slug]);

  // Ensure scroll is at top once async content finishes loading and mounts
  useEffect(() => {
    if (!loading && pkg) {
      scrollToTop();
      requestAnimationFrame(() => {
        scrollToTop();
      });
    }
  }, [loading, pkg, slug]);

  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const query = `*[_type == "package" && slug.current == $slug][0]`;
        const sanityPkg = await client.fetch(query, { slug });
        if (sanityPkg && isExpiredPackage(sanityPkg)) {
          // Fixed departure already gone: send the visitor to the destination
          // guide (same target as the server-side 301 after the next build).
          const lang = isEn ? "en" : "es";
          const guide = bestDestinationFor(
            sanityPkg,
            await fetchLiveDestinations(),
            [...getPackageCountries(sanityPkg, false), ...getPackageCountries(sanityPkg, true)],
          );
          const target = guide
            ? destinationPath(guide, lang)
            : isEn
              ? "/packages"
              : "/paquetes";
          navigate(target, { replace: true });
          return;
        }
        if (sanityPkg) {
          setPkg(sanityPkg);
        } else {
          navigate("/404", { replace: true });
        }
      } catch (error) {
        console.error("Error fetching package:", error);
        navigate("/404", { replace: true });
      } finally {
        setLoading(false);
      }
    };
    fetchPackage();
  }, [slug, navigate, isEn]);

  const getPackageText = (field) => {
    if (!pkg) return "";
    if (field === "title")
      return isEn && pkg.title_en ? pkg.title_en : pkg.title || "";
    if (field === "shortDescription")
      return isEn && pkg.shortDescription_en
        ? pkg.shortDescription_en
        : pkg.shortDescription || "";
    if (field === "longDescription")
      return isEn && pkg.longDescription_en
        ? pkg.longDescription_en
        : pkg.longDescription || "";
    if (field === "priceInfo")
      return isEn && pkg.priceInfo_en ? pkg.priceInfo_en : pkg.priceInfo || "";
    if (field === "seoTitle")
      return isEn && pkg.seoTitle_en ? pkg.seoTitle_en : pkg.seoTitle || "";
    if (field === "seoDescription")
      return isEn && pkg.seoDescription_en
        ? pkg.seoDescription_en
        : pkg.seoDescription || "";
    return pkg[field] || "";
  };

  const getPackageImage = (w = 2400, q = 73) =>
    pkg?.image ? urlFor(pkg.image).width(w).quality(q).auto("format").url() : "";
  const getFlyerImage = (w = 2400, q = 80) =>
    pkg?.flyerImage
      ? urlFor(pkg.flyerImage).width(w).quality(q).auto("format").url()
      : "";
  const srcSetFor = (getter, widths) =>
    widths.map((w) => `${getter(w)} ${w}w`).join(", ");

  const parseDescription = (text) => {
    if (!text) return null;

    const formatText = (content) => {
      if (!content) return null;
      const parts = content.split(/\*\*(.*?)\*\*/g);
      return parts.map((part, index) => {
        if (index % 2 === 1) {
          return (
            <strong key={index} className="font-semibold text-brand-dark">
              {part}
            </strong>
          );
        }
        return <span key={index}>{part}</span>;
      });
    };

    const lines = text.split('\n');
    let sections = [];
    let currentSection = { title: null, content: [] };

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed === '') {
        if (currentSection.content.length > 0) currentSection.content.push(line);
        return;
      }

      const letters = trimmed.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '');
      const uppers = letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, '');
      
      const isMostlyUpper = letters.length >= 3 && (uppers.length / letters.length) > 0.6;
      const startsWithEmoji = /^(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/.test(trimmed);
      const isShort = trimmed.length < 100 && trimmed.length > 3;
      const doesNotEndWithPeriod = !trimmed.endsWith('.');

      const isHeader = isShort && doesNotEndWithPeriod && (isMostlyUpper || startsWithEmoji);

      if (isHeader) {
        if (currentSection.content.length > 0 || currentSection.title) {
          sections.push(currentSection);
        }
        const titleWithoutEmoji = trimmed.replace(/^(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])\s*/, '');
        currentSection = { title: titleWithoutEmoji, content: [] };
      } else {
        currentSection.content.push(line);
      }
    });

    if (currentSection.content.length > 0 || currentSection.title) {
      sections.push(currentSection);
    }

    const firstAccordionIdx = sections.findIndex(s => s.title !== null);

    return (
      <div className="flex flex-col gap-2">
        {sections.map((section, idx) => {
          const cleanContent = section.content.join('\n').trim();
          if (!cleanContent) return null;
          
          if (!section.title) {
            return (
              <div key={idx} className="whitespace-pre-line leading-[1.8] text-base font-sans text-brand-dark/80 mb-8">
                {formatText(cleanContent)}
              </div>
            );
          }
          
          return (
            <Accordion key={idx} title={formatText(section.title)} defaultOpen={idx === firstAccordionIdx}>
              {formatText(cleanContent)}
            </Accordion>
          );
        })}
      </div>
    );
  };

  const getLabel = (collection, idOrArray) => {
    if (Array.isArray(idOrArray)) {
      if (idOrArray.length === 0) return "";
      return idOrArray
        .map((id) => {
          const item = collection.find((i) => i.id === id);
          return item ? (isEn ? item.label.en : item.label.es) : "";
        })
        .filter(Boolean)
        .join(" & ");
    }
    const item = collection.find((i) => i.id === idOrArray);
    if (!item) return "";
    return isEn ? item.label.en : item.label.es;
  };

  const handleQuoteClick = () => {
    quoteRequested();
    navigate(
      `/${isEn ? "contact" : "contacto"}?package=${encodeURIComponent(slug)}&destination=${encodeURIComponent(getPackageText("title"))}`,
    );
  };

  if (loading) {
    return (
      <div className="font-sans antialiased text-brand-dark bg-sand-100 min-h-screen flex flex-col items-center justify-center">
        <Header />
        <Loader2 className="w-12 h-12 text-brand-dark animate-spin mb-4 mt-20" />
        <p className="text-brand-dark/60 font-serif text-lg">
          {isEn
            ? "Loading package details..."
            : "Cargando detalles del paquete..."}
        </p>
        <Footer />
      </div>
    );
  }

  if (!pkg) return null;

  const continentLabel = getLabel(continents, pkg.continent);
  const typeLabel = getLabel(packageTypes, pkg.type);
  const packageCountries = getPackageCountries(pkg, isEn);

  const seo = packageSeo(pkg, i18n.language);
  const seoTitle = seo.title;
  const seoDesc = seo.description;
  const ogImage = getPackageImage(1200);
  const heroImageAlt = pkg.image?.alt || getPackageText("title");
  const flyerImageAlt = pkg.flyerImage?.alt || getPackageText("title");
  const crumbs = [
    homeCrumb(i18n.language),
    {
      name: isEn ? "Packages" : "Paquetes",
      path: isEn ? "/packages" : "/paquetes",
    },
    {
      name: getPackageText("title"),
      path: `/${isEn ? "packages" : "paquetes"}/${slug}`,
    },
  ];
  const pageUrl = crumbs[2].path;
  const canonical = "https://www.saltysoultrips.com" + pageUrl;
  const productSchema = {
    "@id": canonical + "#product",
    url: canonical,
    sku: slug,
    "@context": "https://schema.org",
    "@type": "Product",
    name: getPackageText("title"),
    image: ogImage,
    description: seoDesc,
    brand: { "@type": "Brand", name: "SaltySoulTrips" },
    ...(seo.price
      ? {
          offers: {
            "@type": "Offer",
            price: seo.price,
            priceCurrency: "EUR",
            "@id": canonical + "#offer",
            ...(pkg.validUntil ? { priceValidUntil: pkg.validUntil } : {}),
            url: `https://www.saltysoultrips.com/${isEn ? "packages" : "paquetes"}/${slug}`,
            seller: { "@id": ORG_ID },
          },
        }
      : {}),
  };
  const trip = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": canonical + "#trip",
    name: getPackageText("title"),
    url: canonical,
    description: seoDesc,
    image: ogImage,
    provider: { "@type": "TravelAgency", "@id": ORG_ID, name: "SaltySoulTrips" },
    ...(productSchema.offers && { offers: { "@id": canonical + "#offer" } }),
    ...(packageCountries.length && { itinerary: packageCountries.map(name => ({ "@type": "Place", name })) }),
  };
  const schemaData = [productSchema, trip, breadcrumbSchema(crumbs)];

  return (
    <div className="font-sans antialiased text-brand-dark bg-sand-100 min-h-screen flex flex-col">
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonicalUrl={`https://www.saltysoultrips.com/${isEn ? "packages" : "paquetes"}/${slug}`}
        esUrl={`https://www.saltysoultrips.com/paquetes/${slug}`}
        enUrl={
          pkg.title_en && pkg.longDescription_en
            ? `https://www.saltysoultrips.com/packages/${slug}`
            : undefined
        }
        ogImage={ogImage}
        schemaData={schemaData}
      />

      <Header />

      <main className="flex-grow pt-20">
        <article>
          {/* Hero Image Section */}
          <div className="relative h-[50vh] md:h-[60vh] w-full bg-brand-dark overflow-hidden">
            <img
              src={getPackageImage(1600)}
              srcSet={srcSetFor(getPackageImage, [640, 1024, 1600, 2400])}
              sizes="100vw"
              fetchPriority="high"
              alt={heroImageAlt}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-sand-100 via-transparent to-black/30"></div>

            <div className="absolute top-8 left-4 md:left-8 z-10">
              <Link
                to={`/${isEn ? "packages" : "paquetes"}`}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/40 backdrop-blur-md text-white px-4 py-2 rounded-full transition-all text-sm font-medium"
              >
                <ArrowLeft size={16} />
                {t("packages.back", "Volver a Paquetes")}
              </Link>
            </div>
          </div>

          {/* Content Section */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-20 md:-mt-32 relative z-10 pb-32 md:pb-20">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-sand-200"
            >
              <Breadcrumbs items={crumbs} className="mb-5" />

              {/* Badges */}
              <div className="flex flex-wrap gap-3 mb-6">
                {packageCountries.map((c) => (
                  <span
                    key={c}
                    className="flex items-center gap-1.5 bg-sand-100 text-brand-dark px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider border border-sand-200"
                  >
                    <MapPin size={14} className="text-sand-600" />
                    {c}
                  </span>
                ))}
                <span className="flex items-center gap-1.5 bg-sand-100 text-brand-dark px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider border border-sand-200">
                  <Globe size={14} className="text-sand-600" />
                  {continentLabel}
                </span>
                <span className="flex items-center gap-1.5 bg-sand-100 text-brand-dark px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider border border-sand-200">
                  <Compass size={14} className="text-sand-600" />
                  {typeLabel}
                </span>
              </div>

              {/* Title & Price */}
              <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-8 pb-8 border-b border-sand-200">
                <h1 className="text-4xl md:text-5xl font-serif text-brand-dark leading-tight">
                  {getPackageText("title")}
                </h1>
                {pkg.priceInfo && (
                  <div className="flex-shrink-0 bg-sand-200 px-4 py-2.5 rounded-xl">
                    <p className="text-[10px] sm:text-xs text-brand-dark/70 uppercase tracking-widest mb-0.5 font-bold">
                      {isEn ? "Estimated Price" : "Precio Estimado"}
                    </p>
                    <p className="text-lg sm:text-xl font-serif text-brand-dark font-bold">
                      {getPackageText("priceInfo")}
                    </p>
                  </div>
                )}
              </div>

              <aside className="mb-9 rounded-2xl bg-white border border-sand-200 p-6 text-brand-dark">
                <h2 className="font-serif text-2xl mb-3">{isEn ? "Leaving from another city?" : "¿Sales desde otra ciudad?"}</h2>
                <p className="leading-relaxed">{isEn
                  ? "We can adapt the trip from anywhere in Spain. The advertised price applies to the departure and conditions shown. Changing connections, dates or hotels may change the total."
                  : "Adaptamos el viaje desde cualquier punto de España. El precio anunciado corresponde a la salida y condiciones indicadas. Cambiar las conexiones, las fechas o el alojamiento puede modificar el importe."}</p>
                <details className="mt-4 border-t border-sand-200 pt-4">
                  <summary className="font-semibold cursor-pointer">{isEn ? "What should I include in my request?" : "¿Qué datos envío para personalizar el viaje?"}</summary>
                  <p className="mt-2">{isEn ? "Tell us your departure city, dates, number of travellers and which visits matter most. We’ll confirm connections and availability before booking." : "Indica tu ciudad, fechas, número de viajeros y qué visitas son imprescindibles para ti. Antes de reservar, confirmaremos conexiones y disponibilidad."}</p>
                </details>
                {pkg.validUntil && <details className="mt-3">
                  <summary className="font-semibold cursor-pointer">{isEn ? "When does this offer end?" : "¿Hasta cuándo está vigente esta propuesta?"}</summary>
                  <p className="mt-2">{isEn ? "Visible through " : "Vigente hasta el "}{new Date(pkg.validUntil + "T12:00:00Z").toLocaleDateString(isEn ? "en-GB" : "es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" })}{isEn ? ". Ask us to confirm the exact departures and available places." : ". Consulta las fechas exactas de salida y las plazas disponibles."}</p>
                </details>}
                <button onClick={handleQuoteClick} className="mt-5 underline underline-offset-4 font-semibold">{isEn ? "Get a quote from my city" : "Pedir precio desde mi ciudad"} →</button>
              </aside>
              {/* Grid Layout for Content and Flyer */}
              <div
                className={`grid grid-cols-1 ${pkg.flyerImage ? "lg:grid-cols-2 gap-12 items-start" : ""} mb-12`}
              >
                {/* Description & Inline CTA */}
                <div className="order-2 lg:order-1 text-brand-dark/80 font-sans flex flex-col h-full">
                  <div className="w-full mb-8">
                    {parseDescription(getPackageText("longDescription"))}
                  </div>

                  {/* Inline Call to Action */}
                  <div className="hidden md:block">
                    <button
                      onClick={handleQuoteClick}
                      className="w-full sm:w-auto bg-sand-200 hover:bg-sand-300 text-brand-dark px-8 py-4 rounded-xl font-bold transition-all shadow-md hover:shadow-xl active:scale-95 flex items-center justify-center gap-3 group"
                    >
                      {isEn ? "Request Free Quote" : "Pedir Presupuesto Gratis"}
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="group-hover:translate-x-1 transition-transform"
                      >
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                      </svg>
                    </button>
                    <p className="text-xs text-brand-dark/50 mt-4 font-medium tracking-wide text-center sm:text-left">
                      {isEn
                        ? "100% customized & no commitment. We adapt this package to your taste and budget."
                        : "100% personalizado y sin compromiso. Adaptamos este paquete a tus gustos y presupuesto."}
                    </p>
                  </div>
                </div>

                {/* Flyer Image (if available) */}
                {pkg.flyerImage && (
                  <div className="order-1 lg:order-2 flex justify-center lg:justify-end">
                    <div
                      className="relative max-w-md w-full rounded-2xl overflow-hidden shadow-lg border border-sand-200 cursor-zoom-in group"
                      onClick={() => setIsImageOpen(true)}
                    >
                      <img
                        src={getFlyerImage(900)}
                        srcSet={srcSetFor(getFlyerImage, [450, 900, 1350])}
                        sizes="(min-width: 1024px) 448px, 100vw"
                        loading="lazy"
                        alt={flyerImageAlt}
                        className="w-full h-auto object-cover transition-transform duration-700"
                      />
                      {/* Click instruction overlay */}
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center pointer-events-none">
                        <span className="bg-black/60 backdrop-blur-sm text-white px-6 py-3 rounded-full text-sm font-medium tracking-wide opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-4 group-hover:translate-y-0">
                          {isEn
                            ? "Click to enlarge flyer"
                            : "Clic para ampliar detalle"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </article>
        <RelatedPackages pkg={pkg} isEn={isEn} />
      </main>

      <Footer />

      {/* Mobile Sticky CTA */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-sand-200 p-4 z-40 flex justify-between items-center shadow-[0_-4px_15px_rgba(0,0,0,0.05)]">
        <div>
          <p className="text-xs text-brand-dark/70 uppercase tracking-widest font-medium">
            {isEn ? "Price" : "Precio"}
          </p>
          <p className="text-lg font-serif text-brand-dark font-bold">
            {getPackageText("priceInfo")}
          </p>
        </div>
        <button
          onClick={handleQuoteClick}
          className="bg-sand-200 text-brand-dark px-6 py-3 rounded-xl text-sm font-bold shadow-md active:scale-95 transition-transform"
        >
          {isEn ? "Free Quote" : "Pedir Presupuesto"}
        </button>
      </div>

      {/* Image Modal */}
      <AnimatePresence>
        {isImageOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsImageOpen(false)}
            className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 md:p-8 cursor-zoom-out"
          >
            <button
              onClick={() => setIsImageOpen(false)}
              className="absolute top-6 right-6 text-white hover:text-sand-300 transition-colors bg-black/50 rounded-full p-2"
            >
              <X size={24} />
            </button>
            <motion.img
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              src={getFlyerImage() || getPackageImage()}
              alt={getPackageText("title")}
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl cursor-default"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
