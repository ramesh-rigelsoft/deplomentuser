import React, { useState } from "react";
import { Link } from "react-router-dom";
import QunicLogo from "./QunicLogo";
import DemoBookingModal from "./DemoBookingModal";
import SeoHead from "./SeoHead";
import {
  SITE_META,
  SOLUTION_PAGES,
  STATIC_SEO_PAGES,
  getOrganizationSchema,
  getSoftwareApplicationSchema,
  getWebsiteSchema,
} from "../seo/seoHelpers";

/* =========================================================
   QUNIC APP — UNIQUE MODERN BENTO SAAS HOME PAGE
========================================================= */

const CONTACT_EMAIL = "support@qunicapp.com";
const CONTACT_MOBILE = "9872904782";
const CONTACT_MOBILE_DISPLAY = "+91 98729 04782";

const SOCIAL_LINKS = [
  {
    key: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61597051536039",
  },
  {
    key: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/qunicapp/",
  },
  {
    key: "youtube",
    label: "YouTube",
    href: "https://youtube.com/@qunicapp?si=M9PNOpes9gc2gFKD",
  },
  {
    key: "twitter",
    label: "Twitter / X",
    href: "https://x.com/home",
  },
];

const INDUSTRIES = [
  {
    id: "mobile",
    name: "Mobile & Telecom Stores",
    badge: "IMEI & Serial Tracking",
    summary:
      "Track individual IMEI numbers, warranty expirations, accessories, and fast GST billing across multiple counters.",
    metrics: ["IMEI Search", "Accessory Bundles", "Repair Tickets"],
    color: "#2563eb",
    icon: "fa-mobile",
  },
  {
    id: "laptop",
    name: "Laptop & IT Hardware",
    badge: "Config & Warranty Control",
    summary:
      "Manage RAM/SSD upgrades, serial-wise purchase history, AMC renewals, and instant PDF estimates for corporate buyers.",
    metrics: ["Serial History", "B2B Quotations", "GST Input Credit"],
    color: "#059669",
    icon: "fa-laptop",
  },
  {
    id: "electronics",
    name: "Electronics & Appliances",
    badge: "Multi-Warehouse Sync",
    summary:
      "Control showroom floor stock alongside backroom godowns with real-time branch transfers and vendor purchase logs.",
    metrics: ["Branch Transfers", "Brand & Model Filter", "Auto Reorder"],
    color: "#7c3aed",
    icon: "fa-bolt",
  },
  {
    id: "repair",
    name: "Service & Repair Centers",
    badge: "Job Sheets & Parts",
    summary:
      "Log customer devices, assign technicians, deduct spare parts automatically from stock, and send status updates cleanly.",
    metrics: ["Spare Consumption", "Technician Logs", "Staff Attendance"],
    color: "#d97706",
    icon: "fa-wrench",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Connect Branches & Catalog",
    text: "Add your store locations, import inventory items with barcode labels, and configure tax slabs in minutes.",
    icon: "fa-sitemap",
  },
  {
    num: "02",
    title: "Bill Fast via POS, Desktop or App",
    text: "Scan barcodes, select brand/model variants, accept payments, and print thermal receipts seamlessly.",
    icon: "fa-barcode",
  },
  {
    num: "03",
    title: "Monitor Profit, Stock & Team Live",
    text: "Track low-stock alerts, daily sales/purchases, supplier dues, and staff attendance from anywhere.",
    icon: "fa-line-chart",
  },
];

const SocialSvgIcon = ({ type, size = 15 }) => {
  if (type === "facebook") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12.07C22 6.49 17.52 2 12 2S2 6.49 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.49-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.9h2.78l-.44 2.9h-2.34V22c4.78-.75 8.44-4.91 8.44-9.93z" />
      </svg>
    );
  }
  if (type === "instagram") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5zm9.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
      </svg>
    );
  }
  if (type === "youtube") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.57V8.43L15.82 12 9.6 15.57z" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.11l11.97 15.64z" />
    </svg>
  );
};

const Home = () => {
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [heroTab, setHeroTab] = useState("pos"); // "pos" | "stock" | "reports"
  const [activeIndustry, setActiveIndustry] = useState(INDUSTRIES[0].id);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const selectedIndustry =
    INDUSTRIES.find((item) => item.id === activeIndustry) || INDUSTRIES[0];

  const homeSeo = STATIC_SEO_PAGES["/"];
  const homeSchemas = [
    getOrganizationSchema(),
    getWebsiteSchema(),
    getSoftwareApplicationSchema(
      "QunicApp Mobile Shop Software",
      homeSeo.description,
      `${SITE_META.baseUrl}/`,
      SITE_META.defaultOgImage
    ),
  ];

  return (
    <>
      <SeoHead
        title={homeSeo.title}
        description={homeSeo.description}
        canonicalPath="/"
        ogImage={SITE_META.defaultOgImage}
        schemas={homeSchemas}
      />
      <div className="qn-shell">
        {/* ================= UTILITY RIBBON ================= */}
        <div className="qn-utility-bar">
          <div className="container qn-utility-inner">
            <div className="qn-utility-left">
              <span className="qn-live-pill">
                <span className="qn-live-dot" />
                CLOUD BILLING &amp; INVENTORY OS
              </span>
              <span className="qn-utility-note d-none d-lg-inline">
                Multi-Branch • GST Ready • Hardware + Software
              </span>
            </div>

            <div className="qn-utility-right">
              <a href={`tel:+91${CONTACT_MOBILE}`} className="qn-utility-link">
                <i className="fa fa-phone" aria-hidden="true" />
                <span>{CONTACT_MOBILE_DISPLAY}</span>
              </a>
              <span className="qn-utility-sep d-none d-md-inline" />
              <a href={`mailto:${CONTACT_EMAIL}`} className="qn-utility-link d-none d-md-inline-flex">
                <i className="fa fa-envelope-o" aria-hidden="true" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <span className="qn-utility-sep d-none d-sm-inline" />
              <div className="qn-utility-socials">
                {SOCIAL_LINKS.map((soc) => (
                  <a
                    key={soc.key}
                    href={soc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={soc.label}
                    title={soc.label}
                    className={`qn-soc-mini qn-soc-${soc.key}`}
                  >
                    <SocialSvgIcon type={soc.key} size={13} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ================= STICKY GLASS NAVBAR ================= */}
        <header className="qn-navbar-wrap">
          <div className="container qn-navbar">
            <a href="#top" className="qn-brand">
              <div className="qn-brand-logo">
                <QunicLogo size="100%" />
              </div>
              <div>
                <div className="qn-brand-title">
                  Qunic<span>App</span>
                </div>
                <div className="qn-brand-sub">Smart Retail &amp; Warehouse OS</div>
              </div>
            </a>

            <nav className="qn-nav-links d-none d-lg-flex">
              <a href="#top" className="active">Overview</a>
              <a href="#capabilities">Capabilities</a>
              <Link to="/mobile-inventory-software">Inventory</Link>
              <Link to="/mobile-shop-billing-software">Billing</Link>
              <Link to="/mobile-repair-software">Repair</Link>
              <Link to="/blog">Blog</Link>
              <Link to="/about">About</Link>
              <Link to="/contact">Contact</Link>
            </nav>

            <div className="qn-nav-cta">
              <Link to="/book-order" className="qn-btn-ghost d-none d-sm-inline-flex">
                <i className="fa fa-shopping-bag" /> Store
              </Link>
              <Link to="/login" className="qn-btn-primary">
                <span>Login</span>
                <i className="fa fa-arrow-right" />
              </Link>
              <button
                type="button"
                className="qn-hamburger d-lg-none"
                aria-label="Toggle Menu"
                onClick={() => setMobileNavOpen((prev) => !prev)}
              >
                <i className={`fa ${mobileNavOpen ? "fa-times" : "fa-bars"}`} />
              </button>
            </div>
          </div>

          {mobileNavOpen && (
            <div className="qn-mobile-drawer d-lg-none">
              <div className="container py-3 d-flex flex-column gap-2">
                <a href="#top" onClick={() => setMobileNavOpen(false)}>Overview</a>
                <Link to="/mobile-inventory-software" onClick={() => setMobileNavOpen(false)}>Mobile Inventory</Link>
                <Link to="/mobile-shop-billing-software" onClick={() => setMobileNavOpen(false)}>Mobile Billing &amp; GST</Link>
                <Link to="/mobile-repair-software" onClick={() => setMobileNavOpen(false)}>Mobile Repair</Link>
                <Link to="/imei-inventory-management" onClick={() => setMobileNavOpen(false)}>IMEI Management</Link>
                <Link to="/blog" onClick={() => setMobileNavOpen(false)}>Blog &amp; Guides</Link>
                <Link to="/about" onClick={() => setMobileNavOpen(false)}>About Us</Link>
                <Link to="/contact" onClick={() => setMobileNavOpen(false)}>Contact Us</Link>
                <div className="d-flex gap-2 pt-2 border-top">
                  <Link
                    to="/book-order"
                    className="btn btn-outline-primary btn-sm flex-fill fw-bold"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    Book Order
                  </Link>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm flex-fill fw-bold"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setDemoModalOpen(true);
                    }}
                  >
                    Free Demo
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* ================= TOP SOLUTIONS BANNER ================= */}
        <section id="top" className="qn-top-solutions">
          <div className="container">
            <div className="qn-solution-strip">
              <div className="qn-solution-copy">
                <span className="qn-eyebrow">GET STARTED WITH QUNICAPP</span>
                <h2>Find the right solution for your business</h2>
                <p>Explore our software &amp; POS hardware solutions and get started today.</p>
              </div>
              <div className="qn-solution-buttons">
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="qn-action-demo"
                >
                  <i className="fa fa-calendar-check-o" />
                  <span>BOOK ONLINE FREE DEMO</span>
                </button>
                <Link to="/book-order" className="qn-action-order">
                  <i className="fa fa-shopping-cart" />
                  <span>BOOK YOUR ORDER</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ARCHITECTURAL SPLIT HERO ================= */}
        <section className="qn-hero">
          <div className="qn-hero-dots" />
          <div className="container position-relative">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-6">
                <div className="qn-hero-pill">
                  <span className="qn-pill-badge">NEW 2.0</span>
                  <span>Unified Cloud POS, Inventory &amp; Branch Suite</span>
                </div>

                <h1 className="qn-hero-h1">
                  Mobile Shop Software for
                  <span> IMEI, Billing &amp; Repair</span> in real time.
                </h1>

                <p className="qn-hero-lead">
                  QunicApp (Qunic App) is all-in-one mobile shop management software built for
                  smartphone stores, electronics showrooms, and service centers. Manage IMEI stock,
                  GST POS billing, barcode labels, and repair job cards without spreadsheets.
                </p>

                <div className="qn-hero-cta-row">
                  <Link to="/login" className="qn-hero-btn-dark">
                    Launch Workspace <i className="fa fa-arrow-right ms-1" />
                  </Link>
                  <button
                    type="button"
                    className="qn-hero-btn-light"
                    onClick={() => setDemoModalOpen(true)}
                  >
                    <i className="fa fa-play-circle text-primary me-2" />
                    Schedule Live Walkthrough
                  </button>
                </div>

                <div className="qn-hero-proof-grid">
                  <div>
                    <strong>18,420+</strong>
                    <span>Units Synced Live</span>
                  </div>
                  <div>
                    <strong>99.9%</strong>
                    <span>Cloud Uptime</span>
                  </div>
                  <div>
                    <strong>GST Ready</strong>
                    <span>Instant Tax Invoices</span>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE WORKSPACE CONSOLE PREVIEW */}
              <div className="col-lg-6">
                <div className="qn-console">
                  <div className="qn-console-chrome">
                    <div className="qn-chrome-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="qn-chrome-tabs" role="tablist">
                      {[
                        { id: "pos", label: "POS Billing", icon: "fa-barcode" },
                        { id: "stock", label: "Live Stock", icon: "fa-cubes" },
                        { id: "reports", label: "Analytics", icon: "fa-bar-chart" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHeroTab(tab.id)}
                          className={`qn-chrome-tab ${heroTab === tab.id ? "active" : ""}`}
                        >
                          <i className={`fa ${tab.icon}`} />
                          <span>{tab.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="qn-console-body">
                    {heroTab === "pos" && (
                      <div className="qn-tab-pane">
                        <div className="qn-pane-top">
                          <div>
                            <small>ACTIVE COUNTER • BRANCH #01</small>
                            <h4>Invoice #INV-2026-0842</h4>
                          </div>
                          <span className="qn-status-chip green">Barcode Ready</span>
                        </div>

                        <div className="qn-pos-lines">
                          <div className="qn-pos-row">
                            <div>
                              <strong>TSC TE244 Barcode Printer</strong>
                              <small>HSN 8443 • Serial #TSC88421</small>
                            </div>
                            <span className="fw-bold">₹8,500</span>
                          </div>
                          <div className="qn-pos-row">
                            <div>
                              <strong>Epson TM-T82III Thermal Printer</strong>
                              <small>HSN 8443 • Warranty 12 Months</small>
                            </div>
                            <span className="fw-bold">₹5,500</span>
                          </div>
                          <div className="qn-pos-row">
                            <div>
                              <strong>QunicApp Desktop License (1 Yr)</strong>
                              <small>Multi-User Cloud Sync</small>
                            </div>
                            <span className="fw-bold">₹6,000</span>
                          </div>
                        </div>

                        <div className="qn-pos-footer">
                          <div>
                            <small>GST Included (18%)</small>
                            <strong>₹23,600.00</strong>
                          </div>
                          <Link to="/book-order" className="qn-mini-action">
                            Order Hardware &amp; Software →
                          </Link>
                        </div>
                      </div>
                    )}

                    {heroTab === "stock" && (
                      <div className="qn-tab-pane">
                        <div className="qn-pane-top">
                          <div>
                            <small>REAL-TIME INVENTORY HEALTH</small>
                            <h4>08 Connected Warehouses</h4>
                          </div>
                          <span className="qn-status-chip blue">Live Sync</span>
                        </div>

                        <div className="qn-stock-cards">
                          <div className="qn-stock-kpi">
                            <span>Total SKUs</span>
                            <strong>2,845</strong>
                            <small className="text-success">+142 this month</small>
                          </div>
                          <div className="qn-stock-kpi">
                            <span>Total Units</span>
                            <strong>18,420</strong>
                            <small className="text-primary">Across 8 hubs</small>
                          </div>
                          <div className="qn-stock-kpi warn">
                            <span>Low Stock Alerts</span>
                            <strong>126</strong>
                            <small className="text-warning">Auto-PO suggested</small>
                          </div>
                          <div className="qn-stock-kpi danger">
                            <span>Out of Stock</span>
                            <strong>24</strong>
                            <small className="text-danger">Urgent restock</small>
                          </div>
                        </div>
                      </div>
                    )}

                    {heroTab === "reports" && (
                      <div className="qn-tab-pane">
                        <div className="qn-pane-top">
                          <div>
                            <small>EXECUTIVE REVENUE SNAPSHOT</small>
                            <h4>Today’s Sales: ₹1,84,520</h4>
                          </div>
                          <span className="qn-status-chip green">↑ 18.4%</span>
                        </div>

                        <div className="qn-bars-visual">
                          {[48, 66, 58, 79, 72, 92, 85].map((h, idx) => (
                            <div key={idx} className="qn-bar-col">
                              <div className="qn-bar-track">
                                <div
                                  className={`qn-bar-fill ${idx === 5 ? "peak" : ""}`}
                                  style={{ height: `${h}%` }}
                                />
                              </div>
                              <span>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][idx]}</span>
                            </div>
                          ))}
                        </div>

                        <div className="qn-report-summary">
                          <div>
                            <small>Today&apos;s Purchase</small>
                            <strong>₹2,42,850</strong>
                          </div>
                          <div>
                            <small>Active Suppliers</small>
                            <strong>184 Vendors</strong>
                          </div>
                          <div>
                            <small>Inventory Score</small>
                            <strong className="text-success">92% Healthy</strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= BENTO CAPABILITIES GRID ================= */}
        <section id="capabilities" className="qn-section">
          <div className="container">
            <div className="qn-section-head">
              <span className="qn-eyebrow">CORE CAPABILITIES</span>
              <h2>Engineered as a Bento OS — zero clutter, pure speed</h2>
              <p>
                Every module communicates with the same cloud database so sales, stock,
                hardware printing, and accounting stay aligned automatically.
              </p>
            </div>

            <div className="qn-bento-grid">
              <div className="qn-bento-card qn-bento-wide">
                <div className="qn-bento-badge">MULTI-BRANCH</div>
                <div className="qn-bento-icon blue">
                  <i className="fa fa-building-o" />
                </div>
                <h3>Unified Multi-Branch &amp; Warehouse Control</h3>
                <p>
                  Monitor stock levels across showrooms and godowns from a single owner login.
                  Transfer inventory between branches with full audit trails.
                </p>
                <div className="qn-bento-tags">
                  <span><i className="fa fa-check-circle text-success" /> Main Hub</span>
                  <span><i className="fa fa-check-circle text-success" /> City Showroom</span>
                  <span><i className="fa fa-check-circle text-success" /> Central Godown</span>
                </div>
              </div>

              <div className="qn-bento-card qn-bento-dark">
                <div className="qn-bento-badge dark">HARDWARE READY</div>
                <div className="qn-bento-icon dark">
                  <i className="fa fa-print" />
                </div>
                <h3>Thermal &amp; Barcode Printing</h3>
                <p>
                  Plug-and-play support for TSC, Zebra, Honeywell, Epson &amp; TVS printers directly
                  from your billing screen.
                </p>
                <Link to="/book-order" className="qn-bento-link light">
                  Browse Hardware Store →
                </Link>
              </div>

              <div className="qn-bento-card">
                <div className="qn-bento-icon amber">
                  <i className="fa fa-bell-o" />
                </div>
                <h3>Automated Low-Stock Alerts</h3>
                <p>
                  Receive instant dashboard alerts on login before fast-moving items hit zero stock.
                </p>
              </div>

              <div className="qn-bento-card">
                <div className="qn-bento-icon emerald">
                  <i className="fa fa-file-text-o" />
                </div>
                <h3>GST Invoices &amp; Profit Ledger</h3>
                <p>
                  Generate clean GST invoices, HSN summaries, daybooks, and vendor payment reports in 1 click.
                </p>
              </div>

              <div className="qn-bento-card qn-bento-accent">
                <div className="qn-bento-badge blue">ALL PLATFORMS</div>
                <div className="qn-bento-icon blue">
                  <i className="fa fa-desktop" />
                </div>
                <h3>Windows Desktop, Android &amp; iOS Apps</h3>
                <p>
                  Bill fast from your store counter PC while owners approve discounts, review sales,
                  and track staff attendance from mobile.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 3-STEP WORKFLOW ================= */}
        <section id="workflow" className="qn-workflow-section">
          <div className="container">
            <div className="qn-section-head text-center mx-auto">
              <span className="qn-eyebrow">WORKFLOW</span>
              <h2>Go live in 3 straightforward steps</h2>
              <p className="mx-auto">
                No steep learning curve. Your billing staff and store managers start operating on Day 1.
              </p>
            </div>

            <div className="row g-4 mt-1">
              {WORKFLOW_STEPS.map((st) => (
                <div key={st.num} className="col-md-4">
                  <div className="qn-step-card h-100">
                    <div className="qn-step-top">
                      <span className="qn-step-num">{st.num}</span>
                      <div className="qn-step-ico">
                        <i className={`fa ${st.icon}`} />
                      </div>
                    </div>
                    <h3>{st.title}</h3>
                    <p>{st.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= INTERACTIVE INDUSTRIES SHOWCASE ================= */}
        <section id="industries" className="qn-section">
          <div className="container">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-5">
                <span className="qn-eyebrow">BUILT FOR YOUR NICHE</span>
                <h2 className="qn-ind-title">Tailored for electronics, retail &amp; service teams</h2>
                <p className="qn-ind-sub">
                  Select your business vertical to see how QunicApp adapts to your daily counter operations.
                </p>

                <div className="qn-ind-tabs">
                  {INDUSTRIES.map((ind) => (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setActiveIndustry(ind.id)}
                      className={`qn-ind-tab ${activeIndustry === ind.id ? "active" : ""}`}
                    >
                      <span
                        className="qn-ind-tab-ico"
                        style={{
                          backgroundColor: `${ind.color}16`,
                          color: ind.color,
                        }}
                      >
                        <i className={`fa ${ind.icon}`} />
                      </span>
                      <span className="fw-bold">{ind.name}</span>
                      <i className="fa fa-angle-right ms-auto" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="col-lg-7">
                <div className="qn-ind-detail-card">
                  <div className="qn-ind-badge" style={{ backgroundColor: `${selectedIndustry.color}18`, color: selectedIndustry.color }}>
                    {selectedIndustry.badge}
                  </div>
                  <h3>{selectedIndustry.name}</h3>
                  <p>{selectedIndustry.summary}</p>

                  <div className="qn-ind-chips">
                    {selectedIndustry.metrics.map((m) => (
                      <div key={m} className="qn-ind-chip">
                        <i className="fa fa-check-circle" style={{ color: selectedIndustry.color }} />
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>

                  <div className="qn-ind-actions">
                    <button
                      type="button"
                      onClick={() => setDemoModalOpen(true)}
                      className="qn-btn-primary"
                    >
                      Book Free Demo for {selectedIndustry.name.split(" ")[0]}
                    </button>
                    <Link to="/book-order" className="qn-btn-outline">
                      Order Compatible Hardware
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SPECIALIZED SEO SOLUTIONS ================= */}
        <section className="qn-section pt-0">
          <div className="container">
            <div className="qn-section-head">
              <span className="qn-eyebrow">MOBILE STORE SUITE</span>
              <h2>Dedicated Modules Built for Every Mobile Retail Workflow</h2>
              <p>
                Explore specialized QunicApp tools for IMEI tracking, GST billing, repair job cards,
                barcode labels, second-hand phones, and showroom POS counters.
              </p>
            </div>
            <div className="row g-3">
              {SOLUTION_PAGES.map((mod) => (
                <div key={mod.slug} className="col-sm-6 col-lg-3">
                  <Link
                    to={mod.slug}
                    className="d-flex flex-column justify-content-between h-100 p-4 bg-white border rounded-4 shadow-sm"
                    style={{ borderColor: "#e2e8f0" }}
                  >
                    <div>
                      <span className="badge bg-primary bg-opacity-10 text-primary mb-2">
                        {mod.badge}
                      </span>
                      <h3 className="fs-6 fw-bold text-dark mb-2">{mod.shortName}</h3>
                      <p className="small text-secondary mb-3">{mod.description}</p>
                    </div>
                    <span className="small fw-bold text-primary">Explore {mod.shortName} →</span>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= BOTTOM CONVERSION BAND ================= */}
        <section className="qn-cta-band">
          <div className="container">
            <div className="qn-cta-surface">
              <div className="row align-items-center g-4">
                <div className="col-lg-7">
                  <span className="qn-cta-kicker">READY TO UPGRADE YOUR STORE?</span>
                  <h2>Start managing stock &amp; billing smarter today.</h2>
                  <p>
                    Need a guided demo or want to order barcode printers, thermal printers, and software licenses online? We&apos;re one click away.
                  </p>
                </div>
                <div className="col-lg-5 d-flex flex-wrap gap-3 justify-content-lg-end">
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="qn-cta-white"
                  >
                    Book Free Demo
                  </button>
                  <Link to="/book-order" className="qn-cta-outline-white">
                    Book Your Order →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <DemoBookingModal
          open={demoModalOpen}
          onClose={() => setDemoModalOpen(false)}
        />

        {/* ================= MODERN ARCHITECTURAL FOOTER ================= */}
        <footer id="contact" className="qn-footer">
          <div className="container">
            <div className="row g-4 g-lg-5 pb-5">
              <div className="col-lg-4">
                <div className="qn-footer-brand">
                  <div className="qn-footer-logo">
                    <QunicLogo size="100%" />
                  </div>
                  <div>
                    <strong>Qunic<span>App</span></strong>
                    <small>Smart Inventory &amp; Billing Platform</small>
                  </div>
                </div>
                <p className="qn-footer-desc">
                  Complete cloud billing, barcode &amp; thermal hardware ecosystem, and multi-branch stock management built for modern businesses.
                </p>

                <div className="qn-footer-socials">
                  {SOCIAL_LINKS.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={soc.label}
                      title={soc.label}
                      className={`qn-f-soc social-${soc.key}`}
                    >
                      <SocialSvgIcon type={soc.key} size={17} />
                    </a>
                  ))}
                </div>
              </div>

              <div className="col-6 col-md-4 col-lg-2">
                <h4>Explore</h4>
                <ul className="qn-footer-list">
                  <li><Link to="/about">About QunicApp</Link></li>
                  <li><Link to="/blog">Retail Blog &amp; Guides</Link></li>
                  <li><Link to="/contact">Contact Support</Link></li>
                  <li><Link to="/book-order">Hardware &amp; Store</Link></li>
                  <li><Link to="/login">User Login</Link></li>
                </ul>
              </div>

              <div className="col-6 col-md-4 col-lg-3">
                <h4>Solutions</h4>
                <ul className="qn-footer-list">
                  {SOLUTION_PAGES.map((mod) => (
                    <li key={mod.slug}>
                      <Link to={mod.slug}>{mod.shortName}</Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      className="qn-footer-link-btn"
                      onClick={() => setDemoModalOpen(true)}
                    >
                      Book Free Online Demo
                    </button>
                  </li>
                </ul>
              </div>

              <div className="col-md-4 col-lg-3">
                <h4>Contact Us</h4>
                <div className="qn-footer-contacts">
                  <a href={`tel:+91${CONTACT_MOBILE}`} className="qn-contact-card">
                    <span className="qn-cc-ico"><i className="fa fa-phone" /></span>
                    <div>
                      <small>Phone / WhatsApp</small>
                      <strong>{CONTACT_MOBILE_DISPLAY}</strong>
                    </div>
                  </a>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="qn-contact-card">
                    <span className="qn-cc-ico"><i className="fa fa-envelope-o" /></span>
                    <div>
                      <small>Support Email</small>
                      <strong>{CONTACT_EMAIL}</strong>
                    </div>
                  </a>
                  <div className="qn-contact-card static">
                    <span className="qn-cc-ico"><i className="fa fa-map-marker" /></span>
                    <div>
                      <small>Head Office</small>
                      <strong>Business Park, Sector 19, India</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="qn-footer-bottom">
              <span>© {new Date().getFullYear()} QunicApp. All rights reserved.</span>
              <span>Support: {CONTACT_EMAIL} • {CONTACT_MOBILE_DISPLAY}</span>
            </div>
          </div>
        </footer>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body {
          margin: 0;
          font-family: "Plus Jakarta Sans", Inter, "Segoe UI", Roboto, sans-serif;
          background: #f7f9fc;
          color: #0f172a;
        }
        a { text-decoration: none; }

        .qn-shell {
          overflow-x: clip;
          background: #f7f9fc;
        }

        /* UTILITY BAR */
        .qn-utility-bar {
          background: #0b1120;
          color: #cbd5e1;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          font-size: 12px;
        }
        .qn-utility-inner {
          min-height: 40px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 4px;
          padding-bottom: 4px;
        }
        .qn-utility-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .qn-live-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.4px;
          color: #e2e8f0;
        }
        .qn-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 8px #10b981;
        }
        .qn-utility-note {
          color: #94a3b8;
          font-size: 11.5px;
        }
        .qn-utility-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .qn-utility-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #f8fafc;
          font-weight: 600;
          font-size: 12px;
          transition: color 0.2s ease;
        }
        .qn-utility-link:hover { color: #60a5fa; }
        .qn-utility-sep {
          width: 1px;
          height: 14px;
          background: rgba(255,255,255,0.16);
        }
        .qn-utility-socials {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .qn-soc-mini {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #cbd5e1;
          background: rgba(255,255,255,0.08);
          transition: all 0.2s ease;
        }
        .qn-soc-mini.qn-soc-facebook:hover { background: #1877f2; color: #fff; }
        .qn-soc-mini.qn-soc-instagram:hover { background: linear-gradient(135deg, #f59e0b, #e1306c, #833ab4); color: #fff; }
        .qn-soc-mini.qn-soc-youtube:hover { background: #dc2626; color: #fff; }
        .qn-soc-mini.qn-soc-twitter:hover { background: #1e293b; color: #fff; }

        /* STICKY GLASS NAVBAR */
        .qn-navbar-wrap {
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(18px);
          border-bottom: 1px solid #e2e8f0;
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
        }
        .qn-navbar {
          height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }
        .qn-brand {
          display: flex;
          align-items: center;
          gap: 11px;
        }
        .qn-brand-logo {
          width: 42px;
          height: 42px;
          border-radius: 11px;
          overflow: hidden;
          box-shadow: 0 6px 18px rgba(37, 99, 235, 0.18);
          flex-shrink: 0;
        }
        .qn-brand-title {
          font-size: 20px;
          font-weight: 900;
          color: #0b1120;
          letter-spacing: -0.3px;
          line-height: 1.1;
        }
        .qn-brand-title span { color: #2563eb; }
        .qn-brand-sub {
          font-size: 11px;
          color: #64748b;
          font-weight: 600;
        }
        .qn-nav-links {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f1f5f9;
          padding: 4px;
          border-radius: 999px;
          border: 1px solid #e2e8f0;
        }
        .qn-nav-links a {
          padding: 7px 14px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
          color: #475569;
          transition: all 0.2s ease;
        }
        .qn-nav-links a:hover,
        .qn-nav-links a.active {
          background: #ffffff;
          color: #2563eb;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.07);
        }
        .qn-nav-cta {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .qn-btn-ghost {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #1e293b;
          font-size: 13px;
          font-weight: 700;
          transition: all 0.2s ease;
        }
        .qn-btn-ghost:hover {
          border-color: #2563eb;
          color: #2563eb;
          background: #eff6ff;
        }
        .qn-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 18px;
          border-radius: 10px;
          border: none;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          box-shadow: 0 6px 16px rgba(37, 99, 235, 0.25);
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .qn-btn-primary:hover {
          color: #ffffff;
          transform: translateY(-1px);
          box-shadow: 0 10px 22px rgba(37, 99, 235, 0.34);
        }
        .qn-btn-outline {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 18px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #0f172a;
          font-size: 13px;
          font-weight: 700;
          transition: all 0.2s ease;
        }
        .qn-btn-outline:hover {
          border-color: #2563eb;
          color: #2563eb;
        }
        .qn-hamburger {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #0f172a;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        }
        .qn-mobile-drawer {
          background: #ffffff;
          border-top: 1px solid #e2e8f0;
        }
        .qn-mobile-drawer a {
          padding: 8px 4px;
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
        }

        /* TOP SOLUTIONS STRIP */
        .qn-top-solutions {
          padding: 20px 0 6px;
          background: #f7f9fc;
        }
        .qn-solution-strip {
          background: #ffffff;
          border: 1px solid #dbeafe;
          border-left: 5px solid #2563eb;
          border-radius: 18px;
          padding: 20px 26px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.05);
        }
        .qn-eyebrow {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
          color: #2563eb;
          text-transform: uppercase;
          margin-bottom: 6px;
        }
        .qn-solution-copy h2 {
          font-size: clamp(1.25rem, 2.2vw, 1.65rem);
          font-weight: 800;
          color: #0b1120;
          margin: 0 0 4px;
        }
        .qn-solution-copy p {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }
        .qn-solution-buttons {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .qn-action-demo,
        .qn-action-order {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 12px 20px;
          border-radius: 11px;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.3px;
          min-height: 46px;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .qn-action-demo {
          border: none;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: #ffffff;
          box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25);
        }
        .qn-action-demo:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 26px rgba(37, 99, 235, 0.34);
        }
        .qn-action-order {
          background: #0b1120;
          color: #ffffff;
          border: 1px solid #0b1120;
          box-shadow: 0 8px 20px rgba(11, 17, 32, 0.18);
        }
        .qn-action-order:hover {
          color: #ffffff;
          background: #1e293b;
          transform: translateY(-2px);
        }

        /* ARCHITECTURAL SPLIT HERO */
        .qn-hero {
          position: relative;
          padding: 46px 0 72px;
          background: #f7f9fc;
          overflow: hidden;
        }
        .qn-hero-dots {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(#cbd5e1 1.2px, transparent 1.2px);
          background-size: 26px 26px;
          opacity: 0.45;
          pointer-events: none;
        }
        .qn-hero-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 999px;
          padding: 5px 14px 5px 6px;
          font-size: 12.5px;
          font-weight: 600;
          color: #334155;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
        }
        .qn-pill-badge {
          background: #2563eb;
          color: #ffffff;
          font-size: 10.5px;
          font-weight: 800;
          padding: 3px 9px;
          border-radius: 999px;
        }
        .qn-hero-h1 {
          margin: 18px 0 16px;
          font-size: clamp(2.15rem, 4.6vw, 3.65rem);
          font-weight: 900;
          line-height: 1.08;
          letter-spacing: -1.6px;
          color: #0b1120;
        }
        .qn-hero-h1 span {
          background: linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .qn-hero-lead {
          font-size: 16px;
          line-height: 1.7;
          color: #475569;
          max-width: 560px;
          margin-bottom: 24px;
        }
        .qn-hero-cta-row {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }
        .qn-hero-btn-dark {
          display: inline-flex;
          align-items: center;
          padding: 13px 24px;
          border-radius: 12px;
          background: #0b1120;
          color: #ffffff;
          font-size: 14px;
          font-weight: 800;
          box-shadow: 0 12px 24px rgba(11, 17, 32, 0.16);
          transition: transform 0.2s ease;
        }
        .qn-hero-btn-dark:hover {
          color: #ffffff;
          transform: translateY(-2px);
        }
        .qn-hero-btn-light {
          display: inline-flex;
          align-items: center;
          padding: 13px 22px;
          border-radius: 12px;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          color: #0f172a;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .qn-hero-btn-light:hover {
          border-color: #2563eb;
          background: #eff6ff;
        }
        .qn-hero-proof-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 28px;
          padding-top: 22px;
          border-top: 1px solid #e2e8f0;
        }
        .qn-hero-proof-grid strong {
          display: block;
          font-size: 20px;
          font-weight: 900;
          color: #0b1120;
        }
        .qn-hero-proof-grid span {
          display: block;
          font-size: 12px;
          color: #64748b;
          font-weight: 600;
        }

        /* INTERACTIVE CONSOLE MOCKUP */
        .qn-console {
          background: #ffffff;
          border-radius: 22px;
          border: 1px solid #dbe4f0;
          box-shadow: 0 25px 60px rgba(15, 23, 42, 0.12);
          overflow: hidden;
        }
        .qn-console-chrome {
          background: #0f172a;
          padding: 12px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .qn-chrome-dots {
          display: flex;
          gap: 6px;
        }
        .qn-chrome-dots span {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #334155;
        }
        .qn-chrome-dots span:nth-child(1) { background: #ef4444; }
        .qn-chrome-dots span:nth-child(2) { background: #f59e0b; }
        .qn-chrome-dots span:nth-child(3) { background: #10b981; }
        .qn-chrome-tabs {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .qn-chrome-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 8px;
          border: none;
          background: rgba(255,255,255,0.08);
          color: #cbd5e1;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .qn-chrome-tab.active {
          background: #2563eb;
          color: #ffffff;
        }
        .qn-console-body {
          padding: 22px;
          min-height: 330px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .qn-pane-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          padding-bottom: 14px;
          border-bottom: 1px solid #e2e8f0;
          margin-bottom: 16px;
        }
        .qn-pane-top small {
          display: block;
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 1px;
          color: #64748b;
        }
        .qn-pane-top h4 {
          margin: 3px 0 0;
          font-size: 17px;
          font-weight: 800;
          color: #0f172a;
        }
        .qn-status-chip {
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }
        .qn-status-chip.green { background: #dcfce7; color: #15803d; }
        .qn-status-chip.blue { background: #dbeafe; color: #1d4ed8; }
        .qn-pos-lines {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .qn-pos-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 12px;
          border-radius: 10px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .qn-pos-row strong {
          display: block;
          font-size: 13px;
          color: #0f172a;
        }
        .qn-pos-row small {
          display: block;
          font-size: 11px;
          color: #64748b;
        }
        .qn-pos-footer {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px dashed #cbd5e1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }
        .qn-pos-footer small { display: block; font-size: 11px; color: #64748b; }
        .qn-pos-footer strong { font-size: 19px; font-weight: 900; color: #0b1120; }
        .qn-mini-action {
          font-size: 12.5px;
          font-weight: 800;
          color: #2563eb;
        }
        .qn-stock-cards {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .qn-stock-kpi {
          padding: 14px;
          border-radius: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .qn-stock-kpi.warn { background: #fffbeb; border-color: #fde68a; }
        .qn-stock-kpi.danger { background: #fef2f2; border-color: #fecaca; }
        .qn-stock-kpi span { display: block; font-size: 11.5px; color: #64748b; font-weight: 700; }
        .qn-stock-kpi strong { display: block; font-size: 24px; font-weight: 900; color: #0f172a; margin: 4px 0 2px; }
        .qn-stock-kpi small { font-size: 11px; font-weight: 700; }

        .qn-bars-visual {
          height: 150px;
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 10px;
          align-items: end;
          padding: 8px 4px 0;
        }
        .qn-bar-col {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
        }
        .qn-bar-track {
          width: 100%;
          max-width: 28px;
          height: 115px;
          background: #f1f5f9;
          border-radius: 8px;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
        }
        .qn-bar-fill {
          width: 100%;
          background: linear-gradient(180deg, #93c5fd, #3b82f6);
          border-radius: 8px 8px 0 0;
        }
        .qn-bar-fill.peak {
          background: linear-gradient(180deg, #3b82f6, #1d4ed8);
        }
        .qn-bar-col span { font-size: 11px; font-weight: 700; color: #64748b; }
        .qn-report-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #e2e8f0;
        }
        .qn-report-summary small { display: block; font-size: 11px; color: #64748b; }
        .qn-report-summary strong { font-size: 14px; font-weight: 800; color: #0f172a; }

        /* SECTION COMMON */
        .qn-section {
          padding: 76px 0;
          background: #ffffff;
        }
        .qn-section-head {
          max-width: 680px;
          margin-bottom: 36px;
        }
        .qn-section-head h2 {
          font-size: clamp(1.75rem, 3.4vw, 2.5rem);
          font-weight: 900;
          letter-spacing: -1px;
          color: #0b1120;
          margin: 4px 0 10px;
        }
        .qn-section-head p {
          color: #475569;
          font-size: 15.5px;
          line-height: 1.65;
          margin: 0;
        }

        /* BENTO GRID */
        .qn-bento-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
        }
        .qn-bento-card {
          position: relative;
          padding: 28px;
          border-radius: 20px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .qn-bento-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
        }
        .qn-bento-wide {
          grid-column: span 2;
          background: linear-gradient(135deg, #f8fbff 0%, #eff6ff 100%);
          border-color: #dbeafe;
        }
        .qn-bento-accent {
          grid-column: span 2;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border-color: #bae6fd;
        }
        .qn-bento-dark {
          background: linear-gradient(145deg, #0b1120 0%, #172554 100%);
          color: #ffffff;
          border-color: #1e293b;
        }
        .qn-bento-dark p { color: #cbd5e1 !important; }
        .qn-bento-dark h3 { color: #ffffff !important; }
        .qn-bento-badge {
          position: absolute;
          top: 22px;
          right: 22px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
          padding: 4px 10px;
          border-radius: 999px;
          background: #ffffff;
          color: #2563eb;
          border: 1px solid #dbeafe;
        }
        .qn-bento-badge.dark {
          background: rgba(255,255,255,0.12);
          color: #93c5fd;
          border-color: rgba(255,255,255,0.2);
        }
        .qn-bento-badge.blue {
          background: #2563eb;
          color: #ffffff;
          border-color: #2563eb;
        }
        .qn-bento-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          margin-bottom: 16px;
        }
        .qn-bento-icon.blue { background: #dbeafe; color: #2563eb; }
        .qn-bento-icon.dark { background: rgba(255,255,255,0.14); color: #60a5fa; }
        .qn-bento-icon.amber { background: #fef3c7; color: #d97706; }
        .qn-bento-icon.emerald { background: #d1fae5; color: #059669; }
        .qn-bento-card h3 {
          font-size: 19px;
          font-weight: 800;
          color: #0b1120;
          margin: 0 0 8px;
        }
        .qn-bento-card p {
          font-size: 14px;
          line-height: 1.65;
          color: #475569;
          margin: 0;
        }
        .qn-bento-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 18px;
        }
        .qn-bento-tags span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 999px;
          background: #ffffff;
          border: 1px solid #dbeafe;
          font-size: 12px;
          font-weight: 700;
          color: #1e293b;
        }
        .qn-bento-link {
          margin-top: auto;
          padding-top: 16px;
          font-size: 13.5px;
          font-weight: 800;
        }
        .qn-bento-link.light { color: #60a5fa; }

        /* WORKFLOW */
        .qn-workflow-section {
          padding: 76px 0;
          background: #f7f9fc;
          border-top: 1px solid #e2e8f0;
          border-bottom: 1px solid #e2e8f0;
        }
        .qn-step-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          padding: 26px;
          box-shadow: 0 10px 26px rgba(15, 23, 42, 0.04);
        }
        .qn-step-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .qn-step-num {
          font-size: 28px;
          font-weight: 900;
          color: #dbeafe;
        }
        .qn-step-ico {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #eff6ff;
          color: #2563eb;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
        }
        .qn-step-card h3 {
          font-size: 18px;
          font-weight: 800;
          color: #0b1120;
          margin-bottom: 8px;
        }
        .qn-step-card p {
          font-size: 14px;
          color: #475569;
          line-height: 1.65;
          margin: 0;
        }

        /* INDUSTRIES SHOWCASE */
        .qn-ind-title {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
          font-weight: 900;
          letter-spacing: -0.8px;
          color: #0b1120;
          margin-bottom: 10px;
        }
        .qn-ind-sub {
          color: #475569;
          font-size: 15px;
          line-height: 1.65;
          margin-bottom: 20px;
        }
        .qn-ind-tabs {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .qn-ind-tab {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: #1e293b;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
        }
        .qn-ind-tab.active {
          background: #ffffff;
          border-color: #2563eb;
          box-shadow: 0 8px 20px rgba(37, 99, 235, 0.1);
          color: #2563eb;
        }
        .qn-ind-tab-ico {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          flex-shrink: 0;
        }
        .qn-ind-detail-card {
          padding: 34px;
          border-radius: 22px;
          background: linear-gradient(145deg, #f8fafc 0%, #ffffff 100%);
          border: 1px solid #dbe4f0;
          box-shadow: 0 18px 45px rgba(15, 23, 42, 0.06);
        }
        .qn-ind-badge {
          display: inline-block;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 800;
          margin-bottom: 12px;
        }
        .qn-ind-detail-card h3 {
          font-size: 24px;
          font-weight: 900;
          color: #0b1120;
          margin-bottom: 10px;
        }
        .qn-ind-detail-card p {
          font-size: 15px;
          line-height: 1.7;
          color: #475569;
          margin-bottom: 20px;
        }
        .qn-ind-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 24px;
        }
        .qn-ind-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 10px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          font-size: 13px;
          font-weight: 700;
          color: #1e293b;
        }
        .qn-ind-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        /* BOTTOM CONVERSION BAND */
        .qn-cta-band {
          padding: 20px 0 76px;
          background: #ffffff;
        }
        .qn-cta-surface {
          border-radius: 24px;
          padding: 42px;
          background: linear-gradient(135deg, #0b1120 0%, #1d4ed8 100%);
          color: #ffffff;
          box-shadow: 0 22px 50px rgba(29, 78, 216, 0.22);
        }
        .qn-cta-kicker {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
          color: #93c5fd;
          margin-bottom: 8px;
        }
        .qn-cta-surface h2 {
          font-size: clamp(1.6rem, 3vw, 2.25rem);
          font-weight: 900;
          margin-bottom: 8px;
        }
        .qn-cta-surface p {
          margin: 0;
          color: #dbeafe;
          font-size: 15px;
          line-height: 1.65;
        }
        .qn-cta-white {
          padding: 13px 24px;
          border-radius: 12px;
          border: none;
          background: #ffffff;
          color: #0b1120;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
        }
        .qn-cta-outline-white {
          padding: 13px 24px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.45);
          background: rgba(255,255,255,0.1);
          color: #ffffff;
          font-size: 14px;
          font-weight: 800;
        }
        .qn-cta-outline-white:hover {
          background: rgba(255,255,255,0.2);
          color: #ffffff;
        }

        /* FOOTER */
        .qn-footer {
          background: #0b1120;
          color: #cbd5e1;
          padding-top: 64px;
        }
        .qn-footer-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }
        .qn-footer-logo {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          overflow: hidden;
        }
        .qn-footer-brand strong {
          display: block;
          font-size: 19px;
          font-weight: 900;
          color: #ffffff;
        }
        .qn-footer-brand strong span { color: #60a5fa; }
        .qn-footer-brand small { display: block; font-size: 11px; color: #94a3b8; }
        .qn-footer-desc {
          font-size: 13.5px;
          line-height: 1.75;
          color: #94a3b8;
          max-width: 340px;
          margin-bottom: 20px;
        }
        .qn-footer-socials {
          display: flex;
          gap: 10px;
        }
        .qn-f-soc {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.12);
          color: #ffffff;
          transition: all 0.2s ease;
        }
        .qn-f-soc:hover {
          color: #ffffff;
          transform: translateY(-2px);
        }
        .qn-f-soc.social-facebook:hover { background: #1877f2; border-color: #1877f2; }
        .qn-f-soc.social-instagram:hover { background: linear-gradient(135deg, #f59e0b, #e1306c, #833ab4); border-color: #e1306c; }
        .qn-f-soc.social-youtube:hover { background: #dc2626; border-color: #dc2626; }
        .qn-f-soc.social-twitter:hover { background: #1e293b; border-color: #475569; }
        .qn-footer h4 {
          font-size: 15px;
          font-weight: 800;
          color: #ffffff;
          margin-bottom: 16px;
        }
        .qn-footer-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .qn-footer-list a,
        .qn-footer-link-btn {
          color: #cbd5e1;
          font-size: 13.5px;
          transition: color 0.2s ease;
          background: transparent;
          border: none;
          padding: 0;
          text-align: left;
          cursor: pointer;
        }
        .qn-footer-list a:hover,
        .qn-footer-link-btn:hover { color: #60a5fa; }
        .qn-footer-contacts {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .qn-contact-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.09);
          color: #f8fafc;
          transition: border-color 0.2s ease, background 0.2s ease;
        }
        .qn-contact-card:not(.static):hover {
          background: rgba(37,99,235,0.16);
          border-color: rgba(96,165,250,0.45);
          color: #ffffff;
        }
        .qn-cc-ico {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          background: rgba(37, 99, 235, 0.22);
          color: #60a5fa;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .qn-contact-card small {
          display: block;
          font-size: 10.5px;
          color: #94a3b8;
        }
        .qn-contact-card strong {
          display: block;
          font-size: 13px;
          font-weight: 700;
          word-break: break-word;
        }
        .qn-footer-bottom {
          border-top: 1px solid rgba(255,255,255,0.09);
          padding: 18px 0;
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 12.5px;
          color: #94a3b8;
        }

        /* ALL-DEVICE RESPONSIVE RULES */
        @media (max-width: 991px) {
          .qn-bento-grid {
            grid-template-columns: 1fr 1fr;
          }
          .qn-bento-wide,
          .qn-bento-accent {
            grid-column: span 2;
          }
          .qn-hero { padding: 36px 0 56px; }
          .qn-section,
          .qn-workflow-section { padding: 56px 0; }
        }

        @media (max-width: 767px) {
          .qn-navbar { height: 62px; }
          .qn-brand-sub { display: none; }
          .qn-solution-strip {
            padding: 18px;
          }
          .qn-solution-buttons {
            width: 100%;
          }
          .qn-action-demo,
          .qn-action-order {
            width: 100%;
          }
          .qn-bento-grid {
            grid-template-columns: 1fr;
          }
          .qn-bento-wide,
          .qn-bento-accent {
            grid-column: span 1;
          }
          .qn-hero-proof-grid {
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
          }
          .qn-hero-proof-grid strong { font-size: 17px; }
          .qn-ind-detail-card { padding: 22px; }
          .qn-cta-surface { padding: 26px 20px; }
          .qn-footer-bottom {
            flex-direction: column;
            text-align: center;
          }
        }

        @media (max-width: 480px) {
          .qn-utility-link span { font-size: 11px; }
          .qn-hero-cta-row { flex-direction: column; }
          .qn-hero-btn-dark,
          .qn-hero-btn-light {
            width: 100%;
            justify-content: center;
          }
          .qn-hero-proof-grid {
            grid-template-columns: 1fr;
          }
          .qn-stock-cards,
          .qn-report-summary {
            grid-template-columns: 1fr;
          }
          .qn-console-chrome {
            padding: 10px 12px;
          }
          .qn-chrome-tab {
            padding: 5px 9px;
            font-size: 11px;
          }
        }
      `}</style>
    </>
  );
};

export default Home;
