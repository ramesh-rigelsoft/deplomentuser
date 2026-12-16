const http = require("http");
const fs = require("fs");
const path = require("path");
const seoRegistry = require("./src/seo/seoRegistry.json");

const PORT = Number(process.env.PORT || 4000);
const MAIN_BACKEND_HOST = process.env.MAIN_BACKEND_HOST || "127.0.0.1";
const MAIN_BACKEND_PORT = Number(process.env.MAIN_BACKEND_PORT || 8089);
const BRANCH_BACKEND_PORT = Number(process.env.BRANCH_BACKEND_PORT || 8078);
const BUILD_DIR = path.resolve(__dirname, "build");
const PUBLIC_DIR = path.resolve(__dirname, "public");

const BRANCH_API_PREFIXES = [
  "/api/items/",
  "/api/sales/",
  "/api/dashboard/",
  "/api/inventory/",
  "/api/expense/",
  "/api/garbage/",
  "/api/repaire/",
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

function escapeHtmlAttr(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeRoutePath(rawUrl) {
  const rawPath = (rawUrl || "/").split("?")[0];
  let pathOnly = rawPath;
  try {
    pathOnly = decodeURIComponent(rawPath);
  } catch (e) {
    pathOnly = rawPath;
  }
  if (pathOnly.length > 1 && pathOnly.endsWith("/")) {
    return pathOnly.slice(0, -1);
  }
  return pathOnly || "/";
}

function absUrl(p) {
  if (p && (p.startsWith("http://") || p.startsWith("https://"))) {
    return p;
  }
  const base = (seoRegistry.site.baseUrl || "https://qunicapp.com").replace(/\/+$/, "");
  if (!p || p === "/") return `${base}/`;
  return `${base}${p.startsWith("/") ? p : `/${p}`}`;
}

function buildBreadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  };
}

function resolveRouteSeo(routePath) {
  const site = seoRegistry.site;
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    alternateName: site.alternateNames || ["Qunic App", "Qunic"],
    url: absUrl("/"),
    logo: absUrl("/qunic.ico"),
    email: site.email,
    telephone: site.phone,
    sameAs: site.socials || [],
  };

  if (seoRegistry.staticPages[routePath]) {
    const page = seoRegistry.staticPages[routePath];
    const schemas = [orgSchema];
    if (routePath === "/") {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: site.name,
        alternateName: site.alternateNames || ["Qunic App", "Qunic"],
        url: absUrl("/"),
      });
      schemas.push({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "QunicApp Mobile Shop Software",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Windows, Android, iOS, Web",
        url: absUrl("/"),
        description: page.description,
        screenshot: absUrl(page.ogImage || site.defaultOgImage),
        publisher: {
          "@type": "Organization",
          name: site.name,
          url: absUrl("/"),
        },
      });
    } else {
      schemas.push(
        buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: page.title.split("|")[0].trim(), path: routePath },
        ])
      );
    }

    return {
      title: page.title,
      description: page.description,
      canonicalUrl: absUrl(routePath),
      ogType: page.ogType || "website",
      ogImage: absUrl(page.ogImage || site.defaultOgImage),
      robots: "index, follow, max-image-preview:large",
      schemas,
    };
  }

  const solution = (seoRegistry.solutionPages || []).find(
    (s) => s.slug === routePath
  );
  if (solution) {
    const shotSrc = solution.screenshot && solution.screenshot.src;
    const schemas = [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: `QunicApp - ${solution.shortName}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Windows, Android, iOS, Web",
        url: absUrl(solution.slug),
        description: solution.description,
        screenshot: absUrl(shotSrc || site.defaultOgImage),
        publisher: {
          "@type": "Organization",
          name: site.name,
          url: absUrl("/"),
        },
      },
      buildBreadcrumbSchema([
        { name: "Home", path: "/" },
        { name: solution.shortName, path: solution.slug },
      ]),
    ];
    if (Array.isArray(solution.faqs) && solution.faqs.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: solution.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      });
    }

    return {
      title: solution.title,
      description: solution.description,
      canonicalUrl: absUrl(solution.slug),
      ogType: "website",
      ogImage: absUrl(shotSrc || site.defaultOgImage),
      robots: "index, follow, max-image-preview:large",
      schemas,
    };
  }

  if (routePath.startsWith("/blog/")) {
    const blogSlug = routePath.slice("/blog/".length);
    const post = (seoRegistry.blogPosts || []).find((p) => p.slug === blogSlug);
    if (post) {
      return {
        title: post.title,
        description: post.description,
        canonicalUrl: absUrl(`/blog/${post.slug}`),
        ogType: "article",
        ogImage: absUrl(post.image || site.defaultOgImage),
        robots: "index, follow, max-image-preview:large",
        schemas: [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.h1 || post.title,
            description: post.description,
            image: absUrl(post.image),
            datePublished: post.publishedAt,
            dateModified: post.publishedAt,
            author: { "@type": "Organization", name: site.name, url: absUrl("/") },
            publisher: {
              "@type": "Organization",
              name: site.name,
              logo: { "@type": "ImageObject", url: absUrl("/qunic.ico") },
            },
            mainEntityOfPage: { "@type": "WebPage", "@id": absUrl(`/blog/${post.slug}`) },
          },
          buildBreadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.h1 || post.title, path: `/blog/${post.slug}` },
          ]),
        ],
      };
    }
  }

  // Private dashboards, auth routes, or unknown non-SEO URLs
  return {
    title: "QunicApp Workspace",
    description: "QunicApp cloud mobile shop management and billing workspace.",
    canonicalUrl: null,
    ogType: "website",
    ogImage: absUrl(site.defaultOgImage),
    robots: "noindex, nofollow",
    schemas: [],
  };
}

function renderSeoHtml(templateHtml, routePath) {
  const seo = resolveRouteSeo(routePath);
  let html = templateHtml.replace(/%PUBLIC_URL%/g, "");

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(seo.title)}</title>`);
  html = html.replace(
    /<meta\s+name=["']description["'][\s\S]*?>/i,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`
  );
  html = html.replace(
    /<meta\s+name=["']robots["'][\s\S]*?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`
  );

  const headAdditions = [];
  if (seo.canonicalUrl) {
    headAdditions.push(`<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`);
  }
  headAdditions.push(`<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`);
  headAdditions.push(`<meta property="og:site_name" content="${escapeHtmlAttr(seoRegistry.site.name)}" />`);
  headAdditions.push(`<meta property="og:locale" content="en_IN" />`);
  headAdditions.push(`<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`);
  headAdditions.push(`<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`);
  if (seo.canonicalUrl) {
    headAdditions.push(`<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`);
  }
  headAdditions.push(`<meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />`);
  headAdditions.push(`<meta name="twitter:card" content="summary_large_image" />`);
  headAdditions.push(`<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`);
  headAdditions.push(`<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`);
  headAdditions.push(`<meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />`);

  for (const schema of seo.schemas) {
    const safeJson = JSON.stringify(schema).replace(/<\//g, "<\\/");
    headAdditions.push(
      `<script type="application/ld+json" data-qunic-seo="true">${safeJson}</script>`
    );
  }

  return html.replace("</head>", `${headAdditions.join("\n")}\n</head>`);
}

function proxyApiRequest(req, res) {
  const urlPath = req.url || "/";
  const isBranchApi = BRANCH_API_PREFIXES.some((prefix) => urlPath.startsWith(prefix));
  const targetPort = isBranchApi ? BRANCH_BACKEND_PORT : MAIN_BACKEND_PORT;

  const headers = { ...req.headers };
  delete headers.origin;
  headers["x-forwarded-host"] = req.headers.host || "";
  headers["x-forwarded-proto"] = "http";
  headers.host = `${MAIN_BACKEND_HOST}:${targetPort}`;

  const proxyReq = http.request(
    {
      hostname: MAIN_BACKEND_HOST,
      port: targetPort,
      path: urlPath,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on("error", (err) => {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error: "Backend service unavailable",
        targetPort,
        details: err.message,
      })
    );
  });

  req.pipe(proxyReq, { end: true });
}

function serveStaticOrSpa(req, res) {
  if (!fs.existsSync(BUILD_DIR)) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Production build folder not found. Run 'npm run build' first.");
    return;
  }

  const cleanUrl = normalizeRoutePath(req.url);
  const relativePath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  let targetFile = path.resolve(BUILD_DIR, relativePath);

  if (!targetFile.startsWith(BUILD_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    const publicFallback = path.resolve(PUBLIC_DIR, relativePath);
    if (
      relativePath &&
      relativePath !== "index.html" &&
      publicFallback.startsWith(PUBLIC_DIR) &&
      fs.existsSync(publicFallback) &&
      !fs.statSync(publicFallback).isDirectory()
    ) {
      targetFile = publicFallback;
    } else {
      targetFile = path.join(BUILD_DIR, "index.html");
    }
  }

  if (targetFile.endsWith("index.html")) {
    const templateHtml = fs.readFileSync(targetFile, "utf8");
    const renderedHtml = renderSeoHtml(templateHtml, cleanUrl);
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    });
    res.end(renderedHtml);
    return;
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const cacheControl =
    ext === ".xml" || ext === ".txt"
      ? "no-cache, no-store, must-revalidate"
      : "public, max-age=31536000, immutable";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
  });
  fs.createReadStream(targetFile).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = req.url || "/";
  if (urlPath === "/api" || urlPath.startsWith("/api/")) {
    proxyApiRequest(req, res);
  } else {
    serveStaticOrSpa(req, res);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`QunicApp production server running at http://localhost:${PORT}`);
  console.log(`Static directory: ${BUILD_DIR}`);
  console.log(`API proxy -> http://${MAIN_BACKEND_HOST}:${MAIN_BACKEND_PORT} (branch -> :${BRANCH_BACKEND_PORT})`);
});
