import React, { useEffect, useState } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { FaUser, FaEdit, FaFileInvoice, FaCreditCard, FaCogs, FaSignOutAlt, FaUserFriends, FaExclamationTriangle } from "react-icons/fa";
import { ENDPOINT } from "../redux/config";
import { success, fail } from "../redux/WebTostar";
import { navigateTo } from "../components/navigationService";
import { Link } from "react-router-dom";
import Header from "./Header";
import { useTranslation } from "../i18n";

export default function Dashboards() {
  const { t } = useTranslation();
  const [subFlags, setSubFlags] = useState({
    multipleBranch: false,
    allowLowStockAlert: false,
  });

  useEffect(() => {
    const ownerId = parseInt(Cookies.get("secretCode"), 10);
    const token = Cookies.get("token");
    if (!ownerId) return;

    axios
      .post(
        ENDPOINT.SUBSCRIPTION_ELIGIBILITY,
        { ownerId },
        {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      )
      .then((res) => {
        const d = res?.data?.data || {};
        const hasActive = Boolean(d.hasActiveSubscription);
        const multipleBranch = hasActive && Boolean(d.multipleBranch);
        const allowLowStockAlert = hasActive && Boolean(d.allowLowStockAlert);
        Cookies.set("multipleBranch", String(multipleBranch), { expires: 1 });
        Cookies.set("allowLowStockAlert", String(allowLowStockAlert), { expires: 1 });
        setSubFlags({ multipleBranch, allowLowStockAlert });
      })
      .catch(() => {
        Cookies.set("multipleBranch", "false", { expires: 1 });
        Cookies.set("allowLowStockAlert", "false", { expires: 1 });
        setSubFlags({ multipleBranch: false, allowLowStockAlert: false });
      });
  }, []);

  const clickedCards = (name) => {
    localStorage.setItem("tab", name);
  };


  // Logout function (abhi simple alert, baad me API + token remove)
  // const handleLogout = () => {
  //   success("Logged out successfully!");

  //   navigateTo("/login");
  //   // yaha localStorage.removeItem("token") bhi kar sakte ho
  // };

  return (
    <div className="bg-light page-scroll container-fluid px-2 px-sm-3 px-md-4 py-3">

      {/* Header */}
      <Header
        title="Dashboard"
        subTitle="Manage everything in one place"
        dashboard="3"
      />

      {/* Responsive Feature Cards */}
      <div className="row g-3 g-md-4">
        <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("viewProfile")}>
          <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
            <FaUser size={30} className="text-warning mb-2 mx-auto" />
            <h5 className="fw-bold mb-2">{t("my_profile", "My Profile")}</h5>
            <div className="mt-auto">
              <Link to="/editProfile" className="btn btn-info btn-sm text-white px-3 py-1">
                {t("view", "View")}
              </Link>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("officeLocation")}>
          <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
            <FaCogs size={30} className="text-info mb-2 mx-auto" />
            <h5 className="fw-bold mb-2">{t("office_location", "Office Location")}</h5>
            <div className="mt-auto">
              <Link to="/officeLocation" className="btn btn-info btn-sm text-white px-3 py-1">
                {t("view", "View")}
              </Link>
            </div>
          </div>
        </div>

        {subFlags.multipleBranch && (
          <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("branchManagement")}>
            <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
              <FaCogs size={30} className="text-info mb-2 mx-auto" />
              <h5 className="fw-bold mb-2">{t("branch_management", "Branch Management")}</h5>
              <div className="mt-auto">
                <Link to="/branchs" className="btn btn-info btn-sm text-white px-3 py-1">
                  {t("view", "View")}
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("rolePermission")}>
          <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
            <FaCogs size={30} className="text-info mb-2 mx-auto" />
            <h5 className="fw-bold mb-2">{t("role_permission", "Role Permission")}</h5>
            <div className="mt-auto">
              <Link to="/rolesPermission" className="btn btn-info btn-sm text-white px-3 py-1">
                {t("roles", "Roles")}
              </Link>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("userManagement")}>
          <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
            <FaUserFriends size={30} className="text-info mb-2 mx-auto" />
            <h5 className="fw-bold mb-2">{t("user_management", "User Management")}</h5>
            <div className="mt-auto">
              <Link to="/addSubUser" className="btn btn-info btn-sm text-white px-3 py-1">
                {t("users", "Users")}
              </Link>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("officeLocation")}>
          <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
            <FaCreditCard size={30} className="text-info mb-2 mx-auto" />
            <h5 className="fw-bold mb-2">{t("subscription_plan", "Subscription Plan")}</h5>
            <div className="mt-auto">
              <Link to="/subscriptionPlanList" className="btn btn-info btn-sm text-white px-3 py-1">
                {t("view", "View")}
              </Link>
            </div>
          </div>
        </div>

        {subFlags.allowLowStockAlert && (
          <div className="col-12 col-sm-6 col-lg-4 col-xl-4 col-xxl-3" onClick={() => clickedCards("lowStockAlert")}>
            <div className="card shadow-sm border-0 text-center p-3 p-md-4 h-100 hover-card">
              <FaExclamationTriangle size={30} className="text-danger mb-2 mx-auto" />
              <h5 className="fw-bold mb-2">{t("low_stock_alert", "Low Stock Alert")}</h5>
              <div className="mt-auto">
                <Link to="/lowStockAlert" className="btn btn-danger btn-sm text-white px-3 py-1">
                  {t("manage", "Manage")}
                </Link>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Bottom Section */}
      <div className="row mt-4 g-4">

        {/* Last Payment */}
        {/* <div className="col-md-6">
          <div className="card shadow-sm border-0 p-4">

            <h5>Last Payment Status</h5>

            <p>Amount: <b>₹{lastPayment.amount}</b></p>
            <p>Date: {lastPayment.date}</p>

            {lastPayment.status === "success" ? (
              <span className="badge bg-success px-3 py-2">
                Payment Success
              </span>
            ) : (
              <span className="badge bg-danger px-3 py-2">
                Payment Failed
              </span>
            )}

          </div>
        </div> */}

        {/* Summary */}
        {/* <div className="col-md-6">
          <div className="card shadow-sm border-0 p-4">
            <h5>Quick Summary</h5>
            <ul className="list-unstyled mt-3">
              <li>✔ Pending Payments: 2</li>
              <li>✔ Total Invoices: 18</li>
              <li>✔ Account Status: Active</li>
            </ul>
          </div>
        </div> */}

      </div>

    </div>
  );
}