import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import superadminApi from "./superadminApi";
import { toast } from "react-toastify";
import { useTranslation } from "../i18n";
import QunicLogo from "../components/QunicLogo";
import { clearSuperAdminSession } from "../security/sessionUtils";

const SuperAdminLayout = ({ children }) => {
  const { t, currentLanguage, availableLanguages, changeLanguage } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 992 : false);
  const [isSmallMobile, setIsSmallMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 480 : false);
  const [sidebarOpen, setSidebarOpen] = useState(typeof window !== "undefined" ? window.innerWidth >= 992 : true);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  const readStoredAdmin = () => {
    try {
      const str = localStorage.getItem("superadmin_user");
      return str ? JSON.parse(str) : { name: "Super Admin", role: "SUPERADMIN", gstin: "03EQIPD8256B1Z5" };
    } catch (e) {
      return { name: "Super Admin", role: "SUPERADMIN", gstin: "03EQIPD8256B1Z5" };
    }
  };
  const [adminUser, setAdminUser] = useState(readStoredAdmin);

  useEffect(() => {
    const syncAdmin = () => setAdminUser(readStoredAdmin());
    window.addEventListener("superadmin-user-updated", syncAdmin);
    window.addEventListener("storage", syncAdmin);
    return () => {
      window.removeEventListener("superadmin-user-updated", syncAdmin);
      window.removeEventListener("storage", syncAdmin);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 992);
      setIsSmallMobile(window.innerWidth < 480);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    try {
      await superadminApi.post("/auth/logout");
    } catch (err) {
      console.warn("Logout error:", err);
    } finally {
      clearSuperAdminSession();
      toast.info("Logged out successfully");
      navigate("/superadmin/login", { replace: true });
    }
  };

  const navLinks = [
    {
      path: "/superadmin/dashboard",
      label: "Dashboard",
      icon: "fa-tachometer-alt",
    },
    {
      path: "/superadmin/subscription-plans",
      label: "Subscription Plans",
      icon: "fa-tags",
    },
    {
      path: "/superadmin/coupons",
      label: "Discount Coupons",
      icon: "fa-ticket",
    },
    {
      path: "/superadmin/custom-offers",
      label: "Custom Offers",
      icon: "fa-gift",
    },
    {
      path: "/superadmin/reports",
      label: "Sales & Analytics",
      icon: "fa-line-chart",
    },
    {
      path: "/superadmin/owners",
      label: "Owners & Child Users",
      icon: "fa-users",
    },
    {
      path: "/superadmin/languages",
      label: "Language Management",
      icon: "fa-language",
    },
    {
      path: "/superadmin/subscriptions",
      label: "All Subscriptions",
      icon: "fa-list-alt",
    },
    {
      path: "/superadmin/payments",
      label: "Payment Transactions",
      icon: "fa-credit-card",
    },
    {
      path: "/superadmin/invoices",
      label: "All Invoices",
      icon: "fa-file-text-o",
    },
    {
      path: "/superadmin/online",
      label: "Online",
      icon: "fa-globe",
    },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f1f5f9", display: "flex", flexDirection: "column", width: "100%", maxWidth: "100vw", overflowX: "hidden" }}>
      {/* Top Navigation Bar */}
      <nav
        style={{
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: isSmallMobile ? "0.5rem 0.55rem" : isMobile ? "0.6rem 0.85rem" : "0.75rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: isSmallMobile ? "0.35rem" : "0.75rem",
          boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
          position: "sticky",
          top: 0,
          zIndex: 1020,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: isSmallMobile ? "0.35rem" : "0.75rem", minWidth: 0 }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              fontSize: "1.25rem",
              cursor: "pointer",
              padding: "0.25rem 0.45rem",
              borderRadius: "4px",
              flexShrink: 0,
            }}
            title="Toggle Sidebar"
          >
            <i className="fa fa-bars" />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: isSmallMobile ? "0.35rem" : "0.5rem", minWidth: 0 }}>
            <QunicLogo size={isSmallMobile ? 24 : 28} />
            <span
              style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
                color: "#ffffff",
                padding: isSmallMobile ? "0.18rem 0.4rem" : "0.2rem 0.5rem",
                borderRadius: "6px",
                fontWeight: "bold",
                fontSize: isSmallMobile ? "0.68rem" : "0.75rem",
                letterSpacing: "0.5px",
                whiteSpace: "nowrap",
              }}
            >
              {isSmallMobile ? "SA" : "SUPER ADMIN"}
            </span>
            {!isMobile && (
              <>
                <span style={{ fontWeight: 600, fontSize: "1.05rem", color: "#f8fafc", whiteSpace: "nowrap" }}>
                  QunicApp Portal
                </span>
                <span
                  style={{
                    backgroundColor: "rgba(16, 185, 129, 0.16)",
                    border: "1px solid rgba(52, 211, 153, 0.35)",
                    color: "#a7f3d0",
                    padding: "0.18rem 0.55rem",
                    borderRadius: "6px",
                    fontSize: "0.74rem",
                    fontFamily: "monospace",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                  title="Registered Company GSTIN"
                >
                  GSTIN: {adminUser.gstin || "03EQIPD8256B1Z5"}
                </span>
              </>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: isSmallMobile ? "0.35rem" : isMobile ? "0.5rem" : "1.25rem", flexShrink: 0 }}>
          {!isMobile && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#94a3b8", fontSize: "0.85rem" }}>
              <i className="fa fa-clock-o" />
              <span>{currentTime}</span>
            </div>
          )}

          {!isSmallMobile && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                backgroundColor: "rgba(255,255,255,0.08)",
                padding: "0.3rem 0.65rem",
                borderRadius: "20px",
              }}
            >
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  backgroundColor: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "bold",
                  fontSize: "0.8rem",
                  flexShrink: 0,
                }}
              >
                {(adminUser.username || "SA").substring(0, 2).toUpperCase()}
              </div>
              {!isMobile && (
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{adminUser.name || "Super Admin"}</div>
                  <div style={{ fontSize: "0.7rem", color: "#38bdf8" }}>{adminUser.role}</div>
                </div>
              )}
            </div>
          )}

          <select
            value={currentLanguage}
            onChange={(e) => changeLanguage(e.target.value)}
            style={{
              backgroundColor: "rgba(255,255,255,0.12)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.25)",
              borderRadius: "6px",
              padding: isSmallMobile ? "0.28rem 0.3rem" : isMobile ? "0.3rem 0.4rem" : "0.35rem 0.65rem",
              fontSize: isSmallMobile ? "0.75rem" : "0.82rem",
              fontWeight: 500,
              cursor: "pointer",
              outline: "none",
              maxWidth: isSmallMobile ? "88px" : isMobile ? "115px" : "170px",
            }}
          >
            {availableLanguages.map((l) => (
              <option key={l.code} value={l.code} style={{ backgroundColor: "#1e293b", color: "#ffffff" }}>
                🌐 {l.nativeName || l.name}
              </option>
            ))}
          </select>

          <button
            onClick={handleLogout}
            style={{
              backgroundColor: "#ef4444",
              color: "#ffffff",
              border: "none",
              padding: isSmallMobile ? "0.32rem 0.55rem" : isMobile ? "0.35rem 0.65rem" : "0.4rem 0.85rem",
              borderRadius: "6px",
              fontWeight: 500,
              fontSize: "0.82rem",
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              cursor: "pointer",
              transition: "background 0.2s",
              flexShrink: 0,
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#dc2626")}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#ef4444")}
          >
            <i className="fa fa-sign-out" />
            {!isMobile && <span>{t("logout", "Logout")}</span>}
          </button>
        </div>
      </nav>

      {/* Main Container with Sidebar + Content */}
      <div style={{ display: "flex", flex: 1, position: "relative" }}>
        {/* Mobile Backdrop */}
        {isMobile && sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(2px)",
              zIndex: 1040,
            }}
          />
        )}

        {/* Sidebar */}
        <aside
          style={{
            position: isMobile ? "fixed" : "static",
            top: 0,
            bottom: 0,
            left: 0,
            zIndex: isMobile ? 1050 : 1,
            width: isMobile ? "260px" : (sidebarOpen ? "250px" : "70px"),
            backgroundColor: "#1e293b",
            color: "#cbd5e1",
            transition: "all 0.25s ease",
            overflowX: "hidden",
            boxShadow: isMobile ? "4px 0 25px rgba(0,0,0,0.3)" : "2px 0 8px rgba(0,0,0,0.06)",
            display: isMobile && !sidebarOpen ? "none" : "flex",
            flexDirection: "column",
            minHeight: isMobile ? "100vh" : "auto",
          }}
        >
          {isMobile && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <span style={{ fontWeight: "bold", color: "#f8fafc", fontSize: "0.95rem" }}>Navigation Menu</span>
              <button
                onClick={() => setSidebarOpen(false)}
                style={{ background: "none", border: "none", color: "#94a3b8", fontSize: "1.2rem", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>
          )}

          <div style={{ padding: "0.75rem 0", flex: 1 }}>
            {navLinks.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => {
                    if (isMobile) setSidebarOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.85rem",
                    padding: "0.75rem 1.25rem",
                    color: isActive ? "#ffffff" : "#94a3b8",
                    backgroundColor: isActive ? "#2563eb" : "transparent",
                    textDecoration: "none",
                    fontWeight: isActive ? 600 : 400,
                    fontSize: "0.9rem",
                    borderLeft: isActive ? "4px solid #60a5fa" : "4px solid transparent",
                    transition: "all 0.15s ease",
                    whiteSpace: "nowrap",
                  }}
                  onMouseOver={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)";
                      e.currentTarget.style.color = "#f8fafc";
                    }
                  }}
                  onMouseOut={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = "#94a3b8";
                    }
                  }}
                >
                  <i className={`fa ${item.icon}`} style={{ fontSize: "1.1rem", width: "20px", textAlign: "center" }} />
                  {(sidebarOpen || isMobile) && <span>{t(item.label)}</span>}
                </Link>
              );
            })}
          </div>

          {(sidebarOpen || isMobile) && (
            <div
              style={{
                padding: "0.85rem 1rem",
                borderTop: "1px solid rgba(255,255,255,0.08)",
                fontSize: "0.75rem",
                color: "#94a3b8",
                textAlign: "center",
              }}
            >
              <div style={{ fontFamily: "monospace", color: "#cbd5e1", fontWeight: 600, marginBottom: "0.25rem" }}>
                GSTIN: {adminUser.gstin || "03EQIPD8256B1Z5"}
              </div>
              <div style={{ color: "#64748b" }}>QunicApp Cloud Super Admin v2.0</div>
            </div>
          )}
        </aside>

        {/* Content Area */}
        <main style={{ flex: 1, minWidth: 0, padding: isMobile ? "0.85rem 0.65rem" : "1.5rem", width: "100%", maxWidth: "100%", overflowX: "hidden" }}>
          {children}
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
