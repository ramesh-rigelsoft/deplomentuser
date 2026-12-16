import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import Cookies from "js-cookie";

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
      const multipleBranch = Cookies.get("multipleBranch") ?? "false";
      const branchCode = sanitizeBranchCode(Cookies.get("branchCode"));

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        multipleBranch,
      };
      if (branchCode) {
        headers.branchCode = branchCode;
      }

      const response = await axios.post(finalUrl, data, { headers });

      return response.data;
    } catch (err) {
      console.log(err);
      if (err.response) {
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
