import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import QunicLogo from "./QunicLogo";
import DemoBookingModal from "./DemoBookingModal";
import { SITE_META, SOLUTION_PAGES } from "../seo/seoHelpers";
import "../styles/publicSeo.css";

const SOCIAL_LINKS = [
  {
    key: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61597051536039",
    icon: "fa-facebook",
  },
  {
    key: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/qunicapp/",
    icon: "fa-instagram",
  },
  {
    key: "youtube",
    label: "YouTube",
    href: "https://youtube.com/@qunicapp?si=M9PNOpes9gc2gFKD",
    icon: "fa-youtube-play",
  },
];

/**
 * Shared public layout for SEO landing pages, About, Contact, and Blog.
 * Preserves the QunicApp visual identity with accessible responsive navigation and internal links.
 */
export default function PublicLayout({ children }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const openDemoModal = () => setDemoModalOpen(true);

  return (
    <div className="qn-seo-shell">
      <div className="qn-seo-utility">
        <div className="container qn-seo-utility-inner">
          <div className="d-flex align-items-center gap-3">
            <span className="qn-seo-pill">
              <span className="qn-seo-dot" />
              QUNICAPP MOBILE SHOP OS
            </span>
            <span className="d-none d-lg-inline text-secondary">
              IMEI Inventory • GST Billing • Repair Job Cards • POS
            </span>
          </div>
          <div className="qn-seo-utility-right">
            <a href="tel:+919872904782" className="qn-seo-utility-link">
              <i className="fa fa-phone" aria-hidden="true" />
              <span>{SITE_META.phoneDisplay}</span>
            </a>
            <a
              href={`mailto:${SITE_META.email}`}
              className="qn-seo-utility-link d-none d-md-inline-flex"
            >
              <i className="fa fa-envelope-o" aria-hidden="true" />
              <span>{SITE_META.email}</span>
            </a>
          </div>
        </div>
      </div>

      <header className="qn-seo-navbar-wrap">
        <div className="container qn-seo-navbar">
          <Link to="/" className="qn-seo-brand">
            <div className="qn-seo-brand-logo">
              <QunicLogo size="100%" />
            </div>
            <div>
              <div className="qn-seo-brand-title">
                Qunic<span>App</span>
              </div>
              <div className="qn-seo-brand-sub">Mobile Shop &amp; Retail OS</div>
            </div>
          </Link>

          <nav className="qn-seo-nav d-none d-lg-flex" aria-label="Main Navigation">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/mobile-inventory-software">Inventory</NavLink>
            <NavLink to="/mobile-shop-billing-software">Billing</NavLink>
            <NavLink to="/mobile-repair-software">Repair</NavLink>
            <NavLink to="/imei-inventory-management">IMEI</NavLink>
            <NavLink to="/blog">Blog</NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>

          <div className="qn-seo-nav-actions">
            <Link to="/book-order" className="qn-seo-btn-ghost d-none d-sm-inline-flex">
              <i className="fa fa-shopping-bag" aria-hidden="true" /> Store
            </Link>
            <button
              type="button"
              className="qn-seo-btn-primary d-none d-md-inline-flex"
              onClick={openDemoModal}
            >
              <span>Book Demo</span>
              <i className="fa fa-calendar-check-o" aria-hidden="true" />
            </button>
            <Link to="/login" className="qn-seo-btn-ghost">
              Login
            </Link>
            <button
              type="button"
              className="qn-seo-hamburger d-lg-none"
              aria-label="Toggle Menu"
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              <i className={`fa ${mobileNavOpen ? "fa-times" : "fa-bars"}`} />
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="qn-seo-drawer d-lg-none">
            <div className="container py-3 d-flex flex-column gap-1">
              <NavLink to="/" end onClick={() => setMobileNavOpen(false)}>Home</NavLink>
              <NavLink to="/mobile-inventory-software" onClick={() => setMobileNavOpen(false)}>Mobile Inventory Software</NavLink>
              <NavLink to="/mobile-shop-billing-software" onClick={() => setMobileNavOpen(false)}>Mobile Billing Software</NavLink>
              <NavLink to="/mobile-repair-software" onClick={() => setMobileNavOpen(false)}>Mobile Repair Software</NavLink>
              <NavLink to="/imei-inventory-management" onClick={() => setMobileNavOpen(false)}>IMEI Management</NavLink>
              <NavLink to="/barcode-inventory-software" onClick={() => setMobileNavOpen(false)}>Barcode Software</NavLink>
              <NavLink to="/gst-billing-software" onClick={() => setMobileNavOpen(false)}>GST Billing Software</NavLink>
              <NavLink to="/second-hand-mobile-software" onClick={() => setMobileNavOpen(false)}>Second Hand Mobile</NavLink>
              <NavLink to="/mobile-shop-pos" onClick={() => setMobileNavOpen(false)}>Mobile Shop POS</NavLink>
              <NavLink to="/blog" onClick={() => setMobileNavOpen(false)}>Blog</NavLink>
              <NavLink to="/about" onClick={() => setMobileNavOpen(false)}>About Us</NavLink>
              <NavLink to="/contact" onClick={() => setMobileNavOpen(false)}>Contact Us</NavLink>
              <div className="d-flex gap-2 pt-2 border-top mt-1">
                <Link
                  to="/book-order"
                  className="btn btn-outline-primary btn-sm flex-fill fw-bold"
                  onClick={() => setMobileNavOpen(false)}
                >
                  Hardware Store
                </Link>
                <button
                  type="button"
                  className="btn btn-primary btn-sm flex-fill fw-bold"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openDemoModal();
                  }}
                >
                  Free Demo
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="qn-seo-main">
        {typeof children === "function" ? children({ openDemoModal }) : children}
      </main>

      <DemoBookingModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
      />

      <footer className="qn-seo-footer">
        <div className="container">
          <div className="row g-4 pb-4">
            <div className="col-lg-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <div className="qn-seo-brand-logo">
                  <QunicLogo size="100%" />
                </div>
                <div>
                  <strong className="text-white fs-5">Qunic<span className="text-primary">App</span></strong>
                  <div className="small text-secondary">Mobile Shop Software &amp; POS</div>
                </div>
              </div>
              <p className="small text-secondary mb-3" style={{ lineHeight: 1.7 }}>
                Complete mobile shop software built for IMEI inventory tracking, GST billing,
                repair job cards, barcode printing, and multi-branch showroom control.
              </p>
              <div className="d-flex gap-2">
                {SOCIAL_LINKS.map((soc) => (
                  <a
                    key={soc.key}
                    href={soc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={soc.label}
                    className="btn btn-sm btn-outline-secondary text-white rounded-circle"
                    style={{ width: 34, height: 34, padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <i className={`fa ${soc.icon}`} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="col-6 col-md-4 col-lg-3">
              <h4>Software Solutions</h4>
              <ul className="qn-seo-footer-list">
                {SOLUTION_PAGES.slice(0, 5).map((item) => (
                  <li key={item.slug}>
                    <Link to={item.slug}>{item.shortName}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-6 col-md-4 col-lg-3">
              <h4>Specialized Modules</h4>
              <ul className="qn-seo-footer-list">
                {SOLUTION_PAGES.slice(5).map((item) => (
                  <li key={item.slug}>
                    <Link to={item.slug}>{item.shortName}</Link>
                  </li>
                ))}
                <li><Link to="/book-order">POS &amp; Barcode Hardware</Link></li>
                <li><Link to="/blog">Mobile Retail Blog</Link></li>
              </ul>
            </div>

            <div className="col-md-4 col-lg-2">
              <h4>Company</h4>
              <ul className="qn-seo-footer-list">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/about">About QunicApp</Link></li>
                <li><Link to="/contact">Contact Support</Link></li>
                <li><Link to="/login">Workspace Login</Link></li>
                <li>
                  <button
                    type="button"
                    className="qn-seo-footer-link-btn"
                    onClick={openDemoModal}
                  >
                    Book Free Demo
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="qn-seo-footer-bottom">
            <span>© {new Date().getFullYear()} QunicApp. All rights reserved.</span>
            <span>{SITE_META.email} • {SITE_META.phoneDisplay}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
