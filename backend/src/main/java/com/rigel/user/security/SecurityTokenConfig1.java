package com.rigel.user.security;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityTokenConfig1 {

    @Autowired
    private JwtConfig jwtConfig;

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Autowired
    private UserDetailService userDetailService;

    @Autowired
    private RateLimitService rateLimitService;

    @Autowired
    private TokenBlacklistService tokenBlacklistService;

    @Autowired
    private SingleSessionService singleSessionService;

    @Value("${security.cors.allowed-origins:http://localhost:*,http://127.0.0.1:*,http://192.168.*:*,http://10.*:*}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
            // Stateless JWT API: CSRF not used
            .csrf(csrf -> csrf.disable())

            // No server-side HTTP session
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // Security headers
            .headers(headers -> headers
                .frameOptions(frame -> frame.deny())
                .contentTypeOptions(Customizer.withDefaults())
                .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
            )

            // Clean JSON 401/403 responses
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, e) -> {
                    res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    res.setContentType("application/json;charset=UTF-8");
                    res.getWriter().write("{\"status\":\"UNAUTHORIZED\",\"code\":\"401\",\"message\":\"Authentication required. Please login again.\"}");
                })
                .accessDeniedHandler((req, res, e) -> {
                    res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    res.setContentType("application/json;charset=UTF-8");
                    res.getWriter().write("{\"status\":\"FORBIDDEN\",\"code\":\"403\",\"message\":\"Access denied. Insufficient permissions.\"}");
                })
            )

            // Least-privilege authorization rules
            .authorizeHttpRequests(auth -> auth

                // CORS preflight
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public Auth & Utility Endpoints
                .requestMatchers(
                    "/api/user/signup",
                    "/api/user/login",
                    "/api/user/adminLogin",
                    "/api/user/employee-login",
                    "/api/user/logout",
                    "/api/user/logOut",
                    "/api/user/captcha",
                    "/api/user/captcha/checkbox",
                    "/api/user/send/otp",
                    "/api/user/password/reset",
                    "/api/user/auth/email-otp/send",
                    "/api/user/auth/email-otp/verify",
                    "/api/user/auth/forgot-password/reset",
                    "/api/user/auth/session/force-logout",
                    "/api/user/auth/session/logout-all",
                    "/api/user/auth/session/conflict-status",
                    "/api/user/key/verify",
                    "/api/user/checkInternet",
                    "/api/user/languages",
                    "/api/user/view/file",
                    "/api/user/razorpay/webhook",
                    "/api/payment/razorpay/webhook",
                    "/authenticate",
                    "/api/superadmin/auth/login",
                    "/api/superadmin/auth/captcha",
                    "/api/superadmin/auth/logout"
                ).permitAll()

                // Public file viewing & storefront catalog/orders
                .requestMatchers(HttpMethod.GET, "/api/files/view/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/online/products", "/api/online/products/photos/**").permitAll()
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/online/orders/calculate",
                    "/api/online/orders",
                    "/api/online/orders/*/payment",
                    "/api/online/payment/verify",
                    "/api/online/payment/fail",
                    "/api/demo-requests"
                ).permitAll()

                // Static resources, Swagger & Actuator
                .requestMatchers(
                    "/",
                    "/index.html",
                    "/static/**",
                    "/favicon.ico",
                    "/logo/**",
                    "/v3/api-docs/**",
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/actuator/**"
                ).permitAll()

                // SuperAdmin-only APIs
                .requestMatchers(
                    "/api/superadmin/**",
                    "/api/online/admin/**",
                    "/api/online/dashboard"
                ).hasRole("SUPERADMIN")
                .requestMatchers(HttpMethod.GET, "/api/online/orders/**", "/api/demo-requests/**").hasRole("SUPERADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/online/orders/**", "/api/demo-requests/**").hasRole("SUPERADMIN")

                // Everything else requires valid authenticated JWT
                .anyRequest().authenticated()
            )

            // JWT filter (blacklist + single-session + active account status + JwtUser details)
            .addFilterBefore(
                new JwtTokenAuthenticationFilter(jwtConfig, userDetailService, jwtTokenUtil, tokenBlacklistService, singleSessionService),
                UsernamePasswordAuthenticationFilter.class
            )

            // Rate limit filter (after JWT so authenticated users get per-user quotas)
            .addFilterAfter(
                new RateLimitFilter(rateLimitService),
                JwtTokenAuthenticationFilter.class
            )

            // CORS
            .cors(Customizer.withDefaults());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

        List<String> patterns = Arrays.stream(
                (allowedOrigins != null ? allowedOrigins : "").split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty() && !"*".equals(s))
                .toList();

        config.setAllowCredentials(true);
        config.setAllowedOriginPatterns(patterns);

        config.setAllowedMethods(Arrays.asList(
                "GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"
        ));

        config.setAllowedHeaders(Arrays.asList(
                "*"
        ));

        config.setExposedHeaders(Arrays.asList(
                "Authorization", "Content-Type", "multipleBranch", "branchCode",
                "X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After"
        ));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return source;
    }
}