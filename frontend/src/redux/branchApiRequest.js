import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import Cookies from "js-cookie";
import { ENDPOINT } from "./config";
import { fail } from "./WebTostar";
import { handleAdminAuthFailure } from "../security/handleAuthFailure";

const sanitizeBranchCode = (rawValue) => {
  if (!rawValue) return null;
  const trimmed = String(rawValue).replace(/^"+|"+$/g, "").trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return null;
  return trimmed;
};

export const branchApiRequest = createAsyncThunk(
  "api/postRequest",
  async ({ domain, endpoint, data }, { rejectWithValue }) => {
    try {
      const finalUrl = endpoint.replace(":8089", ":8078");
      const token = Cookies.get("token");
      const ownerId = parseInt(Cookies.get("secretCode"), 10);
      const branchCode = sanitizeBranchCode(Cookies.get("branchCode"));

      try {
        await axios.post(
          ENDPOINT.CHECK_MULTI_BRANCH,
          { ownerId: ownerId || null },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
      } catch (checkErr) {
        if (checkErr?.response?.status === 401) {
          handleAdminAuthFailure(checkErr?.response?.data?.message);
          return rejectWithValue({
            status: 401,
            data: checkErr?.response?.data,
            type: "API_ERROR",
          });
        }
        const msg =
          checkErr?.response?.data?.message ||
          "Branch Management requires an active multi-branch subscription plan.";
        fail(msg);
        Cookies.set("multipleBranch", "false", { expires: 1 });
        return rejectWithValue({
          status: checkErr?.response?.status || 403,
          data: checkErr?.response?.data || { message: msg },
          type: "API_ERROR",
        });
      }

      Cookies.set("multipleBranch", "true", { expires: 1 });
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        multipleBranch: "true",
      };
      if (branchCode) {
        headers.branchCode = branchCode;
      }

      const response = await axios.post(finalUrl, data, { headers });

      return response.data;
    } catch (err) {
      console.log(err);
      if (err.response) {
        if (err.response.status === 401) {
          handleAdminAuthFailure(err.response?.data?.message);
        }
        return rejectWithValue({
          status: err.response.status,
          data: err.response.data,
        });
      }

      return rejectWithValue({
        message: err.message,
      });
    }
  }
);
