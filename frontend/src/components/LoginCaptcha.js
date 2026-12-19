import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";

const LoginCaptcha = ({
  captchaUrl,
  value,
  onChange,
  onCaptchaIdChange,
  refreshKey = 0,
  theme = "light",
  mode = "text",
}) => {
  const [captchaImage, setCaptchaImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [checked, setChecked] = useState(false);
  const expiryTimerRef = useRef(null);

  const isDark = theme === "dark";
  const isCheckbox = mode === "checkbox";

  const clearExpiryTimer = useCallback(() => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearExpiryTimer();
    };
  }, [clearExpiryTimer]);

  const fetchCaptcha = useCallback(async () => {
    if (!captchaUrl || isCheckbox) return;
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
  }, [captchaUrl, isCheckbox, onCaptchaIdChange]);

  useEffect(() => {
    if (!isCheckbox) {
      fetchCaptcha();
    }
  }, [fetchCaptcha, isCheckbox, refreshKey]);

  useEffect(() => {
    if (isCheckbox && refreshKey > 0) {
      clearExpiryTimer();
      setChecked(false);
      setFetchError(false);
      if (onCaptchaIdChange) {
        onCaptchaIdChange("");
      }
      if (onChange) {
        onChange("");
      }
    }
  }, [isCheckbox, refreshKey, clearExpiryTimer, onCaptchaIdChange, onChange]);

  const handleRefresh = () => {
    if (onChange) {
      onChange("");
    }
    fetchCaptcha();
  };

  const handleCheckboxToggle = async () => {
    if (loading) return;

    if (checked) {
      clearExpiryTimer();
      setChecked(false);
      setFetchError(false);
      if (onCaptchaIdChange) onCaptchaIdChange("");
      if (onChange) onChange("");
      return;
    }

    if (!captchaUrl) return;

    setLoading(true);
    setFetchError(false);
    try {
      const res = await axios.get(captchaUrl);
      const data = res?.data?.data;
      if (data?.captchaId && data?.verificationToken) {
        setChecked(true);
        if (onCaptchaIdChange) onCaptchaIdChange(data.captchaId);
        if (onChange) onChange(data.verificationToken);

        clearExpiryTimer();
        const ttlMs = (Number(data.expiresInSeconds) || 300) * 1000;
        expiryTimerRef.current = setTimeout(() => {
          setChecked(false);
          if (onCaptchaIdChange) onCaptchaIdChange("");
          if (onChange) onChange("");
        }, ttlMs);
      } else {
        setChecked(false);
        setFetchError(true);
        if (onCaptchaIdChange) onCaptchaIdChange("");
        if (onChange) onChange("");
      }
    } catch (err) {
      setChecked(false);
      setFetchError(true);
      if (onCaptchaIdChange) onCaptchaIdChange("");
      if (onChange) onChange("");
    } finally {
      setLoading(false);
    }
  };

  if (isCheckbox) {
    const borderColor = checked
      ? "#22c55e"
      : fetchError
        ? "#ef4444"
        : isDark
          ? "rgba(255,255,255,0.28)"
          : "#cbd5e1";

    const boxBg = checked
      ? "#22c55e"
      : isDark
        ? "rgba(255,255,255,0.92)"
        : "#ffffff";

    return (
      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            padding: "0.7rem 0.9rem",
            borderRadius: "10px",
            border: `1px solid ${borderColor}`,
            backgroundColor: isDark ? "rgba(255,255,255,0.10)" : "#f8fafc",
            cursor: loading ? "wait" : "pointer",
            userSelect: "none",
            transition: "border-color 0.2s ease, background-color 0.2s ease",
            marginBottom: 0,
          }}
        >
          <input
            type="checkbox"
            checked={checked}
            disabled={loading}
            onChange={handleCheckboxToggle}
            aria-label="I'm not a robot"
            style={{
              position: "absolute",
              opacity: 0,
              width: 0,
              height: 0,
              pointerEvents: "none",
            }}
          />

          <span style={{ display: "flex", alignItems: "center", gap: "0.7rem", minWidth: 0 }}>
            <span
              style={{
                width: "24px",
                height: "24px",
                borderRadius: "5px",
                border: checked ? "2px solid #22c55e" : "2px solid #94a3b8",
                backgroundColor: boxBg,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                transition: "all 0.2s ease",
              }}
            >
              {loading ? (
                <span
                  className="spinner-border spinner-border-sm text-primary"
                  role="status"
                  aria-hidden="true"
                  style={{ width: "14px", height: "14px", borderWidth: "2px" }}
                />
              ) : checked ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : null}
            </span>

            <span
              style={{
                fontSize: "0.9rem",
                fontWeight: 600,
                color: isDark ? "#ffffff" : "#1e293b",
              }}
            >
              {loading ? "Verifying..." : "I'm not a robot"}
            </span>
          </span>

          <span
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              lineHeight: 1.1,
              color: checked ? "#22c55e" : isDark ? "rgba(255,255,255,0.75)" : "#64748b",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              {checked && <polyline points="9 12 11 14 15 10" />}
            </svg>
            <span style={{ fontSize: "0.62rem", marginTop: "2px", fontWeight: 500 }}>
              {checked ? "Verified" : "Security"}
            </span>
          </span>
        </label>

        {fetchError && (
          <div
            style={{
              marginTop: "0.35rem",
              fontSize: "0.78rem",
              color: isDark ? "#fca5a5" : "#dc2626",
            }}
          >
            Verification failed. Please click the checkbox to retry.
          </div>
        )}
      </div>
    );
  }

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
