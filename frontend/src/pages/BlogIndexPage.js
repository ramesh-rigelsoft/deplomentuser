import React, { useState } from "react";
import { Link } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SeoHead from "../components/SeoHead";
import {
  BLOG_POSTS,
  SITE_META,
  STATIC_SEO_PAGES,
  getBreadcrumbSchema,
} from "../seo/seoHelpers";

export default function BlogIndexPage() {
  const seo = STATIC_SEO_PAGES["/blog"];
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = ["All", ...Array.from(new Set(BLOG_POSTS.map((p) => p.category)))];
  const visiblePosts =
    activeCategory === "All"
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === activeCategory);

  return (
    <PublicLayout>
      {({ openDemoModal }) => (
        <>
          <SeoHead
            title={seo.title}
            description={seo.description}
            canonicalPath="/blog"
            ogImage={SITE_META.defaultOgImage}
            schemas={[
              getBreadcrumbSchema([
                { name: "Home", path: "/" },
                { name: "Blog", path: "/blog" },
              ]),
            ]}
          />

          <section className="qn-seo-hero">
            <div className="container">
              <nav aria-label="Breadcrumb" className="qn-seo-breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>Blog</span>
              </nav>

              <div className="row align-items-center g-4">
                <div className="col-lg-9">
                  <div className="qn-seo-badge">MOBILE RETAIL PLAYBOOKS &amp; GUIDES</div>
                  <h1 className="qn-seo-h1">
                    Mobile Shop Software, IMEI, GST &amp; Repair Operations Blog
                  </h1>
                  <p className="qn-seo-lead mb-3">
                    Practical guides for mobile showroom owners, used phone dealers, and repair
                    service centers looking to tighten inventory accuracy and speed up billing.
                  </p>
                  <div className="d-flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`btn btn-sm fw-bold rounded-pill px-3 py-2 ${
                          activeCategory === cat ? "btn-primary" : "btn-outline-secondary bg-white"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section">
            <div className="container">
              <div className="row g-4">
                {visiblePosts.map((post) => (
                  <div key={post.slug} className="col-md-6 col-lg-4">
                    <article className="qn-seo-card d-flex flex-column justify-content-between p-0 overflow-hidden">
                      <div>
                        <Link to={`/blog/${post.slug}`} className="d-block">
                          <img
                            src={post.image}
                            alt={post.imageAlt}
                            width="1200"
                            height="675"
                            loading="lazy"
                            decoding="async"
                            style={{ width: "100%", height: "auto", aspectRatio: "16/9", objectFit: "cover" }}
                          />
                        </Link>
                        <div className="p-4 pb-2">
                          <div className="d-flex align-items-center justify-content-between small text-secondary fw-semibold mb-2">
                            <span className="text-primary">{post.category}</span>
                            <span>{post.readTime}</span>
                          </div>
                          <h2 className="fs-5 fw-bold text-dark mb-2">
                            <Link to={`/blog/${post.slug}`} className="text-dark">
                              {post.title}
                            </Link>
                          </h2>
                          <p className="mb-0">{post.excerpt}</p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-3 d-flex align-items-center justify-content-between">
                        <span className="small text-secondary">{post.publishedAt}</span>
                        <Link
                          to={`/blog/${post.slug}`}
                          className="fw-bold text-primary small"
                        >
                          Read Guide →
                        </Link>
                      </div>
                    </article>
                  </div>
                ))}
              </div>

              <div className="qn-seo-cta-band mt-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                <div>
                  <h2>See these workflows live inside QunicApp</h2>
                  <p>
                    Explore IMEI tracking, barcode label printing, GST invoices, and repair job cards
                    with a guided store demo.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-light fw-bold px-4 py-3 flex-shrink-0"
                  onClick={openDemoModal}
                >
                  Book Free Demo →
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
