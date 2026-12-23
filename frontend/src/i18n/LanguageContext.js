import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import Cookies from "js-cookie";
import axios from "axios";
import { BASE_URL } from "../redux/config";
import { SUPPORTED_LANGUAGES, getLanguageMeta } from "./languages";

import en from "./locales/en.json";

const TRANSLATIONS = {
  en,
};

const LOCALE_LOADERS = {
  hi: () => import(/* webpackChunkName: "locale-hi" */ "./locales/hi.json"),
  bn: () => import(/* webpackChunkName: "locale-bn" */ "./locales/bn.json"),
  gu: () => import(/* webpackChunkName: "locale-gu" */ "./locales/gu.json"),
  mr: () => import(/* webpackChunkName: "locale-mr" */ "./locales/mr.json"),
  ta: () => import(/* webpackChunkName: "locale-ta" */ "./locales/ta.json"),
  te: () => import(/* webpackChunkName: "locale-te" */ "./locales/te.json"),
  ml: () => import(/* webpackChunkName: "locale-ml" */ "./locales/ml.json"),
  pa: () => import(/* webpackChunkName: "locale-pa" */ "./locales/pa.json"),
  kn: () => import(/* webpackChunkName: "locale-kn" */ "./locales/kn.json"),
  or: () => import(/* webpackChunkName: "locale-or" */ "./locales/or.json"),
  as: () => import(/* webpackChunkName: "locale-as" */ "./locales/as.json"),
  ur: () => import(/* webpackChunkName: "locale-ur" */ "./locales/ur.json"),
};

// Helper to strip leading emojis/symbols and trailing punctuation (: * ?)
const cleanStr = (str) => {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/^[\s\u2000-\u3300\uD800-\uDFFF\u2700-\u27BF\\'!"#$%&()*+,\-.\/:;<=>?@\[\]^_`{|}~📍🌟✅⚠✦📦🔍📅📊📈✏👁🧹🚀\d]+/gu, '')
    .replace(/[\s\u2000-\u3300\uD800-\uDFFF\u2700-\u27BF\\'!"#$%&()*+,\-.\/:;<=>?@\[\]^_`{|}~*:]+$/gu, '')
    .trim();
};

// Helper to normalize keys (e.g., "Office Location" -> "office_location")
const normalizeKey = (str) => {
  if (!str || typeof str !== "string") return "";
  return str
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
};

// Common aliases mapping
const KEY_ALIASES = {
  name: "full_name",
  full_name: "name",
  email: "email_id",
  email_id: "email",
  mobile: "mobile_number",
  mobile_no: "mobile_number",
  mobile_number: "mobile",
  action: "actions",
  actions: "action",
  active: "status_active",
  inactive: "status_inactive",
  status_active: "active",
  status_inactive: "inactive",
  claer: "clear",
  purchage_price: "purchase_price",
  items_name: "item_name",
  item_name: "items_name",
  show_advance_search: "show_advanced_search",
  hide_advance_search: "hide_advanced_search",
  good_stock: "good_stock",
};

const resolveDictValue = (dict, key) => {
  if (!dict || !key || typeof key !== "string") return undefined;
  // 1. Exact match
  if (dict[key] !== undefined) return dict[key];

  const norm = normalizeKey(key);
  // 2. Normalized match
  if (dict[norm] !== undefined) return dict[norm];

  // 3. Normalized alias match
  const alias = KEY_ALIASES[norm];
  if (alias && dict[alias] !== undefined) return dict[alias];

  // 4. Try cleaned key without leading emojis or trailing punctuation
  const cleaned = cleanStr(key);
  if (cleaned && cleaned !== key) {
    const cleanNorm = normalizeKey(cleaned);
    if (dict[cleanNorm] !== undefined) return dict[cleanNorm];
    const cleanAlias = KEY_ALIASES[cleanNorm];
    if (cleanAlias && dict[cleanAlias] !== undefined) return dict[cleanAlias];
  }

  // 5. Special phrase matches
  if (norm.includes("manage_everything")) return dict["manage_everything"];
  if (norm.includes("welcome_back")) return dict["welcome_back"];
  if (norm.includes("manage_all_branch")) return dict["manage_all_branch_operations"];
  if (norm.includes("manage_role_based")) return dict["manage_role_based_access"];

  return undefined;
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    const saved = localStorage.getItem("app_language") || Cookies.get("language");
    return saved ? saved.trim().toLowerCase() : "en";
  });

  const [availableLanguages, setAvailableLanguages] = useState(SUPPORTED_LANGUAGES);
  const [loading, setLoading] = useState(false);
  const [dictVersion, setDictVersion] = useState(0);
  const hasTranslatedDomRef = useRef(false);

  // Lazy-load non-English locale dictionary on demand
  useEffect(() => {
    if (!currentLanguage || currentLanguage === "en" || TRANSLATIONS[currentLanguage]) {
      return;
    }
    const loader = LOCALE_LOADERS[currentLanguage];
    if (!loader) return;
    let cancelled = false;
    loader()
      .then((mod) => {
        if (cancelled) return;
        TRANSLATIONS[currentLanguage] = mod.default || mod;
        setDictVersion((v) => v + 1);
      })
      .catch(() => {
        // Fallback silently to English dictionary
      });
    return () => {
      cancelled = true;
    };
  }, [currentLanguage]);

  // Apply RTL/LTR and html lang attribute whenever currentLanguage changes
  useEffect(() => {
    const meta = getLanguageMeta(currentLanguage);
    if (meta.isRtl) {
      document.documentElement.dir = "rtl";
      document.documentElement.lang = "ur";
      document.body.classList.add("rtl-mode");
    } else {
      document.documentElement.dir = "ltr";
      document.documentElement.lang = currentLanguage;
      document.body.classList.remove("rtl-mode");
    }
  }, [currentLanguage]);

  // Global DOM auto-translator: ensures all rendered labels, buttons, headers, tables,
  // badges, and placeholders across all components dynamically translate into the active language
  useEffect(() => {
    if (typeof window === "undefined" || !document.body) return;

    // Skip full DOM walk on initial English load when nothing was previously translated
    if (currentLanguage === "en" && !hasTranslatedDomRef.current) {
      return;
    }
    // Wait until non-English locale dictionary finishes lazy loading
    if (currentLanguage !== "en" && !TRANSLATIONS[currentLanguage]) {
      return;
    }

    let isTranslating = false;
    let animationFrameId = null;

    const applyTranslations = () => {
      if (isTranslating) return;
      isTranslating = true;

      const currentDict = TRANSLATIONS[currentLanguage] || TRANSLATIONS.en;
      const isEn = currentLanguage === "en";

      const walk = (node) => {
        if (!node) return;

        // Skip non-translatable containers
        const tag = node.nodeName ? node.nodeName.toLowerCase() : "";
        if (["script", "style", "code", "pre", "noscript", "textarea"].includes(tag)) {
          return;
        }

        // Element attributes (placeholder, title)
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.hasAttribute("placeholder")) {
            const currentAttr = node.getAttribute("placeholder");
            if (isEn) {
              if (
                node.__lastTranslatedPlaceholder !== undefined &&
                currentAttr === node.__lastTranslatedPlaceholder &&
                node.__origPlaceholder !== undefined &&
                currentAttr !== node.__origPlaceholder
              ) {
                node.setAttribute("placeholder", node.__origPlaceholder);
              }
              delete node.__lastTranslatedPlaceholder;
              delete node.__origPlaceholder;
            } else {
              const sourceAttr =
                node.__lastTranslatedPlaceholder !== undefined &&
                currentAttr === node.__lastTranslatedPlaceholder &&
                node.__origPlaceholder !== undefined
                  ? node.__origPlaceholder
                  : currentAttr;
              const trans = resolveDictValue(currentDict, (sourceAttr || "").trim());
              if (trans && trans !== sourceAttr) {
                node.__origPlaceholder = sourceAttr;
                node.__lastTranslatedPlaceholder = trans;
                if (currentAttr !== trans) {
                  node.setAttribute("placeholder", trans);
                }
              } else {
                delete node.__lastTranslatedPlaceholder;
                delete node.__origPlaceholder;
              }
            }
          }

          if (node.hasAttribute("title")) {
            const currentAttr = node.getAttribute("title");
            if (isEn) {
              if (
                node.__lastTranslatedTitle !== undefined &&
                currentAttr === node.__lastTranslatedTitle &&
                node.__origTitle !== undefined &&
                currentAttr !== node.__origTitle
              ) {
                node.setAttribute("title", node.__origTitle);
              }
              delete node.__lastTranslatedTitle;
              delete node.__origTitle;
            } else {
              const sourceAttr =
                node.__lastTranslatedTitle !== undefined &&
                currentAttr === node.__lastTranslatedTitle &&
                node.__origTitle !== undefined
                  ? node.__origTitle
                  : currentAttr;
              const trans = resolveDictValue(currentDict, (sourceAttr || "").trim());
              if (trans && trans !== sourceAttr) {
                node.__origTitle = sourceAttr;
                node.__lastTranslatedTitle = trans;
                if (currentAttr !== trans) {
                  node.setAttribute("title", trans);
                }
              } else {
                delete node.__lastTranslatedTitle;
                delete node.__origTitle;
              }
            }
          }
        }

        // Text Node
        if (node.nodeType === Node.TEXT_NODE) {
          const val = node.nodeValue;
          if (val) {
            const trimmed = val.trim();
            // Translate if non-empty, reasonable length, not pure numbers or currency
            if (trimmed.length > 0 && trimmed.length <= 500 && isNaN(trimmed) && !trimmed.startsWith("₹")) {
              if (isEn) {
                if (
                  node.__lastTranslatedText !== undefined &&
                  val === node.__lastTranslatedText &&
                  node.__origText !== undefined &&
                  val !== node.__origText
                ) {
                  node.nodeValue = node.__origText;
                }
                delete node.__lastTranslatedText;
                delete node.__origText;
              } else {
                const sourceText =
                  node.__lastTranslatedText !== undefined &&
                  val === node.__lastTranslatedText &&
                  node.__origText !== undefined
                    ? node.__origText
                    : val;
                const baseTrim = sourceText.trim();
                const trans = resolveDictValue(currentDict, baseTrim);
                if (trans && trans !== baseTrim) {
                  const hasTrailingColon = /:\s*$/.test(baseTrim);
                  const hasTrailingAsterisk = /\*\s*$/.test(baseTrim);
                  let finalTrans = trans;
                  if (hasTrailingColon && !finalTrans.endsWith(":")) finalTrans += ":";
                  if (hasTrailingAsterisk && !finalTrans.endsWith("*")) finalTrans += " *";

                  // Re-attach leading emoji/symbol if original had one and translation doesn't
                  const leadingEmojiMatch = baseTrim.match(/^([\u2000-\u3300\uD800-\uDFFF\u2700-\u27BF📍🌟✅⚠✦📦🔍📅📊📈✏👁🧹🚀]+\s*)/u);
                  if (leadingEmojiMatch && !finalTrans.startsWith(leadingEmojiMatch[1].trim())) {
                    finalTrans = leadingEmojiMatch[1] + finalTrans;
                  }

                  const startIdx = sourceText.indexOf(baseTrim);
                  const prefix = sourceText.slice(0, startIdx);
                  const suffix = sourceText.slice(startIdx + baseTrim.length);
                  const newVal = prefix + finalTrans + suffix;
                  if (newVal !== sourceText) {
                    node.__origText = sourceText;
                    node.__lastTranslatedText = newVal;
                    if (val !== newVal) {
                      node.nodeValue = newVal;
                    }
                  } else {
                    delete node.__lastTranslatedText;
                    delete node.__origText;
                  }
                } else {
                  delete node.__lastTranslatedText;
                  delete node.__origText;
                }
              }
            }
          }
        }

        // Traverse child nodes
        let child = node.firstChild;
        while (child) {
          walk(child);
          child = child.nextSibling;
        }
      };

      try {
        walk(document.body);
        hasTranslatedDomRef.current = !isEn;
      } catch (e) {
        // Safe catch
      } finally {
        isTranslating = false;
      }
    };

    const scheduleTranslate = () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(applyTranslations);
    };

    scheduleTranslate();

    if (currentLanguage === "en") {
      return () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    }

    const observer = new MutationObserver(() => {
      if (!isTranslating) {
        scheduleTranslate();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      observer.disconnect();
    };
  }, [currentLanguage, dictVersion]);

  // Fetch active languages from backend if available
  const fetchAvailableLanguages = useCallback(async () => {
    try {
      const res = await axios.get(`${BASE_URL}/user/languages`);
      if (res?.data?.data && Array.isArray(res.data.data)) {
        const backendList = res.data.data.map((l) => ({
          code: l.languageCode,
          name: l.languageName,
          nativeName: l.nativeName,
          isRtl: l.rtl,
          active: l.active,
        }));
        if (backendList.length > 0) {
          setAvailableLanguages(backendList);
        }
      }
    } catch (e) {
      // Fallback to static SUPPORTED_LANGUAGES
      setAvailableLanguages(SUPPORTED_LANGUAGES);
    }
  }, []);

  // Sync resolved user/branch language from backend on page reload/navigation
  const fetchCurrentLanguage = useCallback(async () => {
    try {
      const token = Cookies.get("token");
      if (!token) return;
      const res = await axios.get(`${BASE_URL}/user/language/current`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resolved = res?.data?.data?.defaultLanguage || res?.data?.data?.language;
      if (resolved) {
        const clean = resolved.trim().toLowerCase();
        setCurrentLanguage(clean);
        localStorage.setItem("app_language", clean);
        Cookies.set("language", clean, { expires: 30 });
      }
    } catch (e) {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    fetchAvailableLanguages();
    fetchCurrentLanguage();
  }, [fetchAvailableLanguages, fetchCurrentLanguage]);

  // Translation function t(key, fallback)
  const t = useCallback(
    (key, fallback) => {
      if (!key) return "";
      const currentDict = TRANSLATIONS[currentLanguage] || TRANSLATIONS.en;
      const translated = resolveDictValue(currentDict, key);
      if (translated !== undefined) {
        return translated;
      }
      // Fallback to English
      const enTranslated = resolveDictValue(TRANSLATIONS.en, key);
      if (enTranslated !== undefined) {
        return enTranslated;
      }
      return fallback !== undefined ? fallback : key;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentLanguage, dictVersion]
  );

  // Switch language locally
  const changeLanguage = useCallback((code) => {
    if (!code) return;
    const cleanCode = code.trim().toLowerCase();
    setCurrentLanguage(cleanCode);
    localStorage.setItem("app_language", cleanCode);
    Cookies.set("language", cleanCode, { expires: 30 });
  }, []);

  // Update Owner Personal Language on backend
  const updatePersonalLanguage = useCallback(
    async (code) => {
      setLoading(true);
      try {
        const token = Cookies.get("token");
        const res = await axios.put(
          `${BASE_URL}/user/language`,
          { language: code },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );
        const resolvedLang = res?.data?.data?.language || code;
        changeLanguage(resolvedLang);
        return { success: true, data: res?.data?.data };
      } catch (err) {
        const msg = err.response?.data?.message || err.message || "Failed to update language";
        return { success: false, message: msg };
      } finally {
        setLoading(false);
      }
    },
    [changeLanguage]
  );

  // Reset Owner Personal Language to Account Default
  const resetPersonalLanguage = useCallback(async () => {
    setLoading(true);
    try {
      const token = Cookies.get("token");
      const res = await axios.post(
        `${BASE_URL}/user/language/reset`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const defaultLang = res?.data?.data?.language || "en";
      changeLanguage(defaultLang);
      return { success: true, data: res?.data?.data };
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to reset language";
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  }, [changeLanguage]);

  // Synchronize language when logging in
  const syncLoginLanguage = useCallback(
    (langCode) => {
      if (langCode) {
        changeLanguage(langCode);
      }
    },
    [changeLanguage]
  );

  // Clear language state when logging out
  const clearLanguageOnLogout = useCallback(() => {
    localStorage.removeItem("app_language");
    Cookies.remove("language");
    changeLanguage("en");
  }, [changeLanguage]);

  const value = useMemo(
    () => ({
      currentLanguage,
      currentMeta: getLanguageMeta(currentLanguage),
      availableLanguages,
      t,
      changeLanguage,
      updatePersonalLanguage,
      resetPersonalLanguage,
      syncLoginLanguage,
      clearLanguageOnLogout,
      fetchAvailableLanguages,
      loading,
      isRtl: getLanguageMeta(currentLanguage).isRtl,
    }),
    [
      currentLanguage,
      availableLanguages,
      t,
      changeLanguage,
      updatePersonalLanguage,
      resetPersonalLanguage,
      syncLoginLanguage,
      clearLanguageOnLogout,
      fetchAvailableLanguages,
      loading,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    // Graceful fallback outside provider
    return {
      currentLanguage: "en",
      currentMeta: SUPPORTED_LANGUAGES[0],
      availableLanguages: SUPPORTED_LANGUAGES,
      t: (key, fallback) => (TRANSLATIONS.en[key] !== undefined ? TRANSLATIONS.en[key] : fallback || key),
      changeLanguage: () => {},
      updatePersonalLanguage: async () => ({ success: false }),
      resetPersonalLanguage: async () => ({ success: false }),
      syncLoginLanguage: () => {},
      clearLanguageOnLogout: () => {},
      isRtl: false,
      loading: false,
    };
  }
  return context;
};

export default LanguageContext;
