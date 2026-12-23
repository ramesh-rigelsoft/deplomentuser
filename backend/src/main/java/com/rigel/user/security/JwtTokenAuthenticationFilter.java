package com.rigel.user.security;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;

public class JwtTokenAuthenticationFilter extends OncePerRequestFilter {

	private static final Logger logger = LoggerFactory.getLogger(JwtTokenAuthenticationFilter.class);

	private final JwtConfig jwtConfig;
	private final UserDetailService userDetailService;
	private final JwtTokenUtil jwtTokenUtil;

	public JwtTokenAuthenticationFilter(JwtConfig jwtConfig, UserDetailService userDetailService, JwtTokenUtil jwtTokenUtil) {
		this.jwtConfig = jwtConfig;
		this.userDetailService = userDetailService;
		this.jwtTokenUtil = jwtTokenUtil;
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

		String token = header.substring(7);
		try {
			Claims claims = Jwts.parserBuilder()
					.setSigningKey(jwtConfig.getKey())
					.build()
					.parseClaimsJws(token)
					.getBody();
			String username = claims.getSubject();
			JwtUser userDetails = (JwtUser) userDetailService.loadUserByUsername(username);

			if (userDetails != null) {
				UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
						userDetails.getUsername(), null, userDetails.getAuthorities());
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
}