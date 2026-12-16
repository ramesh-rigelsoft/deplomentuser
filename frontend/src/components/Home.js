import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import QunicLogo from "./QunicLogo";
import DemoBookingModal from "./DemoBookingModal";
import SeoHead from "./SeoHead";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import {
  SITE_META,
  SOLUTION_PAGES,
  STATIC_SEO_PAGES,
  getOrganizationSchema,
  getSoftwareApplicationSchema,
  getWebsiteSchema,
} from "../seo/seoHelpers";
import "../css/homeSaas.css";

const CONTACT_EMAIL = "support@qunicapp.com";
const CONTACT_MOBILE = "9872904782";
const CONTACT_MOBILE_DISPLAY = "+91 98729 04782";
const CONTACT_ADDRESS = "Business Park, Sector 19, India";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About Us" },
  { id: "products", label: "Product" },
  { id: "gallery", label: "Gallery" },
  { id: "contact", label: "Contact Us" },
];

const HERO_SLIDES = [
  {
    id: "mobile",
    kicker: "01 / 05 • MOBILE RETAIL",
    title: "Mobile Inventory Management",
    caption: "Track dual-IMEI stock, RAM/storage variants, and branch transfers in real time.",
    image: "/images/mobile-inventory-dashboard.webp",
    alt: "Qunic App mobile inventory management dashboard",
  },
  {
    id: "laptop",
    kicker: "02 / 05 • IT & COMPUTERS",
    title: "Laptop Inventory Management",
    caption: "Manage CPU/RAM/SSD configurations, serial warranties, and B2B purchase orders.",
    image: "/images/laptop-inventory-management.webp",
    alt: "Qunic App laptop inventory management dashboard",
  },
  {
    id: "appliances",
    kicker: "03 / 05 • CONSUMER DURABLES",
    title: "Home Appliance Inventory",
    caption: "Control showroom & godown units for ACs, TVs, refrigerators, and washers.",
    image: "/images/home-appliance-inventory.webp",
    alt: "Qunic App home appliance inventory management dashboard",
  },
  {
    id: "employees",
    kicker: "04 / 05 • TEAM OPERATIONS",
    title: "Employee & Attendance Management",
    caption: "Organize staff roles, counter permissions, daily check-ins, and attendance logs.",
    image: "/images/employee-attendance-management.webp",
    alt: "Qunic App employee and attendance management dashboard",
  },
  {
    id: "dashboard",
    kicker: "05 / 05 • UNIFIED SUITE",
    title: "Complete Business / Inventory Dashboard",
    caption: "Real-time GST billing, live stock health, repair jobs, and multi-branch reports.",
    image: "/images/mobile-shop-software-og.webp",
    alt: "Qunic App complete business and inventory dashboard",
  },
];

const ABOUT_BENEFITS = [
  { icon: "fa-shield", text: "Secure Data Management" },
  { icon: "fa-cubes", text: "Easy Inventory Management" },
  { icon: "fa-line-chart", text: "Sales & Stock Tracking" },
  { icon: "fa-users", text: "Employee Management" },
  { icon: "fa-calendar-check-o", text: "Attendance Management" },
  { icon: "fa-bar-chart", text: "Business Reports" },
  { icon: "fa-magic", text: "User-Friendly Interface" },
  { icon: "fa-cloud", text: "Reliable & Scalable Platform" },
];

const PRODUCT_CARDS = [
  {
    title: "Mobile Inventory Software Management",
    desc: "Manage mobile stock, IMEI, purchase, sales, inventory and business operations.",
    icon: "fa-mobile",
    to: "/mobile-inventory-software",
    cta: "Learn More",
  },
  {
    title: "Laptop Inventory Software Management",
    desc: "Manage laptop inventory, specifications, stock, sales and purchase efficiently.",
    icon: "fa-laptop",
    to: "/barcode-inventory-software",
    cta: "Learn More",
  },
  {
    title: "Home Appliance Inventory Software Management",
    desc: "Manage refrigerators, TVs, washing machines, ACs and other home appliances.",
    icon: "fa-television",
    to: "/mobile-shop-pos",
    cta: "Learn More",
  },
  {
    title: "Employee Management",
    desc: "Manage employees, employee information, roles and business activities.",
    icon: "fa-id-badge",
    action: "demo",
    cta: "Request Demo",
  },
  {
    title: "Attendance Management",
    desc: "Track employee attendance and maintain organized attendance records.",
    icon: "fa-clock-o",
    action: "demo",
    cta: "Request Demo",
  },
];

const GALLERY_ITEMS = [
  {
    title: "Dashboard",
    category: "Business Overview",
    src: "/images/mobile-shop-software-og.webp",
    alt: "Qunic App unified business dashboard",
  },
  {
    title: "Mobile Inventory",
    category: "IMEI & Variant Stock",
    src: "/images/mobile-inventory-dashboard.webp",
    alt: "Qunic App mobile inventory management screen",
  },
  {
    title: "Laptop Inventory",
    category: "Specs & Serial Control",
    src: "/images/laptop-inventory-management.webp",
    alt: "Qunic App laptop inventory management screen",
  },
  {
    title: "Home Appliance Inventory",
    category: "Showroom & Godown",
    src: "/images/home-appliance-inventory.webp",
    alt: "Qunic App home appliance inventory screen",
  },
  {
    title: "Sales Screen",
    category: "Fast GST POS Billing",
    src: "/images/mobile-shop-billing-invoice.webp",
    alt: "Qunic App fast GST sales billing screen",
  },
  {
    title: "Employee Management",
    category: "Staff & Role Permissions",
    src: "/images/employee-attendance-management.webp",
    alt: "Qunic App employee management screen",
  },
  {
    title: "Attendance",
    category: "Check-In & Shift Register",
    src: "/images/attendance-tracking-register.webp",
    alt: "Qunic App staff attendance tracking screen",
  },
  {
    title: "Reports",
    category: "Revenue, GST & Margin",
    src: "/images/business-reports-analytics.webp",
    alt: "Qunic App business reports and analytics screen",
  },
];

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

const generateUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "cnt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 10);
};

const SocialSvgIcon = ({ type, size = 16 }) => {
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

const INITIAL_CONTACT = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const Home = () => {
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("home");

  // 5-Image Hero Slider
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  // Gallery Lightbox
  const [lightboxIdx, setLightboxIdx] = useState(null);

  // Legal Policy Modal (Privacy / Terms)
  const [legalDoc, setLegalDoc] = useState(null);

  // Contact Form State (wired to existing ENDPOINT.DEMO_REQUESTS API)
  const [contactForm, setContactForm] = useState(INITIAL_CONTACT);
  const [contactErrors, setContactErrors] = useState({});
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSuccessData, setContactSuccessData] = useState(null);
  const idempotencyKeyRef = useRef(generateUuid());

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

  // Sticky navbar elevation + active section tracking
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
      const scrollPos = window.scrollY + 130;
      for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_ITEMS[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveNav(NAV_ITEMS[i].id);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Subtle scroll-reveal observer
  useEffect(() => {
    const nodes = document.querySelectorAll(".qns-reveal");
    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  // Auto-advance hero slider unless paused
  useEffect(() => {
    if (sliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [sliderPaused]);

  // Lightbox keyboard support
  useEffect(() => {
    if (lightboxIdx === null && !legalDoc) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
        setLegalDoc(null);
      } else if (lightboxIdx !== null && e.key === "ArrowRight") {
        setLightboxIdx((prev) => (prev + 1) % GALLERY_ITEMS.length);
      } else if (lightboxIdx !== null && e.key === "ArrowLeft") {
        setLightboxIdx((prev) => (prev - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, legalDoc]);

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    setActiveNav(sectionId);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    const nextVal = name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setContactForm((prev) => ({ ...prev, [name]: nextVal }));
    if (contactErrors[name]) {
      setContactErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateContact = () => {
    const errs = {};
    if (!contactForm.name.trim()) errs.name = "Please enter your full name.";
    if (!contactForm.email.trim()) {
      errs.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (!contactForm.phone.trim()) {
      errs.phone = "Please enter your 10-digit mobile number.";
    } else if (!/^[6-9]\d{9}$/.test(contactForm.phone.trim())) {
      errs.phone = "Enter a valid 10-digit mobile number starting with 6–9.";
    }
    if (!contactForm.subject.trim()) errs.subject = "Please enter a subject.";
    if (!contactForm.message.trim()) errs.message = "Please enter your message.";
    setContactErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (contactSubmitting || !validateContact()) return;

    setContactSubmitting(true);
    try {
      const payload = {
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        mobile: contactForm.phone.trim(),
        whatsapp: contactForm.phone.trim(),
        demoMode: "Online",
        productInterest: contactForm.subject.trim(),
        message: contactForm.message.trim(),
        idempotencyKey: idempotencyKeyRef.current,
      };
      const res = await axios.post(ENDPOINT.DEMO_REQUESTS, payload);
      setContactSuccessData(res?.data?.data || { requestNumber: "Submitted" });
      success(res?.data?.message || "Your message has been sent successfully.");
      setContactForm(INITIAL_CONTACT);
      idempotencyKeyRef.current = generateUuid();
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Unable to send inquiry right now. Please try again.";
      fail(msg);
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title={homeSeo.title}
        description={homeSeo.description}
        canonicalPath="/"
        ogImage={SITE_META.defaultOgImage}
        schemas={homeSchemas}
      />

      <div className="qns-page">
        {/* ================= 1. STICKY SAAS HEADER / NAVBAR ================= */}
        <header className={`qns-header ${isScrolled ? "scrolled" : ""}`}>
          <div className="qns-container qns-navbar">
            <a
              href="#home"
              className="qns-brand"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("home");
              }}
            >
              <div className="qns-brand-mark">
                <QunicLogo size="100%" />
              </div>
              <div>
                <div className="qns-brand-name">
                  Qunic<span>App</span>
                </div>
                <div className="qns-brand-tag">Inventory &amp; Business OS</div>
              </div>
            </a>

            <nav className="qns-nav d-none d-lg-flex" aria-label="Primary Navigation">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`qns-nav-link ${activeNav === item.id ? "active" : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="qns-nav-actions">
              <Link to="/book-order" className="qns-btn-outline-sm d-none d-sm-inline-flex">
                <i className="fa fa-shopping-bag" aria-hidden="true" />
                <span>Store</span>
              </Link>
              <Link to="/login" className="qns-btn-primary-sm d-none d-sm-inline-flex">
                <span>Login</span>
                <i className="fa fa-arrow-right" aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="qns-hamburger d-lg-none"
                aria-label="Toggle Navigation Menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                <i className={`fa ${mobileMenuOpen ? "fa-times" : "fa-bars"}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={`qns-mobile-menu d-lg-none ${mobileMenuOpen ? "open" : ""}`}>
            <div className="qns-container py-3">
              <div className="d-flex flex-column gap-1 mb-3">
                {NAV_ITEMS.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`qns-mobile-link ${activeNav === item.id ? "active" : ""}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                ))}
              </div>
              <div className="d-flex gap-2 pt-2 border-top">
                <Link
                  to="/book-order"
                  className="qns-btn-outline-sm flex-fill justify-content-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Hardware Store
                </Link>
                <Link
                  to="/login"
                  className="qns-btn-primary-sm flex-fill justify-content-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* ================= 2. HERO SECTION + 5-IMAGE SLIDER ================= */}
        <section id="home" className="qns-hero">
          <div className="qns-container">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-5">
                <div className="qns-hero-pill">
                  <span className="qns-hero-dot" />
                  <span>Trusted Multi-Branch Retail Cloud</span>
                </div>

                <h1 className="qns-hero-h1">
                  Qunic <span>App</span>
                </h1>

                <h2 className="qns-hero-sub">
                  Mobile, Laptop &amp; Home Appliance Inventory Software Management System
                </h2>

                <p className="qns-hero-desc">
                  Manage your inventory, sales, employees and business operations with a secure,
                  powerful and easy-to-use platform.
                </p>

                <div className="qns-hero-ctas">
                  <button
                    type="button"
                    className="qns-cta-primary"
                    onClick={() => setDemoModalOpen(true)}
                  >
                    <i className="fa fa-calendar-check-o" aria-hidden="true" />
                    <span>Book Free Demo</span>
                  </button>
                  <Link to="/login" className="qns-cta-secondary">
                    <span>Get Started</span>
                    <i className="fa fa-arrow-right" aria-hidden="true" />
                  </Link>
                </div>

                <div className="qns-hero-tags">
                  <span className="qns-hero-tag">
                    <i className="fa fa-mobile" aria-hidden="true" /> Mobile &amp; IMEI
                  </span>
                  <span className="qns-hero-tag">
                    <i className="fa fa-laptop" aria-hidden="true" /> Laptop Specs
                  </span>
                  <span className="qns-hero-tag">
                    <i className="fa fa-television" aria-hidden="true" /> Appliances
                  </span>
                  <span className="qns-hero-tag">
                    <i className="fa fa-users" aria-hidden="true" /> Staff &amp; Attendance
                  </span>
                </div>
              </div>

              {/* 5-Image Interactive Hero Slider */}
              <div className="col-lg-7">
                <div
                  className="qns-slider-shell"
                  onMouseEnter={() => setSliderPaused(true)}
                  onMouseLeave={() => setSliderPaused(false)}
                >
                  <div
                    className="qns-slider-viewport"
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Qunic App Feature Showcase"
                  >
                    {HERO_SLIDES.map((slide, idx) => (
                      <div
                        key={slide.id}
                        className={`qns-slide-item ${idx === activeSlide ? "active" : ""}`}
                        aria-hidden={idx !== activeSlide}
                      >
                        <img
                          src={slide.image}
                          alt={slide.alt}
                          width="1200"
                          height="675"
                          loading={idx === 0 ? "eager" : "lazy"}
                          decoding="async"
                          className="qns-slide-img"
                        />
                        <div className="qns-slide-overlay">
                          <span className="qns-slide-kicker">{slide.kicker}</span>
                          <h3 className="qns-slide-title">{slide.title}</h3>
                          <p className="qns-slide-caption">{slide.caption}</p>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="qns-slider-arrow prev"
                      aria-label="Previous slide"
                      onClick={() =>
                        setActiveSlide(
                          (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                        )
                      }
                    >
                      <i className="fa fa-chevron-left" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="qns-slider-arrow next"
                      aria-label="Next slide"
                      onClick={() =>
                        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
                      }
                    >
                      <i className="fa fa-chevron-right" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="qns-slider-bar">
                    <div className="qns-slider-dots" role="tablist" aria-label="Slide selector">
                      {HERO_SLIDES.map((slide, idx) => (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={idx === activeSlide}
                          aria-label={`Go to ${slide.title}`}
                          className={`qns-slider-dot ${idx === activeSlide ? "active" : ""}`}
                          onClick={() => setActiveSlide(idx)}
                        />
                      ))}
                    </div>

                    <div className="qns-slider-status">
                      <span>{HERO_SLIDES[activeSlide].title}</span>
                      <button
                        type="button"
                        className="qns-pause-btn"
                        onClick={() => setSliderPaused((p) => !p)}
                        aria-label={sliderPaused ? "Play slideshow" : "Pause slideshow"}
                      >
                        <i className={`fa ${sliderPaused ? "fa-play" : "fa-pause"} me-1`} />
                        {sliderPaused ? "Play" : "Pause"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 3. ABOUT US SECTION ================= */}
        <section id="about" className="qns-section">
          <div className="qns-container">
            <div className="row align-items-center g-4 g-lg-5 qns-reveal">
              <div className="col-lg-5">
                <div className="qns-about-visual">
                  <img
                    src="/images/business-reports-analytics.webp"
                    alt="Qunic App secure business and inventory reporting platform"
                    width="1200"
                    height="675"
                    loading="lazy"
                    decoding="async"
                    className="qns-about-img"
                  />
                  <div className="qns-about-metrics">
                    <div className="qns-about-stat">
                      <strong>99.9%</strong>
                      <span>Cloud Uptime</span>
                    </div>
                    <div className="qns-about-stat">
                      <strong>Role Lock</strong>
                      <span>Data Security</span>
                    </div>
                    <div className="qns-about-stat">
                      <strong>GST Ready</strong>
                      <span>Instant Reports</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <span className="qns-eyebrow">ABOUT US</span>
                <h2 className="qns-section-h2">About Qunic App</h2>
                <p className="qns-section-sub mb-4">
                  Qunic App is a trusted and secure business management platform designed to
                  simplify inventory and business operations for mobile, laptop and home appliance
                  businesses.
                </p>

                <div className="row g-3">
                  {ABOUT_BENEFITS.map((item) => (
                    <div key={item.text} className="col-sm-6">
                      <div className="qns-benefit-item">
                        <span className="qns-benefit-ico">
                          <i className={`fa ${item.icon}`} aria-hidden="true" />
                        </span>
                        <span>{item.text}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="d-flex flex-wrap gap-3 mt-4 pt-1">
                  <button
                    type="button"
                    className="qns-cta-primary"
                    onClick={() => setDemoModalOpen(true)}
                  >
                    Schedule Guided Demo
                  </button>
                  <Link to="/about" className="qns-cta-secondary">
                    More About Qunic App →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 4. PRODUCT SECTION ================= */}
        <section id="products" className="qns-section surface">
          <div className="qns-container">
            <div className="qns-section-head centered qns-reveal">
              <span className="qns-eyebrow">PRODUCTS &amp; SOLUTIONS</span>
              <h2 className="qns-section-h2">Our Products &amp; Solutions</h2>
              <p className="qns-section-sub">
                Purpose-built software modules for electronics retailers, multi-branch showrooms,
                and service teams.
              </p>
            </div>

            <div className="row g-4 justify-content-center qns-reveal">
              {PRODUCT_CARDS.map((prod) => (
                <div key={prod.title} className="col-md-6 col-lg-4">
                  <div className="qns-product-card">
                    <div>
                      <div className="qns-product-ico">
                        <i className={`fa ${prod.icon}`} aria-hidden="true" />
                      </div>
                      <h3>{prod.title}</h3>
                      <p>{prod.desc}</p>
                    </div>
                    {prod.to ? (
                      <Link to={prod.to} className="qns-product-link">
                        <span>{prod.cta}</span>
                        <i className="fa fa-arrow-right" aria-hidden="true" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="qns-product-link"
                        onClick={() => setDemoModalOpen(true)}
                      >
                        <span>{prod.cta}</span>
                        <i className="fa fa-arrow-right" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Clean Specialized Module Links (preserving SEO internal linking without card clutter) */}
            <div className="mt-5 pt-4 border-top d-flex flex-wrap align-items-center justify-content-center gap-2 qns-reveal">
              <span className="small fw-bold text-muted me-2">Specialized Workflows:</span>
              {SOLUTION_PAGES.map((sol) => (
                <Link
                  key={sol.slug}
                  to={sol.slug}
                  className="btn btn-sm btn-light border rounded-pill px-3 fw-semibold text-dark"
                >
                  {sol.shortName}
                </Link>
              ))}
              <Link
                to="/blog"
                className="btn btn-sm btn-light border rounded-pill px-3 fw-semibold text-primary"
              >
                Retail Guides &amp; Blog →
              </Link>
            </div>
          </div>
        </section>

        {/* ================= 5. GALLERY SECTION ================= */}
        <section id="gallery" className="qns-section">
          <div className="qns-container">
            <div className="qns-section-head centered qns-reveal">
              <span className="qns-eyebrow">PRODUCT SCREENSHOTS</span>
              <h2 className="qns-section-h2">Qunic App Gallery</h2>
              <p className="qns-section-sub">
                Explore clean, fast interfaces across inventory, billing, employees, attendance,
                and real-time reporting. Click any screen to enlarge.
              </p>
            </div>

            <div className="row g-3 g-md-4 qns-reveal">
              {GALLERY_ITEMS.map((item, idx) => (
                <div key={item.title} className="col-sm-6 col-lg-3">
                  <button
                    type="button"
                    className="qns-gallery-card"
                    onClick={() => setLightboxIdx(idx)}
                    aria-label={`View ${item.title} screenshot`}
                  >
                    <div className="qns-gallery-media">
                      <img
                        src={item.src}
                        alt={item.alt}
                        width="1200"
                        height="675"
                        loading="lazy"
                        decoding="async"
                        className="qns-gallery-img"
                      />
                      <span className="qns-gallery-zoom-badge">
                        <i className="fa fa-expand" aria-hidden="true" />
                      </span>
                      <div className="qns-gallery-overlay">
                        <strong>{item.title}</strong>
                        <span>{item.category}</span>
                      </div>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= 6. CONTACT US SECTION ================= */}
        <section id="contact" className="qns-section surface">
          <div className="qns-container">
            <div className="qns-section-head centered qns-reveal">
              <span className="qns-eyebrow">GET IN TOUCH</span>
              <h2 className="qns-section-h2">Contact Us</h2>
              <p className="qns-section-sub">
                Have questions about Qunic App? Our team is ready to help you.
              </p>
            </div>

            <div className="row g-4 align-items-stretch qns-reveal">
              <div className="col-lg-5 d-flex flex-column gap-3">
                <div className="qns-contact-card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h3 className="fs-4 fw-bold mb-2 text-dark">Speak with Qunic App Support</h3>
                    <p className="small text-secondary mb-4">
                      Reach our product specialists for store demos, multi-branch onboarding,
                      inventory migration, or POS hardware inquiries.
                    </p>

                    <div className="d-grid gap-3">
                      <a href={`mailto:${CONTACT_EMAIL}`} className="qns-info-tile">
                        <span className="qns-info-ico">
                          <i className="fa fa-envelope-o" aria-hidden="true" />
                        </span>
                        <div>
                          <small className="d-block text-muted fw-semibold">Email Support</small>
                          <strong className="text-dark">{CONTACT_EMAIL}</strong>
                        </div>
                      </a>

                      <a href={`tel:+91${CONTACT_MOBILE}`} className="qns-info-tile">
                        <span className="qns-info-ico">
                          <i className="fa fa-phone" aria-hidden="true" />
                        </span>
                        <div>
                          <small className="d-block text-muted fw-semibold">Phone / WhatsApp</small>
                          <strong className="text-dark">{CONTACT_MOBILE_DISPLAY}</strong>
                        </div>
                      </a>

                      <div className="qns-info-tile">
                        <span className="qns-info-ico">
                          <i className="fa fa-map-marker" aria-hidden="true" />
                        </span>
                        <div>
                          <small className="d-block text-muted fw-semibold">Office Address</small>
                          <strong className="text-dark">{CONTACT_ADDRESS}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-top d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm fw-bold rounded-3 px-3 py-2"
                      onClick={() => setDemoModalOpen(true)}
                    >
                      <i className="fa fa-calendar-check-o me-1" /> Book Detailed Demo
                    </button>
                    <Link
                      to="/book-order"
                      className="btn btn-outline-dark btn-sm fw-bold rounded-3 px-3 py-2"
                    >
                      <i className="fa fa-shopping-cart me-1" /> Order POS Hardware
                    </Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <div className="qns-contact-card h-100">
                  {contactSuccessData ? (
                    <div className="text-center py-4">
                      <div
                        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
                        style={{
                          width: 64,
                          height: 64,
                          background: "#dcfce7",
                          color: "#16a34a",
                          fontSize: 28,
                        }}
                      >
                        <i className="fa fa-check" aria-hidden="true" />
                      </div>
                      <h3 className="fs-4 fw-bold text-dark mb-2">
                        Thank You! Inquiry Received
                      </h3>
                      <p className="text-secondary small mb-3">
                        Reference ID:{" "}
                        <strong className="text-primary">
                          {contactSuccessData.requestNumber || "CONFIRMED"}
                        </strong>
                        . Our Qunic App team will contact you shortly.
                      </p>
                      <button
                        type="button"
                        className="qns-cta-primary"
                        onClick={() => setContactSuccessData(null)}
                      >
                        Send Another Message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} noValidate>
                      <h3 className="fs-4 fw-bold text-dark mb-3">Send Us a Message</h3>
                      <div className="row g-3">
                        <div className="col-md-6">
                          <label className="form-label small fw-bold text-dark" htmlFor="cnt-name">
                            Name *
                          </label>
                          <input
                            id="cnt-name"
                            type="text"
                            name="name"
                            className="qns-input"
                            placeholder="Enter your full name"
                            value={contactForm.name}
                            onChange={handleContactChange}
                          />
                          {contactErrors.name && (
                            <small className="text-danger">{contactErrors.name}</small>
                          )}
                        </div>

                        <div className="col-md-6">
                          <label className="form-label small fw-bold text-dark" htmlFor="cnt-email">
                            Email *
                          </label>
                          <input
                            id="cnt-email"
                            type="email"
                            name="email"
                            className="qns-input"
                            placeholder="you@store.com"
                            value={contactForm.email}
                            onChange={handleContactChange}
                          />
                          {contactErrors.email && (
                            <small className="text-danger">{contactErrors.email}</small>
                          )}
                        </div>

                        <div className="col-md-6">
                          <label className="form-label small fw-bold text-dark" htmlFor="cnt-phone">
                            Phone *
                          </label>
                          <input
                            id="cnt-phone"
                            type="tel"
                            name="phone"
                            className="qns-input"
                            placeholder="10-digit mobile number"
                            value={contactForm.phone}
                            onChange={handleContactChange}
                          />
                          {contactErrors.phone && (
                            <small className="text-danger">{contactErrors.phone}</small>
                          )}
                        </div>

                        <div className="col-md-6">
                          <label
                            className="form-label small fw-bold text-dark"
                            htmlFor="cnt-subject"
                          >
                            Subject *
                          </label>
                          <input
                            id="cnt-subject"
                            type="text"
                            name="subject"
                            className="qns-input"
                            placeholder="e.g. Mobile / Laptop / Appliance Demo"
                            value={contactForm.subject}
                            onChange={handleContactChange}
                          />
                          {contactErrors.subject && (
                            <small className="text-danger">{contactErrors.subject}</small>
                          )}
                        </div>

                        <div className="col-12">
                          <label
                            className="form-label small fw-bold text-dark"
                            htmlFor="cnt-message"
                          >
                            Message *
                          </label>
                          <textarea
                            id="cnt-message"
                            name="message"
                            rows={4}
                            className="qns-input"
                            placeholder="Tell us about your store count, products, or questions..."
                            value={contactForm.message}
                            onChange={handleContactChange}
                          />
                          {contactErrors.message && (
                            <small className="text-danger">{contactErrors.message}</small>
                          )}
                        </div>

                        <div className="col-12 pt-1">
                          <button
                            type="submit"
                            className="qns-cta-primary w-100 w-sm-auto"
                            disabled={contactSubmitting}
                          >
                            {contactSubmitting ? (
                              <>
                                <span
                                  className="spinner-border spinner-border-sm"
                                  role="status"
                                  aria-hidden="true"
                                />
                                <span>Submitting...</span>
                              </>
                            ) : (
                              <>
                                <i className="fa fa-paper-plane-o" aria-hidden="true" />
                                <span>Submit Message</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 7. PREMIUM SAAS FOOTER ================= */}
        <footer className="qns-footer">
          <div className="qns-container">
            <div className="row g-4">
              <div className="col-lg-4">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <div className="qns-brand-mark" style={{ width: 38, height: 38 }}>
                    <QunicLogo size="100%" />
                  </div>
                  <div className="fs-5 fw-bold text-white">
                    Qunic<span style={{ color: "#38bdf8" }}>App</span>
                  </div>
                </div>
                <p className="small text-secondary mb-3" style={{ lineHeight: 1.7, maxWidth: 340 }}>
                  Qunic App is a modern inventory and business management platform for mobile,
                  laptop and home appliance businesses.
                </p>
                <div className="d-flex gap-2">
                  {SOCIAL_LINKS.map((soc) => (
                    <a
                      key={soc.key}
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={soc.label}
                      title={soc.label}
                      className="qns-social-btn"
                    >
                      <SocialSvgIcon type={soc.key} size={15} />
                    </a>
                  ))}
                </div>
              </div>

              <div className="col-6 col-md-4 col-lg-2">
                <h4 className="qns-footer-h4">Quick Links</h4>
                <ul className="qns-footer-links">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.id);
                        }}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                  <li>
                    <Link to="/blog">Retail Blog</Link>
                  </li>
                  <li>
                    <Link to="/login">Login</Link>
                  </li>
                </ul>
              </div>

              <div className="col-6 col-md-4 col-lg-3">
                <h4 className="qns-footer-h4">Products</h4>
                <ul className="qns-footer-links">
                  <li>
                    <Link to="/mobile-inventory-software">Mobile Inventory Management</Link>
                  </li>
                  <li>
                    <Link to="/barcode-inventory-software">Laptop Inventory Management</Link>
                  </li>
                  <li>
                    <Link to="/mobile-shop-pos">Home Appliance Management</Link>
                  </li>
                  <li>
                    <button type="button" onClick={() => setDemoModalOpen(true)}>
                      Employee Management
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setDemoModalOpen(true)}>
                      Attendance Management
                    </button>
                  </li>
                </ul>
              </div>

              <div className="col-md-4 col-lg-3">
                <h4 className="qns-footer-h4">Contact</h4>
                <ul className="qns-footer-links">
                  <li>
                    <a href={`tel:+91${CONTACT_MOBILE}`}>
                      <i className="fa fa-phone me-2 text-info" aria-hidden="true" />
                      {CONTACT_MOBILE_DISPLAY}
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${CONTACT_EMAIL}`}>
                      <i className="fa fa-envelope-o me-2 text-info" aria-hidden="true" />
                      {CONTACT_EMAIL}
                    </a>
                  </li>
                  <li className="small text-secondary">
                    <i className="fa fa-map-marker me-2 text-info" aria-hidden="true" />
                    {CONTACT_ADDRESS}
                  </li>
                  <li>
                    <Link to="/book-order">Hardware &amp; Software Store</Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="qns-footer-bottom">
              <span>© 2026 Qunic App. All Rights Reserved.</span>
              <div className="d-flex align-items-center gap-3">
                <button
                  type="button"
                  className="qns-footer-legal-btn"
                  onClick={() => setLegalDoc("privacy")}
                >
                  Privacy Policy
                </button>
                <span aria-hidden="true">•</span>
                <button
                  type="button"
                  className="qns-footer-legal-btn"
                  onClick={() => setLegalDoc("terms")}
                >
                  Terms &amp; Conditions
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Existing Demo Booking Modal (Reused) */}
      <DemoBookingModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />

      {/* Interactive Gallery Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="qns-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={GALLERY_ITEMS[lightboxIdx].title}
          onClick={() => setLightboxIdx(null)}
        >
          <div className="qns-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between text-white mb-2 px-1">
              <div>
                <strong className="d-block">{GALLERY_ITEMS[lightboxIdx].title}</strong>
                <small className="text-info">{GALLERY_ITEMS[lightboxIdx].category}</small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-light rounded-circle"
                aria-label="Close gallery preview"
                onClick={() => setLightboxIdx(null)}
                style={{ width: 34, height: 34, padding: 0 }}
              >
                <i className="fa fa-times" aria-hidden="true" />
              </button>
            </div>
            <img
              src={GALLERY_ITEMS[lightboxIdx].src}
              alt={GALLERY_ITEMS[lightboxIdx].alt}
              className="qns-lightbox-img"
            />
            <div className="d-flex justify-content-between align-items-center mt-3">
              <button
                type="button"
                className="btn btn-sm btn-outline-light px-3"
                onClick={() =>
                  setLightboxIdx(
                    (prev) => (prev - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length
                  )
                }
              >
                ← Previous
              </button>
              <span className="small text-secondary">
                {lightboxIdx + 1} / {GALLERY_ITEMS.length}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-light px-3"
                onClick={() =>
                  setLightboxIdx((prev) => (prev + 1) % GALLERY_ITEMS.length)
                }
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy & Terms Modal */}
      {legalDoc && (
        <div
          className="qns-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={legalDoc === "privacy" ? "Privacy Policy" : "Terms and Conditions"}
          onClick={() => setLegalDoc(null)}
        >
          <div
            className="bg-white rounded-4 p-4 shadow-lg"
            style={{ maxWidth: 620, width: "100%" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between border-bottom pb-3 mb-3">
              <h3 className="fs-5 fw-bold text-dark m-0">
                {legalDoc === "privacy" ? "Qunic App — Privacy Policy" : "Qunic App — Terms & Conditions"}
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-light rounded-circle"
                aria-label="Close"
                onClick={() => setLegalDoc(null)}
              >
                <i className="fa fa-times" aria-hidden="true" />
              </button>
            </div>
            {legalDoc === "privacy" ? (
              <div className="small text-secondary" style={{ lineHeight: 1.7 }}>
                <p>
                  Qunic App respects business confidentiality and protects store inventory, billing,
                  customer, and employee records using authenticated cloud access controls.
                </p>
                <p className="mb-0">
                  Contact details submitted via demo or support forms are used strictly for product
                  onboarding and technical support ({CONTACT_EMAIL} • {CONTACT_MOBILE_DISPLAY}).
                </p>
              </div>
            ) : (
              <div className="small text-secondary" style={{ lineHeight: 1.7 }}>
                <p>
                  Qunic App software licenses and connected POS hardware are provisioned per active
                  subscription plan with role-based store owner administration.
                </p>
                <p className="mb-0">
                  For enterprise licensing, multi-branch setup, or billing support, contact{" "}
                  <strong>{CONTACT_EMAIL}</strong>.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Home;
