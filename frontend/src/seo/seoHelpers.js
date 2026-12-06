import seoRegistry from "./seoRegistry.json";

export const SITE_META = seoRegistry.site;
export const SOLUTION_PAGES = seoRegistry.solutionPages;
export const BLOG_POSTS = seoRegistry.blogPosts;
export const STATIC_SEO_PAGES = seoRegistry.staticPages;

export function getAbsoluteUrl(path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_META.baseUrl}${clean === "/" ? "/" : clean}`;
}

export function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_META.name,
    alternateName: SITE_META.alternateNames || ["Qunic App", "Qunic"],
    url: SITE_META.baseUrl,
    logo: `${SITE_META.baseUrl}/qunic-logo.svg`,
    email: SITE_META.email,
    telephone: SITE_META.phone,
    sameAs: SITE_META.socials,
  };
}

export function getWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_META.name,
    alternateName: SITE_META.alternateNames || ["Qunic App", "Qunic"],
    url: SITE_META.baseUrl,
  };
}

export function getSoftwareApplicationSchema(pageTitle, description, pageUrl, screenshotUrl) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: pageTitle || "QunicApp Mobile Shop Software",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Windows, Android, iOS, Web",
    description,
    url: pageUrl,
    screenshot: screenshotUrl || SITE_META.defaultOgImage,
    publisher: {
      "@type": "Organization",
      name: SITE_META.name,
      url: SITE_META.baseUrl,
    },
  };
}

export function getBreadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: getAbsoluteUrl(item.path),
    })),
  };
}

export function getFaqSchema(faqs) {
  if (!Array.isArray(faqs) || faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}

export function getArticleSchema(post) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.h1 || post.title,
    description: post.description,
    image: getAbsoluteUrl(post.image),
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      "@type": "Organization",
      name: SITE_META.name,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_META.name,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_META.baseUrl}/qunic-logo.svg`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": getAbsoluteUrl(`/blog/${post.slug}`),
    },
  };
}

export function findSolutionBySlug(slug) {
  return SOLUTION_PAGES.find((p) => p.slug === slug);
}

export function findBlogBySlug(slug) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
