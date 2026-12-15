import React, { useState } from "react";
import { Link } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SeoHead from "../components/SeoHead";
import {
  BLOG_POSTS,
  findSolutionBySlug,
  getAbsoluteUrl,
  getBreadcrumbSchema,
  getFaqSchema,
  getSoftwareApplicationSchema,
} from "../seo/seoHelpers";

/**
 * Modular SEO landing page following QunicApp's structured content layout:
 * H1 -> Intro -> Main Features -> How It Works -> Benefits -> Use Cases ->
 * WebP Screenshot -> FAQ -> Related Features -> CTA.
 */
export default function SolutionLandingPage({ slug }) {
  const page = findSolutionBySlug(slug);
  const [openFaq, setOpenFaq] = useState(0);

  if (!page) {
    return null;
  }

  const shotSrc = (page.screenshot && page.screenshot.src) || "/images/mobile-shop-software-og.webp";
  const shotAlt = (page.screenshot && page.screenshot.alt) || page.h1;
  const shotCaption = (page.screenshot && page.screenshot.caption) || shotAlt;

  const relatedModules = (page.relatedPaths || []).map((rel) => {
    const found = findSolutionBySlug(rel.path);
    return {
      path: rel.path,
      label: (found && found.shortName) || rel.label,
      summary: (found && found.description) || "Integrated mobile shop workflow inside QunicApp.",
    };
  });

  const relatedArticles = BLOG_POSTS.filter((post) =>
    (post.links || []).some((lnk) => lnk.path === page.slug)
  ).slice(0, 3);

  const schemas = [
    getSoftwareApplicationSchema(
      page.title,
      page.description,
      getAbsoluteUrl(page.slug),
      getAbsoluteUrl(shotSrc)
    ),
    getBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: page.shortName, path: page.slug },
    ]),
    getFaqSchema(page.faqs),
  ].filter(Boolean);

  return (
    <PublicLayout>
      {({ openDemoModal }) => (
        <>
          <SeoHead
            title={page.title}
            description={page.description}
            canonicalPath={page.slug}
            ogImage={shotSrc}
            schemas={schemas}
          />

          {/* 1. H1 + Introduction */}
          <section className="qn-seo-hero">
            <div className="container">
              <nav aria-label="Breadcrumb" className="qn-seo-breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>{page.shortName}</span>
              </nav>

              <div className="row align-items-center g-4 g-lg-5">
                <div className="col-lg-7">
                  <div className="qn-seo-badge">
                    <i className="fa fa-check-circle" aria-hidden="true" />
                    <span>{page.badge}</span>
                  </div>

                  <h1 className="qn-seo-h1">{page.h1}</h1>

                  <p className="qn-seo-lead">{page.intro}</p>

                  <div className="qn-seo-hero-actions">
                    <button
                      type="button"
                      className="qn-seo-btn-demo"
                      onClick={openDemoModal}
                    >
                      <i className="fa fa-calendar-check-o" aria-hidden="true" />
                      <span>Book Free Live Demo</span>
                    </button>
                    <Link to="/book-order" className="qn-seo-btn-secondary">
                      <i className="fa fa-shopping-bag" aria-hidden="true" />
                      <span>Order POS Hardware</span>
                    </Link>
                    <Link to="/login" className="qn-seo-btn-secondary">
                      <span>Launch Dashboard</span>
                      <i className="fa fa-arrow-right" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div className="qn-seo-card shadow-sm">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-mobile" aria-hidden="true" />
                    </div>
                    <h3>Built for Mobile Retailers &amp; Service Centers</h3>
                    <p className="mb-3">{page.description}</p>
                    <div className="border-top pt-3 d-flex flex-wrap gap-3 small fw-semibold text-secondary">
                      <span><i className="fa fa-cloud text-primary me-1" /> Cloud Synced</span>
                      <span><i className="fa fa-check text-success me-1" /> GST Ready</span>
                      <span><i className="fa fa-barcode text-dark me-1" /> Thermal &amp; Barcode</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Main Features */}
          <section className="qn-seo-section">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>Main Features of {page.shortName}</h2>
                <p>
                  Every capability is built around mobile shop counters—eliminating manual register
                  work while keeping multi-branch stock and billing synchronized.
                </p>
              </div>
              <div className="row g-4">
                {(page.features || []).map((feat, idx) => (
                  <div key={feat.title} className="col-md-6 col-lg-3">
                    <div className="qn-seo-card">
                      <div className="qn-seo-card-icon">
                        <i
                          className={`fa ${
                            ["fa-barcode", "fa-mobile", "fa-check-square-o", "fa-line-chart"][
                              idx % 4
                            ]
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <h3>{feat.title}</h3>
                      <p>{feat.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. How It Works */}
          <section className="qn-seo-section alt">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>How QunicApp {page.shortName} Works</h2>
                <p>
                  Go live on desktop, laptop, or showroom counter in three simple operational steps.
                </p>
              </div>
              <div className="row g-4">
                {(page.howItWorks || []).map((stepText, idx) => (
                  <div key={idx} className="col-md-4">
                    <div className="qn-seo-card">
                      <span className="qn-seo-step-num">STEP 0{idx + 1}</span>
                      <p className="fw-semibold text-dark">{stepText}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Benefits & Use Cases */}
          <section className="qn-seo-section">
            <div className="container">
              <div className="row g-4 g-lg-5 align-items-start">
                <div className="col-lg-6">
                  <div className="qn-seo-section-head mb-4">
                    <h2>Key Business Benefits</h2>
                    <p>Measurable daily impact for owners, cashiers, and technicians.</p>
                  </div>
                  <ul className="qn-seo-check-list">
                    {(page.benefits || []).map((benefit) => (
                      <li key={benefit}>
                        <i className="fa fa-check-circle" aria-hidden="true" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-lg-6">
                  <div className="qn-seo-section-head mb-4">
                    <h2>Who Uses QunicApp {page.shortName}?</h2>
                    <p>Designed for single shops, multi-branch showrooms, and hybrid service stores.</p>
                  </div>
                  <ul className="qn-seo-check-list">
                    {(page.useCases || []).map((uc) => (
                      <li key={uc}>
                        <i className="fa fa-building-o text-primary" aria-hidden="true" />
                        <span>{uc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* 5. WebP Software Screenshot */}
          <section id="screenshots" className="qn-seo-section alt">
            <div className="container">
              <div className="qn-seo-section-head mx-auto text-center">
                <h2>Inside QunicApp: Interface Preview</h2>
                <p>{shotCaption}</p>
              </div>

              <div className="row justify-content-center">
                <div className="col-lg-10">
                  <div className="qn-seo-screenshot-frame">
                    <img
                      src={shotSrc}
                      alt={shotAlt}
                      width="1200"
                      height="675"
                      loading="lazy"
                      decoding="async"
                      className="qn-seo-screenshot-img"
                    />
                    <div className="qn-seo-screenshot-caption">{shotCaption}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. Visible FAQ Section */}
          <section className="qn-seo-section">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>Frequently Asked Questions</h2>
                <p>Common questions from mobile store owners and service centers adopting QunicApp.</p>
              </div>

              <div className="d-grid gap-3">
                {(page.faqs || []).map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="qn-seo-faq-item">
                      <button
                        type="button"
                        className="qn-seo-faq-btn"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      >
                        <span>{faq.q}</span>
                        <i
                          className={`fa ${isOpen ? "fa-minus" : "fa-plus"} text-primary`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && <div className="qn-seo-faq-body">{faq.a}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 7. Contextual Related Features + Guides */}
          <section className="qn-seo-section alt">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>Explore Connected QunicApp Modules</h2>
                <p>
                  Pair {page.shortName} with other modules across the unified QunicApp platform for
                  end-to-end mobile retail control.
                </p>
              </div>

              <div className="row g-3 mb-4">
                {relatedModules.map((mod) => (
                  <div key={mod.path} className="col-md-6 col-lg-3">
                    <Link to={mod.path} className="qn-seo-related-card">
                      <div>
                        <strong>{mod.label}</strong>
                        <span>{mod.summary}</span>
                      </div>
                      <span className="qn-seo-related-cta">
                        Explore {mod.label} →
                      </span>
                    </Link>
                  </div>
                ))}
              </div>

              {relatedArticles.length > 0 && (
                <div className="pt-3 border-top">
                  <h3 className="fs-5 fw-bold mb-3">Helpful Guides &amp; Playbooks</h3>
                  <div className="row g-3">
                    {relatedArticles.map((post) => (
                      <div key={post.slug} className="col-md-4">
                        <Link to={`/blog/${post.slug}`} className="qn-seo-related-card">
                          <div>
                            <strong>{post.title}</strong>
                            <span>{post.excerpt}</span>
                          </div>
                          <span className="qn-seo-related-cta">Read Guide →</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 8. CTA Banner */}
          <section className="qn-seo-section">
            <div className="container">
              <div className="qn-seo-cta-band d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
                <div>
                  <h2>Ready to run your mobile store on QunicApp?</h2>
                  <p>
                    Schedule a personalized walkthrough of {page.shortName} or order pre-tested
                    barcode &amp; thermal billing hardware directly for your counters.
                  </p>
                </div>
                <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-light fw-bold px-4 py-3"
                    onClick={openDemoModal}
                  >
                    Book Free Demo
                  </button>
                  <Link
                    to="/book-order"
                    className="btn btn-outline-light fw-bold px-4 py-3"
                  >
                    Order POS Hardware
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
