import React from "react";
import { useParams, useLocation, Navigate, Link } from "react-router-dom";
import { PortableText } from "@portabletext/react";
import SEOHead from "../../components/SEOHead";
import { client, urlFor } from "../../lib/sanity";
import {
  postPath,
  hasEnglishPost,
  englishPostSlug,
  destinationPath,
  hasEnglishDestination, activePackage } from "../../lib/routes";
import { fetchLiveDestinations } from "../../lib/destinations";
import { clampText } from "../../lib/packageSeo";
import { matchesTrip, articleGuides, postFields, relatedArticles } from "../../lib/travelLinks";
import {
  Breadcrumbs,
  breadcrumbSchema,
  homeCrumb,
  AUTHOR,
  ORG_ID,
  SITE,
} from "../../lib/schema";

const stripEmoji = (text) =>
  String(text || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
const plainText = (blocks) =>
  (blocks || [])
    .filter((b) => b._type === "block" && (!b.style || b.style === "normal"))
    .map((b) => (b.children || []).map((c) => c.text).join(""))
    .join(" ");
const formatDate = (iso, lang) => {
  if (!iso) return "";
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(lang === "en" ? "en-GB" : "es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
};
import Calendar from "lucide-react/dist/esm/icons/calendar";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";

function DisneyTickets({ href, children }) {
  const { pathname } = useLocation();
  if (!pathname.endsWith("/blog/disney-orlando-2027")) {
    return <a href={href} rel="noopener noreferrer">{children}</a>;
  }
  const en = pathname.startsWith("/en/");
  const message = en
    ? "Hi, I only need Walt Disney World Orlando tickets. My dates and group size are "
    : "Hola, solo necesito entradas para Disney Orlando. Mis fechas y número de viajeros son ";
  return (
    <span className="my-6 block rounded-2xl bg-[#edf6f1] p-5 text-[#123e36]">
      <strong className="block text-xl">{en ? "Just need tickets?" : "¿Solo necesitas las entradas?"}</strong>
      <span className="my-2 block">
        {en ? "Open Linktree and select " : "Abre Linktree y elige "}
        «Entradas oficiales a Walt Disney World Resort Orlando - Civitatis».
      </span>
      <span className="flex flex-wrap gap-3">
        <a href={href} target="_blank" rel="sponsored noopener noreferrer"
          className="rounded-xl bg-[#123e36] px-5 py-3 text-center font-semibold !text-white no-underline hover:bg-[#205849]">
          {children}
        </a>
        <a href={"https://wa.me/34611794842?text=" + encodeURIComponent(message)}
          className="rounded-xl border border-current px-4 py-3 text-center font-semibold !text-[#123e36]">
          {en ? "Request tickets only via WhatsApp" : "Solicitar solo entradas por WhatsApp"}
        </a>
      </span>
      <small className="mt-3 block">{en ? "We may earn a commission on purchases through this link." : "Podemos recibir una comisión si compras desde este enlace."}</small>
    </span>
  );
}

const components = {
  types: {
    image: ({ value }) => {
      if (!value?.asset?._ref) return null;
      return (
        <figure className="my-10 flex flex-col items-center">
          <img
            src={urlFor(value)
              .width(1000)
              .height(562)
              .fit("crop")
              .auto("format")
              .url()}
            alt={value.alt || "Imagen del blog"}
            loading="lazy"
            className="rounded-2xl w-full max-w-3xl aspect-video object-cover shadow-sm"
          />
          {value.caption && (
            <figcaption className="text-center text-sm text-brand-dark/60 mt-3 font-sans text-balance">
              {value.caption}
            </figcaption>
          )}
        </figure>
      );
    },
  },
  block: {
    h2: ({ children }) => (
      <h2 className="text-2xl md:text-3xl text-brand-dark mt-12 mb-6 font-serif">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-xl md:text-2xl text-brand-dark mt-8 mb-4 font-serif">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="text-lg md:text-xl text-brand-dark mt-6 mb-3 font-serif">
        {children}
      </h4>
    ),
    normal: ({ children }) => (
      <p className="mb-6 leading-relaxed text-brand-dark/80">{children}</p>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-brand-sage pl-6 my-8 italic text-brand-dark/70 bg-sand-100 py-4 rounded-r-lg text-xl">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc pl-6 mb-8 space-y-2 text-brand-dark/80">
        {children}
      </ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal pl-6 mb-8 space-y-2 text-brand-dark/80">
        {children}
      </ol>
    ),
  },
  marks: {
    link: ({ children, value }) => {
      if (value.href === "https://linktr.ee/saltysoultrips") {
        return <DisneyTickets href={value.href}>{children}</DisneyTickets>;
      }
      const rel = !value.href.startsWith("/")
        ? "noreferrer noopener"
        : undefined;
      return (
        <a
          href={value.href}
          rel={rel}
          className="text-sand-700 underline decoration-sand-700/30 underline-offset-4 hover:decoration-sand-700 transition-all"
        >
          {children}
        </a>
      );
    },
  },
};

export default function BlogPost() {
  const { slug, lang: routeLang } = useParams();
  const location = useLocation();
  const lang = routeLang === "en" ? "en" : "es";

  const [post, setPost] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [relatedTrips, setRelatedTrips] = React.useState(null);
  const [guides, setGuides] = React.useState(null);

  const [reading, setReading] = React.useState([]);
  React.useEffect(() => {
    if (!post) return;
    let active = true;
    const en = lang === "en";
    setRelatedTrips(null);
    setGuides(null);
    setReading([]);
    Promise.all([fetchLiveDestinations(), client.fetch(`{
      "trips": *[_type == "package" && defined(slug.current) && ${activePackage()}
        ${en ? "&& defined(title_en) && defined(longDescription_en)" : ""}] | order(_createdAt desc) {
        "id": slug.current, destinations, title, title_en, country, country_en, countries, countries_en,
        priceInfo, priceInfo_en
      },
      "articles": *[_type == "post" && defined(slug.current)] | order(date desc){${postFields}}
    }`)]).then(([list, { trips, articles }]) => {
      if (!active) return;
      const matches = articleGuides(post, list.filter(d => !en || hasEnglishDestination(d)));
      const selected = matches.slice(0, 12);
      setGuides(selected);
      setRelatedTrips(trips.filter(p => selected.some(d => matchesTrip(p,d))).slice(0, 3));
      setReading(relatedArticles(post, articles.filter(p => !en || hasEnglishPost(p)), selected));
    }).catch(() => {
      if (active) { setGuides([]); setRelatedTrips([]); }
    });
    return () => { active = false; };
  }, [post, lang]);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const fetchPost = async () => {
      try {
        const query = `*[_type == "post" && (slug.current == $slug || slug_en.current == $slug)][0]`;
        let data = await client.fetch(query, { slug });
        if (!data && routeLang === "en") {
          const posts = await client.fetch('*[_type == "post" && defined(slug.current)]');
          data = posts.find((item) => hasEnglishPost(item) && englishPostSlug(item) === slug);
        }
        if (active) setPost(data);
      } catch (error) {
        console.error("Error fetching blog post:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchPost();
    return () => { active = false; };
  }, [slug, routeLang]);

  if (loading) {
    return (
      <div className="pt-24 pb-16 bg-sand-100 min-h-screen flex items-center justify-center">
        <div className="text-brand-dark/50">
          {lang === "en" ? "Loading article..." : "Cargando artículo..."}
        </div>
      </div>
    );
  }

  if (!post) {
    return <Navigate to="/404" replace />;
  }

  if (lang === "en" && !hasEnglishPost(post))
    return <Navigate to={postPath(post, "es")} replace />;
  // Pick the right language field with ES fallback
  if (location.pathname !== postPath(post, lang))
    return <Navigate to={postPath(post, lang)} replace />;
  const pick = (field) =>
    post[`${field}_en`] && lang === "en" ? post[`${field}_en`] : post[field];

  const displayTitle = pick("title");
  const displayContent = pick("content");
  // Use excerpt as meta description — fallback to first 160 chars of title if no excerpt
  const displayExcerpt = clampText(
    pick("excerpt") || plainText(displayContent) || displayTitle,
    158,
  );

  // SEO Fields — keep titles under ~65 chars so Google does not cut them
  const cleanTitle = stripEmoji(displayTitle);
  const brandedTitle = `${cleanTitle} | SaltySoulTrips`;
  const cmsTitle = stripEmoji(pick("seoTitle"));
  const seoTitle =
    cmsTitle && cmsTitle.length <= 70
      ? cmsTitle
      : brandedTitle.length <= 65
        ? brandedTitle
        : clampText(cleanTitle, 65);
  // Ignore auto-generated CMS descriptions ("… Descubre más en el blog …")
  const cmsDesc = stripEmoji(pick("seoDescription"));
  const seoDesc =
    cmsDesc && cmsDesc.length >= 70 && !/descubre m[aá]s en el blog|discover more on the/i.test(cmsDesc)
      ? clampText(cmsDesc, 158)
      : displayExcerpt;
  const pageUrl = `${SITE}${postPath(post, lang)}`;
  const crumbs = [
    homeCrumb(lang),
    { name: "Blog", path: lang === "en" ? "/en/blog" : "/blog" },
    { name: cleanTitle, path: postPath(post, lang) },
  ];
  const coverAlt = post.coverImage?.alt || displayTitle;

  // Schema.org Article data
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: displayTitle,
    image: [
      post.coverImage
        ? urlFor(post.coverImage).width(1200).auto("format").url()
        : "",
    ],
    datePublished: post.date,
    dateModified: post._updatedAt || post.date,
    inLanguage: lang,
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    author: [{ ...AUTHOR, url: SITE + (lang === "en" ? "/en/about-angela" : "/sobre-angela") }],
    publisher: {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "SaltySoulTrips",
      logo: {
        "@type": "ImageObject",
        url: `${SITE}/resto/logo.png`,
      },
    },
    description: seoDesc,
  };

  return (
    <>
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonicalUrl={pageUrl}
        esUrl={`https://www.saltysoultrips.com/blog/${post.slug.current}`}
        enUrl={
          hasEnglishPost(post)
            ? `https://www.saltysoultrips.com${postPath(post, "en")}`
            : undefined
        }
        ogImage={
          post.coverImage
            ? urlFor(post.coverImage).width(1200).auto("format").url()
            : ""
        }
        ogType="article"
        schemaData={[articleSchema, breadcrumbSchema(crumbs)]}
      />

      <article className="pt-24 pb-16 min-h-screen bg-sand-100">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center gap-2 mb-8 text-brand-dark/60">
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <Breadcrumbs items={crumbs} className="!text-brand-dark/60" />
          </div>

          <div className="relative rounded-3xl overflow-hidden aspect-video shadow-lg mb-8">
            {post.coverImage && (
              <img
                src={urlFor(post.coverImage).width(1200).quality(80).auto("format").url()}
                srcSet={[640, 960, 1200, 1800]
                  .map(
                    (w) =>
                      `${urlFor(post.coverImage).width(w).quality(80).auto("format").url()} ${w}w`,
                  )
                  .join(", ")}
                sizes="(min-width: 896px) 864px, 100vw"
                fetchPriority="high"
                alt={coverAlt}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm -mt-20 relative z-10 mx-4 md:mx-0">
            <div className="flex flex-wrap gap-4 items-center text-sm text-brand-dark/60 mb-6 border-b border-sand-200 pb-6">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />{" "}
                <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
              </span>
              {/* Show language notice if English content not available */}
              {lang === "en" && !post.title_en && (
                <span className="text-xs bg-amber-50 text-amber-600 border border-amber-200 px-3 py-1 rounded-full">
                  This article is only available in Spanish
                </span>
              )}
            </div>

            <p className="text-sm text-brand-dark/60 mb-4">
              {lang === "en" ? "By " : "Por "}<Link className="underline" to={lang === "en" ? "/en/about-angela" : "/sobre-angela"}>Ángela</Link> · SaltySoulTrips
            </p>
            <h1 className="text-4xl md:text-5xl font-serif text-brand-dark mb-8 leading-tight">
              {displayTitle}
            </h1>

            <div className="prose-custom font-sans text-lg text-brand-dark/80">
              <PortableText value={displayContent} components={components} />
            </div>
            <aside className="mt-10 border-t border-sand-200 pt-8">
              <h2 className="text-2xl font-serif mb-3">
                {lang === "en"
                  ? "Shall we plan your trip?"
                  : "¿Organizamos tu viaje?"}
              </h2>
              <p className="mb-4">
                {lang === "en"
                  ? "Tell us your dates and budget. We will prepare a proposal and manage the agreed bookings."
                  : "Cuéntanos tus fechas y presupuesto. Preparamos una propuesta y gestionamos las reservas acordadas."}
              </p>
              {(relatedTrips === null || guides === null) && <div data-loading="true" />}
              {guides?.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-3">
                  {guides.map((d) => (
                    <Link
                      key={d._id}
                      to={destinationPath(d, lang)}
                      className="inline-flex items-center gap-2 border border-sand-200 rounded-full px-4 py-2 font-medium hover:bg-sand-100"
                    >
                      🧭{" "}
                      {lang === "en"
                        ? `Travel guide: ${d.name_en || d.name}`
                        : `Guía de viaje: ${d.name}`}{" "}
                      →
                    </Link>
                  ))}
                </div>
              )}
              {relatedTrips?.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-serif mb-2">
                    {lang === "en" ? "Related trips" : "Viajes relacionados"}
                  </h3>
                  <ul className="list-disc pl-6 space-y-1">
                    {relatedTrips.map((p) => (
                      <li key={p.id}>
                        <Link
                          to={`/${lang === "en" ? "packages" : "paquetes"}/${p.id}`}
                          className="underline underline-offset-4 hover:text-sand-700"
                        >
                          {lang === "en" ? p.title_en : p.title}
                        </Link>
                        <span className="ml-2 text-sm text-brand-dark/70">
                          {(lang === "en" ? p.priceInfo_en : p.priceInfo)?.split(". ")[0]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {reading.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-serif mb-2">{lang === "en" ? "More travel tips" : "Más consejos de viaje"}</h3>
                  <ul className="list-disc pl-6 space-y-1">
                    {reading.map(p => <li key={p._id}>
                      <Link className="underline underline-offset-4 hover:text-sand-700" to={postPath(p, lang)}>
                        {stripEmoji(lang === "en" ? p.seoTitle_en || p.title_en : p.seoTitle || p.title)}
                      </Link>
                    </li>)}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap gap-6 underline">
                <Link to={lang === "en" ? "/en/trip-planner" : "/planificador-de-viaje"}>
                  {lang === "en" ? "Calculate your budget" : "Calcula tu presupuesto"}
                </Link>
                <Link to={lang === "en" ? "/packages" : "/paquetes"}>
                  {lang === "en" ? "Explore our trips" : "Ver nuestros viajes"}
                </Link>
                <Link to={lang === "en" ? "/contact" : "/contacto"}>
                  {lang === "en"
                    ? "Request a proposal"
                    : "Solicitar una propuesta"}
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </article>
    </>
  );
}
