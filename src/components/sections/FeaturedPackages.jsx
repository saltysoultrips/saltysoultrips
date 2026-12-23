import React, { useState, useEffect } from "react";
import { activePackage, destinationPath, hasEnglishDestination, postPath, hasEnglishPost, todayISO } from "../../lib/routes";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { client, urlFor } from "../../lib/sanity";
import { packageTypes } from "../../data/constants";
import { getPackageCountries } from "../../data/countryMap";

export default function FeaturedPackages() {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === "en";

  const [calendar, setCalendar] = useState(null);
  const [guides, setGuides] = useState([]);
  const [featuredPackages, setFeaturedPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const query = `{
          "calendar": *[_type == "post" && string::startsWith(slug.current, "12-meses-12-destinos-")] | order(_createdAt desc)[0]{
            slug, slug_en, title, title_en, "content_en": content_en[0...1]
          },
          "guides": *[_type == "destination" && showOnWeb && defined(slug.current) && defined(intro)] | order(_createdAt desc){
            showOnWeb, slug, slug_en, name, name_en, intro, intro_en, "about_en":about_en[0...1]
          },
          "trips": *[_type == "package" && defined(slug.current) && ${activePackage()}] | order(_createdAt desc, slug.current asc) {
          "translated": defined(title_en) && defined(longDescription_en),
          _id,
          "id": slug.current,
          title,
          title_en,
          continent,
          country,
          country_en,
          countries,
          countries_en,
          type,
          shortDescription,
          shortDescription_en,
          priceInfo,
          priceInfo_en,
          image,
          flyerImage
        }}`;
        const { trips: allPackages, guides, calendar } = await client.fetch(query);
        if (calendar && Number(calendar.slug.current.slice(-4)) >= Number(todayISO().slice(0, 4)))
          setCalendar(calendar);
        setGuides(guides);
        if (allPackages && allPackages.length > 0) {
          setFeaturedPackages(allPackages);
        }
      } catch (error) {
        console.error("Error fetching featured packages:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchFeatured();
  }, []);

  const trips = featuredPackages.filter(p => !isEn || p.translated);
  const pick = (items, slugs, count) => {
    const chosen = slugs.map(slug => items.find(i => i.slug?.current === slug || i.id === slug)).filter(Boolean);
    return [...new Set([...chosen, ...items])].slice(0, count);
  };
  const cards = pick(trips, ["costa-del-sol-pueblos-blancos-ronda-y-nerja", "japon-bali"], 3);
  const more = pick(trips.filter(p => !cards.includes(p)), [
    "malta-y-gozo-la-valeta-gran-puerto-y-gruta-azul",
    "portugal-de-oporto-a-lisboa-por-fatima-y-tomar",
    "ribeira-sacra-crucero-canones-del-sil-ourense",
    "cataluna-costa-brava-tossa-de-mar-y-barcelona",
    "nueva-york-en-primavera-9-dias",
  ], 6);
  const destinations = pick(guides.filter(d => isEn ? hasEnglishDestination(d) : d.name && d.intro), [
    "uzbekistan", "extremadura", "senegal", "barcelona", "mexico", "vietnam",
    "china", "mauricio", "polinesia-francesa",
  ].map(place => "viajes-a-" + place), 10);

  const getPackageText = (pkg, field) => {
    if (field === "title")
      return isEn && pkg.title_en ? pkg.title_en : pkg.title || "";
    if (field === "shortDescription")
      return isEn && pkg.shortDescription_en
        ? pkg.shortDescription_en
        : pkg.shortDescription || "";
    if (field === "priceInfo")
      return isEn && pkg.priceInfo_en ? pkg.priceInfo_en : pkg.priceInfo || "";
    return pkg[field] || "";
  };

  const getTypeLabel = (typeIdOrArray) => {
    if (!typeIdOrArray) return "";
    const primaryId = Array.isArray(typeIdOrArray) ? typeIdOrArray[0] : typeIdOrArray;
    const found = packageTypes.find((item) => item.id === primaryId);
    return found ? (isEn ? found.label.en : found.label.es) : "";
  };

  if (!loading && featuredPackages.length === 0) {
    return null;
  }

  return (
    <section className="py-24 bg-sand-100 overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <span className="text-sand-600 font-semibold tracking-wider uppercase text-sm block mb-3">
              {t("packages.featured.label", "Inspiración Viajera")}
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-brand-dark leading-tight">
              {t("packages.featured.title", "Paquetes Destacados")}
            </h2>
            <p className="mt-4 text-base sm:text-lg text-brand-dark/70 font-light leading-relaxed">
              {t(
                "packages.featured.subtitle",
                "Una selección de nuestros itinerarios más solicitados. Listos para viajar o 100% adaptables a tus gustos.",
              )}
            </p>
          </div>

          <Link
            to={isEn ? "/packages" : "/paquetes"}
            className="inline-flex items-center gap-2 text-brand-dark font-medium hover:text-sand-700 transition-colors group self-start md:self-end text-sm sm:text-base whitespace-nowrap"
          >
            <span>{t("packages.featured.exploreAll", "Ver todos los paquetes")}</span>
            <ArrowRight
              size={18}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-3xl overflow-hidden border border-sand-200 animate-pulse h-96"
              >
                <div className="bg-sand-200 h-52 w-full"></div>
                <div className="p-6 space-y-3">
                  <div className="h-4 bg-sand-200 rounded w-1/3"></div>
                  <div className="h-6 bg-sand-200 rounded w-3/4"></div>
                  <div className="h-4 bg-sand-200 rounded w-full"></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Packages Cards Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
            {cards.map((pkg, idx) => {
              const countriesList = getPackageCountries(pkg, isEn);
              const typeLabel = getTypeLabel(pkg.type);

              const imageUrl =
                pkg.image?.asset
                  ? urlFor(pkg.image).width(800).height(500).quality(85).auto("format").url()
                  : pkg.flyerImage?.asset
                  ? urlFor(pkg.flyerImage).width(800).height(500).quality(85).auto("format").url()
                  : "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80";

              return (
                <motion.div
                  key={pkg._id || pkg.id || idx}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.15 }}
                  className="h-full flex"
                >
                  <Link
                    to={`/${isEn ? "packages" : "paquetes"}/${pkg.id}`}
                    className="group flex flex-col w-full bg-white rounded-3xl overflow-hidden border border-sand-200 hover:border-sand-300 shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                  >
                    {/* Panoramic Image with Country Badge */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-sand-200">
                      <img
                        src={imageUrl}
                        alt={getPackageText(pkg, "title")}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      />

                      {/* Top-left Country Pill */}
                      {countriesList.length > 0 && (
                        <div className="absolute top-4 left-4 z-10">
                          <span className="bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide text-brand-dark shadow-sm">
                            {countriesList.join(" · ")}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-6 flex flex-col flex-1 justify-between">
                      <div>
                        {/* Type Tag */}
                        {typeLabel && (
                          <div className="mb-2.5">
                            <span className="text-[11px] font-semibold text-sand-700 bg-sand-200/80 px-2.5 py-0.5 rounded-full inline-block">
                              {typeLabel}
                            </span>
                          </div>
                        )}

                        {/* Title */}
                        <h3 className="text-xl sm:text-2xl font-serif text-brand-dark group-hover:text-sand-700 transition-colors leading-snug line-clamp-2 mb-2">
                          {getPackageText(pkg, "title")}
                        </h3>

                        {/* Short Description */}
                        {getPackageText(pkg, "shortDescription") && (
                          <p className="text-sm font-sans text-brand-dark/70 line-clamp-2 leading-relaxed mb-4">
                            {getPackageText(pkg, "shortDescription")}
                          </p>
                        )}
                      </div>

                      {/* Card Footer */}
                      <div className="pt-4 border-t border-sand-200/70 flex items-center justify-between mt-auto">
                        <div>
                          <span className="block text-[10px] uppercase tracking-widest font-bold text-brand-dark/50">
                            {isEn ? "Estimated price" : "Precio estimado"}
                          </span>
                          <span className="text-base sm:text-lg font-serif font-bold text-brand-dark">
                            {getPackageText(pkg, "priceInfo") ||
                              (isEn ? "On request" : "A consultar")}
                          </span>
                        </div>

                        <div className="w-10 h-10 rounded-full bg-sand-100 group-hover:bg-[#2c2c2c] text-brand-dark group-hover:text-white flex items-center justify-center transition-all duration-300 shadow-sm">
                          <ArrowRight
                            size={16}
                            className="group-hover:translate-x-0.5 transition-transform"
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
        {more.length > 0 && (
          <div className="mt-12 grid gap-10 border-t border-sand-200 pt-8 lg:grid-cols-2">
            <div>
              <h3 className="font-serif text-2xl mb-4">{isEn ? "More trips to explore" : "Más viajes para descubrir"}</h3>
              <ul className="divide-y divide-sand-200">
                {more.map(p => <li key={p.id}>
                  <Link className="flex items-center justify-between gap-3 py-3 hover:underline" to={`/${isEn ? "packages" : "paquetes"}/${p.id}`}>
                    {getPackageText(p, "title")} <ArrowRight size={16} className="shrink-0" />
                  </Link>
                </li>)}
              </ul>
            </div>
            <div>
              <h3 className="font-serif text-2xl mb-5">{isEn ? "Destination guides" : "Guías de destinos"}</h3>
              <div className="flex flex-wrap gap-3">
                {destinations.map(d => <Link key={d.slug.current} className="rounded-full bg-white border border-sand-200 px-4 py-2 hover:border-brand-dark" to={destinationPath(d, isEn ? "en" : "es")}>
                  {isEn ? d.name_en : d.name}
                </Link>)}
              </div>
              <Link className="inline-block mt-6 underline underline-offset-4" to={isEn ? "/destinations" : "/destinos"}>
                {isEn ? "Browse all guides" : "Ver todas las guías"}
              </Link>
              {calendar && (!isEn || hasEnglishPost(calendar)) && (
                <Link className="mt-6 flex items-center justify-between gap-3 border-t border-sand-200 pt-5 font-serif text-lg hover:underline"
                  to={postPath(calendar, isEn ? "en" : "es")}>
                  {isEn ? calendar.title_en : calendar.title}
                  <ArrowRight size={18} className="shrink-0" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
