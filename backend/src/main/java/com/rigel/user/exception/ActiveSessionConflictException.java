package com.rigel.user.exception;

import com.rigel.user.security.SingleSessionService.SessionInfo;

public class ActiveSessionConflictException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final SessionInfo sessionInfo;
    private final String maskedEmail;
    private final String sessionActionToken;

    public ActiveSessionConflictException(String message, SessionInfo sessionInfo, String maskedEmail) {
        this(message, sessionInfo, maskedEmail, null);
    }

    public ActiveSessionConflictException(
            String message,
            SessionInfo sessionInfo,
            String maskedEmail,
            String sessionActionToken) {
        super(message);
        this.sessionInfo = sessionInfo;
        this.maskedEmail = maskedEmail;
        this.sessionActionToken = sessionActionToken;
    }

    public SessionInfo getSessionInfo() {
        return sessionInfo;
    }

    public String getMaskedEmail() {
        return maskedEmail;
    }

    public String getSessionActionToken() {
        return sessionActionToken;
    }
}
