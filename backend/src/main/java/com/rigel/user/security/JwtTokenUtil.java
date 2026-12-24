package com.rigel.user.security;

import java.io.Serializable;
import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.security.KeyPair;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.util.Arrays;
import java.util.Base64;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;

import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;

import io.jsonwebtoken.Claims;
import java.time.Clock;//io.jsonwebtoken.Clock;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.SignatureException;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import com.rigel.user.util.AppUtill;

@Component
public class JwtTokenUtil implements Serializable {

	static final String CLAIM_KEY_USERNAME = "sub";
	static final String CLAIM_KEY_CREATED = "iat";

	static final String OS_INFO = "clientOsInfo";
	static final String BROWSER_INFO = "clientBrowserInfo";

	public static final String CLAIM_OWNER_ID = "ownerId";
	public static final String CLAIM_USER_ID = "userId";
	public static final String CLAIM_BRANCH_CODE = "branchCode";
	public static final String CLAIM_APP_ID = "appId";
	public static final String CLAIM_APP_VERSION = "appVersion";
	public static final String CLAIM_DEVICE_ID = "deviceId";
	public static final String CLAIM_OS_NAME = "osName";
	public static final String CLAIM_CLIENT_IP = "clientIp";

	private static final long serialVersionUID = -3301605591108950415L;

	private Clock clock = Clock.systemUTC();// DefaultClock.INSTANCE;

	private final Key key;
	private final long expiration;

	public JwtTokenUtil(@Value("${security.jwt.secret}") String secretHex,
			@Value("${security.jwt.expiration}") long expirationSeconds) {

		// 1) Normalize & validate hex secret
		if (secretHex == null) {
			throw new IllegalStateException("security.jwt.secret is null");
		}
		secretHex = secretHex.trim();
		if ((secretHex.length() % 2) != 0) {
			throw new IllegalArgumentException("security.jwt.secret must have even hex length");
		}
		if (!secretHex.matches("(?i)^[0-9a-f]+$")) {
			throw new IllegalArgumentException("security.jwt.secret must be hex (0-9 a-f)");
		}
		byte[] keyBytes = hexStringToByteArray(secretHex);
		if (keyBytes.length < 32) { // 256-bit minimum for HS256
			throw new IllegalArgumentException("security.jwt.secret must be at least 64 hex chars (32 bytes)");
		}

		this.key = Keys.hmacShaKeyFor(keyBytes);
		this.expiration = expirationSeconds;

		// 2) Log a stable fingerprint (compare across all instances)
		String fingerprint = Base64.getEncoder().encodeToString(Arrays.copyOfRange(key.getEncoded(), 0, 8));
		System.out.println("[JWT] Key fingerprint (first 8 bytes, Base64): " + fingerprint);
	}

	public Key getKey() {
		return key;
	}

	public long getExpiration() {
		return expiration;
	}

//	@Value("${security.jwt.secret}")
//	private String secret;
//	
//	private Key key;
//
//
//	@Value("${security.jwt.expiration}")
//	private Long expiration;
//	
//	@PostConstruct
//    public void init() {
//		if (secret.length() < 32) {
//            throw new IllegalArgumentException("JWT Secret must be at least 32 characters long!");
//        }
////        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
//        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
//
//    }

//    KeyPair keyPair = Keys.keyPairFor(SignatureAlgorithm.HS256); // ECDSA keys
//    PrivateKey privateKey = keyPair.getPrivate();
//    PublicKey publicKey = keyPair.getPublic();

//	@Autowired
//	private CryptoAES128 cryptoAES128;

	@Autowired(required = false)
	private CredentialCryptoUtil credentialCryptoUtil;

	private CredentialCryptoUtil resolveCredentialCrypto() {
		return credentialCryptoUtil != null ? credentialCryptoUtil : CredentialCryptoUtil.defaultInstance();
	}

	public String getUsernameFromToken(String token) {
		return getClaimFromToken(token, Claims::getSubject);
	}

	public String getEmailFromToken(String token) {
		System.out.println(token);
		token = token.replaceAll("\\s+", "");
		// token=cryptoAES128.decrypt(token);
		return getClaimFromToken(token, Claims::getSubject);
	}

	public String getIdFromToken(String token) {
		// token=cryptoAES128.decrypt(token);
		token = token.replaceAll("\\s+", "");
		return getClaimFromToken(token, Claims::getId);
	}

	public String getOSInfoFromToken(String token, int type) {
		return getOSAndBrowserInfoFromToken(token, type);
	}

	public String getUserIdFromToken(String token) {
		Claims claims = getAllClaimsFromToken(token);
		Object userIdClaim = claims.get(CLAIM_USER_ID);
		if (userIdClaim != null) {
			String cleaned = sanitizeHeaderValue(String.valueOf(userIdClaim));
			if (cleaned != null) {
				return cleaned;
			}
		}
		return claims.getId();
	}

	public Date getIssuedAtDateFromToken(String token) {
		return getClaimFromToken(token, Claims::getIssuedAt);
	}

	public Date getExpirationDateFromToken(String token) {
		return getClaimFromToken(token, Claims::getExpiration);
	}

	public <T> T getClaimFromToken(String token, Function<Claims, T> claimsResolver) {
		final Claims claims = getAllClaimsFromToken(token);
		return claimsResolver.apply(claims);
	}

	private Claims getAllClaimsFromToken(String token) {
		return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token).getBody();
	}

	public Boolean isTokenExpired(String token) {
		try {
			final Date expiration = getExpirationDateFromToken(token);
			return expiration.before(Date.from(clock.instant()));
		} catch (Exception e) {
			return true;
		}
	}

	private Boolean isCreatedBeforeLastPasswordReset(Date created, Date lastPasswordReset) {
		return false;
		// System.out.println(">>>>>>>>>>>>>>>>>>"+created.toLocaleString()+"
		// "+lastPasswordReset);
		// return (lastPasswordReset != null && created.before(lastPasswordReset));
	}

	private Boolean ignoreTokenExpiration(String token) {
		return false;
	}

	public String generateToken(JwtUser userDetails, HttpServletRequest request) {
		return generateToken(userDetails, request, true);
	}

	public String generateToken(JwtUser userDetails, HttpServletRequest request, boolean includeBranchAndAppInfo) {
		Map<String, Object> claims = new HashMap<>();
		long baseOwnerId = (userDetails != null && userDetails.getOwnerId() != null)
				? userDetails.getOwnerId().getOwnerId()
				: 0L;

		if (isSuperAdmin(userDetails)) {
			long baseUserId = (userDetails != null && userDetails.getOwnerId() != null)
					? userDetails.getOwnerId().getUserId()
					: 0L;
			if (baseUserId > 0) {
				claims.put(CLAIM_USER_ID, baseUserId);
			}
			return doGenerateToken(claims, userDetails, baseOwnerId);
		}

		UserPayload payload = buildUserPayload(userDetails, request, includeBranchAndAppInfo);
		if (payload.getOwnerId() > 0) {
			claims.put(CLAIM_OWNER_ID, payload.getOwnerId());
		}
		if (payload.getUserId() > 0) {
			claims.put(CLAIM_USER_ID, payload.getUserId());
		}
		if (includeBranchAndAppInfo) {
			if (isPresent(payload.getBranchCode())) {
				claims.put(CLAIM_BRANCH_CODE, payload.getBranchCode());
			}
			if (isPresent(payload.getAppId())) {
				claims.put(CLAIM_APP_ID, payload.getAppId());
			}
			if (isPresent(payload.getAppVersion())) {
				claims.put(CLAIM_APP_VERSION, payload.getAppVersion());
			}
			if (isPresent(payload.getDeviceId())) {
				claims.put(CLAIM_DEVICE_ID, payload.getDeviceId());
			}
		}
		if (isPresent(payload.getOsName())) {
			claims.put(CLAIM_OS_NAME, payload.getOsName());
		}
		if (isPresent(payload.getClientIp())) {
			claims.put(CLAIM_CLIENT_IP, payload.getClientIp());
		}

		return doGenerateToken(claims, userDetails, payload.getOwnerId());
	}

	public UserPayload getUserPayloadFromToken(String token) {
		Claims claims = parseClaims(token);
		long ownerId = 0L;
		Object ownerClaim = claims.get(CLAIM_OWNER_ID);
		if (ownerClaim instanceof Number) {
			ownerId = ((Number) ownerClaim).longValue();
		} else if (ownerClaim != null) {
			ownerId = parsePositiveLong(String.valueOf(ownerClaim), 0L);
		}
		if (ownerId <= 0 && isPresent(claims.getId())) {
			ownerId = parsePositiveLong(claims.getId(), 0L);
		}

		long userId = 0L;
		Object userIdClaim = claims.get(CLAIM_USER_ID);
		if (userIdClaim instanceof Number) {
			userId = ((Number) userIdClaim).longValue();
		} else if (userIdClaim != null) {
			userId = parsePositiveLong(String.valueOf(userIdClaim), 0L);
		}

		return UserPayload.builder()
				.ownerId(ownerId)
				.userId(userId)
				.branchCode(claimAsString(claims, CLAIM_BRANCH_CODE))
				.appId(claimAsString(claims, CLAIM_APP_ID))
				.appVersion(claimAsString(claims, CLAIM_APP_VERSION))
				.deviceId(claimAsString(claims, CLAIM_DEVICE_ID))
				.osName(claimAsString(claims, CLAIM_OS_NAME))
				.clientIp(claimAsString(claims, CLAIM_CLIENT_IP))
				.build();
	}

	private boolean isSuperAdmin(JwtUser userDetails) {
		if (userDetails == null || userDetails.getAuthorities() == null) {
			return false;
		}
		for (GrantedAuthority authority : userDetails.getAuthorities()) {
			if (authority == null || authority.getAuthority() == null) {
				continue;
			}
			String auth = authority.getAuthority().trim().toUpperCase();
			if ("ROLE_SUPERADMIN".equals(auth) || "SUPERADMIN".equals(auth)
					|| "ROLE_SUPER_ADMIN".equals(auth) || "SUPER_ADMIN".equals(auth)) {
				return true;
			}
		}
		return false;
	}

	private UserPayload buildUserPayload(JwtUser userDetails, HttpServletRequest request, boolean includeBranchAndAppInfo) {
		UserPayload base = (userDetails != null) ? userDetails.getOwnerId() : null;
		long baseOwnerId = (base != null) ? base.getOwnerId() : 0L;
		long baseUserId = (base != null) ? userDetails.getUserPayload().getUserId() : 0L;
		long headerOwnerId = parsePositiveLong(extractHeader(request, "ownerId", "X-Owner-Id"), 0L);
		long effectiveOwnerId = headerOwnerId > 0 ? headerOwnerId : baseOwnerId;
		long effectiveUserId = (base != null && baseUserId > 0) ? baseUserId : 0L;

		String branchCode = includeBranchAndAppInfo
				? firstNonBlank(extractHeader(request, "branchCode", "X-Branch-Code"),
						base != null ? base.getBranchCode() : null)
				: null;

		String appId = includeBranchAndAppInfo
				? firstNonBlank(extractHeader(request, "X-App-Id", "appId", "X-AppId", "app-id", "app_id"),
						base != null ? base.getAppId() : null)
				: null;

		String appVersion = includeBranchAndAppInfo
				? firstNonBlank(extractHeader(request, "X-App-Version", "appVersion", "app-version", "app_version"),
						base != null ? base.getAppVersion() : null)
				: null;

		String deviceId = includeBranchAndAppInfo
				? firstNonBlank(extractHeader(request, "X-Device-Id", "deviceId", "device-id", "device_id"),
						base != null ? base.getDeviceId() : null)
				: null;

		String requestIp = null;
		if (request != null) {
			try {
				requestIp = sanitizeHeaderValue(AppUtill.getRequestIP(request));
			} catch (Exception ignored) {
				requestIp = sanitizeHeaderValue(request.getRemoteAddr());
			}
		}

		return UserPayload.builder()
				.ownerId(effectiveOwnerId)
				.userId(effectiveUserId)
				.branchCode(branchCode)
				.appId(appId)
				.appVersion(appVersion)
				.deviceId(deviceId)
				.osName(firstNonBlank(extractHeader(request, "X-OS-Name", "osName"),
						base != null ? base.getOsName() : null))
				.clientIp(firstNonBlank(extractHeader(request, "clientIP", "X-Client-IP"),
						requestIp,
						base != null ? base.getClientIp() : null))
				.build();
	}

	private String extractHeader(HttpServletRequest request, String... names) {
		if (request == null || names == null) {
			return null;
		}
		CredentialCryptoUtil crypto = resolveCredentialCrypto();
		for (String name : names) {
			if (name == null) {
				continue;
			}
			String rawVal = request.getHeader(name);
			String decryptedVal = rawVal != null ? crypto.decrypt(rawVal) : null;
			String val = sanitizeHeaderValue(decryptedVal);
			if (val != null) {
				return val;
			}
		}
		return null;
	}

	private String sanitizeHeaderValue(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		if (trimmed.isEmpty() || "null".equalsIgnoreCase(trimmed) || "undefined".equalsIgnoreCase(trimmed)) {
			return null;
		}
		return trimmed;
	}

	private String firstNonBlank(String... values) {
		if (values == null) {
			return null;
		}
		for (String v : values) {
			String cleaned = sanitizeHeaderValue(v);
			if (cleaned != null) {
				return cleaned;
			}
		}
		return null;
	}

	private boolean isPresent(String value) {
		return sanitizeHeaderValue(value) != null;
	}

	private long parsePositiveLong(String value, long fallback) {
		String cleaned = sanitizeHeaderValue(value);
		if (cleaned == null) {
			return fallback;
		}
		try {
			long parsed = Long.parseLong(cleaned);
			return parsed > 0 ? parsed : fallback;
		} catch (NumberFormatException ex) {
			return fallback;
		}
	}

	private String claimAsString(Claims claims, String key) {
		Object val = claims.get(key);
		return val != null ? sanitizeHeaderValue(String.valueOf(val)) : null;
	}

	public String pbGenerateToken(UserDetails userDetails, int experyDate) {
		Map<String, Object> claims = new HashMap<>();
		return pbDoGenerateToken(claims, userDetails.getUsername(), experyDate);
	}

	private String getOSAndBrowserInfoFromToken(String token, int type) {
		String os = String.valueOf(getAllClaimsFromToken(token).get(OS_INFO));
		String browser = String.valueOf(getAllClaimsFromToken(token).get(BROWSER_INFO));
		return type == 1 ? os : browser;
	}

	private String doGenerateToken(Map<String, Object> claims, JwtUser userDetails, long ownerId) {
		final Date createdDate = Date.from(clock.instant());

//		 return Jwts.builder()
//	                .setSubject(username)
//	                .setIssuedAt(new Date(System.currentTimeMillis()))
//	                .setExpiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
//	                .signWith(key, SignatureAlgorithm.HS256)
//	                .compact();
//	    }

		claims.put("sid", UUID.randomUUID().toString());
		final Date expirationDate = calculateExpirationDate(createdDate);
		return Jwts.builder().setClaims(claims).setId(String.valueOf(ownerId))
				.setSubject(userDetails.getUsername()).setIssuedAt(createdDate).setExpiration(expirationDate)
				.signWith(key, SignatureAlgorithm.HS256).compact();
	}

	private String pbDoGenerateToken(Map<String, Object> claims, String subject, int experyDate) {
		final Date createdDate = Date.from(clock.instant());
		final Date expirationDate = calculateExpirationDates(createdDate, experyDate);
		return Jwts.builder().setClaims(claims).setSubject(subject).setIssuedAt(createdDate)
				.setExpiration(expirationDate).signWith(key, SignatureAlgorithm.HS256).compact();
	}

	public Boolean canTokenBeRefreshed(String token, Date lastPasswordReset) {
		final Date created = getIssuedAtDateFromToken(token);
		return !isCreatedBeforeLastPasswordReset(created, lastPasswordReset)
				&& (!isTokenExpired(token) || ignoreTokenExpiration(token));
	}

	public String refreshToken(String token) {
		final Date createdDate = Date.from(clock.instant());
		final Date expirationDate = calculateExpirationDate(createdDate);

		final Claims claims = getAllClaimsFromToken(token);
		claims.put("sid", UUID.randomUUID().toString());
		claims.setIssuedAt(createdDate);
		claims.setExpiration(expirationDate);

		return Jwts.builder().setClaims(claims).signWith(key, SignatureAlgorithm.HS256).compact();
	}

	public Boolean validateToken(String token, UserDetails userDetails) {
		try {
			final String username = getUsernameFromToken(token);
			final Date created = getClaim(token, Claims::getIssuedAt);
			return username.equals(userDetails.getUsername()) && !isTokenExpired(token)
					&& !isCreatedBeforeLastPasswordReset(created, null);
		} catch (ExpiredJwtException e) {
			return false;
		} catch (SignatureException e) {
			return false;
		} catch (JwtException | IllegalArgumentException e) {
			return false;
		}

//		JwtUser user = (JwtUser) userDetails;
//		final String username = getUsernameFromToken(token);
//		final Date created = getIssuedAtDateFromToken(token);
//		// final Date expiration = getExpirationDateFromToken(token);
//		return (username.equals(user.getUsername()) && !isTokenExpired(token)
//				&& !isCreatedBeforeLastPasswordReset(created, user.getLastPasswordResetDate()));
	}

	private <T> T getClaim(String token, java.util.function.Function<Claims, T> resolver) {
		return resolver.apply(parseClaims(token));
	}

	private Claims parseClaims(String token) {
		token = token == null ? "" : token.replaceAll("\\s+", ""); // strip spaces only
		// Debug: check header alg without verifying signature
		// printHeader(token);
		return Jwts.parserBuilder().setSigningKey(key) // exact same Key instance
				.build().parseClaimsJws(token).getBody();
	}

	public int InValidOrValidateToken(String token, UserDetails userDetails) {
		JwtUser user = (JwtUser) userDetails;
		try {
			final String username = getUsernameFromToken(token);
			final Date created = getIssuedAtDateFromToken(token);
			// final Date expiration = getExpirationDateFromToken(token);
			return (username.equals(user.getUsername()) && !isTokenExpired(token)
					&& !isCreatedBeforeLastPasswordReset(created, user.getLastPasswordResetDate())) ? (1) : (0);
		} catch (ExpiredJwtException e) {
			return 2;

		} catch (SignatureException e) {
			e.printStackTrace();
			return 0;
		} catch (Exception e) {
			e.printStackTrace();
			return -1;
		}
	}

	private Date calculateExpirationDate(Date createdDate) {
		return new Date(createdDate.getTime() + expiration );
	}

	private Date calculateExpirationDates(Date createdDate, int expiration) {
		return new Date(createdDate.getTime() + expiration);
	}

	// utility
	public static byte[] hexStringToByteArray(String s) {
		int len = s.length();
		byte[] data = new byte[len / 2];
		for (int i = 0; i < len; i += 2) {
			data[i / 2] = (byte) ((Character.digit(s.charAt(i), 16) << 4) + Character.digit(s.charAt(i + 1), 16));
		}
		return data;
	}

}
