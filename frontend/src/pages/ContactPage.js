import React from "react";
import { Link } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SeoHead from "../components/SeoHead";
import {
  SITE_META,
  STATIC_SEO_PAGES,
  getBreadcrumbSchema,
  getOrganizationSchema,
} from "../seo/seoHelpers";

export default function ContactPage() {
  const seo = STATIC_SEO_PAGES["/contact"];

  return (
    <PublicLayout>
      {({ openDemoModal }) => (
        <>
          <SeoHead
            title={seo.title}
            description={seo.description}
            canonicalPath="/contact"
            ogImage={SITE_META.defaultOgImage}
            schemas={[
              getOrganizationSchema(),
              getBreadcrumbSchema([
                { name: "Home", path: "/" },
                { name: "Contact Us", path: "/contact" },
              ]),
            ]}
          />

          <section className="qn-seo-hero">
            <div className="container">
              <nav aria-label="Breadcrumb" className="qn-seo-breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <span>Contact Us</span>
              </nav>

              <div className="row align-items-center g-4">
                <div className="col-lg-8">
                  <div className="qn-seo-badge">SALES, DEMO &amp; TECHNICAL SUPPORT</div>
                  <h1 className="qn-seo-h1">
                    Talk to the QunicApp Onboarding &amp; Support Team
                  </h1>
                  <p className="qn-seo-lead">
                    Need help choosing the right mobile shop software plan, setting up IMEI tracking,
                    or ordering thermal and barcode hardware? Reach us directly by phone, email, or
                    online demo request.
                  </p>
                  <div className="qn-seo-hero-actions mb-0">
                    <button type="button" className="qn-seo-btn-demo" onClick={openDemoModal}>
                      <i className="fa fa-calendar-check-o" aria-hidden="true" />
                      <span>Schedule Free Live Demo</span>
                    </button>
                    <Link to="/book-order" className="qn-seo-btn-secondary">
                      <i className="fa fa-shopping-cart" aria-hidden="true" />
                      <span>Book Hardware Order</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section">
            <div className="container">
              <div className="row g-4">
                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-phone" aria-hidden="true" />
                    </div>
                    <h3>Phone &amp; WhatsApp Desk</h3>
                    <p className="mb-2">
                      Speak directly with our product specialists for store demos, subscription
                      queries, and printer setup help.
                    </p>
                    <a href="tel:+919872904782" className="fw-bold text-primary fs-5">
                      {SITE_META.phoneDisplay}
                    </a>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-envelope-o" aria-hidden="true" />
                    </div>
                    <h3>Email Support</h3>
                    <p className="mb-2">
                      Send GST onboarding details, feature inquiries, or hardware quotes to our
                      support team.
                    </p>
                    <a href={`mailto:${SITE_META.email}`} className="fw-bold text-primary fs-5">
                      {SITE_META.email}
                    </a>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="qn-seo-card">
                    <div className="qn-seo-card-icon">
                      <i className="fa fa-map-marker" aria-hidden="true" />
                    </div>
                    <h3>Head Office</h3>
                    <p className="mb-2">
                      Registered software and POS hardware operations supporting mobile shops across
                      India.
                    </p>
                    <strong className="text-dark">Business Park, Sector 19, India</strong>
                  </div>
                </div>
              </div>

              <div className="qn-seo-cta-band mt-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                <div>
                  <h2>Want a guided walkthrough of your mobile store workflow?</h2>
                  <p>
                    Our team demonstrates live IMEI billing, repair job cards, and barcode sticker
                    printing in 15 minutes.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-light fw-bold px-4 py-3 flex-shrink-0"
                  onClick={openDemoModal}
                >
                  Request Free Demo →
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
