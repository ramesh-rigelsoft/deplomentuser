import React, { useState, useRef, useLayoutEffect, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

const VIEWPORT_PADDING = 8;
const TRIGGER_GAP = 10;

const Tooltip = ({ text, children }) => {
  const [show, setShow] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState({
    top: -9999,
    left: -9999,
    side: "right", // "right" | "left" | "bottom" | "top"
    arrowOffset: 16,
    ready: false,
  });

  const triggerRef = useRef(null);
  const tooltipRef = useRef(null);
  const closeTimerRef = useRef(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const tooltipWidth = tooltipRect.width || Math.min(340, vw - VIEWPORT_PADDING * 2);
    const tooltipHeight = tooltipRect.height || 180;

    const canPlaceRight = triggerRect.right + TRIGGER_GAP + tooltipWidth <= vw - VIEWPORT_PADDING;
    const canPlaceLeft = triggerRect.left - TRIGGER_GAP - tooltipWidth >= VIEWPORT_PADDING;
    const isNarrowViewport = vw < 576;

    let side = "right";
    let left = VIEWPORT_PADDING;
    let top = VIEWPORT_PADDING;
    let arrowOffset = 16;

    if (!isNarrowViewport && (canPlaceRight || canPlaceLeft)) {
      side = canPlaceRight ? "right" : "left";
      left = canPlaceRight
        ? triggerRect.right + TRIGGER_GAP
        : triggerRect.left - tooltipWidth - TRIGGER_GAP;

      const triggerCenterY = triggerRect.top + triggerRect.height / 2;
      top = triggerCenterY - tooltipHeight / 2;
      top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - tooltipHeight - VIEWPORT_PADDING));

      arrowOffset = Math.max(12, Math.min(tooltipHeight - 12, triggerCenterY - top));
    } else {
      const spaceBelow = vh - triggerRect.bottom - TRIGGER_GAP - VIEWPORT_PADDING;
      const spaceAbove = triggerRect.top - TRIGGER_GAP - VIEWPORT_PADDING;

      if (spaceBelow >= tooltipHeight || spaceBelow >= spaceAbove) {
        side = "bottom";
        top = triggerRect.bottom + TRIGGER_GAP;
      } else {
        side = "top";
        top = triggerRect.top - tooltipHeight - TRIGGER_GAP;
      }

      top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - tooltipHeight - VIEWPORT_PADDING));

      const triggerCenterX = triggerRect.left + triggerRect.width / 2;
      left = triggerCenterX - tooltipWidth / 2;
      left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - tooltipWidth - VIEWPORT_PADDING));

      arrowOffset = Math.max(14, Math.min(tooltipWidth - 14, triggerCenterX - left));
    }

    setPosition({ top, left, side, arrowOffset, ready: true });
  }, []);

  useLayoutEffect(() => {
    if (!show) return undefined;
    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [show, text, updatePosition]);

  useEffect(() => {
    if (!show) return undefined;

    const handleOutsidePointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        tooltipRef.current?.contains(e.target)
      ) {
        return;
      }
      setPinned(false);
      setShow(false);
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setPinned(false);
        setShow(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [show]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  const handleTriggerPointerEnter = (e) => {
    if (e.pointerType === "touch") return;
    clearCloseTimer();
    setShow(true);
  };

  const handleTriggerPointerLeave = (e) => {
    if (e.pointerType === "touch" || pinned) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setShow(false);
    }, 90);
  };

  const handleTooltipPointerEnter = (e) => {
    if (e.pointerType === "touch") return;
    clearCloseTimer();
  };

  const handleTooltipPointerLeave = (e) => {
    if (e.pointerType === "touch" || pinned) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setShow(false);
    }, 90);
  };

  const handleTriggerClick = (e) => {
    e.stopPropagation();
    clearCloseTimer();
    if (pinned && show) {
      setPinned(false);
      setShow(false);
    } else {
      setPinned(true);
      setShow(true);
    }
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleTriggerClick(e);
    }
  };

  const renderArrowStyle = () => {
    const base = { position: "absolute", width: 0, height: 0, pointerEvents: "none" };
    if (position.side === "right") {
      return {
        ...base,
        top: position.arrowOffset,
        left: "-6px",
        transform: "translateY(-50%)",
        borderTop: "6px solid transparent",
        borderBottom: "6px solid transparent",
        borderRight: "6px solid #111827",
      };
    }
    if (position.side === "left") {
      return {
        ...base,
        top: position.arrowOffset,
        right: "-6px",
        transform: "translateY(-50%)",
        borderTop: "6px solid transparent",
        borderBottom: "6px solid transparent",
        borderLeft: "6px solid #111827",
      };
    }
    if (position.side === "bottom") {
      return {
        ...base,
        left: position.arrowOffset,
        top: "-6px",
        transform: "translateX(-50%)",
        borderLeft: "6px solid transparent",
        borderRight: "6px solid transparent",
        borderBottom: "6px solid #111827",
      };
    }
    return {
      ...base,
      left: position.arrowOffset,
      bottom: "-6px",
      transform: "translateX(-50%)",
      borderLeft: "6px solid transparent",
      borderRight: "6px solid transparent",
      borderTop: "6px solid #111827",
    };
  };

  if (!text) return children;

  return (
    <>
      <span
        ref={triggerRef}
        role="button"
        tabIndex={0}
        onPointerEnter={handleTriggerPointerEnter}
        onPointerLeave={handleTriggerPointerLeave}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        style={{
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
        }}
      >
        {children}
      </span>

      {show &&
        createPortal(
          <div
            ref={tooltipRef}
            onPointerEnter={handleTooltipPointerEnter}
            onPointerLeave={handleTooltipPointerLeave}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: "min(350px, calc(100vw - 16px))",
              maxWidth: "calc(100vw - 16px)",
              background: "#111827",
              color: "#f8fafc",
              padding: "12px 14px",
              borderRadius: "10px",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              fontSize: "12px",
              lineHeight: 1.45,
              zIndex: 999999,
              boxShadow: "0 14px 36px rgba(15, 23, 42, 0.42)",
              visibility: position.ready ? "visible" : "hidden",
              pointerEvents: "auto",
              wordBreak: "break-word",
            }}
          >
            <div style={renderArrowStyle()} />

            {pinned && (
              <button
                type="button"
                aria-label="Close item details"
                onClick={(e) => {
                  e.stopPropagation();
                  setPinned(false);
                  setShow(false);
                }}
                style={{
                  position: "absolute",
                  top: "8px",
                  right: "8px",
                  background: "rgba(255, 255, 255, 0.12)",
                  color: "#f8fafc",
                  border: "none",
                  borderRadius: "50%",
                  width: "22px",
                  height: "22px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  lineHeight: 1,
                  cursor: "pointer",
                  zIndex: 2,
                }}
              >
                ×
              </button>
            )}

            <div
              style={{
                maxHeight: "min(70vh, 420px)",
                overflowY: "auto",
                overflowX: "hidden",
                paddingRight: "2px",
              }}
            >
              {text}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Tooltip;
