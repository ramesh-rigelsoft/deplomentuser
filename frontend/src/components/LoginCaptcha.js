import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";

const LoginCaptcha = ({
  captchaUrl,
  value,
  onChange,
  onCaptchaIdChange,
  refreshKey = 0,
  theme = "light",
}) => {
  const [captchaImage, setCaptchaImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  const isDark = theme === "dark";

  const fetchCaptcha = useCallback(async () => {
    if (!captchaUrl) return;
    setLoading(true);
    setFetchError(false);
    try {
      const res = await axios.get(captchaUrl);
      const data = res?.data?.data;
      if (data?.captchaId && data?.captchaImage) {
        setCaptchaImage(data.captchaImage);
        if (onCaptchaIdChange) {
          onCaptchaIdChange(data.captchaId);
        }
      } else {
        setFetchError(true);
      }
    } catch (err) {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  }, [captchaUrl, onCaptchaIdChange]);

  useEffect(() => {
    fetchCaptcha();
  }, [fetchCaptcha, refreshKey]);

  const handleRefresh = () => {
    if (onChange) {
      onChange("");
    }
    fetchCaptcha();
  };

  return (
    <div style={{ marginBottom: "1rem" }}>
      <label
        style={{
          display: "block",
          fontSize: isDark ? "0.82rem" : "0.85rem",
          fontWeight: 600,
          color: isDark ? "#ffffff" : "#334155",
          marginBottom: "0.35rem",
        }}
      >
        Captcha <span style={{ color: isDark ? "#ff4d4f" : "#dc2626", fontWeight: "bold" }}>*</span>
      </label>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: "0.5rem",
        }}
      >
        <div
          style={{
            flex: 1,
            height: "46px",
            borderRadius: "8px",
            overflow: "hidden",
            border: isDark ? "1px solid rgba(255,255,255,0.28)" : "1px solid #cbd5e1",
            backgroundColor: "#f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {loading ? (
            <span style={{ fontSize: "0.78rem", color: "#64748b" }}>Loading...</span>
          ) : fetchError || !captchaImage ? (
            <button
              type="button"
              onClick={handleRefresh}
              style={{
                background: "none",
                border: "none",
                color: "#dc2626",
                fontSize: "0.78rem",
                cursor: "pointer",
              }}
            >
              Failed to load. Click to retry
            </button>
          ) : (
            <img
              src={captchaImage}
              alt="Captcha"
              draggable={false}
              style={{
                height: "100%",
                width: "100%",
                objectFit: "contain",
                userSelect: "none",
              }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          title="Refresh Captcha"
          style={{
            height: "46px",
            minWidth: "44px",
            borderRadius: "8px",
            border: isDark ? "1px solid rgba(255,255,255,0.28)" : "1px solid #cbd5e1",
            backgroundColor: isDark ? "rgba(255,255,255,0.16)" : "#f8fafc",
            color: isDark ? "#ffffff" : "#334155",
            cursor: loading ? "not-allowed" : "pointer",
            fontSize: "1.05rem",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ↻
        </button>
      </div>

      <input
        type="text"
        required
        autoComplete="off"
        maxLength={8}
        placeholder="Enter captcha code"
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        className={isDark ? "form-control" : undefined}
        style={
          isDark
            ? { minHeight: "42px" }
            : {
                width: "100%",
                padding: "0.65rem 0.85rem",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "0.9rem",
                outline: "none",
                boxSizing: "border-box",
              }
        }
      />
    </div>
  );
};

export default LoginCaptcha;
