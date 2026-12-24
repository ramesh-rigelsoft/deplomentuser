package com.rigel.user.security;

import java.io.IOException;
import java.util.Set;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;

public class JwtTokenAuthenticationFilter extends OncePerRequestFilter {

	private static final Logger logger = LoggerFactory.getLogger(JwtTokenAuthenticationFilter.class);

	private static final Set<String> AUTH_PASSTHROUGH_PATHS = Set.of(
			"/api/user/login",
			"/api/user/adminlogin",
			"/api/user/employee-login",
			"/api/user/logout",
			"/api/superadmin/auth/login",
			"/api/superadmin/auth/logout"
	);

	private final JwtConfig jwtConfig;
	private final UserDetailService userDetailService;
	private final JwtTokenUtil jwtTokenUtil;
	private final TokenBlacklistService tokenBlacklistService;
	private final SingleSessionService singleSessionService;

	public JwtTokenAuthenticationFilter(JwtConfig jwtConfig, UserDetailService userDetailService, JwtTokenUtil jwtTokenUtil) {
		this(jwtConfig, userDetailService, jwtTokenUtil, null, null);
	}

	public JwtTokenAuthenticationFilter(
			JwtConfig jwtConfig,
			UserDetailService userDetailService,
			JwtTokenUtil jwtTokenUtil,
			TokenBlacklistService tokenBlacklistService) {
		this(jwtConfig, userDetailService, jwtTokenUtil, tokenBlacklistService, null);
	}

	public JwtTokenAuthenticationFilter(
			JwtConfig jwtConfig,
			UserDetailService userDetailService,
			JwtTokenUtil jwtTokenUtil,
			TokenBlacklistService tokenBlacklistService,
			SingleSessionService singleSessionService) {
		this.jwtConfig = jwtConfig;
		this.userDetailService = userDetailService;
		this.jwtTokenUtil = jwtTokenUtil;
		this.tokenBlacklistService = tokenBlacklistService;
		this.singleSessionService = singleSessionService;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {

		String header = request.getHeader(jwtConfig.getHeader());

		if (header == null ||
				!header.startsWith("Bearer ") ||
				header.substring(7).equals("undefined") ||
				header.substring(7).equals("null") ||
				header.substring(7).isBlank()) {
			chain.doFilter(request, response);
			return;
		}

		String token = header.substring(7).trim();

		if (tokenBlacklistService != null && tokenBlacklistService.isBlacklisted(token)) {
			SecurityContextHolder.clearContext();
			if (!isAuthPassthroughPath(request.getRequestURI())) {
				writeUnauthorized(response, null, "Session expired or logged out. Please login again.");
				return;
			}
			chain.doFilter(request, response);
			return;
		}

		try {
			Claims claims = Jwts.parserBuilder()
					.setSigningKey(jwtConfig.getKey())
					.build()
					.parseClaimsJws(token)
					.getBody();
			String username = claims.getSubject();
			JwtUser userDetails = (JwtUser) userDetailService.loadUserByUsername(username);

			if (userDetails != null) {
				if (!userDetails.isEnabled()) {
					SecurityContextHolder.clearContext();
					if (!isAuthPassthroughPath(request.getRequestURI())) {
						writeUnauthorized(response, null, "Account is inactive or disabled. Please contact administrator.");
						return;
					}
					chain.doFilter(request, response);
					return;
				}
				if (singleSessionService != null) {
					SingleSessionService.Scope scope = resolveSingleSessionScope(userDetails);
					if (scope != null && !singleSessionService.isActiveSessionValid(scope, userDetails.getUsername(), token)) {
						SecurityContextHolder.clearContext();
						if (!isAuthPassthroughPath(request.getRequestURI())) {
							writeUnauthorized(response, null, "Session expired or invalid. Please login again.");
							return;
						}
						chain.doFilter(request, response);
						return;
					}
				}
				UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
						userDetails.getUsername(), null, userDetails.getAuthorities());
				auth.setDetails(userDetails);
				SecurityContextHolder.getContext().setAuthentication(auth);
			} else {
				SecurityContextHolder.clearContext();
			}
		} catch (Exception e) {
			logger.debug("JWT authentication failed: {}", e.getMessage());
			SecurityContextHolder.clearContext();
		}

		chain.doFilter(request, response);
	}

	private SingleSessionService.Scope resolveSingleSessionScope(JwtUser userDetails) {
		if (userDetails == null || userDetails.getAuthorities() == null) {
			return null;
		}
		boolean isAdmin = false;
		for (var ga : userDetails.getAuthorities()) {
			if (ga == null || ga.getAuthority() == null) {
				continue;
			}
			String role = ga.getAuthority().trim().toUpperCase();
			if ("ROLE_SUPERADMIN".equals(role) || "SUPERADMIN".equals(role)) {
				return SingleSessionService.Scope.SUPERADMIN;
			}
			if ("ROLE_ADMIN".equals(role) || "ADMIN".equals(role)) {
				isAdmin = true;
			}
		}
		return isAdmin ? SingleSessionService.Scope.ADMIN : null;
	}

	private void writeUnauthorized(HttpServletResponse response, String codeType, String message) throws IOException {
		response.setStatus(HttpStatus.UNAUTHORIZED.value());
		response.setContentType("application/json;charset=UTF-8");
		if (codeType != null && !codeType.isEmpty()) {
			response.getWriter().write(
					"{\"status\":\"UNAUTHORIZED\",\"code\":\"401\",\"codeType\":\"" + codeType
							+ "\",\"message\":\"" + message + "\"}");
		} else {
			response.getWriter().write(
					"{\"status\":\"UNAUTHORIZED\",\"code\":\"401\",\"message\":\"" + message + "\"}");
		}
		response.getWriter().flush();
	}

	private boolean isAuthPassthroughPath(String rawPath) {
		if (rawPath == null || rawPath.isBlank()) {
			return false;
		}
		String path = rawPath.trim().toLowerCase();
		while (path.length() > 1 && path.endsWith("/")) {
			path = path.substring(0, path.length() - 1);
		}
		return AUTH_PASSTHROUGH_PATHS.contains(path);
	}
}