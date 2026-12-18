import deviceModels from "./deviceModels.json";

const GENERIC_BRANDS = new Set([
  "original / service pack",
  "original / oem",
  "original / pulled",
  "oem",
  "compatible / aftermarket",
  "compatible / generic",
  "universal",
  "universal / generic",
  "universal board",
  "universal led strip",
  "generic",
  "generic / oem",
  "generic / diy",
  "generic / assorted",
  "local / generic",
  "local / oem",
  "other",
  "unbranded",
  "na"
]);

function findBrandKey(typeObj, candidateLower) {
  if (!typeObj || !candidateLower) return null;
  for (const key of Object.keys(typeObj)) {
    if (key !== "_common" && key.toLowerCase() === candidateLower) {
      return key;
    }
  }
  return null;
}

function addUnique(list, seen, items, brand) {
  if (!Array.isArray(items)) return;
  for (const raw of items) {
    const val = String(raw || "").trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(brand !== undefined ? { value: val, label: val, brand } : { value: val, label: val });
    }
  }
}

function resolveTypeList(itemType) {
  const inheritMap = deviceModels?.inheritFrom || {};
  const inherited = Array.isArray(inheritMap[itemType]) ? inheritMap[itemType] : [];
  return [itemType, ...inherited.filter((t) => t !== itemType)];
}

export function getModelOptions(itemType, brand) {
  if (!itemType) return [];

  const modelsByType = deviceModels?.models || {};
  const aliases = deviceModels?.brandAliases || {};
  const typeList = resolveTypeList(itemType);

  const rawBrand = String(brand || "").trim();
  const lowerBrand = rawBrand.toLowerCase();
  const aliasResolved = aliases[lowerBrand] || rawBrand;
  const aliasLower = aliasResolved.toLowerCase();
  const isGenericBrand = !rawBrand || GENERIC_BRANDS.has(lowerBrand);

  const result = [];
  const seen = new Set();

  if (!isGenericBrand) {
    for (const t of typeList) {
      const typeObj = modelsByType[t];
      if (!typeObj) continue;

      const directKey = findBrandKey(typeObj, lowerBrand);
      if (directKey) {
        addUnique(result, seen, typeObj[directKey]);
      }

      if (aliasLower !== lowerBrand) {
        const aliasKey = findBrandKey(typeObj, aliasLower);
        if (aliasKey && aliasKey !== directKey) {
          addUnique(result, seen, typeObj[aliasKey]);
        }
      }
    }

    if (result.length > 0) {
      addUnique(result, seen, modelsByType[itemType]?._common);
      return result;
    }
  }

  for (const t of typeList) {
    addUnique(result, seen, modelsByType[t]?._common);
  }
  for (const t of typeList) {
    const typeObj = modelsByType[t];
    if (!typeObj) continue;
    for (const [k, vals] of Object.entries(typeObj)) {
      if (k === "_common") continue;
      addUnique(result, seen, vals);
    }
  }

  return result;
}

export function getModelOptionsWithBrand(itemType) {
  if (!itemType) return [];

  const modelsByType = deviceModels?.models || {};
  const typeList = resolveTypeList(itemType);
  const result = [];
  const seen = new Set();

  for (const t of typeList) {
    addUnique(result, seen, modelsByType[t]?._common, "");
  }
  for (const t of typeList) {
    const typeObj = modelsByType[t];
    if (!typeObj) continue;
    for (const [brandKey, vals] of Object.entries(typeObj)) {
      if (brandKey === "_common") continue;
      addUnique(result, seen, vals, brandKey);
    }
  }

  return result;
}
