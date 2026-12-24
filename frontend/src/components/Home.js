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

const HOME_STYLES = `
@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Sans:wght@400;500;600;700&display=swap");

/* ---------- Tokens ---------- */
.qns-page {
  --ink: #0e1a2b;
  --ink-2: #44546a;
  --ink-3: #6b7a90;
  --brand: #1740d8;
  --brand-dark: #0f2fa8;
  --brand-tint: #e8eeff;
  --tag: #ffb703;
  --paper: #ffffff;
  --surface: #f4f6fa;
  --line: #dfe5ee;
  --ok: #16a34a;
  --danger: #c62828;
  --radius-s: 8px;
  --radius-m: 12px;
  --radius-l: 20px;
  --shadow-s: 0 1px 2px rgba(14, 26, 43, 0.06);
  --shadow-l: 0 24px 60px -24px rgba(14, 26, 43, 0.35);
  --font-head: "Bricolage Grotesque", "DM Sans", system-ui, sans-serif;
  --font-body: "DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif;

  font-family: var(--font-body);
  color: var(--ink);
  background: var(--paper);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.qns-page *,
.qns-page *::before,
.qns-page *::after { box-sizing: border-box; }
.qns-page a { color: inherit; text-decoration: none; }
.qns-page img { max-width: 100%; height: auto; display: block; }
.qns-page button { font-family: inherit; cursor: pointer; }
.qns-page .fa,
.qns-wa-float .fa,
.qns-mobilebar .fa { font-family: "FontAwesome" !important; font-weight: normal !important; }
.qns-page :focus-visible { outline: 3px solid var(--tag); outline-offset: 2px; }
.qns-page h1, .qns-page h2, .qns-page h3, .qns-page h4 { font-family: var(--font-head); color: var(--ink); margin: 0; }
.qns-page ul, .qns-page ol { margin: 0; padding: 0; list-style: none; }

.qns-container { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 20px; }
@media (min-width: 992px) { .qns-container { padding: 0 32px; } }

/* ---------- Header ---------- */
.qns-header {
  position: sticky; top: 0; z-index: 1000;
  background: #ffffff;
  border-bottom: 1px solid #eef2f7;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.qns-header.scrolled {
  border-color: var(--line);
  box-shadow: 0 10px 28px -18px rgba(14, 26, 43, 0.22);
}
.qns-navbar { display: flex; align-items: center; justify-content: space-between; height: 78px; gap: 20px; }
.qns-brand { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.qns-brand-mark { width: 38px; height: 38px; flex-shrink: 0; }
.qns-brand-name { font-family: var(--font-head); font-weight: 800; font-size: 1.45rem; line-height: 1; letter-spacing: -0.03em; color: #0a58ca; }
.qns-brand-name span { color: #0a3e8c; }
.qns-brand-tag { font-size: 0.68rem; color: var(--ink-2); font-weight: 500; letter-spacing: 0.01em; margin-top: 3px; }

.qns-nav { align-items: center; gap: 26px; }
@media (max-width: 1199px) { .qns-nav { gap: 16px; } }
.qns-nav-item { position: relative; display: flex; align-items: center; }
.qns-nav-link {
  position: relative;
  display: inline-flex; align-items: center; gap: 5px;
  padding: 8px 2px;
  font-size: 0.95rem; font-weight: 500; color: #182334;
  white-space: nowrap; background: transparent; border: 0;
  transition: color 0.16s ease;
}
@media (max-width: 1199px) { .qns-nav-link { font-size: 0.89rem; } }
.qns-nav-link:hover, .qns-nav-link.active { color: #0a4ca8; }
.qns-nav-link.active { font-weight: 600; }

.qns-dropdown-panel {
  position: absolute; top: calc(100% + 14px); left: 50%; transform: translateX(-50%);
  width: 320px; max-width: calc(100vw - 24px); padding: 10px;
  background: #ffffff; border: 1px solid #e2e8f2; border-radius: 14px;
  box-shadow: 0 22px 48px -18px rgba(14, 26, 43, 0.25);
  z-index: 1100;
}
.qns-dropdown-panel::before {
  content: ""; position: absolute; top: -16px; left: 0; right: 0; height: 16px;
}
.qns-dropdown-link {
  display: flex; align-items: center; justify-content: space-between;
  padding: 9px 12px; border-radius: 9px; font-size: 0.88rem; font-weight: 500; color: var(--ink);
  transition: background 0.14s ease, color 0.14s ease;
}
.qns-dropdown-link:hover { background: #f2f6ff; color: #0a4ca8; }
.qns-dropdown-divider { height: 1px; background: #eef2f7; margin: 6px 8px; }

.qns-nav-actions { display: flex; align-items: center; gap: 18px; flex-shrink: 0; }
.qns-nav-store {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 0.93rem; font-weight: 500; color: #182334; white-space: nowrap;
  transition: color 0.16s ease;
}
.qns-nav-store:hover { color: #0a4ca8; }
.qns-nav-cta {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 11px 28px; min-height: 44px; border-radius: 999px;
  background: #0a4395; color: #ffffff !important; border: 0;
  font-size: 0.94rem; font-weight: 700; white-space: nowrap;
  box-shadow: 0 8px 20px -10px rgba(10, 67, 149, 0.75);
  transition: background 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
}
.qns-nav-cta:hover {
  background: #083578; transform: translateY(-1px);
  box-shadow: 0 12px 24px -10px rgba(10, 67, 149, 0.85);
}

.qns-btn-outline-sm, .qns-btn-primary-sm {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  padding: 8px 16px; min-height: 40px; border-radius: var(--radius-s);
  font-size: 0.88rem; font-weight: 700; white-space: nowrap;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.qns-btn-outline-sm { border: 1.5px solid var(--line); color: var(--ink); background: #fff; }
.qns-btn-outline-sm:hover { border-color: #93b4ff; color: var(--brand); background: var(--brand-tint); }
.qns-btn-primary-sm { background: #0a4395; color: #fff !important; border: 1.5px solid #0a4395; border-radius: 999px; }
.qns-btn-primary-sm:hover { background: #083578; border-color: #083578; }

.qns-hamburger {
  width: 42px; height: 42px; border: 1.5px solid var(--line); background: #fff;
  border-radius: 10px; color: var(--ink);
  display: inline-flex; align-items: center; justify-content: center;
  transition: border-color 0.15s, background 0.15s;
}
.qns-hamburger:hover { border-color: #0a4ca8; background: #f2f6ff; color: #0a4ca8; }
.qns-mobile-menu { max-height: 0; overflow: hidden; background: #fff; transition: max-height 0.25s ease; }
.qns-mobile-menu.open { max-height: 540px; border-top: 1px solid var(--line); box-shadow: 0 16px 32px -18px rgba(14, 26, 43, 0.2); }
.qns-mobile-link { display: flex; align-items: center; justify-content: space-between; padding: 11px 14px; font-weight: 600; color: var(--ink-2); border-radius: 10px; }
.qns-mobile-link.active { color: #0a4ca8; font-weight: 700; background: #f2f6ff; }
.qns-mobile-actions { border-top: 1px solid var(--line); }

/* ---------- Hero (Full-Bleed Cinematic Slider) ---------- */
.qns-hero {
  position: relative;
  background: #060e1d;
  color: #ffffff;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 540px;
}
@media (min-width: 992px) {
  .qns-hero { min-height: clamp(580px, 80vh, 700px); }
}
.qns-hero-bg-layer { position: absolute; inset: 0; z-index: 0; }
.qns-hero-bg-slide {
  position: absolute; inset: 0; opacity: 0; transform: scale(1.03);
  transition: opacity 0.65s ease, transform 1s ease; pointer-events: none;
}
.qns-hero-bg-slide.active { opacity: 1; transform: scale(1); }
.qns-page .qns-hero-bg-img { width: 100%; height: 100%; object-fit: cover; object-position: right center; display: block; }
.qns-hero-scrim {
  position: absolute; inset: 0; z-index: 1;
  background: linear-gradient(90deg, rgba(6, 14, 29, 0.28) 0%, rgba(6, 14, 29, 0.1) 48%, rgba(6, 14, 29, 0) 100%);
}
@media (max-width: 991px) {
  .qns-hero-scrim {
    background: linear-gradient(180deg, rgba(6, 14, 29, 0.22) 0%, rgba(6, 14, 29, 0.34) 100%);
  }
}
.qns-hero-stage {
  position: relative; z-index: 2; flex: 1 0 auto;
  display: flex; align-items: center; padding: 56px 0 48px; touch-action: pan-y;
}
@media (max-width: 767px) { .qns-hero-stage { padding: 40px 0 36px; } }
.qns-hero-content { max-width: 640px; animation: qnsHeroIn 0.42s ease both; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.65); }
@keyframes qnsHeroIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.qns-hero-eyebrow { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.qns-hero-dash { width: 30px; height: 2.5px; background: #38bdf8; flex-shrink: 0; }
.qns-hero-eyebrow-text { font-size: 0.78rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #e2e8f0; }
.qns-page .qns-hero-h1 {
  font-size: clamp(2.15rem, 4.5vw, 3.65rem);
  line-height: 1.08; font-weight: 800; letter-spacing: -0.025em;
  color: #ffffff; margin: 0 0 14px;
}
.qns-hero-sub { font-size: clamp(1rem, 1.65vw, 1.2rem); font-weight: 600; color: #bae6fd; margin: 0 0 10px; line-height: 1.45; }
.qns-hero-desc { font-size: 1rem; color: #cbd5e1; max-width: 52ch; margin: 0 0 28px; line-height: 1.65; }
.qns-hero-ctas { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 20px; }
.qns-hero-wa { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 0.92rem; color: #86efac; }
.qns-hero-wa i { font-size: 1.2rem; }
.qns-hero-wa:hover span { text-decoration: underline; }

.qns-cta-primary, .qns-cta-secondary, .qns-cta-light, .qns-cta-ghost {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 48px; padding: 12px 24px; border-radius: 4px;
  font-size: 0.96rem; font-weight: 700; border: 1.5px solid transparent;
  transition: background 0.18s, border-color 0.18s, color 0.18s, transform 0.15s;
}
.qns-cta-primary { background: var(--brand); color: #fff; box-shadow: 0 12px 26px -10px rgba(23, 64, 216, 0.85); }
.qns-cta-primary:hover { background: var(--brand-dark); transform: translateY(-1px); }
.qns-cta-primary:disabled { opacity: 0.7; cursor: not-allowed; }
.qns-cta-secondary { background: transparent; color: #ffffff; border-color: rgba(255, 255, 255, 0.5); }
.qns-cta-secondary:hover { border-color: #ffffff; background: rgba(255, 255, 255, 0.1); color: #ffffff; transform: translateY(-1px); }
.qns-section .qns-cta-secondary { color: var(--ink); border-color: var(--line); background: #ffffff; }
.qns-section .qns-cta-secondary:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-tint); }
.qns-cta-light { background: var(--tag); color: var(--ink); border-radius: var(--radius-m); }
.qns-cta-light:hover { background: #ffc233; }
.qns-cta-ghost { color: #fff; border-color: rgba(255, 255, 255, 0.45); background: transparent; border-radius: var(--radius-m); }
.qns-cta-ghost:hover { border-color: #fff; }

/* Signature Bottom 01-05 Tab Strip */
.qns-hero-bottom-bar {
  position: relative; z-index: 3;
  background: rgba(6, 14, 29, 0.56); backdrop-filter: blur(8px);
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}
.qns-hero-bar-inner { display: flex; align-items: stretch; justify-content: space-between; gap: 16px; }
.qns-hero-tabs { flex: 1 1 auto; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.qns-hero-tab {
  position: relative; background: transparent; border: 0; padding: 18px 14px 18px 0;
  text-align: left; display: flex; align-items: center; gap: 9px;
  color: #cbd5e1; transition: color 0.18s;
}
.qns-hero-tab:hover { color: #ffffff; }
.qns-hero-tab.active { color: #ffffff; }
.qns-hero-tab-track {
  position: absolute; top: 0; left: 0; right: 16px; height: 3px;
  background: transparent; overflow: hidden;
}
.qns-hero-tab.active .qns-hero-tab-track { background: rgba(255, 255, 255, 0.18); }
.qns-hero-tab-fill { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, var(--brand), #38bdf8); }
.qns-hero-tab.active .qns-hero-tab-fill.animating { animation: qnsSlideProgress 4s linear forwards; }
.qns-hero-tab.active .qns-hero-tab-fill.paused { width: 100%; }
@keyframes qnsSlideProgress { from { width: 0%; } to { width: 100%; } }
.qns-hero-tab-num { font-size: 0.78rem; font-weight: 700; color: #64748b; font-variant-numeric: tabular-nums; }
.qns-hero-tab.active .qns-hero-tab-num { color: #38bdf8; }
.qns-hero-tab-label { font-size: 0.85rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qns-hero-controls { display: flex; align-items: center; gap: 8px; padding: 12px 0; flex-shrink: 0; }
.qns-cine-ctrl-btn {
  width: 40px; height: 40px; border-radius: 3px;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.24);
  color: #e2e8f0; display: inline-flex; align-items: center; justify-content: center; font-size: 0.88rem;
  transition: background 0.18s, border-color 0.18s, color 0.18s;
}
.qns-cine-ctrl-btn:hover { background: var(--brand); border-color: var(--brand); color: #ffffff; }
@media (max-width: 991px) {
  .qns-hero-tabs { display: flex; overflow-x: auto; scrollbar-width: none; gap: 14px; }
  .qns-hero-tabs::-webkit-scrollbar { display: none; }
  .qns-hero-tab { flex: 0 0 auto; padding: 14px 4px; }
  .qns-hero-tab-track { right: 0; }
}
@media (max-width: 575px) {
  .qns-hero-tabs { gap: 6px; }
  .qns-hero-tab-label { display: none; }
  .qns-hero-tab { padding: 14px 8px; }
  .qns-cine-ctrl-btn { width: 36px; height: 36px; }
}

/* ---------- Trust strip ---------- */
.qns-trust { border-block: 1px solid var(--line); background: #fff; }
.qns-trust-list { display: grid; grid-template-columns: repeat(2, 1fr); }
@media (min-width: 992px) { .qns-trust-list { grid-template-columns: repeat(4, 1fr); } }
.qns-trust-list li { display: flex; align-items: center; gap: 14px; padding: 20px 16px; border-bottom: 1px solid var(--line); }
.qns-trust-list li:nth-child(odd) { border-right: 1px solid var(--line); }
.qns-trust-list li:nth-last-child(-n + 2) { border-bottom: 0; }
@media (min-width: 992px) {
  .qns-trust-list li { border-bottom: 0; border-right: 1px solid var(--line); padding: 24px 20px; }
  .qns-trust-list li:last-child { border-right: 0; }
  .qns-trust-list li:nth-child(odd) { border-right: 1px solid var(--line); }
}
.qns-trust-list i { font-size: 1.4rem; color: var(--brand); width: 28px; text-align: center; }
.qns-trust-list strong { display: block; font-size: 0.95rem; }
.qns-trust-list span { display: block; font-size: 0.82rem; color: var(--ink-3); }

/* ---------- Sections ---------- */
.qns-section { padding: 68px 0; }
@media (min-width: 992px) { .qns-section { padding: 92px 0; } }
.qns-section.surface { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.qns-section-head { max-width: 680px; margin-bottom: 42px; }
.qns-section-head.centered { margin-left: auto; margin-right: auto; text-align: center; }
.qns-section-head.centered .qns-section-sub { margin-left: auto; margin-right: auto; }
.qns-eyebrow-pill {
  display: inline-block; font-size: 0.74rem; font-weight: 800; letter-spacing: 0.09em;
  text-transform: uppercase; color: var(--brand); background: var(--brand-tint);
  border: 1px solid #c7d6ff; border-radius: 999px; padding: 5px 12px; margin-bottom: 12px;
}
.qns-section-h2 { font-size: clamp(1.7rem, 3.1vw, 2.35rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.16; margin-bottom: 12px; }
.qns-section-sub { color: var(--ink-2); font-size: 1.02rem; max-width: 60ch; }

/* About (Elevated Split Showcase) */
.qns-about-visual {
  border-radius: var(--radius-l); overflow: hidden;
  background: linear-gradient(155deg, #0b1628 0%, #152b54 100%);
  padding: 14px; border: 1px solid rgba(23, 64, 216, 0.22);
  box-shadow: var(--shadow-l);
}
.qns-about-img { width: 100%; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.14); }
.qns-about-stats {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px;
}
@media (max-width: 479.98px) {
  .qns-about-stats { grid-template-columns: repeat(auto-fit, minmax(min(100%, 95px), 1fr)); }
  .qns-navbar { height: 64px; gap: 8px; }
  .qns-brand-tag { display: none; }
  .qns-brand-name { font-size: 1.2rem; }
  .qns-nav-actions { gap: 8px; }
  .qns-nav-cta { padding: 8px 16px; min-height: 38px; font-size: 0.84rem; }
  .qns-container { padding: 0 14px; }
}
.qns-about-stat {
  background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px; padding: 10px 8px; text-align: center; color: #fff;
}
.qns-about-stat strong { display: block; font-size: 0.96rem; font-weight: 800; color: #7dd3fc; }
.qns-about-stat span { display: block; font-size: 0.72rem; color: #cbd5e1; font-weight: 500; }

.qns-benefit-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
@media (min-width: 576px) { .qns-benefit-grid { grid-template-columns: 1fr 1fr; } }
.qns-benefit-item {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  background: #ffffff; border: 1px solid var(--line); border-radius: 12px;
  font-weight: 600; font-size: 0.92rem; color: var(--ink);
  box-shadow: 0 2px 8px rgba(14, 26, 43, 0.03);
  transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
}
.qns-benefit-item:hover {
  border-color: #93b4ff; transform: translateY(-2px);
  box-shadow: 0 10px 22px -12px rgba(23, 64, 216, 0.35);
}
.qns-benefit-ico {
  width: 38px; height: 38px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 10px; background: var(--brand-tint); color: var(--brand);
}

/* Products (Modern Elevated Bento Cards) */
.qns-product-card {
  position: relative; height: 100%; display: flex; flex-direction: column; justify-content: space-between; gap: 22px;
  padding: 28px; background: #fff; border: 1px solid var(--line); border-radius: 16px;
  box-shadow: 0 6px 20px -14px rgba(14, 26, 43, 0.2);
  overflow: hidden;
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.qns-product-card::before {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: linear-gradient(90deg, var(--brand), #38bdf8);
  opacity: 0; transition: opacity 0.2s ease;
}
.qns-product-card:hover {
  border-color: #93b4ff; transform: translateY(-4px);
  box-shadow: 0 20px 36px -20px rgba(23, 64, 216, 0.35);
}
.qns-product-card:hover::before { opacity: 1; }
.qns-product-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.qns-product-ico {
  width: 50px; height: 50px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--brand); background: var(--brand-tint); border-radius: 12px;
}
.qns-product-tag {
  font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;
  color: var(--brand); background: var(--brand-tint); border-radius: 999px; padding: 4px 10px;
}
.qns-product-card h3 { font-size: 1.18rem; font-weight: 700; margin-bottom: 10px; line-height: 1.3; }
.qns-product-card p { color: var(--ink-2); font-size: 0.94rem; margin: 0; line-height: 1.6; }
.qns-product-link { display: inline-flex; align-items: center; gap: 7px; border: 0; background: none; padding: 0; font-weight: 700; font-size: 0.93rem; color: var(--brand); }
.qns-product-link:hover span { text-decoration: underline; }
.qns-chip-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; margin-top: 40px; padding-top: 28px; border-top: 1px solid var(--line); }
.qns-chip-label { font-size: 0.88rem; font-weight: 700; color: var(--ink-3); margin-right: 6px; }
.qns-chip { padding: 7px 14px; border: 1px solid var(--line); background: #fff; border-radius: 999px; font-size: 0.88rem; font-weight: 600; color: var(--ink); }
.qns-chip:hover { border-color: var(--brand); color: var(--brand); }
.qns-chip.strong { color: var(--brand); border-color: var(--brand); }

/* How it works (real sequence) */
.qns-steps { display: grid; gap: 20px; counter-reset: step; }
@media (min-width: 768px) { .qns-steps { grid-template-columns: repeat(3, 1fr); gap: 0; } }
.qns-step { position: relative; padding: 0 0 0 64px; }
@media (min-width: 768px) {
  .qns-step { padding: 64px 28px 0 0; }
  .qns-step::before { content: ""; position: absolute; top: 21px; left: 52px; right: 12px; border-top: 2px dashed var(--line); }
  .qns-step:last-child::before { display: none; }
}
.qns-step-no {
  position: absolute; left: 0; top: 0; width: 44px; height: 44px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--ink); color: #fff; font-family: var(--font-head); font-weight: 800; font-size: 1.1rem;
}
.qns-step h3 { font-size: 1.15rem; font-weight: 700; margin-bottom: 6px; }
.qns-step p { color: var(--ink-2); font-size: 0.95rem; margin: 0; max-width: 34ch; }

/* Videos */
.qns-video-toprow { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 34px; }
.qns-video-toprow .qns-section-head { margin-bottom: 0; }
.qns-video-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.qns-video-filter-btn {
  padding: 8px 15px; border-radius: 999px; border: 1px solid var(--line);
  background: #ffffff; color: var(--ink-2); font-size: 0.84rem; font-weight: 600;
  transition: border-color 0.16s, background 0.16s, color 0.16s, box-shadow 0.16s;
}
.qns-video-filter-btn:hover { border-color: #93b4ff; color: var(--brand); }
.qns-video-filter-btn.active {
  background: var(--brand); border-color: var(--brand); color: #ffffff;
  box-shadow: 0 8px 18px -10px rgba(23, 64, 216, 0.75);
}

.qns-video-card {
  display: flex; flex-direction: column; width: 100%; height: 100%; text-align: left;
  padding: 0; border: 1px solid var(--line); background: #ffffff;
  border-radius: 16px; overflow: hidden;
  box-shadow: 0 6px 20px -14px rgba(14, 26, 43, 0.2);
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.qns-video-card:hover {
  border-color: #93b4ff; transform: translateY(-4px);
  box-shadow: 0 22px 38px -20px rgba(23, 64, 216, 0.35);
}
.qns-video-thumb {
  position: relative; aspect-ratio: 16 / 9; overflow: hidden; background: #0b1526;
}
.qns-video-img {
  width: 100%; height: 100%; object-fit: cover;
  transition: transform 0.4s ease;
}
.qns-video-card:hover .qns-video-img { transform: scale(1.06); }
.qns-video-scrim {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(6, 14, 29, 0.24) 0%, rgba(6, 14, 29, 0.68) 100%);
  transition: background 0.2s ease;
}
.qns-video-card:hover .qns-video-scrim {
  background: linear-gradient(180deg, rgba(6, 14, 29, 0.3) 0%, rgba(15, 47, 168, 0.72) 100%);
}
.qns-video-num {
  position: absolute; top: 10px; left: 10px; z-index: 2;
  padding: 3px 9px; border-radius: 999px;
  background: rgba(6, 14, 29, 0.72); backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffffff; font-size: 0.72rem; font-weight: 700; font-variant-numeric: tabular-nums;
}
.qns-video-cat {
  position: absolute; top: 10px; right: 10px; z-index: 2;
  padding: 3px 9px; border-radius: 999px;
  background: rgba(232, 238, 255, 0.92); color: var(--brand);
  font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em;
}
.qns-video-duration {
  position: absolute; right: 10px; bottom: 10px; z-index: 2;
  padding: 2px 8px; border-radius: 6px;
  background: rgba(6, 14, 29, 0.84); color: #e2e8f0;
  font-size: 0.72rem; font-weight: 700; font-variant-numeric: tabular-nums;
}
.qns-video-play {
  position: absolute; left: 50%; top: 50%; z-index: 2;
  transform: translate(-50%, -50%);
  width: 52px; height: 52px; border-radius: 50%;
  background: rgba(23, 64, 216, 0.94); color: #ffffff;
  border: 2px solid rgba(255, 255, 255, 0.9);
  display: inline-flex; align-items: center; justify-content: center;
  box-shadow: 0 10px 26px rgba(6, 14, 29, 0.5);
  transition: transform 0.2s ease, background 0.2s ease;
}
.qns-video-card:hover .qns-video-play {
  transform: translate(-50%, -50%) scale(1.08);
  background: #2563eb;
}
.qns-video-body {
  padding: 16px 18px 18px; flex: 1 1 auto;
  display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
}
.qns-video-title { font-size: 1rem; font-weight: 700; color: var(--ink); line-height: 1.35; margin: 0 0 6px; }
.qns-video-desc { font-size: 0.84rem; color: var(--ink-2); line-height: 1.5; margin: 0; }
.qns-video-cta {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 0.85rem; font-weight: 700; color: var(--brand);
}
.qns-video-card:hover .qns-video-cta span { text-decoration: underline; }

/* Cinema Video Player Modal */
.qns-video-modal {
  width: 100%; max-width: 820px; max-height: calc(100dvh - 28px);
  display: flex; flex-direction: column;
  background: #0b1526; color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.16); border-radius: var(--radius-l);
  overflow: hidden; box-shadow: var(--shadow-l);
}
.qns-video-modal-head {
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 12px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.qns-video-modal-head strong { display: block; font-size: 1rem; color: #ffffff; line-height: 1.3; }
.qns-video-modal-head small { color: #7dd3fc; font-weight: 600; font-size: 0.78rem; }
.qns-video-modal-body {
  flex: 1 1 auto; min-height: 0; overflow-y: auto;
  background: #050b16;
}
.qns-video-split {
  display: grid; grid-template-columns: 1fr; gap: 18px;
  padding: 16px 20px; align-items: center;
}
@media (min-width: 768px) {
  .qns-video-split { grid-template-columns: auto 1fr; gap: 24px; padding: 18px 24px; }
}
.qns-video-short-frame {
  position: relative; margin: 0 auto;
  height: min(56dvh, 420px); width: calc(min(56dvh, 420px) * 9 / 16); max-width: 100%;
  border-radius: 14px; overflow: hidden;
  background: #000000; border: 1px solid rgba(125, 211, 252, 0.24);
  box-shadow: 0 18px 36px -14px rgba(0, 0, 0, 0.85);
}
.qns-video-short-frame iframe, .qns-video-short-frame video {
  width: 100%; height: 100%; border: 0; display: block;
}
.qns-video-stage {
  position: relative; width: 100%; aspect-ratio: 16 / 9;
  max-height: calc(100dvh - 170px); background: #050b16;
}
.qns-video-stage video, .qns-video-stage iframe { width: 100%; height: 100%; border: 0; display: block; }
.qns-video-preview {
  position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
}
.qns-video-preview-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.25; }
.qns-video-walkthrough {
  position: relative; z-index: 2; width: 100%;
  background: rgba(11, 21, 38, 0.86);
  border: 1px solid rgba(125, 211, 252, 0.22); border-radius: 14px; padding: 18px 20px;
}
.qns-video-walkthrough h4 { color: #ffffff !important; font-size: 1rem; margin-bottom: 6px; }
.qns-video-walkthrough-sub { font-size: 0.84rem; color: #94a3b8; margin: 0 0 14px; line-height: 1.5; }
.qns-video-steps-list { display: grid; gap: 10px; margin-bottom: 16px; }
.qns-video-steps-list li { display: flex; align-items: flex-start; gap: 10px; font-size: 0.86rem; color: #dbeafe; line-height: 1.45; }
.qns-video-step-dot {
  width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0;
  background: var(--brand); color: #ffffff; font-size: 0.72rem; font-weight: 800;
  display: inline-flex; align-items: center; justify-content: center; margin-top: 1px;
}
.qns-video-modal-foot {
  flex-shrink: 0;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 20px; border-top: 1px solid rgba(255, 255, 255, 0.12); font-size: 0.86rem; color: #b6c2d4;
}

/* FAQ */
.qns-faq-wrap { max-width: 800px; }
.qns-faq-item { border-bottom: 1px solid var(--line); }
.qns-faq-item:first-child { border-top: 1px solid var(--line); }
.qns-faq-item summary { cursor: pointer; list-style: none; padding: 20px 40px 20px 0; font-weight: 700; font-size: 1.02rem; position: relative; }
.qns-faq-item summary::-webkit-details-marker { display: none; }
.qns-faq-item summary::after { content: "+"; position: absolute; right: 4px; top: 50%; transform: translateY(-50%); font-size: 1.5rem; font-weight: 500; color: var(--brand); }
.qns-faq-item[open] summary::after { content: "–"; }
.qns-faq-item p { margin: 0 0 20px; color: var(--ink-2); max-width: 62ch; }

/* Final CTA */
.qns-final { background: var(--ink); color: #fff; padding: 56px 0; }
.qns-final-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; }
.qns-final h2 { color: #fff; font-size: clamp(1.5rem, 3vw, 2.1rem); font-weight: 800; letter-spacing: -0.02em; margin-bottom: 6px; }
.qns-final p { margin: 0; color: #b6c2d4; max-width: 52ch; }

/* Contact */
.qns-contact-card { background: #fff; border: 1px solid var(--line); border-radius: var(--radius-l); padding: 28px; }
@media (min-width: 992px) { .qns-contact-card { padding: 36px; } }
.qns-card-h3 { font-size: 1.35rem; font-weight: 700; margin-bottom: 8px; }
.qns-card-p { color: var(--ink-2); font-size: 0.95rem; margin-bottom: 24px; }
.qns-info-tile { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-m); background: #fff; }
a.qns-info-tile:hover { border-color: var(--brand); }
.qns-info-ico { width: 42px; height: 42px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-s); background: var(--brand-tint); color: var(--brand); font-size: 1.1rem; }
.qns-info-tile small { display: block; color: var(--ink-3); font-weight: 600; font-size: 0.78rem; }
.qns-info-tile strong { color: var(--ink); font-size: 0.95rem; word-break: break-word; }
.qns-contact-links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; padding-top: 20px; border-top: 1px solid var(--line); }

.qns-label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 6px; color: var(--ink); }
.qns-input { width: 100%; min-height: 46px; padding: 11px 14px; font: inherit; font-size: 0.95rem; color: var(--ink); background: #fff; border: 1.5px solid var(--line); border-radius: var(--radius-s); transition: border-color 0.15s, box-shadow 0.15s; }
.qns-input::placeholder { color: #94a0b3; }
.qns-input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-tint); }
textarea.qns-input { resize: vertical; }
.qns-error { display: block; margin-top: 4px; color: var(--danger); font-size: 0.8rem; font-weight: 600; }
.qns-success { text-align: center; padding: 24px 0; }
.qns-success-ico { width: 64px; height: 64px; margin: 0 auto 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #dcfce7; color: var(--ok); font-size: 1.7rem; }

/* ---------- Footer ---------- */
.qns-footer { background: #0a1320; color: #b6c2d4; padding: 64px 0 24px; }
.qns-footer-brand { font-family: var(--font-head); font-size: 1.3rem; font-weight: 800; color: #fff; }
.qns-footer-brand span { color: #6ea8ff; }
.qns-footer-about { font-size: 0.9rem; line-height: 1.7; max-width: 340px; margin-bottom: 18px; }
.qns-page .qns-footer-h4 { font-size: 0.95rem; font-weight: 700; color: #ffffff; margin-bottom: 16px; }
.qns-footer-links li { margin-bottom: 10px; font-size: 0.9rem; }
.qns-footer-links a, .qns-footer-links button { color: #b6c2d4; background: none; border: 0; padding: 0; font-size: inherit; text-align: left; }
.qns-footer-links a:hover, .qns-footer-links button:hover { color: #fff; text-decoration: underline; }
.qns-footer-links i { margin-right: 8px; color: #6ea8ff; }
.qns-footer-addr { color: #b6c2d4; }
.qns-social-btn { width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-s); border: 1px solid #25344a; color: #dbe4f2; }
.qns-social-btn:hover { background: var(--brand); border-color: var(--brand); color: #fff; }
.qns-footer-bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: 48px; padding-top: 20px; border-top: 1px solid #1c2a40; font-size: 0.85rem; }
.qns-footer-legal-btn { background: none; border: 0; color: #b6c2d4; padding: 4px 0; font-size: inherit; }
.qns-footer-legal-btn:hover { color: #fff; text-decoration: underline; }

/* ---------- Floating contact ---------- */
.qns-wa-float {
  position: fixed; right: 20px; bottom: 20px; z-index: 900;
  width: 56px; height: 56px; border-radius: 50%;
  display: none; align-items: center; justify-content: center;
  background: #25d366; color: #fff; font-size: 1.9rem; box-shadow: 0 10px 24px -8px rgba(18, 140, 74, 0.7);
}
.qns-wa-float:hover { background: #1fb858; }
@media (min-width: 992px) { .qns-wa-float { display: inline-flex; } }

.qns-mobilebar {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 900;
  display: flex; gap: 8px; padding: 8px 12px calc(8px + env(safe-area-inset-bottom, 0px));
  background: #fff; border-top: 1px solid var(--line); box-shadow: 0 -8px 20px -14px rgba(14, 26, 43, 0.4);
}
.qns-mobilebar a, .qns-mobilebar button {
  flex: 1; min-height: 46px; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1.5px solid var(--line); background: #fff; border-radius: var(--radius-s);
  font-weight: 700; font-size: 0.9rem; color: var(--ink);
}
.qns-mobilebar .primary { background: var(--brand); border-color: var(--brand); color: #fff; flex: 1.3; }
.qns-mobilebar a:nth-child(2) i { color: #128c4a; font-size: 1.2rem; }
@media (max-width: 991.98px) { .qns-page { padding-bottom: 66px; } }

/* ---------- Lightbox + legal ---------- */
.qns-lightbox { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(8, 14, 24, 0.82); }
.qns-lightbox-dialog { width: 100%; max-width: 1000px; color: #fff; }
.qns-lightbox-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.qns-lightbox-head strong { display: block; }
.qns-lightbox-head small { color: #9cc4ff; }
.qns-lightbox-close, .qns-legal-close { width: 40px; height: 40px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.4); background: transparent; color: #fff; }
.qns-lightbox-img { width: 100%; max-height: 72vh; object-fit: contain; border-radius: var(--radius-m); background: #0a1320; }
.qns-lightbox-nav { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; font-size: 0.88rem; color: #b6c2d4; }
.qns-lightbox-nav button { min-height: 40px; padding: 8px 16px; border-radius: var(--radius-s); border: 1px solid rgba(255, 255, 255, 0.4); background: transparent; color: #fff; }
.qns-lightbox-nav button:hover { background: rgba(255, 255, 255, 0.12); }
.qns-legal { width: 100%; max-width: 620px; background: #fff; color: var(--ink); border-radius: var(--radius-l); padding: 24px; }
.qns-legal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--line); }
.qns-legal-head h3 { font-size: 1.1rem; font-weight: 700; }
.qns-legal-close { color: var(--ink); border-color: var(--line); }
.qns-legal-body { color: var(--ink-2); font-size: 0.92rem; line-height: 1.7; }
.qns-legal-body p:last-child { margin-bottom: 0; }

/* ---------- Reduced motion ---------- */
@media (prefers-reduced-motion: reduce) {
  .qns-page *, .qns-page *::before, .qns-page *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
}
`;

const CONTACT_EMAIL = "info@qunicapp.com";
const CONTACT_MOBILE = "9872904782";
const CONTACT_MOBILE_DISPLAY = "+91 98729 04782";
const WHATSAPP_URL = `https://wa.me/91${CONTACT_MOBILE}?text=${encodeURIComponent(
  "Hi, I would like to request a demo of Qunic App."
)}`;

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About Us" },
  { id: "products", label: "Products" },
  { id: "how", label: "How It Works" },
  { id: "videos", label: "Videos" },
  { id: "contact", label: "Contact Us" },
];

const HERO_SLIDES = [
  {
    id: "mobile",
    num: "01",
    tabLabel: "Mobile Inventory",
    eyebrow: "MOBILE INVENTORY MANAGEMENT",
    title: "Qunic App.",
    sub: "Mobile, Laptop & Home Appliance Inventory Software Management System",
    caption: "Manage mobile stock, dual IMEI, purchase, GST billing and multi-branch operations in real time.",
    image: "/slid/slide-1-mobile.webp",
    alt: "Modern smartphone retail showroom and POS counter powered by Qunic App",
  },
  {
    id: "laptop",
    num: "02",
    tabLabel: "Laptop Inventory",
    eyebrow: "LAPTOP INVENTORY MANAGEMENT",
    title: "Built for specs & serial control.",
    sub: "Laptop Inventory, Configuration & B2B Sales Suite",
    caption: "CPU/RAM/SSD configuration tracking, serial warranties, vendor bills and B2B purchase orders.",
    image: "/slid/slide-2-laptop.webp",
    alt: "Modern laptop retail showroom display managed by Qunic App",
  },
  {
    id: "appliances",
    num: "03",
    tabLabel: "Home Appliances",
    eyebrow: "HOME APPLIANCE INVENTORY",
    title: "Engineered for showroom scale.",
    sub: "Showroom & Godown Control for AC, TV, Fridge & Washers",
    caption: "Refrigerator, TV, washing machine and AC showroom stock with serials and installation logs.",
    image: "/slid/slide-3-appliances.webp",
    alt: "Home appliance showroom with refrigerators, smart TVs, ACs and washers in Qunic App",
  },
  {
    id: "employees",
    num: "04",
    tabLabel: "Employee & Attendance",
    eyebrow: "EMPLOYEE & ATTENDANCE MANAGEMENT",
    title: "Team roles & daily attendance.",
    sub: "Role-Locked Staff Operations & Shift Tracking",
    caption: "Manage staff profiles, counter permissions, daily check-ins and organized attendance records.",
    image: "/slid/slide-4-employee.webp",
    alt: "Retail store manager and team managing stock and attendance with Qunic App",
  },
  {
    id: "dashboard",
    num: "05",
    tabLabel: "Business Dashboard",
    eyebrow: "COMPLETE BUSINESS SUITE",
    title: "Unified business dashboard.",
    sub: "Inventory, Sales, Employees & Live Profit Reports",
    caption: "Manage your inventory, sales, employees and business operations with one secure cloud platform.",
    image: "/slid/slide-5-dashboard.webp",
    alt: "Business owner desk with analytics monitor, barcode scanner and receipt printer",
  },
];

const TRUST_ITEMS = [
  { icon: "receipt", title: "GST Billing", text: "Tax invoices generated in seconds" },
  { icon: "barcode", title: "IMEI & Serial Tracking", text: "Complete audit trail per unit" },
  { icon: "branch", title: "Multi-Branch Sync", text: "Manage every showroom from one login" },
  { icon: "lock", title: "Role-Based Access", text: "Granular permissions for store staff" },
];

const ABOUT_BENEFITS = [
  { icon: "shield", text: "Secure Data Management" },
  { icon: "cubes", text: "Easy Inventory Management" },
  { icon: "trend", text: "Sales & Stock Tracking" },
  { icon: "users", text: "Employee Management" },
  { icon: "calendar", text: "Attendance Management" },
  { icon: "chart", text: "Business Reports" },
  { icon: "sparkles", text: "User-Friendly Interface" },
  { icon: "cloud", text: "Reliable & Scalable Platform" },
];

const PRODUCT_CARDS = [
  {
    title: "Mobile Inventory Software Management",
    tag: "Mobile Retail",
    desc: "Manage mobile stock, dual IMEI numbers, purchases, GST sales, repairs, and daily store operations from one unified workspace.",
    icon: "mobile",
    to: "/mobile-inventory-software",
    cta: "Learn More",
  },
  {
    title: "Laptop Inventory Software Management",
    tag: "IT & Computers",
    desc: "Track laptop specifications, CPU/RAM/SSD configurations, serial warranties, vendor bills, and B2B sales efficiently.",
    icon: "laptop",
    to: "/barcode-inventory-software",
    cta: "Learn More",
  },
  {
    title: "Home Appliance Inventory Software Management",
    tag: "Consumer Durables",
    desc: "Control showroom and warehouse stock for refrigerators, smart TVs, washing machines, air conditioners, and installations.",
    icon: "tv",
    to: "/mobile-shop-pos",
    cta: "Learn More",
  },
  {
    title: "Employee Management",
    tag: "Team Control",
    desc: "Organize employee profiles, counter permissions, sales accountability, and branch-level roles with complete transparency.",
    icon: "idBadge",
    action: "demo",
    cta: "Request Demo",
    wide: true,
  },
  {
    title: "Attendance Management",
    tag: "Shift & Check-In",
    desc: "Track daily employee check-ins, geo-verified branch attendance, shifts, and monthly payroll-ready summaries effortlessly.",
    icon: "clock",
    action: "demo",
    cta: "Request Demo",
    wide: true,
  },
];

const STEPS = [
  {
    title: "Book a Free Live Demo",
    text: "Submit the inquiry form or message us on WhatsApp. Our product specialist tailors a live walkthrough to your store workflow.",
  },
  {
    title: "Set Up Inventory & Staff",
    text: "Import your existing products, configure store branches, and assign role-based permissions to cashiers and technicians.",
  },
  {
    title: "Start Fast GST Billing",
    text: "Create GST invoices in seconds, monitor live multi-branch stock levels, and review profit and tax reports anytime.",
  },
];

const VIDEO_FILTERS = [
  { key: "all", label: "All Videos (8)" },
  { key: "setup", label: "Setup & Admin" },
  { key: "operations", label: "Inventory & Sales" },
  { key: "controls", label: "Plans & Alerts" },
];

const DEFAULT_TUTORIAL_YT_URL = "https://www.youtube.com/shorts/hV-_HVtKSrM";
const DEFAULT_TUTORIAL_YT_EMBED = "https://www.youtube.com/embed/hV-_HVtKSrM?autoplay=1&rel=0";

const VIDEO_TUTORIALS = [
  {
    num: "01",
    title: "How to Install Desktop App",
    category: "Setup",
    group: "setup",
    duration: "2:40",
    thumb: "/images/mobile-shop-software-og.webp",
    alt: "How to install Qunic App desktop software tutorial",
    desc: "Download, install, and activate QunicApp Desktop on Windows PC for fast counter billing.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Open qunicapp.com/book-order or your welcome email to download the Qunic Desktop setup installer.",
      "Run the installer on Windows, allow firewall access, and sign in with your store credentials.",
      "Connect your thermal/barcode printer and start billing with real-time cloud sync.",
    ],
  },
  {
    num: "02",
    title: "How to Entry Item",
    category: "Inventory",
    group: "operations",
    duration: "3:15",
    thumb: "/images/mobile-inventory-dashboard.webp",
    alt: "How to entry item in Qunic App inventory tutorial",
    desc: "Add mobile, laptop, or appliance stock with dual IMEI, serial numbers, and GST purchase rates.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Navigate to Purchase / Stock Entry from the left dashboard menu.",
      "Select brand, model, variant, HSN code, and scan IMEI-1 / IMEI-2 or laptop serial numbers.",
      "Review purchase tax calculation and save to add units live across your branch inventory.",
    ],
  },
  {
    num: "03",
    title: "How to Sales Items",
    category: "Sales & POS",
    group: "operations",
    duration: "2:55",
    thumb: "/images/mobile-shop-billing-invoice.webp",
    alt: "How to sell items and generate GST invoice in Qunic App",
    desc: "Scan IMEI or barcode at the counter, apply GST automatically, and print invoices in seconds.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Open POS Billing / New Sale and enter customer mobile number or walk-in billing details.",
      "Scan item barcode or IMEI number to auto-fill price, warranty, and CGST/SGST rates.",
      "Select Cash, UPI, or Card split payment and generate or print the GST invoice immediately.",
    ],
  },
  {
    num: "04",
    title: "How to Return / Replace Item",
    category: "Returns",
    group: "operations",
    duration: "3:10",
    thumb: "/images/mobile-repair-job-card.webp",
    alt: "How to process item return or replacement in Qunic App",
    desc: "Handle customer returns, IMEI swaps, credit adjustments, and clean inventory restocking.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Open Sales Return / Replacement and search by customer invoice number or scanned IMEI.",
      "Choose Return to Stock or Exchange with a replacement unit from your live branch stock.",
      "Confirm GST adjustment and issue a clean replacement receipt with full audit history.",
    ],
  },
  {
    num: "05",
    title: "How to Subscribe Plan",
    category: "Subscription",
    group: "controls",
    duration: "2:15",
    thumb: "/images/barcode-inventory-printing.webp",
    alt: "How to subscribe Qunic App plan tutorial",
    desc: "Select your store plan, add multi-branch or hardware bundles, and activate billing access.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Visit Billing & Subscription inside your Admin panel or open Store (/book-order).",
      "Select monthly/annual software licenses and any optional barcode or thermal printers.",
      "Complete secure checkout to activate licenses immediately on your store account.",
    ],
  },
  {
    num: "06",
    title: "How Admin Login and Add Office / User",
    category: "Admin Setup",
    group: "setup",
    duration: "3:40",
    thumb: "/images/employee-attendance-management.webp",
    alt: "How admin logs in and adds office branches and users in Qunic App",
    desc: "Log in with the Owner Admin account to create branches/offices and onboard cashier or technician users.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Sign in via Login with your Admin email/username and password.",
      "Open Offices / Branches to create showroom locations with GSTIN and address details.",
      "Go to Staff & Users, enter employee contact details, assign a branch, and generate login access.",
    ],
  },
  {
    num: "07",
    title: "How to Give Permission to User for Page Access",
    category: "Permissions",
    group: "setup",
    duration: "2:50",
    thumb: "/images/attendance-tracking-register.webp",
    alt: "How to give page access permissions to users in Qunic App",
    desc: "Control exactly which modules, reports, discounts, and pages each staff role can open.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Open User Roles & Page Permissions inside the Admin dashboard.",
      "Select the staff user or role (Cashier, Branch Manager, Technician) to configure.",
      "Toggle View, Create, Edit, or Export access per page and save changes cleanly.",
    ],
  },
  {
    num: "08",
    title: "How to Add Low Stock Alert",
    category: "Stock Alerts",
    group: "controls",
    duration: "2:20",
    thumb: "/images/business-reports-analytics.webp",
    alt: "How to configure low stock alerts in Qunic App",
    desc: "Set minimum stock thresholds per model or category so fast-moving phones never run out silently.",
    videoUrl: DEFAULT_TUTORIAL_YT_EMBED,
    youtubeUrl: DEFAULT_TUTORIAL_YT_URL,
    steps: [
      "Open Inventory Settings -> Low Stock Thresholds from your dashboard.",
      "Choose a product, brand, or branch and enter the minimum quantity alert limit.",
      "Enable dashboard and report alerts so reorder notifications trigger automatically.",
    ],
  },
];

const FAQS = [
  {
    q: "Which businesses is Qunic App built for?",
    a: "Qunic App is designed for mobile phone shops, laptop and IT hardware dealers, home appliance showrooms, and electronics service centers—whether single-store or multi-branch.",
  },
  {
    q: "Can we generate compliant GST invoices?",
    a: "Yes. You can create itemized GST invoices with CGST/SGST/IGST splits, HSN codes, and export summary reports directly for tax filing.",
  },
  {
    q: "Does Qunic App track IMEI and laptop serial numbers?",
    a: "Yes. Both dual-IMEI numbers for smartphones and serial numbers or hardware configurations for laptops and appliances are tracked from purchase to sale.",
  },
  {
    q: "How do employee roles and permissions work?",
    a: "Store owners can create staff accounts with role-based restrictions so cashiers, technicians, and branch managers only access assigned modules.",
  },
  {
    q: "How can we schedule a product demo?",
    a: "Click 'Book Free Demo' anywhere on the page or send us a message on WhatsApp to book an online walkthrough with our team.",
  },
];

const SOCIAL_LINKS = [
  { key: "facebook", label: "Facebook", href: "https://www.facebook.com/profile.php?id=61597051536039" },
  { key: "instagram", label: "Instagram", href: "https://www.instagram.com/qunicapp/" },
  { key: "youtube", label: "YouTube", href: "https://youtube.com/@qunicapp?si=M9PNOpes9gc2gFKD" },
  // TODO: x.com/home profile link nahi hai. Apna asli profile URL daalo.
  { key: "twitter", label: "Twitter / X", href: "https://x.com/home" },
];

const generateUuid = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "cnt_" + Date.now() + "_" + Math.random().toString(36).substring(2, 10);
};

const SOCIAL_PATHS = {
  facebook:
    "M22 12.07C22 6.49 17.52 2 12 2S2 6.49 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.49-3.92 3.78-3.92 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.9h2.78l-.44 2.9h-2.34V22c4.78-.75 8.44-4.91 8.44-9.93z",
  instagram:
    "M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5zm9.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  youtube:
    "M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.52A3.01 3.01 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.52 9.38.52 9.38.52s7.5 0 9.38-.52a3.01 3.01 0 0 0 2.12-2.13A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.57V8.43L15.82 12 9.6 15.57z",
  twitter:
    "M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.11l11.97 15.64z",
};

const SocialSvgIcon = ({ type, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={SOCIAL_PATHS[type] || SOCIAL_PATHS.twitter} />
  </svg>
);

const UI_ICON_PATHS = {
  receipt: (
    <>
      <path d="M4 3v18l3-2 2.5 2L12 19l2.5 2L17 19l3 2V3H4z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  barcode: (
    <>
      <path d="M4 5v14M7 5v14M10 5v14M14 5v14M17 5v14M20 5v14" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="12" cy="18" r="2.5" />
      <path d="M6 8.5V11a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8.5M12 14v1.5" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z" />
      <path d="M9.5 12l2 2 3.5-4" />
    </>
  ),
  cubes: (
    <>
      <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z" />
      <path d="M12 11l7-4M12 11L5 7M12 11v10" />
    </>
  ),
  trend: (
    <>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" />
      <circle cx="17" cy="9" r="2.3" />
      <path d="M16 14.3c2.5.4 4.5 2 4.5 4.7" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18M9 15l2 2 4-4" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16v-5M12 16V7M17 16v-8" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18z" />
    </>
  ),
  mobile: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.2" />
      <path d="M10 5.5h4M12 18.2h.01" />
    </>
  ),
  laptop: (
    <>
      <rect x="4" y="4" width="16" height="11" rx="1.6" />
      <path d="M2 18.5h20" />
    </>
  ),
  tv: (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 17v3" />
    </>
  ),
  idBadge: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2.2" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M8.5 16.5c.8-1.6 2-2.3 3.5-2.3s2.7.7 3.5 2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  chevronRight: (
    <>
      <path d="M9 6l6 6-6 6" />
    </>
  ),
  chevronDown: (
    <>
      <path d="M6 9l6 6 6-6" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8h12l1 12H5L6 8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12M18 6L6 18" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  phone: (
    <>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1z" />
    </>
  ),
  mapPin: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  calendarCheck: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18M9 15l2 2 4-4" />
    </>
  ),
  cart: (
    <>
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="19" cy="20" r="1.5" />
      <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H6" />
    </>
  ),
  send: (
    <>
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </>
  ),
  check: (
    <>
      <path d="M5 13l4 4L19 7" />
    </>
  ),
};

const UiIcon = ({ name, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {UI_ICON_PATHS[name] || UI_ICON_PATHS.cubes}
  </svg>
);

const INITIAL_CONTACT = { name: "", email: "", phone: "", subject: "", message: "" };

const Home = () => {
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState("home");

  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const touchStartX = useRef(null);

  const [activeVideoIdx, setActiveVideoIdx] = useState(null);
  const [videoFilter, setVideoFilter] = useState("all");
  const [legalDoc, setLegalDoc] = useState(null);

  const filteredVideos = videoFilter === "all"
    ? VIDEO_TUTORIALS
    : VIDEO_TUTORIALS.filter((v) => v.group === videoFilter);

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

  // Sticky navbar + active section
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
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

  // Slider auto-advance every 4 seconds unless explicitly paused
  useEffect(() => {
    if (sliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [sliderPaused]);

  // Video modal / legal modal keyboard
  useEffect(() => {
    if (activeVideoIdx === null && !legalDoc) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setActiveVideoIdx(null);
        setLegalDoc(null);
      } else if (activeVideoIdx !== null && e.key === "ArrowRight") {
        setActiveVideoIdx((prev) => (prev + 1) % VIDEO_TUTORIALS.length);
      } else if (activeVideoIdx !== null && e.key === "ArrowLeft") {
        setActiveVideoIdx((prev) => (prev - 1 + VIDEO_TUTORIALS.length) % VIDEO_TUTORIALS.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeVideoIdx, legalDoc]);

  const goSlide = (dir) =>
    setActiveSlide((prev) => (prev + dir + HERO_SLIDES.length) % HERO_SLIDES.length);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 40) goSlide(dx < 0 ? 1 : -1);
    touchStartX.current = null;
  };

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    setActiveNav(sectionId);
    const target = document.getElementById(sectionId);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    const nextVal = name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setContactForm((prev) => ({ ...prev, [name]: nextVal }));
    if (contactErrors[name]) setContactErrors((prev) => ({ ...prev, [name]: "" }));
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
      errs.phone = "Please enter a 10-digit mobile number.";
    } else if (!/^[6-9]\d{9}$/.test(contactForm.phone.trim())) {
      errs.phone = "Mobile number must be 10 digits starting with 6-9.";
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
      fail(err?.response?.data?.message || "Unable to send your message right now. Please try again.");
    } finally {
      setContactSubmitting(false);
    }
  };

  const field = (id, name, label, props = {}) => (
    <div className={props.wide ? "col-12" : "col-md-6"}>
      <label className="qns-label" htmlFor={id}>
        {label}
      </label>
      {props.area ? (
        <textarea
          id={id}
          name={name}
          rows={4}
          className="qns-input"
          placeholder={props.placeholder}
          value={contactForm[name]}
          onChange={handleContactChange}
        />
      ) : (
        <input
          id={id}
          type={props.type || "text"}
          name={name}
          className="qns-input"
          placeholder={props.placeholder}
          value={contactForm[name]}
          onChange={handleContactChange}
          autoComplete={props.autoComplete}
        />
      )}
      {contactErrors[name] && <small className="qns-error">{contactErrors[name]}</small>}
    </div>
  );

  return (
    <>
      <style>{HOME_STYLES}</style>

      <SeoHead
        title={homeSeo.title}
        description={homeSeo.description}
        canonicalPath="/"
        ogImage={SITE_META.defaultOgImage}
        schemas={homeSchemas}
      />

      <div className="qns-page">
        {/* ============ HEADER ============ */}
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
              <div>
                <div className="qns-brand-name">
                  Qunic<span>App</span>
                </div>
                <div className="qns-brand-tag">Inventory &amp; Business OS</div>
              </div>
            </a>

            <nav className="qns-nav d-none d-lg-flex" aria-label="Primary Navigation">
              {NAV_ITEMS.map((item) => {
                if (item.id === "products") {
                  return (
                    <div
                      key={item.id}
                      className="qns-nav-item"
                      onMouseEnter={() => setProductsMenuOpen(true)}
                      onMouseLeave={() => setProductsMenuOpen(false)}
                    >
                      <button
                        type="button"
                        className={`qns-nav-link ${activeNav === item.id ? "active" : ""}`}
                        aria-expanded={productsMenuOpen}
                        onClick={() => setProductsMenuOpen((prev) => !prev)}
                      >
                        <span>{item.label}</span>
                        <UiIcon name="chevronDown" size={14} />
                      </button>
                      {productsMenuOpen && (
                        <div className="qns-dropdown-panel" role="menu">
                          <a
                            href="#products"
                            className="qns-dropdown-link"
                            onClick={(e) => {
                              e.preventDefault();
                              setProductsMenuOpen(false);
                              scrollToSection("products");
                            }}
                          >
                            <span>All Products Overview</span>
                            <UiIcon name="chevronRight" size={14} />
                          </a>
                          <div className="qns-dropdown-divider" />
                          {SOLUTION_PAGES.slice(0, 6).map((sol) => (
                            <Link
                              key={sol.slug}
                              to={sol.slug}
                              className="qns-dropdown-link"
                              onClick={() => setProductsMenuOpen(false)}
                            >
                              <span>{sol.shortName}</span>
                              <UiIcon name="chevronRight" size={14} />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`qns-nav-link ${activeNav === item.id ? "active" : ""}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setProductsMenuOpen(false);
                      scrollToSection(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="qns-nav-actions">
              <Link to="/book-order" className="qns-nav-store d-none d-sm-inline-flex">
                <UiIcon name="bag" size={15} />
                <span>Store</span>
              </Link>
              <Link to="/login" className="qns-nav-cta d-none d-sm-inline-flex">
                Login
              </Link>
              <button
                type="button"
                className="qns-hamburger d-lg-none"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                <UiIcon name={mobileMenuOpen ? "close" : "menu"} size={20} />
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
              <div className="d-flex gap-2 pt-3 qns-mobile-actions">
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
                  Login
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* ============ HERO (FULL-BLEED CINEMATIC SLIDER) ============ */}
        <section id="home" className="qns-hero">
          <div className="qns-hero-bg-layer" aria-hidden="true">
            {HERO_SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                className={`qns-hero-bg-slide ${idx === activeSlide ? "active" : ""}`}
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  width="1600"
                  height="900"
                  loading={idx === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className="qns-hero-bg-img"
                />
              </div>
            ))}
          </div>
          <div className="qns-hero-scrim" aria-hidden="true" />

          <div
            className="qns-hero-stage"
            role="region"
            aria-roledescription="carousel"
            aria-label="Qunic App feature showcase"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div className="qns-container">
              <div key={activeSlide} className="qns-hero-content" aria-live="polite">
                <div className="qns-hero-eyebrow">
                  <span className="qns-hero-dash" aria-hidden="true" />
                  <span className="qns-hero-eyebrow-text">
                    {HERO_SLIDES[activeSlide].eyebrow}
                  </span>
                </div>

                <h1 className="qns-hero-h1">
                  {HERO_SLIDES[activeSlide].title}
                </h1>

                <p className="qns-hero-sub">
                  {HERO_SLIDES[activeSlide].sub}
                </p>

                <p className="qns-hero-desc">
                  {HERO_SLIDES[activeSlide].caption}
                </p>

                <div className="qns-hero-ctas">
                  <button
                    type="button"
                    className="qns-cta-primary"
                    onClick={() => setDemoModalOpen(true)}
                  >
                    <span>Book Free Demo</span>
                    <i className="fa fa-arrow-up" style={{ transform: "rotate(45deg)" }} aria-hidden="true" />
                  </button>
                  <Link to="/login" className="qns-cta-secondary">
                    <span>Get Started</span>
                    <i className="fa fa-arrow-right" aria-hidden="true" />
                  </Link>
                </div>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="qns-hero-wa"
                >
                  <i className="fa fa-whatsapp" aria-hidden="true" />
                  <span>Chat directly on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Signature Bottom 01-05 Slide Navigation Bar */}
          <div className="qns-hero-bottom-bar">
            <div className="qns-container qns-hero-bar-inner">
              <div className="qns-hero-tabs" role="tablist" aria-label="Slide selector">
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeSlide}
                    aria-label={`Slide ${slide.num}: ${slide.tabLabel}`}
                    className={`qns-hero-tab ${idx === activeSlide ? "active" : ""}`}
                    onClick={() => setActiveSlide(idx)}
                  >
                    <span className="qns-hero-tab-track" aria-hidden="true">
                      <span
                        key={`${slide.id}-${activeSlide}`}
                        className={`qns-hero-tab-fill ${
                          idx === activeSlide
                            ? sliderPaused
                              ? "paused"
                              : "animating"
                            : ""
                        }`}
                      />
                    </span>
                    <span className="qns-hero-tab-num">{slide.num}</span>
                    <span className="qns-hero-tab-label">{slide.tabLabel}</span>
                  </button>
                ))}
              </div>

              <div className="qns-hero-controls">
                <button
                  type="button"
                  className="qns-cine-ctrl-btn"
                  aria-label="Previous slide"
                  onClick={() => goSlide(-1)}
                >
                  <i className="fa fa-arrow-left" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="qns-cine-ctrl-btn"
                  aria-label={sliderPaused ? "Play slideshow" : "Pause slideshow"}
                  onClick={() => setSliderPaused((p) => !p)}
                >
                  <i className={`fa ${sliderPaused ? "fa-play" : "fa-pause"}`} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="qns-cine-ctrl-btn"
                  aria-label="Next slide"
                  onClick={() => goSlide(1)}
                >
                  <i className="fa fa-arrow-right" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ============ TRUST STRIP ============ */}
        <section className="qns-trust" aria-label="Key capabilities">
          <div className="qns-container">
            <ul className="qns-trust-list">
              {TRUST_ITEMS.map((t) => (
                <li key={t.title}>
                  <span style={{ color: "#1d4ed8", display: "inline-flex", alignItems: "center" }}>
                    <UiIcon name={t.icon} size={20} />
                  </span>
                  <div>
                    <strong>{t.title}</strong>
                    <span>{t.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ ABOUT ============ */}
        <section id="about" className="qns-section">
          <div className="qns-container">
            <div className="row align-items-center g-4 g-lg-5">
              <div className="col-lg-5">
                <div className="qns-about-visual">
                  <img
                    src="/images/qunic-about-platform.jpg"
                    alt="Qunic App Electro Inventory Management System platform"
                    width="1024"
                    height="536"
                    loading="lazy"
                    decoding="async"
                    className="qns-about-img"
                  />
                  <div className="qns-about-stats">
                    <div className="qns-about-stat">
                      <strong>100% IMEI</strong>
                      <span>Serial Tracking</span>
                    </div>
                    <div className="qns-about-stat">
                      <strong>GST Ready</strong>
                      <span>Instant Billing</span>
                    </div>
                    <div className="qns-about-stat">
                      <strong>Multi-Branch</strong>
                      <span>Cloud Sync</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <span className="qns-eyebrow-pill">About Qunic App</span>
                <h2 className="qns-section-h2">About Qunic App</h2>
                <p className="qns-section-sub mb-4">
                  Qunic App is a trusted and secure business management platform designed to
                  simplify inventory, sales, staff, and daily operations for mobile, laptop, and
                  home appliance businesses.
                </p>

                <ul className="qns-benefit-grid">
                  {ABOUT_BENEFITS.map((item) => (
                    <li key={item.text} className="qns-benefit-item">
                      <span className="qns-benefit-ico">
                        <UiIcon name={item.icon} size={18} />
                      </span>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>

                <div className="d-flex flex-wrap gap-3 mt-4">
                  <button type="button" className="qns-cta-primary" onClick={() => setDemoModalOpen(true)}>
                    Schedule Guided Demo
                  </button>
                  <Link to="/about" className="qns-cta-secondary">
                    More About Qunic App
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============ PRODUCTS ============ */}
        <section id="products" className="qns-section surface">
          <div className="qns-container">
            <div className="qns-section-head centered">
              <span className="qns-eyebrow-pill">Our Products &amp; Solutions</span>
              <h2 className="qns-section-h2">Our Products &amp; Solutions</h2>
              <p className="qns-section-sub">
                Purpose-built software modules for electronics retailers, multi-branch showrooms,
                and service teams.
              </p>
            </div>

            <div className="row g-4">
              {PRODUCT_CARDS.map((prod) => (
                <div key={prod.title} className={prod.wide ? "col-md-6" : "col-md-6 col-lg-4"}>
                  <div className="qns-product-card">
                    <div>
                      <div className="qns-product-top">
                        <div className="qns-product-ico">
                          <UiIcon name={prod.icon} size={22} />
                        </div>
                        <span className="qns-product-tag">{prod.tag}</span>
                      </div>
                      <h3>{prod.title}</h3>
                      <p>{prod.desc}</p>
                    </div>
                    {prod.to ? (
                      <Link to={prod.to} className="qns-product-link">
                        <span>{prod.cta}</span>
                        <UiIcon name="chevronRight" size={16} />
                      </Link>
                    ) : (
                      <button type="button" className="qns-product-link" onClick={() => setDemoModalOpen(true)}>
                        <span>{prod.cta}</span>
                        <UiIcon name="chevronRight" size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="qns-chip-row">
              <span className="qns-chip-label">Specialized Workflows</span>
              {SOLUTION_PAGES.map((sol) => (
                <Link key={sol.slug} to={sol.slug} className="qns-chip">
                  {sol.shortName}
                </Link>
              ))}
              <Link to="/blog" className="qns-chip strong">
                Retail Guides &amp; Blog
              </Link>
            </div>
          </div>
        </section>

        {/* ============ HOW IT WORKS ============ */}
        <section id="how" className="qns-section">
          <div className="qns-container">
            <div className="qns-section-head">
              <span className="qns-eyebrow-pill">Onboarding</span>
              <h2 className="qns-section-h2">Simple 3-Step Onboarding</h2>
              <p className="qns-section-sub">Launch your store and inventory workflows on Qunic App in three simple steps.</p>
            </div>
            <ol className="qns-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className="qns-step">
                  <span className="qns-step-no">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ============ VIDEOS ============ */}
        <section id="videos" className="qns-section surface">
          <div className="qns-container">
            <div className="qns-video-toprow">
              <div className="qns-section-head">
                <span className="qns-eyebrow-pill">Video Tutorials</span>
                <h2 className="qns-section-h2">Qunic App Video Guides</h2>
                <p className="qns-section-sub">
                  Step-by-step walkthroughs covering desktop setup, inventory entry, sales billing,
                  returns, subscriptions, user permissions, and low stock alerts.
                </p>
              </div>

              <div className="qns-video-filters" role="group" aria-label="Filter tutorial videos">
                {VIDEO_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`qns-video-filter-btn ${videoFilter === f.key ? "active" : ""}`}
                    onClick={() => setVideoFilter(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="row g-3 g-md-4">
              {filteredVideos.map((vid) => {
                const fullIndex = VIDEO_TUTORIALS.findIndex((item) => item.num === vid.num);
                return (
                  <div key={vid.num} className="col-12 col-sm-6 col-lg-3">
                    <button
                      type="button"
                      className="qns-video-card"
                      onClick={() => setActiveVideoIdx(fullIndex)}
                      aria-label={`Play tutorial ${vid.num}: ${vid.title}`}
                    >
                      <div className="qns-video-thumb">
                        <img
                          src={vid.thumb}
                          alt={vid.alt}
                          width="1200"
                          height="675"
                          loading="lazy"
                          decoding="async"
                          className="qns-video-img"
                        />
                        <div className="qns-video-scrim" aria-hidden="true" />
                        <span className="qns-video-num">Video {vid.num}</span>
                        <span className="qns-video-cat">{vid.category}</span>
                        <span className="qns-video-play" aria-hidden="true">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </span>
                        <span className="qns-video-duration">{vid.duration}</span>
                      </div>

                      <div className="qns-video-body">
                        <div>
                          <h3 className="qns-video-title">{vid.title}</h3>
                          <p className="qns-video-desc">{vid.desc}</p>
                        </div>
                        <span className="qns-video-cta">
                          <span>Watch Tutorial</span>
                          <UiIcon name="chevronRight" size={15} />
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section id="faq" className="qns-section">
          <div className="qns-container qns-faq-wrap">
            <div className="qns-section-head">
              <span className="qns-eyebrow-pill">FAQ</span>
              <h2 className="qns-section-h2">Frequently Asked Questions</h2>
            </div>
            <div className="qns-faq">
              {FAQS.map((f) => (
                <details key={f.q} className="qns-faq-item">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ FINAL CTA ============ */}
        <section className="qns-final">
          <div className="qns-container qns-final-inner">
            <div>
              <h2>Schedule Your Live Store Demo Today</h2>
              <p>In a guided online demo, we tailor the walkthrough to your products and branch workflows.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="qns-cta-light" onClick={() => setDemoModalOpen(true)}>
                Book Free Demo
              </button>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="qns-cta-ghost">
                <i className="fa fa-whatsapp" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </section>

        {/* ============ CONTACT ============ */}
        <section id="contact" className="qns-section surface">
          <div className="qns-container">
            <div className="qns-section-head">
              <span className="qns-eyebrow-pill">Contact Us</span>
              <h2 className="qns-section-h2">Contact Us</h2>
              <p className="qns-section-sub">Have questions about Qunic App? Our team responds within 24 hours.</p>
            </div>

            <div className="row g-4 align-items-stretch">
              <div className="col-lg-5">
                <div className="qns-contact-card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <h3 className="qns-card-h3">Talk to Qunic App Support</h3>
                    <p className="qns-card-p">
                      Reach out for a live product demo, multi-branch onboarding, inventory
                      migration, or POS hardware requirements.
                    </p>

                    <div className="d-grid gap-3">
                      <a href={`mailto:${CONTACT_EMAIL}`} className="qns-info-tile">
                        <span className="qns-info-ico"><UiIcon name="mail" size={18} /></span>
                        <div>
                          <small>Email Support</small>
                          <strong>{CONTACT_EMAIL}</strong>
                        </div>
                      </a>
                      <a href={`tel:+91${CONTACT_MOBILE}`} className="qns-info-tile">
                        <span className="qns-info-ico"><UiIcon name="phone" size={18} /></span>
                        <div>
                          <small>Phone / WhatsApp</small>
                          <strong>{CONTACT_MOBILE_DISPLAY}</strong>
                        </div>
                      </a>
                    </div>
                  </div>

                  <div className="qns-contact-links">
                    <button type="button" className="qns-btn-outline-sm" onClick={() => setDemoModalOpen(true)}>
                      <UiIcon name="calendarCheck" size={16} />
                      <span>Book Detailed Demo</span>
                    </button>
                    <Link to="/book-order" className="qns-btn-outline-sm">
                      <UiIcon name="cart" size={16} />
                      <span>Order POS Hardware</span>
                    </Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <div className="qns-contact-card h-100">
                  {contactSuccessData ? (
                    <div className="qns-success">
                      <div className="qns-success-ico"><UiIcon name="check" size={24} /></div>
                      <h3 className="qns-card-h3">Thank You! Message Received</h3>
                      <p className="qns-card-p">
                        Reference ID: <strong>{contactSuccessData.requestNumber || "CONFIRMED"}</strong>.
                        Our team will get in touch with you shortly.
                      </p>
                      <button type="button" className="qns-cta-primary" onClick={() => setContactSuccessData(null)}>
                        Send Another Message
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} noValidate>
                      <h3 className="qns-card-h3 mb-3">Send Us a Message</h3>
                      <div className="row g-3">
                        {field("cnt-name", "name", "Name *", { placeholder: "Enter your full name", autoComplete: "name" })}
                        {field("cnt-email", "email", "Email *", { type: "email", placeholder: "you@store.com", autoComplete: "email" })}
                        {field("cnt-phone", "phone", "Phone *", { type: "tel", placeholder: "10-digit mobile number", autoComplete: "tel-national" })}
                        {field("cnt-subject", "subject", "Subject *", { placeholder: "e.g. Mobile / Laptop / Appliance demo" })}
                        {field("cnt-message", "message", "Message *", { wide: true, area: true, placeholder: "Tell us about your number of stores, product categories, or questions..." })}
                        <div className="col-12">
                          <button type="submit" className="qns-cta-primary" disabled={contactSubmitting}>
                            {contactSubmitting ? (
                              <>
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                <span>Sending...</span>
                              </>
                            ) : (
                              <>
                                <UiIcon name="send" size={16} />
                                <span>Send Message</span>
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

        {/* ============ FOOTER ============ */}
        <footer className="qns-footer">
          <div className="qns-container">
            <div className="row g-4">
              <div className="col-lg-4">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <div className="qns-brand-mark" style={{ width: 38, height: 38 }}>
                    <QunicLogo size="100%" />
                  </div>
                  <div className="qns-footer-brand">
                    Qunic<span>App</span>
                  </div>
                </div>
                <p className="qns-footer-about">
                  Qunic App is a modern inventory and business management platform for mobile,
                  laptop, and home appliance businesses.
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
                  <li><Link to="/blog">Retail Blog</Link></li>
                  <li><Link to="/login">Login</Link></li>
                </ul>
              </div>

              <div className="col-6 col-md-4 col-lg-3">
                <h4 className="qns-footer-h4">Products</h4>
                <ul className="qns-footer-links">
                  <li><Link to="/mobile-inventory-software">Mobile Inventory</Link></li>
                  <li><Link to="/barcode-inventory-software">Laptop Inventory</Link></li>
                  <li><Link to="/mobile-shop-pos">Home Appliance Inventory</Link></li>
                  <li><button type="button" onClick={() => setDemoModalOpen(true)}>Employee Management</button></li>
                  <li><button type="button" onClick={() => setDemoModalOpen(true)}>Attendance Management</button></li>
                </ul>
              </div>

              <div className="col-md-4 col-lg-3">
                <h4 className="qns-footer-h4">Contact</h4>
                <ul className="qns-footer-links">
                  <li>
                    <a href={`tel:+91${CONTACT_MOBILE}`} className="d-inline-flex align-items-center gap-2">
                      <UiIcon name="phone" size={14} /> <span>{CONTACT_MOBILE_DISPLAY}</span>
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${CONTACT_EMAIL}`} className="d-inline-flex align-items-center gap-2">
                      <UiIcon name="mail" size={14} /> <span>{CONTACT_EMAIL}</span>
                    </a>
                  </li>
                  <li><Link to="/book-order">Hardware &amp; Software Store</Link></li>
                </ul>
              </div>
            </div>

            <div className="qns-footer-bottom">
              <span>© 2026 Qunic App. All Rights Reserved.</span>
              <div className="d-flex align-items-center gap-3">
                <button type="button" className="qns-footer-legal-btn" onClick={() => setLegalDoc("privacy")}>
                  Privacy Policy
                </button>
                <button type="button" className="qns-footer-legal-btn" onClick={() => setLegalDoc("terms")}>
                  Terms &amp; Conditions
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating WhatsApp (desktop) + sticky action bar (mobile) */}
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="qns-wa-float"
        aria-label="Chat on WhatsApp"
      >
        <i className="fa fa-whatsapp" aria-hidden="true" />
      </a>
      <div className="qns-mobilebar d-lg-none">
        <a href={`tel:+91${CONTACT_MOBILE}`}>
          <i className="fa fa-phone" aria-hidden="true" />
          <span>Call</span>
        </a>
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          <i className="fa fa-whatsapp" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
        <button type="button" className="primary" onClick={() => setDemoModalOpen(true)}>
          <span>Book demo</span>
        </button>
      </div>

      <DemoBookingModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />

      {/* Video tutorial cinema modal */}
      {activeVideoIdx !== null && (
        <div
          className="qns-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={VIDEO_TUTORIALS[activeVideoIdx].title}
          onClick={() => setActiveVideoIdx(null)}
        >
          <div className="qns-video-modal" onClick={(e) => e.stopPropagation()}>
            <div className="qns-video-modal-head">
              <div>
                <small>
                  Tutorial {VIDEO_TUTORIALS[activeVideoIdx].num} •{" "}
                  {VIDEO_TUTORIALS[activeVideoIdx].category} •{" "}
                  {VIDEO_TUTORIALS[activeVideoIdx].duration}
                </small>
                <strong>{VIDEO_TUTORIALS[activeVideoIdx].title}</strong>
              </div>
              <button
                type="button"
                className="qns-lightbox-close"
                aria-label="Close video tutorial"
                onClick={() => setActiveVideoIdx(null)}
              >
                <UiIcon name="close" size={18} />
              </button>
            </div>

            <div className="qns-video-modal-body">
              {VIDEO_TUTORIALS[activeVideoIdx].youtubeUrl?.includes("/shorts/") ? (
                <div className="qns-video-split">
                  <div className="qns-video-short-frame">
                    <iframe
                      src={VIDEO_TUTORIALS[activeVideoIdx].videoUrl}
                      title={VIDEO_TUTORIALS[activeVideoIdx].title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  <div className="qns-video-walkthrough">
                    <h4>Step-by-Step Workflow</h4>
                    <p className="qns-video-walkthrough-sub">
                      {VIDEO_TUTORIALS[activeVideoIdx].desc}
                    </p>
                    <ol className="qns-video-steps-list">
                      {VIDEO_TUTORIALS[activeVideoIdx].steps.map((stepText, idx) => (
                        <li key={stepText}>
                          <span className="qns-video-step-dot">{idx + 1}</span>
                          <span>{stepText}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="d-flex flex-wrap gap-2">
                      <a
                        href={VIDEO_TUTORIALS[activeVideoIdx].youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="qns-cta-primary"
                        style={{ minHeight: 40, padding: "8px 16px", fontSize: "0.86rem", textDecoration: "none" }}
                      >
                        Watch on YouTube
                      </a>
                      <button
                        type="button"
                        className="qns-cta-secondary"
                        style={{ minHeight: 40, padding: "8px 16px", fontSize: "0.86rem" }}
                        onClick={() => {
                          setActiveVideoIdx(null);
                          setDemoModalOpen(true);
                        }}
                      >
                        Book Live Demo
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="qns-video-stage">
                  {VIDEO_TUTORIALS[activeVideoIdx].videoUrl ? (
                    VIDEO_TUTORIALS[activeVideoIdx].videoUrl.includes("youtube.com") ||
                    VIDEO_TUTORIALS[activeVideoIdx].videoUrl.includes("youtu.be") ? (
                      <iframe
                        src={VIDEO_TUTORIALS[activeVideoIdx].videoUrl}
                        title={VIDEO_TUTORIALS[activeVideoIdx].title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={VIDEO_TUTORIALS[activeVideoIdx].videoUrl}
                        poster={VIDEO_TUTORIALS[activeVideoIdx].thumb}
                        controls
                        autoPlay
                      />
                    )
                  ) : (
                    <div className="qns-video-preview">
                      <img
                        src={VIDEO_TUTORIALS[activeVideoIdx].thumb}
                        alt={VIDEO_TUTORIALS[activeVideoIdx].alt}
                        className="qns-video-preview-bg"
                      />
                      <div className="qns-video-walkthrough" style={{ width: "min(680px, 92%)" }}>
                        <h4>Step-by-Step Workflow Summary</h4>
                        <ol className="qns-video-steps-list">
                          {VIDEO_TUTORIALS[activeVideoIdx].steps.map((stepText, idx) => (
                            <li key={stepText}>
                              <span className="qns-video-step-dot">{idx + 1}</span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="qns-video-modal-foot">
              <button
                type="button"
                className="qns-cine-ctrl-btn"
                style={{ width: "auto", padding: "0 14px" }}
                onClick={() =>
                  setActiveVideoIdx(
                    (p) => (p - 1 + VIDEO_TUTORIALS.length) % VIDEO_TUTORIALS.length
                  )
                }
              >
                &larr; Previous Video
              </button>
              <div className="d-flex align-items-center gap-3">
                <span>
                  {activeVideoIdx + 1} / {VIDEO_TUTORIALS.length} Tutorials
                </span>
                <a
                  href={VIDEO_TUTORIALS[activeVideoIdx].youtubeUrl || DEFAULT_TUTORIAL_YT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#7dd3fc", fontWeight: 700, textDecoration: "none" }}
                >
                  Open on YouTube ↗
                </a>
              </div>
              <button
                type="button"
                className="qns-cine-ctrl-btn"
                style={{ width: "auto", padding: "0 14px" }}
                onClick={() => setActiveVideoIdx((p) => (p + 1) % VIDEO_TUTORIALS.length)}
              >
                Next Video &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy / Terms modal */}
      {legalDoc && (
        <div
          className="qns-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={legalDoc === "privacy" ? "Privacy Policy" : "Terms and Conditions"}
          onClick={() => setLegalDoc(null)}
        >
          <div className="qns-legal" onClick={(e) => e.stopPropagation()}>
            <div className="qns-legal-head">
              <h3>{legalDoc === "privacy" ? "Qunic App — Privacy Policy" : "Qunic App — Terms & Conditions"}</h3>
              <button type="button" className="qns-legal-close" aria-label="Close" onClick={() => setLegalDoc(null)}>
                <i className="fa fa-times" aria-hidden="true" />
              </button>
            </div>
            {legalDoc === "privacy" ? (
              <div className="qns-legal-body">
                <p>
                  Qunic App respects business confidentiality and protects store inventory,
                  billing, customer, and employee records with authenticated cloud access controls.
                </p>
                <p>
                  Contact details submitted through demo or support forms are used solely for product
                  onboarding and technical support ({CONTACT_EMAIL} • {CONTACT_MOBILE_DISPLAY}).
                </p>
              </div>
            ) : (
              <div className="qns-legal-body">
                <p>
                  Qunic App software licenses and connected POS hardware are provided in accordance
                  with your active subscription plan and role-based store owner administration.
                </p>
                <p>
                  For enterprise licensing, multi-branch setup, or billing assistance, contact us at{" "}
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