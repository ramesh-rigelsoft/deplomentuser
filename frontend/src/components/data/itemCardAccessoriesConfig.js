import devices from "./device.json";

export const ACCESSORY_FIELDS = ["charger", "cable", "box", "bill", "warrantyCard"];

export const ACCESSORY_FIELD_META = {
  charger: { key: "charger", label: "Charger" },
  cable: { key: "cable", label: "Cable" },
  box: { key: "box", label: "Box" },
  bill: { key: "bill", label: "Bill" },
  warrantyCard: { key: "warrantyCard", label: "Warranty Card" }
};

const FULL_FIELDS = ["charger", "cable", "box", "bill", "warrantyCard"];
const NO_CHARGER_FIELDS = ["cable", "box", "bill", "warrantyCard"];
const BOX_BILL_WARRANTY_FIELDS = ["box", "bill", "warrantyCard"];

const toNormalizedSet = (list) => new Set(list.map((item) => item.trim().toLowerCase()));

const UNSUPPORTED_CATEGORIES = toNormalizedSet([
  "Cables & Connectivity",
  "Protection Accessories",
  "Mobile Spare Parts",
  "Laptop & Computer Spare Parts",
  "Electronic Spare Parts",
  "Shop Service",
  "Other"
]);

const GROUP_A_TYPES = toNormalizedSet([
  "Smartphone",
  "Feature-Phone",
  "Tablet",
  "iPad",
  "Smart Watch",
  "Fitness Band",
  "Smart Glasses",
  "Wireless Earbuds",
  "Bluetooth Headphone",
  "Neckband",
  "Bluetooth Speaker",
  "Sound Bar",
  "Microphone",
  "Laptop",
  "Desktop Computer",
  "CPU",
  "Printer",
  "Scanner",
  "Set Top Box",
  "Projector",
  "DSLR Camera",
  "Action Camera",
  "Biometric Machine",
  "Gaming Console",
  "Game Controller",
  "VR Headset"
]);

const GROUP_B_TYPES = toNormalizedSet([
  "Headphone",
  "Mobile Charger",
  "Fast Charger",
  "Wireless Charger",
  "Power Bank",
  "UPS",
  "Inverter",
  "Adapter",
  "External Hard Disk",
  "NAS Storage",
  "Monitor",
  "Keyboard",
  "Mouse",
  "Webcam",
  "Graphics Card",
  "LED TV",
  "Smart TV",
  "WiFi Router",
  "Modem",
  "Network Switch",
  "CCTV Camera",
  "DVR / NVR"
]);

const GROUP_C_TYPES = toNormalizedSet([
  "Wired Earphone",
  "Extension Board",
  "Spike Guard",
  "Battery",
  "Memory Card",
  "Pendrive",
  "SSD",
  "RAM",
  "Hard Disk (HDD)",
  "Card Reader",
  "Remote Control",
  "Water Purifier (RO)",
  "WiFi Dongle",
  "Range Extender",
  "Washing Machine",
  "Refrigerator",
  "Microwave Oven",
  "Electric Kettle",
  "Induction Cooktop",
  "Electric Iron",
  "Fan",
  "Air Cooler",
  "Room Heater",
  "Geyser / Water Heater",
  "Voltage Stabilizer",
  "Smart Bulb",
  "Smart Plug",
  "Smart Lock"
]);

const ITEM_TYPE_CATEGORY_MAP = (() => {
  const map = new Map();
  (devices?.categories || []).forEach((catEntry) => {
    const catName = (catEntry?.category || "").trim().toLowerCase();
    (catEntry?.items || []).forEach((item) => {
      const itemName = (item?.name || "").trim().toLowerCase();
      if (itemName && !map.has(itemName)) {
        map.set(itemName, catName);
      }
    });
  });
  return map;
})();

export const parseNonNegativeInt = (val) => {
  if (val === null || val === undefined || val === "") {
    return 0;
  }
  const num = Number.parseInt(val, 10);
  if (!Number.isFinite(num) || num < 0) {
    return 0;
  }
  return num;
};

export const getAccessoryConfig = (itemType, category) => {
  const normalizedType = String(itemType || "").trim().toLowerCase();
  const normalizedCategory = String(category || "").trim().toLowerCase()
    || ITEM_TYPE_CATEGORY_MAP.get(normalizedType)
    || "";

  if (normalizedCategory && UNSUPPORTED_CATEGORIES.has(normalizedCategory)) {
    return { supported: false, fields: [] };
  }

  if (!normalizedType) {
    return { supported: false, fields: [] };
  }

  if (GROUP_A_TYPES.has(normalizedType)) {
    return { supported: true, fields: [...FULL_FIELDS] };
  }
  if (GROUP_B_TYPES.has(normalizedType)) {
    return { supported: true, fields: [...NO_CHARGER_FIELDS] };
  }
  if (GROUP_C_TYPES.has(normalizedType)) {
    return { supported: true, fields: [...BOX_BILL_WARRANTY_FIELDS] };
  }

  return { supported: true, fields: [...BOX_BILL_WARRANTY_FIELDS] };
};

export const formatAccessoriesList = (card) => {
  if (!card || !card.accessories) {
    return [];
  }
  const config = getAccessoryConfig(card.itemType || card.categoryType, card.category);
  const orderedKeys = [...config.fields];

  ACCESSORY_FIELDS.forEach((field) => {
    if (!orderedKeys.includes(field) && parseNonNegativeInt(card[field]) > 0) {
      orderedKeys.push(field);
    }
  });

  return orderedKeys
    .map((key) => ({
      key,
      label: ACCESSORY_FIELD_META[key]?.label || key,
      count: parseNonNegativeInt(card[key])
    }))
    .filter((entry) => entry.count > 0);
};
