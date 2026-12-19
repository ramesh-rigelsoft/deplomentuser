package com.rigel.user.security;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.rigel.user.exception.TaskTitleException;

@Service
public class CaptchaService {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;
    private static final long TTL_MILLIS = 5 * 60 * 1000L;
    private static final int MAX_ENTRIES = 10_000;
    private static final String[] CHAR_COLORS = {
        "#1e293b", "#1d4ed8", "#0f766e", "#7c2d12", "#6d28d9", "#0369a1"
    };
    private static final String[] LINE_COLORS = {
        "#94a3b8", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa"
    };

    private final SecureRandom secureRandom = new SecureRandom();
    private final ConcurrentHashMap<String, CaptchaEntry> store = new ConcurrentHashMap<>();

    private static final class CaptchaEntry {
        final String code;
        final long expiresAt;

        CaptchaEntry(String code, long expiresAt) {
            this.code = code;
            this.expiresAt = expiresAt;
        }
    }

    public Map<String, Object> generateCaptcha() {
        long now = System.currentTimeMillis();
        cleanupExpired(now);

        String code = randomCode();
        String captchaId = UUID.randomUUID().toString();
        store.put(captchaId, new CaptchaEntry(code, now + TTL_MILLIS));

        String svg = renderSvg(code);
        String base64Svg = Base64.getEncoder().encodeToString(svg.getBytes(StandardCharsets.UTF_8));

        Map<String, Object> data = new HashMap<>();
        data.put("captchaId", captchaId);
        data.put("captchaImage", "data:image/svg+xml;base64," + base64Svg);
        data.put("expiresInSeconds", (int) (TTL_MILLIS / 1000L));
        return data;
    }

    public Map<String, Object> generateCheckboxChallenge() {
        long now = System.currentTimeMillis();
        cleanupExpired(now);

        String captchaId = UUID.randomUUID().toString();
        String verificationToken = UUID.randomUUID().toString().replace("-", "");
        store.put(captchaId, new CaptchaEntry(verificationToken, now + TTL_MILLIS));

        Map<String, Object> data = new HashMap<>();
        data.put("captchaId", captchaId);
        data.put("verificationToken", verificationToken);
        data.put("expiresInSeconds", (int) (TTL_MILLIS / 1000L));
        return data;
    }

    public void verifyCaptcha(String captchaId, String captchaText) {
        if (captchaId == null || captchaId.trim().isEmpty()
                || captchaText == null || captchaText.trim().isEmpty()) {
            throw new TaskTitleException("Please enter captcha.");
        }

        CaptchaEntry entry = store.remove(captchaId.trim());
        long now = System.currentTimeMillis();
        if (entry == null || now > entry.expiresAt) {
            throw new TaskTitleException("Captcha expired or invalid. Please refresh and try again.");
        }

        if (!entry.code.equalsIgnoreCase(captchaText.trim())) {
            throw new TaskTitleException("Invalid captcha. Please try again.");
        }
    }

    String getCodeForTest(String captchaId) {
        CaptchaEntry entry = store.get(captchaId);
        return entry != null ? entry.code : null;
    }

    private String randomCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(ALPHABET.charAt(secureRandom.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    private void cleanupExpired(long now) {
        if (store.size() > MAX_ENTRIES / 2) {
            store.entrySet().removeIf(e -> now > e.getValue().expiresAt);
        }
        if (store.size() >= MAX_ENTRIES) {
            store.clear();
        }
    }

    private String renderSvg(String code) {
        int width = 160;
        int height = 48;
        StringBuilder svg = new StringBuilder();
        svg.append("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"").append(width)
           .append("\" height=\"").append(height).append("\" viewBox=\"0 0 ")
           .append(width).append(" ").append(height).append("\">")
           .append("<defs><linearGradient id=\"bg\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\">")
           .append("<stop offset=\"0%\" stop-color=\"#f1f5f9\"/>")
           .append("<stop offset=\"100%\" stop-color=\"#e2e8f0\"/>")
           .append("</linearGradient></defs>")
           .append("<rect width=\"").append(width).append("\" height=\"").append(height)
           .append("\" rx=\"6\" fill=\"url(#bg)\"/>");

        for (int i = 0; i < 6; i++) {
            int x1 = secureRandom.nextInt(width / 2);
            int y1 = secureRandom.nextInt(height);
            int x2 = (width / 2) + secureRandom.nextInt(width / 2);
            int y2 = secureRandom.nextInt(height);
            String color = LINE_COLORS[secureRandom.nextInt(LINE_COLORS.length)];
            svg.append("<line x1=\"").append(x1).append("\" y1=\"").append(y1)
               .append("\" x2=\"").append(x2).append("\" y2=\"").append(y2)
               .append("\" stroke=\"").append(color).append("\" stroke-width=\"1.4\" opacity=\"0.75\"/>");
        }

        for (int i = 0; i < 18; i++) {
            int cx = 6 + secureRandom.nextInt(width - 12);
            int cy = 6 + secureRandom.nextInt(height - 12);
            String color = LINE_COLORS[secureRandom.nextInt(LINE_COLORS.length)];
            svg.append("<circle cx=\"").append(cx).append("\" cy=\"").append(cy)
               .append("\" r=\"1.3\" fill=\"").append(color).append("\" opacity=\"0.7\"/>");
        }

        for (int i = 0; i < code.length(); i++) {
            char ch = code.charAt(i);
            int x = 16 + i * 22 + secureRandom.nextInt(5);
            int y = 30 + secureRandom.nextInt(7) - 3;
            int angle = secureRandom.nextInt(37) - 18;
            String color = CHAR_COLORS[secureRandom.nextInt(CHAR_COLORS.length)];
            svg.append("<text x=\"").append(x).append("\" y=\"").append(y)
               .append("\" font-family=\"monospace, sans-serif\" font-size=\"24\" font-weight=\"700\" fill=\"")
               .append(color).append("\" transform=\"rotate(").append(angle).append(" ")
               .append(x).append(" ").append(y).append(")\" style=\"user-select:none\">")
               .append(ch).append("</text>");
        }

        svg.append("</svg>");
        return svg.toString();
    }
}
