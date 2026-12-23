import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

/**
 * Componente para manejar meta tags dinámicos usando react-helmet-async
 * Compatible con React 19 y multilenguaje (SEO internacional)
 */
const DEFAULT_OG_IMAGE = "https://www.saltysoultrips.com/resto/og-saltysoultrips.jpg";

export default function SEOHead({
  title,
  description,
  canonicalUrl,
  ogImage,
  ogImageWidth,
  ogImageHeight,
  ogType = "website",
  schemaData = null,
  esUrl,
  enUrl,
  noIndex = false,
}) {
  // Pages without their own photo share the 1200x630 brand image.
  if (!ogImage) {
    ogImage = DEFAULT_OG_IMAGE;
    ogImageWidth = 1200;
    ogImageHeight = 630;
  }
  const { i18n } = useTranslation();
  const lang = i18n.language || "es";
  const locale = lang === "en" ? "en_US" : "es_ES";

  return (
    <Helmet>
      {/* HTML Language Attribute */}
      <html lang={lang} />

      {/* Title */}
      <title>{title}</title>

      {/* Robots — noindex for 404 and other non-indexable pages */}
      {noIndex ? (
        <meta name="robots" content="noindex, follow" />
      ) : (
        <meta
          name="robots"
          content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        />
      )}

      {/* Standard Meta Tags */}
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Hreflang Tags for International SEO */}
      {!noIndex && esUrl && <link rel="alternate" hreflang="es" href={esUrl} />}
      {!noIndex && enUrl && <link rel="alternate" hreflang="en" href={enUrl} />}
      {/* x-default is recommended by Google to point to the default language */}
      {!noIndex && enUrl && (
        <link
          rel="alternate"
          hreflang="x-default"
          href={esUrl || canonicalUrl}
        />
      )}

      {/* Open Graph / Facebook */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      {ogImageWidth && (
        <meta property="og:image:width" content={ogImageWidth} />
      )}
      {ogImageHeight && (
        <meta property="og:image:height" content={ogImageHeight} />
      )}
      <meta property="og:image:alt" content={title} />
      <meta property="og:type" content={ogType} />
      <meta property="og:locale" content={locale} />
      {lang === "es" && <meta property="og:locale:alternate" content="en_US" />}
      {lang === "en" && <meta property="og:locale:alternate" content="es_ES" />}

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@saltysoultrips" />
      <meta name="twitter:creator" content="@saltysoultrips" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Structured Data (JSON-LD) */}
      {schemaData && (
        <script type="application/ld+json">{JSON.stringify(schemaData).replace(/</g, "\\u003c")}</script>
      )}
    </Helmet>
  );
}
