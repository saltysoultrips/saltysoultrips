import React from "react";
import { Link } from "react-router-dom";
import SEOHead from "../../components/SEOHead";
import { client, urlFor } from "../../lib/sanity";
import { postPath, hasEnglishPost } from "../../lib/routes";
import Calendar from "lucide-react/dist/esm/icons/calendar";
import ArrowRight from "lucide-react/dist/esm/icons/arrow-right";
import { useTranslation } from "react-i18next";

export default function BlogList() {
  const { i18n, t } = useTranslation();
  const lang = i18n.language; // 'es' or 'en'

  const [blogPosts, setBlogPosts] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchPosts = async () => {
      try {
        const query = `*[_type == "post"] | order(date desc){_id,slug,slug_en,title,title_en,coverImage,date,excerpt,excerpt_en,"content_en":content_en[0...1]}`;
        const data = await client.fetch(query);
        setBlogPosts(data);
      } catch (error) {
        console.error("Error fetching blog posts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  // Helper: pick the right language field with ES fallback
  const pick = (post, field) =>
    post[`${field}_en`] && lang === "en" ? post[`${field}_en`] : post[field];

  if (loading) {
    return (
      <div className="pt-24 pb-16 bg-sand-100 min-h-screen flex items-center justify-center">
        <div className="text-brand-dark/50">
          {lang === "en" ? "Loading blog..." : "Cargando blog..."}
        </div>
      </div>
    );
  }

  const visiblePosts =
    lang === "en" ? blogPosts.filter(hasEnglishPost) : blogPosts;
  return (
    <>
      <SEOHead
        title={
          lang === "en"
            ? "Travel Blog | Tips & Guides | SaltySoulTrips"
            : "Blog de Viajes | Consejos y Guías | SaltySoulTrips"
        }
        description={
          lang === "en"
            ? "Discover our best travel tips, destination guides and tricks to travel the world authentically and your way."
            : "Descubre nuestros mejores consejos, guías de destinos y trucos para viajar por el mundo de forma auténtica y a tu medida."
        }
        canonicalUrl={`https://www.saltysoultrips.com${lang === "en" ? "/en/blog" : "/blog"}`}
        esUrl="https://www.saltysoultrips.com/blog"
        enUrl="https://www.saltysoultrips.com/en/blog"
      />

      <div className="pt-24 pb-16 bg-sand-100 min-h-screen">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h1 className="text-4xl md:text-5xl text-brand-dark mb-6 font-serif">
              {lang === "en" ? (
                <>
                  Travel Blog: <br className="hidden md:block" /> Inspiration &
                  Guides
                </>
              ) : (
                <>
                  Blog de Viajes: <br className="hidden md:block" /> Inspiración
                  y Guías
                </>
              )}
            </h1>
            <p className="text-xl text-brand-dark/70">
              {lang === "en"
                ? "Inspiration, stories and secrets for your next great adventure."
                : "Inspiración, historias y secretos para tu próxima gran aventura."}
            </p>
          </div>

          <aside className="mb-10 rounded-2xl bg-white border border-sand-200 p-6">
            <h2 className="font-serif text-2xl mb-4">{lang === "en" ? "Start planning" : "Empieza a preparar tu viaje"}</h2>
            <div className="flex flex-wrap gap-5 underline underline-offset-4">
              <Link to={lang === "en" ? "/en/trip-planner" : "/planificador-de-viaje"}>{lang === "en" ? "Budget calculator" : "Calculadora de presupuesto"}</Link>
              <Link to={lang === "en" ? "/en/about-angela" : "/sobre-angela"}>{lang === "en" ? "Meet Ángela" : "Conoce a Ángela"}</Link>
              {visiblePosts.filter(p => p.slug.current.startsWith("12-meses-")).slice(0,1).map(p =>
                <Link key={p._id} to={postPath(p,lang)}>{lang === "en" ? "Where to go by month" : "Dónde viajar mes a mes"}</Link>)}
            </div>
          </aside>

          {visiblePosts.length === 0 ? (
            <div className="text-center py-20 text-brand-dark/60">
              {lang === "en"
                ? "No articles published yet."
                : "No hay artículos publicados todavía."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {visiblePosts.map((post) => (
                <article
                  key={post._id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full group"
                >
                  <Link
                    to={postPath(post, lang)}
                    className="block relative overflow-hidden h-48"
                  >
                    <img
                      src={
                        post.coverImage
                          ? urlFor(post.coverImage)
                              .width(800)
                              .auto("format")
                              .url()
                          : ""
                      }
                      alt={pick(post, "title")}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <div className="p-6 flex flex-col flex-grow">
                    <div className="flex items-center gap-4 text-xs text-brand-dark/60 mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <time dateTime={post.date}>
                          {post.date
                            ? new Date(`${String(post.date).slice(0, 10)}T12:00:00Z`).toLocaleDateString(
                                lang === "en" ? "en-GB" : "es-ES",
                                { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
                              )
                            : ""}
                        </time>
                      </span>
                    </div>

                    <Link to={postPath(post, lang)} className="block mb-3">
                      <h2 className="text-xl text-brand-dark leading-tight group-hover:text-sand-700 transition-colors font-serif">
                        {pick(post, "title")}
                      </h2>
                    </Link>

                    {/* Show excerpt if available */}
                    {pick(post, "excerpt") && (
                      <p className="text-sm text-brand-dark/70 mb-4 line-clamp-2 flex-grow">
                        {pick(post, "excerpt")}
                      </p>
                    )}

                    <Link
                      to={postPath(post, lang)}
                      className="inline-flex items-center text-sand-700 font-medium text-sm hover:text-sand-700 transition-colors mt-auto"
                    >
                      {lang === "en" ? "Read article" : "Leer artículo"}{" "}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
