import React from "react";
import { Link } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SeoHead from "../components/SeoHead";
import {
  SITE_META,
  SOLUTION_PAGES,
  STATIC_SEO_PAGES,
  getBreadcrumbSchema,
  getOrganizationSchema,
} from "../seo/seoHelpers";

export default function AboutPage() {
  const seo = STATIC_SEO_PAGES["/about"];

  return (
    <PublicLayout>
      {({ openDemoModal }) => (
        <>
          <SeoHead
            title={seo.title}
            description={seo.description}
            canonicalPath="/about"
            ogImage={SITE_META.defaultOgImage}
            schemas={[
              getOrganizationSchema(),
              getBreadcrumbSchema([
                { name: "Home", path: "/" },
                { name: "About Us", path: "/about" },
              ]),
            ]}
          />

          <section className="qn-seo-hero">
            <div className="container">
              <nav aria-label="Breadcrumb" className="qn-seo-breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>About QunicApp</span>
              </nav>

              <div className="row align-items-center g-4 g-lg-5">
                <div className="col-lg-7">
                  <div className="qn-seo-badge">ABOUT QUNICAPP</div>
                  <h1 className="qn-seo-h1">
                    Purpose-Built Mobile Shop &amp; Retail Operations Software
                  </h1>
                  <p className="qn-seo-lead">
                    QunicApp brings IMEI-level inventory control, GST billing, mobile repair job
                    cards, barcode label printing, and POS hardware together in one reliable cloud
                    workspace designed for Indian electronics retailers.
                  </p>
                  <div className="qn-seo-hero-actions">
                    <button type="button" className="qn-seo-btn-demo" onClick={openDemoModal}>
                      Book Free Product Tour
                    </button>
                    <Link to="/contact" className="qn-seo-btn-secondary">
                      Contact Our Team
                    </Link>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div className="qn-seo-screenshot-frame">
                    <img
                      src="/images/mobile-shop-software-og.webp"
                      alt="QunicApp mobile shop software overview interface"
                      width="1200"
                      height="630"
                      loading="lazy"
                      decoding="async"
                      className="qn-seo-screenshot-img"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>Why We Built QunicApp for Mobile &amp; Electronics Stores</h2>
                <p>
                  Generic billing apps break down when a single phone carries two IMEI numbers,
                  trade-in history, spare parts usage, and GST warranty records. QunicApp was built
                  from day one around how real mobile stores operate every day.
                </p>
              </div>

              <div className="row g-4">
                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-sitemap" aria-hidden="true" />
                    </div>
                    <h3>Unified Multi-Branch Database</h3>
                    <p>
                      Control showroom counters, service desks, and central godowns in one synchronized
                      cloud database with role-based permissions.
                    </p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-print" aria-hidden="true" />
                    </div>
                    <h3>Software + Tested Hardware</h3>
                    <p>
                      Unlike pure SaaS tools, QunicApp supplies pre-configured thermal receipt printers,
                      barcode printers, and scanners ready for instant counter setup.
                    </p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-headphones" aria-hidden="true" />
                    </div>
                    <h3>Direct Onboarding &amp; Support</h3>
                    <p>
                      Our support team helps import your SKU catalog, configure GST slabs, and train
                      cashiers and technicians so go-live is effortless.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section alt">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>Explore Core QunicApp Solutions</h2>
                <p>Deep-dive into every specialized workflow included inside QunicApp.</p>
              </div>
              <div className="row g-3">
                {SOLUTION_PAGES.map((mod) => (
                  <div key={mod.slug} className="col-md-6 col-lg-3">
                    <Link to={mod.slug} className="qn-seo-related-card">
                      <div>
                        <strong>{mod.shortName}</strong>
                        <span>{mod.badge}</span>
                      </div>
                      <span className="qn-seo-related-cta">Learn More →</span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
