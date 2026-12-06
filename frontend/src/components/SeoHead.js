import { useEffect } from "react";
import { SITE_META, getAbsoluteUrl } from "../seo/seoHelpers";

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content || "");
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Synchronizes document head metadata, canonical URL, Open Graph, Twitter cards,
 * and Schema.org JSON-LD blocks on SPA route navigation.
 */
export default function SeoHead({
  title,
  description,
  canonicalPath = "/",
  ogType = "website",
  ogImage,
  noIndex = false,
  schemas = [],
}) {
  const schemaKey = JSON.stringify(schemas || []);

  useEffect(() => {
    const resolvedTitle = title || SITE_META.name;
    const resolvedDescription =
      description ||
      "QunicApp is complete mobile shop software for IMEI inventory, billing, repair job cards, and POS.";
    const canonicalUrl = getAbsoluteUrl(canonicalPath);
    const resolvedImage = ogImage
      ? ogImage.startsWith("http")
        ? ogImage
        : getAbsoluteUrl(ogImage)
      : getAbsoluteUrl(SITE_META.defaultOgImage);

    document.title = resolvedTitle;

    upsertMeta("name", "description", resolvedDescription);
    upsertMeta(
      "name",
      "robots",
      noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large"
    );
    upsertLink("canonical", canonicalUrl);

    // Open Graph metadata
    upsertMeta("property", "og:type", ogType);
    upsertMeta("property", "og:site_name", SITE_META.name);
    upsertMeta("property", "og:locale", "en_IN");
    upsertMeta("property", "og:title", resolvedTitle);
    upsertMeta("property", "og:description", resolvedDescription);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", resolvedImage);

    // Twitter / X card metadata
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", resolvedTitle);
    upsertMeta("name", "twitter:description", resolvedDescription);
    upsertMeta("name", "twitter:image", resolvedImage);

    // Clean stale SEO JSON-LD nodes injected by previous route
    document.head
      .querySelectorAll('script[data-qunic-seo="true"]')
      .forEach((node) => node.remove());

    const parsedSchemas = JSON.parse(schemaKey);
    if (Array.isArray(parsedSchemas)) {
      parsedSchemas
        .filter(Boolean)
        .forEach((schemaObj) => {
          const script = document.createElement("script");
          script.type = "application/ld+json";
          script.setAttribute("data-qunic-seo", "true");
          script.textContent = JSON.stringify(schemaObj);
          document.head.appendChild(script);
        });
    }
  }, [title, description, canonicalPath, ogType, ogImage, noIndex, schemaKey]);

  return null;
}
