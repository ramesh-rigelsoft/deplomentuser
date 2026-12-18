import CryptoJS from "crypto-js";

export const LOGIN_CRYPTO_PREFIX = "enc:v1:";
const DEFAULT_SECRET_HEX =
  "7a9f3e21b8c456d0e1a2b3c4d5e6f7089a1b2c3d4e5f60718293a4b5c6d7e8f9";

const getSecretHex = () => {
  const envSecret =
    typeof process !== "undefined" &&
    process.env &&
    process.env.REACT_APP_LOGIN_CRYPTO_SECRET
      ? String(process.env.REACT_APP_LOGIN_CRYPTO_SECRET).trim()
      : "";
  return envSecret || DEFAULT_SECRET_HEX;
};

export const encryptLoginField = (plainText) => {
  if (plainText === null || plainText === undefined) {
    return plainText;
  }
  const str = String(plainText);
  if (!str || str.startsWith(LOGIN_CRYPTO_PREFIX)) {
    return str;
  }

  const key = CryptoJS.enc.Hex.parse(getSecretHex());
  const iv = CryptoJS.lib.WordArray.random(16);
  const encrypted = CryptoJS.AES.encrypt(str, key, {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });

  const combined = iv.clone().concat(encrypted.ciphertext);
  return `${LOGIN_CRYPTO_PREFIX}${CryptoJS.enc.Base64.stringify(combined)}`;
};
