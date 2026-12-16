import React from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import PageHeader from "./PageHeader";
import { useTranslation } from "../i18n";

export default function BranchDashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const modules = [
    {
      title: "Sales Dashboard",
      description: "View branch sales analytics and performance",
      path: "/branchDashboard",
      color: "primary",
      icon: "bi bi-graph-up"
    },
    {
      title: "Inventory",
      description: "Manage inventory and stock availability",
      path: "/branchInventory",
      color: "success",
      icon: "bi bi-box-seam"
    },
    {
      title: "Sales & Entry",
      description: "View item-wise sales and entry reports",
      path: "/branchSalesReport",
      color: "info",
      icon: "bi bi-bar-chart"
    },
    {
      title: "Repair List",
      description: "View device repair jobs and pending dues",
      path: "/branchRepair",
      color: "warning",
      icon: "bi bi-tools"
    },
    {
      title: "Expenses",
      description: "Manage branch expenses",
      path: "/branchExpense",
      color: "danger",
      icon: "bi bi-cash-stack"
    },
    {
      title: "Garbage Collection",
      description: "View returned and collected garbage items",
      path: "/branchGarbage",
      color: "secondary",
      icon: "bi bi-trash"
    }
  ];

  return (
    <div className="page-scroll container-fluid px-2 px-sm-3 px-md-4 py-3">
      <Header
        title="Branch Management"
        subTitle="Manage all branch operations from one place"
        dashboard="4"
      />
    
      <div className="container-fluid px-0">
        <div className="row g-3 g-md-4">
          {modules.map((module, index) => (
            <div key={index} className="col-12 col-sm-6 col-lg-4">
              <div
                className={`card border-0 shadow-sm h-100`}
                style={{
                  borderRadius: "10px",
                  cursor: "pointer",
                  transition: "0.3s"
                }}
                onClick={() => navigate(module.path)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-5px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0px)";
                }}
              >
                <div className="card-body text-center p-4">
                  <div className={`text-${module.color} mb-3`}>
                    <i
                      className={module.icon}
                      style={{ fontSize: "3rem" }}
                    ></i>
                  </div>

                  <h5 className="fw-bold">{t(module.title)}</h5>

                  <p className="text-muted mb-3">
                    {t(module.description)}
                  </p>

                  <button
                    className={`btn btn-${module.color}`}
                  >
                    {t("open", "Open")}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}