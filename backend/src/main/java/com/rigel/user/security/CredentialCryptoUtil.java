package com.rigel.user.security;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.rigel.user.exception.TaskTitleException;

@Component
public class CredentialCryptoUtil {

    public static final String PREFIX = "enc:v1:";
    public static final String DEFAULT_SECRET_HEX =
            "7a9f3e21b8c456d0e1a2b3c4d5e6f7089a1b2c3d4e5f60718293a4b5c6d7e8f9";

    private static final String TRANSFORMATION = "AES/CBC/PKCS5Padding";
    private static final int IV_LENGTH = 16;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final CredentialCryptoUtil DEFAULT_INSTANCE = new CredentialCryptoUtil(DEFAULT_SECRET_HEX);

    private final SecretKeySpec keySpec;

    @Autowired
    public CredentialCryptoUtil(
            @Value("${security.login.crypto.secret:" + DEFAULT_SECRET_HEX + "}") String secretHex) {
        String normalized = secretHex == null ? "" : secretHex.trim();
        if (normalized.isEmpty()) {
            normalized = DEFAULT_SECRET_HEX;
        }
        if ((normalized.length() % 2) != 0) {
            throw new IllegalArgumentException("security.login.crypto.secret must have even hex length");
        }
        if (!normalized.matches("(?i)^[0-9a-f]+$")) {
            throw new IllegalArgumentException("security.login.crypto.secret must be hex (0-9 a-f)");
        }
        byte[] keyBytes = JwtTokenUtil.hexStringToByteArray(normalized);
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("security.login.crypto.secret must be at least 64 hex chars (32 bytes)");
        }
        this.keySpec = new SecretKeySpec(Arrays.copyOf(keyBytes, 32), "AES");
    }

    public static CredentialCryptoUtil defaultInstance() {
        return DEFAULT_INSTANCE;
    }

    public boolean isEncrypted(String value) {
        return value != null && value.startsWith(PREFIX);
    }

    public String encrypt(String plainText) {
        if (plainText == null) {
            return null;
        }
        try {
            byte[] ivBytes = new byte[IV_LENGTH];
            SECURE_RANDOM.nextBytes(ivBytes);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, keySpec, new IvParameterSpec(ivBytes));
            byte[] cipherBytes = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));

            byte[] combined = new byte[IV_LENGTH + cipherBytes.length];
            System.arraycopy(ivBytes, 0, combined, 0, IV_LENGTH);
            System.arraycopy(cipherBytes, 0, combined, IV_LENGTH, cipherBytes.length);
            return PREFIX + Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new TaskTitleException("Failed to encrypt credentials.");
        }
    }

    public String decrypt(String value) {
        if (value == null) {
            return null;
        }
        if (!isEncrypted(value)) {
            return value;
        }
        try {
            String base64 = value.substring(PREFIX.length()).trim();
            byte[] combined = Base64.getDecoder().decode(base64);
            if (combined.length < IV_LENGTH + 16) {
                throw new IllegalArgumentException("Invalid encrypted payload length");
            }
            byte[] ivBytes = Arrays.copyOfRange(combined, 0, IV_LENGTH);
            byte[] cipherBytes = Arrays.copyOfRange(combined, IV_LENGTH, combined.length);

            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.DECRYPT_MODE, keySpec, new IvParameterSpec(ivBytes));
            byte[] plainBytes = cipher.doFinal(cipherBytes);
            return new String(plainBytes, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new TaskTitleException("Invalid encrypted credentials.");
        }
    }
}
