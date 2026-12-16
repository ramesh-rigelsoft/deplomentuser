import React from "react";
import SummaryReport from "./SummaryReport";

export default function BranchSalesReport() {
  return (
    <SummaryReport
      defaultTab="sales"
      pageTitle="Sales Report"
      pageSubTitle="View item-wise sales reports"
    />
  );
}
