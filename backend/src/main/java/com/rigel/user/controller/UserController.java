package com.rigel.user.controller;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.rigel.user.util.*;
import com.rigel.user.util.Constaints;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rigel.user.annotation.ApiSecured;
import com.rigel.user.dao.IRolesManagementDao;
import com.rigel.user.exception.ActiveSessionConflictException;
import com.rigel.user.exception.BadGatewayRequest;
import com.rigel.user.exception.TaskTitleException;
import com.rigel.user.exception.TaskTitleNotFound;
import com.rigel.user.model.LoginRequest;
import com.rigel.user.model.LanguageMaster;
import com.rigel.user.model.Mail;
import com.rigel.user.model.OfficeBranch;
import com.rigel.user.model.Roles;
import com.rigel.user.model.SubscriptionPlan;
import com.rigel.user.model.User;
import com.rigel.user.model.UserOtp;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.UserSubscriptionLog;
import com.rigel.user.model.VerifyKeyRequest;
import com.rigel.user.model.dto.MenuDto;
import com.rigel.user.model.dto.OfficeBranchDto;
import com.rigel.user.model.dto.ResetPasswordRequest;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.model.dto.SubscriptionPlanDto;
import com.rigel.user.model.dto.UserDto;
import com.rigel.user.model.dto.UserSubscriptionDto;
import com.rigel.user.security.CaptchaService;
import com.rigel.user.security.CredentialCryptoUtil;
import com.rigel.user.security.AuthSecurityHelper;
import com.rigel.user.security.EmailOtpService;
import com.rigel.user.security.JwtConfig;
import com.rigel.user.security.SingleSessionService;
import com.rigel.user.security.JwtTokenUtil;
import com.rigel.user.security.JwtUser;
import com.rigel.user.security.TokenBlacklistService;
import com.rigel.user.security.UserDetailService;
import com.rigel.user.security.UserPayload;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import org.springframework.security.core.context.SecurityContextHolder;
import com.rigel.user.service.ICustomPaymentOfferService;
import com.rigel.user.service.IDiscountCouponService;
import com.rigel.user.service.ILanguageService;
import com.rigel.user.service.IRolesManagementService;
import com.rigel.user.service.ISubscriptionPlanService;
import com.rigel.user.service.IRazorpayService;
import com.rigel.user.service.ISuperAdminService;
import com.rigel.user.service.IUserService;
import com.rigel.user.service.ILowStockAlertService;
import com.rigel.user.serviceimpl.EmailService;
import com.rigel.user.model.LowStockAlert;
import java.util.Collections;
import java.util.UUID;
import java.util.stream.Collectors;

import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/user/")
@ApiSecured
@Tag(name = "User Api", description = "User API endpoints")
public class UserController {

	Logger logger = LoggerFactory.getLogger(UserController.class);

	@Autowired
	private IUserService userService;

	@Autowired
	private EmailService emailService;

	@Autowired
	ModelMapper modelMapper;
	
	@Autowired
	ObjectMapper objectMapper;

//	@Autowired
//	CryptoAES128 cryptoAES128;

	@Autowired
	private UserDetailsService userDetailsService;

	@Autowired(required = false)
	private UserDetailService userDetailService;

	@Autowired(required = false)
	private TokenBlacklistService tokenBlacklistService;

	@Autowired(required = false)
	private JwtConfig jwtConfig;

	@Autowired(required = false)
	private AuthSecurityHelper authSecurityHelper;

	@Autowired(required = false)
	private SingleSessionService singleSessionService;

	@Autowired(required = false)
	private EmailOtpService emailOtpService;

	@Autowired(required = false)
	private ISuperAdminService superAdminService;

	@Autowired
	private JwtTokenUtil jwtTokenUtil;
	
	@Autowired
	private IRolesManagementService rolesManagementService;
	
	@Autowired
	ISubscriptionPlanService subscriptionPlanService;

	@Autowired
	private ILanguageService languageService;

	@Autowired
	private IRazorpayService razorpayService;

	@Autowired
	private ILowStockAlertService lowStockAlertService;

	@Autowired(required = false)
	private com.rigel.user.dao.ISuperAdminDao superAdminDao;

	@Autowired(required = false)
	private IDiscountCouponService discountCouponService;

	@Autowired(required = false)
	private ICustomPaymentOfferService customPaymentOfferService;

	@Autowired(required = false)
	private CredentialCryptoUtil credentialCryptoUtil;

	@Autowired(required = false)
	private CaptchaService captchaService;

	private CredentialCryptoUtil resolveCredentialCrypto() {
		return credentialCryptoUtil != null ? credentialCryptoUtil : CredentialCryptoUtil.defaultInstance();
	}
	
//	@Autowired
//	private IUserLogOutIn userLogOutIn;
//
//	@Autowired
//	private ILoginInfoService loginInfoService;
//
//	@Autowired
//	private Environment environment;

	@RequestMapping(value = "sendEmail", method = RequestMethod.POST)
	public ResponseEntity<Map<String, Object>> sendEmail(@RequestBody(required = true) @Valid Mail mail,
			BindingResult result, HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		if (mail == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOrSuperAdmin();
			}
			Map<String, Object> data = userService.sendEmailToAll(mail);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your account has been created successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@PostMapping(value = "password/reset")
	public ResponseEntity<Map<String, Object>> reset(
			@RequestBody(required = true) @Valid ResetPasswordRequest resetPassword, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (resetPassword == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			String username = resetPassword.getMobile_no();
			User user = userService.findUserByEmailId(username, 0L);
			if (user != null) {
				UserOtp userOtp = userService.findUserOtpByMobileNo(username);
				LocalDateTime currentTime = LocalDateTime.now();

				if (userOtp.getOtp().equals(resetPassword.getOtp()) && userOtp.getExpaire_at().isAfter(currentTime)) {
					if (LocalDateTime.now().isAfter(userOtp.getCreated_at())) {
						if (resetPassword.getPassword() == null || resetPassword.getPassword().trim().length() < 6) {
							throw new TaskTitleException("Password must be at least 6 characters.");
						}
						user.setPassword(User.PASSWORD_ENCODER.encode(resetPassword.getPassword().trim()));
						user = userService.saveUser(user);
						if (userDetailService != null) {
							userDetailService.evictUserFromCache(user.getEmail_id());
						}
						if (singleSessionService != null) {
							singleSessionService.revokeActiveSession(
									SingleSessionService.Scope.ADMIN, user.getEmail_id(), tokenBlacklistService);
						}
						UserDto userDto = modelMapper.map(user, UserDto.class);
						final JwtUser userDetails = (JwtUser) userDetailsService.loadUserByUsername(user.getEmail_id());
						final String token = jwtTokenUtil.generateToken(userDetails, request);
						data.put("access_token", token);
						data.put("user", userDto);
						response.put("data", data);
						response.put("status", "OK");
						response.put("code", "200");
						response.put("message", "Your password has been changed successfully.");
						return new ResponseEntity<>(response, HttpStatus.OK);
					} else {
						throw new TaskTitleException("OTP expired");
					}
				} else {
					throw new TaskTitleException("Wrong OTP");
				}
			} else {
				throw new TaskTitleException("Email Id or Mobile No are not registered with us.");
			}
		}
	}

	@PostMapping(value = "send/otp")
	public ResponseEntity<Map<String, Object>> otp(
			@RequestBody(required = true) @Valid ResetPasswordRequest resetPassword, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (resetPassword == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			String username = resetPassword.getMobile_no();
			User user = userService.findUserByEmailId(username, 0L);
			if (user == null && username != null && !username.endsWith("|admin")) {
				user = userService.findUserByEmailId(username.trim() + "|admin", 0L);
			}
			if (user != null) {
				String cleanEmail = EmailOtpService.stripScopeSuffix(user.getEmail_id());
				UserOtp userOtp = UserOtp.builder()
						.userId(user.getId() != null ? user.getId() : 0L)
						.emailId(cleanEmail)
						.softwareType(user.getSoftwareType())
						.mobile_no(username)
						.build();
				userService.saveUserOTP(userOtp);
				data.put("maskedEmail", EmailOtpService.maskEmail(cleanEmail));
				response.put("data", data);
				response.put("status", "OK");
				response.put("code", "200");
				response.put("message", "Your OTP has been send successfully.");
				return new ResponseEntity<>(response, HttpStatus.OK);
			} else {
				throw new TaskTitleException("Mobile Number is not registered with us.");
			}
		}
	}
	
	@PostMapping(value = "view")
	public ResponseEntity<Map<String, Object>> view(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			if (authSecurityHelper != null && searchCriteria.getOwnerId() != null) {
				authSecurityHelper.requireOwnerAccess(searchCriteria.getOwnerId());
			}
			User user = userService.findUserById(searchCriteria.getOwnerId());
			if (user != null && authSecurityHelper != null) {
				Long resolvedOwnerId = (user.getOwnerId() != null && user.getOwnerId() > 0L) ? user.getOwnerId() : user.getId();
				authSecurityHelper.requireOwnerAccess(resolvedOwnerId);
			}
			
			if (user != null) {
				String mobileNo=user.getMobile_no().split("\\|")[0];
				String emailId=user.getEmail_id().split("\\|")[0];
				user.setEmail_id(emailId);
				user.setMobile_no(mobileNo);
				data.put("user", user);
				response.put("data", data);
				response.put("status", "OK");
				response.put("code", "200");
				response.put("message", "Your profile has been viewed successfully.");
				return new ResponseEntity<>(response, HttpStatus.OK);
			} else {
				throw new TaskTitleException("Mobile Number is not registered with us.");
			}
		}
	}


	@PostMapping(value = "signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<Map<String, Object>> signup(@ModelAttribute @Valid UserDto userDtoReq, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (userDtoReq == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
//			System.out.println("userDtoReq.getLogo()" + userDtoReq.getProfilePhoto());
//			String fileName = userDtoReq.getLogo() == null ? null
//					: UploadFileUtlity.uploadFiles(userDtoReq.getLogo(), "logo", null);
			User user = modelMapper.map(userDtoReq, User.class);
            Long existingUserId = userDtoReq.getId() != null ? userDtoReq.getId() : 0L;
            if (existingUserId > 0L && authSecurityHelper != null) {
                authSecurityHelper.requireAdminOwnerAccess(existingUserId);
            }
            String adminEmail=user.getEmail_id()+"|admin";
            String adminMobileNo=user.getMobile_no()+"|admin";
			User user2 = userService.findUserByEmailId(adminMobileNo, existingUserId);
			if(user2!=null){
				throw new TaskTitleException("Mobile Number already registered with us.");
			}
			User user1 = userService.findUserByEmailId(adminEmail, existingUserId);
			if (user1 == null) {
				if(user.getId() == null || user.getId() < 1L){
					user.setId(null);
					user.setStatus(1);
					user.setPassword(User.PASSWORD_ENCODER.encode(user.getPassword()));
					user.setCreated_at(new Timestamp(new Date().getTime()));
//					user.setLogo(fileName);
					user.setEmail_id(adminEmail);
					user.setMobile_no(adminMobileNo);
					user.setRole("admin");
					user.setSoftwareKey(LicenseKeyGenerator.generateLicenseKey());
					user = userService.persistUser(user);
					if ((user.getOwnerId() == null || user.getOwnerId() <= 0L) && "admin".equalsIgnoreCase(user.getRole())) {
						user.setOwnerId(user.getId());
						user = userService.saveUser(user);
					}
//					final JwtUser userDetails = (JwtUser) userDetailsService.loadUserByUsername(user.getEmail_id());
//					final String token = jwtTokenUtil.generateToken(userDetails, request);
					try {
						if(user.getRole().equalsIgnoreCase("admin")) {
						    emailService.sendHtmlEmail(user.getEmail_id(),user.getSoftwareKey(), user.getEmail_id(),userDtoReq.getPassword(),user.getSoftwareType());
						}
					} catch (Exception e) {
						// TODO Auto-generated catch block
						e.printStackTrace();
					}
//					data.put("access_token", token);
					data.put("user", user);
					response.put("data", data);
				}else {
					userDtoReq.setEmail_id(adminEmail);
					userDtoReq.setMobile_no(adminMobileNo);
					user = userService.saveUserDto(userDtoReq);
					if (userDetailService != null) {
						userDetailService.evictUserFromCache(user.getEmail_id());
					}
					data.put("user", user);
					response.put("data", data);
				}
				response.put("status", "OK");
				response.put("code", "200");
				response.put("message", "Your account has been created successfully.");
				return new ResponseEntity<>(response, HttpStatus.OK);
			} else {
				throw new TaskTitleException("Email id already registered with us.");
			}
		}
	}
	
	private boolean isSuperAdminRole(User user) {
		if (user == null || user.getRole() == null) {
			return false;
		}
		String r = user.getRole().trim().toUpperCase();
		return "SUPER_ADMIN".equals(r) || "SUPERADMIN".equals(r);
	}

	private String sanitizeValue(String val) {
		if (val == null) {
			return null;
		}
		String trimmed = val.trim();
		if (trimmed.isEmpty() || "null".equalsIgnoreCase(trimmed) || "undefined".equalsIgnoreCase(trimmed)) {
			return null;
		}
		return trimmed;
	}

	private String extractCleanHeader(HttpServletRequest request, String... names) {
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
			String cleaned = sanitizeValue(decryptedVal);
			if (cleaned != null) {
				return cleaned;
			}
		}
		return null;
	}

	private LoginRequest decryptLoginRequest(LoginRequest login) {
		if (login == null) {
			return null;
		}
		CredentialCryptoUtil crypto = resolveCredentialCrypto();
		LoginRequest decrypted = new LoginRequest();
		decrypted.setUsername(crypto.decrypt(login.getUsername()));
		decrypted.setPassword(crypto.decrypt(login.getPassword()));
		decrypted.setOwnerId(crypto.decrypt(login.getOwnerId()));
		decrypted.setBranchCode(crypto.decrypt(login.getBranchCode()));
		decrypted.setDeviceId(crypto.decrypt(login.getDeviceId()));
		decrypted.setAppId(crypto.decrypt(login.getAppId()));
		decrypted.setAppVersion(crypto.decrypt(login.getAppVersion()));
		decrypted.setCaptchaId(login.getCaptchaId());
		decrypted.setCaptchaText(login.getCaptchaText());
		return decrypted;
	}

	private String resolveHeaderOrBodyValue(HttpServletRequest request, String bodyValue, String... headerNames) {
		String headerVal = extractCleanHeader(request, headerNames);
		return headerVal != null ? headerVal : sanitizeValue(bodyValue);
	}

	private JwtUser buildJwtUserWithPayload(JwtUser base, long ownerId, String branchCode,
			String deviceId, String appId, String appVersion) {
		return new JwtUser(
				UserPayload.builder()
						.ownerId(ownerId)
						.userId(base.getUserPayload().getUserId())
						.branchCode(branchCode)
						.deviceId(deviceId)
						.appId(appId)
						.appVersion(appVersion)
						.build(),
				base.getUsername(),
				base.getPassword(),
				base.getAuthorities(),
				base.isEnabled() ? 1 : 0,
				base.getLastPasswordResetDate()
		);
	}

	private long parsePositiveLong(String value) {
		String cleaned = sanitizeValue(value);
		if (cleaned == null) {
			return 0L;
		}
		try {
			long parsed = Long.parseLong(cleaned);
			return parsed > 0 ? parsed : 0L;
		} catch (NumberFormatException ex) {
			return 0L;
		}
	}

	private long resolveMandatoryOwnerId(LoginRequest login, HttpServletRequest request) {
		long headerOwnerId = parsePositiveLong(extractCleanHeader(request, "ownerId"));
		if (headerOwnerId > 0) {
			return headerOwnerId;
		}
		if (login != null && login.getOwnerId() != null) {
			long bodyOwnerId = parsePositiveLong(resolveCredentialCrypto().decrypt(login.getOwnerId()));
			if (bodyOwnerId > 0) {
				return bodyOwnerId;
			}
		}
		return 0L;
	}

	private void validateMandatoryLoginFields(long ownerId, String branchCode, String deviceId) {
		List<String> missing = new ArrayList<>();
		if (ownerId <= 0) {
			missing.add("ownerId");
		}
		if (sanitizeValue(branchCode) == null) {
			missing.add("branchCode");
		}
		if (sanitizeValue(deviceId) == null) {
			missing.add("deviceId");
		}
		if (!missing.isEmpty()) {
			throw new TaskTitleException(
					String.join(", ", missing) + (missing.size() == 1 ? " is required." : " are required."));
		}
	}

	private JwtUser buildLoginTokenUser(JwtUser base, LoginRequest login, HttpServletRequest request,
			long effectiveOwnerId, String branchCode) {
		String deviceId = resolveHeaderOrBodyValue(request, login != null ? login.getDeviceId() : null,"deviceId");
		String appId = resolveHeaderOrBodyValue(request, login != null ? login.getAppId() : null,"appId");
		String appVersion = resolveHeaderOrBodyValue(request, login != null ? login.getAppVersion() : null,"appVersion");
		return buildJwtUserWithPayload(base, effectiveOwnerId, branchCode, deviceId, appId, appVersion);
	}

	@GetMapping(value = "captcha")
	public ResponseEntity<Map<String, Object>> generateCaptcha() {
		Map<String, Object> response = new HashMap<>();
		CaptchaService service = captchaService != null ? captchaService : new CaptchaService();
		response.put("data", service.generateCaptcha());
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Captcha generated successfully.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@GetMapping(value = "captcha/checkbox")
	public ResponseEntity<Map<String, Object>> generateCheckboxCaptcha() {
		Map<String, Object> response = new HashMap<>();
		CaptchaService service = captchaService != null ? captchaService : new CaptchaService();
		response.put("data", service.generateCheckboxChallenge());
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Verification challenge generated successfully.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@RequestMapping(value = "adminLogin", method = RequestMethod.POST)
	public ResponseEntity<Map<String, Object>> adminLogin(@RequestBody(required = true) @Valid LoginRequest login,
			HttpServletRequest request) {
		if (captchaService != null) {
			captchaService.verifyCaptcha(login.getCaptchaId(), login.getCaptchaText());
		}
		login = decryptLoginRequest(login);
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		String rawUsername = login.getUsername() != null ? login.getUsername().strip() : null;
		String rawPassword = login.getPassword();
		if (rawUsername == null || rawUsername.isBlank() || rawPassword == null || rawPassword.isEmpty()) {
			throw new TaskTitleException("Username and password are required.");
		}
		User user = userService.findUserByEmailId(rawUsername, 0L);
		if (user == null||(!(user!=null&&user.getRole().equalsIgnoreCase("admin")))) {
			throw new TaskTitleNotFound("You are not authorized to login here.");
		} else if (isSuperAdminRole(user)) {
			throw new TaskTitleException("Super Admin account cannot login from this endpoint.");
		} else if (!(User.PASSWORD_ENCODER.matches(rawPassword, user.getPassword()))) {
			throw new TaskTitleException("Wrong password");
		} else {
			if (singleSessionService != null
					&& singleSessionService.hasActiveSession(SingleSessionService.Scope.ADMIN, user.getEmail_id())) {
				SingleSessionService.SessionInfo activeInfo =
						singleSessionService.getActiveSessionInfo(SingleSessionService.Scope.ADMIN, user.getEmail_id());
				String actionToken = emailOtpService != null
						? emailOtpService.issueSessionActionToken(SingleSessionService.Scope.ADMIN, user.getEmail_id())
						: null;
				throw new ActiveSessionConflictException(
						"Already logged in on another device. Please logout from the existing session first.",
						activeInfo,
						EmailOtpService.maskEmail(user.getEmail_id()),
						actionToken);
			}
			
			final JwtUser userDetails = (JwtUser) userDetailsService.loadUserByUsername(user.getEmail_id());
			final JwtUser tokenUser = buildJwtUserWithPayload(userDetails, user.getId(), null, null, null, null);
			final String token = jwtTokenUtil.generateToken(tokenUser, request, false);
			if (singleSessionService != null) {
				Date exp = jwtTokenUtil.getExpirationDateFromToken(token);
				long expMillis = exp != null ? exp.getTime() : (System.currentTimeMillis() + 86_400_000L);
				boolean registered = singleSessionService.tryRegisterSession(
						SingleSessionService.Scope.ADMIN,
						user.getEmail_id(),
						token,
						expMillis,
						request);
				if (!registered) {
					SingleSessionService.SessionInfo activeInfo =
							singleSessionService.getActiveSessionInfo(SingleSessionService.Scope.ADMIN, user.getEmail_id());
					String actionToken = emailOtpService != null
							? emailOtpService.issueSessionActionToken(SingleSessionService.Scope.ADMIN, user.getEmail_id())
							: null;
					throw new ActiveSessionConflictException(
							"Already logged in on another device. Please logout from the existing session first.",
							activeInfo,
							EmailOtpService.maskEmail(user.getEmail_id()),
							actionToken);
				}
			}

			UserSubscriptionDto userSubscriptionDto = Optional.ofNullable(
					subscriptionPlanService.getSubscriptionPlanByOwnerId(user.getId())
			).map(e -> objectMapper.convertValue(e, UserSubscriptionDto.class)).orElse(null);

			data.put("access_token", token);
			data.put("user", user);
			data.put("language", user.getLanguage());
			data.put("subscription_plan", userSubscriptionDto);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your account has been logined successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}
	
	@RequestMapping(value = "login", method = RequestMethod.POST)
	public ResponseEntity<Map<String, Object>> login(@RequestBody(required = true) @Valid LoginRequest login,
			HttpServletRequest request) {
		login = decryptLoginRequest(login);
		Long ownerId=Long.valueOf(login.getOwnerId());
		String branchCode=login.getBranchCode();
		validateMandatoryLoginFields(ownerId, branchCode, login.getDeviceId());

		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		String username = login.getUsername() != null ? login.getUsername().strip() : null;
		String password = login.getPassword();
		if (username == null || username.isEmpty() || password == null || password.isEmpty()) {
			throw new TaskTitleException("Username and password are required.");
		}
		User user = userService.findUserByEmailId(username, 0L);
		if (user == null) {
			throw new TaskTitleNotFound("Email id not existing with us.");
		}else if (!(User.PASSWORD_ENCODER.matches(password, user.getPassword()))) {
			throw new TaskTitleException("Wrong password");
		} else {
			OfficeBranch branch = rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(ownerId).branchCode(branchCode).build()).stream().findFirst().orElse(null);
			if(branch==null) {
				throw new TaskTitleException("Your office is temporarily closed");
			}
			//////////////////////////////////////User office validation/////////////////////////////////////////////////////
			if (user.getRole().equalsIgnoreCase("admin")) {
			    List<OfficeBranch>  branchList=rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(ownerId).build());
				if(branchList.size()>1){
					branchCode=login.getBranchCode();
				}else {
					branchCode=branchList.stream().findFirst().get().getBranchCode();
				}
			}else {
				if(!user.getBranchCode().equalsIgnoreCase(login.getBranchCode())) {
					throw new TaskTitleNotFound("You are not authorized to login in this office");
				}
				branchCode=user.getBranchCode();
			}
            //////////////////////////////////user office Validation end/////////////////////////////////////////////////////////
			
			final JwtUser userDetails = (JwtUser) userDetailsService.loadUserByUsername(user.getEmail_id());
			final JwtUser tokenUser = buildLoginTokenUser(userDetails, login, request, ownerId, branchCode);
			final String token = jwtTokenUtil.generateToken(tokenUser, request);
			
			OfficeBranchDto officeBranchDto = (branch != null) ? objectMapper.convertValue(branch, OfficeBranchDto.class) : null;
			if (officeBranchDto != null && branch != null) {
				String bLang = (branch.getLanguage() != null && !branch.getLanguage().trim().isEmpty()) ? branch.getLanguage().trim() : "en";
				officeBranchDto.setLanguage(bLang);
				officeBranchDto.setLanguageName(languageService.getLanguageName(bLang));
				officeBranchDto.setIsRtl(languageService.isRtl(bLang));
				officeBranchDto.setBranchLogo(branch.getBranchLogo());
			}
			
			UserSubscriptionDto userSubscriptionDto = Optional.ofNullable(subscriptionPlanService.getSubscriptionPlanByOwnerId(ownerId)).map(e -> objectMapper.convertValue(e, UserSubscriptionDto.class)).orElse(null);
			List<LowStockAlert> lowStockAlertList = null;
			List<MenuDto> menuDto = null; 
			if(userSubscriptionDto!=null) {
			      lowStockAlertList = userSubscriptionDto.isAllowLowStockAlert()?lowStockAlertService.getAlerts(ownerId,branchCode):null; 
			      if (lowStockAlertList == null) {
					 lowStockAlertList = Collections.emptyList();
				  }
			      List<Integer> ids = Optional.ofNullable(userSubscriptionDto.getTabId())
			    	        .orElseGet(Collections::emptyList)
			    	        .stream()
			    	        .filter(Objects::nonNull)
			    	        .flatMap(map -> map.keySet().stream())
			    	        .collect(Collectors.toList());
			      
			      Long roleId = rolesManagementService.getRoleIdByRole(user.getRole());
			      menuDto = rolesManagementService.getMenus(ids, roleId, ownerId, branchCode);
				  
			}
			
			if(user.getRole().equalsIgnoreCase("admin")||user.getRole().equalsIgnoreCase("manager")) {
				List<User> employeeList = userService
				        .findUsersByOwnerIdAndBranch(
				                SearchCriteria.builder().ownerId(ownerId).branchCode(branchCode).build())
				        .stream()
				        .map(s -> {
				            User u = new User();
				            u.setName(s.getName());
				            u.setEmail_id(s.getEmail_id());
				            u.setMobile_no(s.getMobile_no());
				            u.setGender(s.getGender());
				            u.setBranchCode(s.getBranchCode());
				            u.setOwnerId(s.getOwnerId());
				            u.setRole(s.getRole());
				            u.setStatus(s.getStatus());
				            return u;
				        })
				        .collect(Collectors.toList());   // Java 16+ me .toList()
			   data.put("employeeList", employeeList);
			}
			
			data.put("access_token", token);
			data.put("user", user);
			data.put("branch", officeBranchDto);
			data.put("page_access", menuDto);
			data.put("subscription_plan", userSubscriptionDto);
			data.put("lowStockAlert", lowStockAlertList);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your account has been logined successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}
	
	@RequestMapping(value = "employee-login", method = RequestMethod.POST)
	public ResponseEntity<Map<String, Object>> employeeLogin(@RequestBody(required = true) @Valid LoginRequest login,
			HttpServletRequest request) {
		login = decryptLoginRequest(login);
		long requiredOwnerId = resolveMandatoryOwnerId(login, request);
		String requiredBranchCode = resolveHeaderOrBodyValue(request, login != null ? login.getBranchCode() : null, "branchCode");
		String requiredDeviceId = resolveHeaderOrBodyValue(request, login != null ? login.getDeviceId() : null, "deviceId");
		
		validateMandatoryLoginFields(requiredOwnerId, requiredBranchCode, requiredDeviceId);

		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		long bodyOwnerId = login != null ? parsePositiveLong(login.getOwnerId()) : 0L;
		Long lookupUserId = bodyOwnerId > 0L ? bodyOwnerId : requiredOwnerId;
		User user = userService.findUserById(lookupUserId);
		
		if (user == null) {
			throw new TaskTitleNotFound("Email id not existing with us.");
		} else {
			Long ownerId = requiredOwnerId;
			String branchCode = (login.getBranchCode() != null && !login.getBranchCode().trim().isEmpty())
					? login.getBranchCode().trim()
					: requiredBranchCode;
			OfficeBranch branch = rolesManagementService.searchOfficeBranch(SearchCriteria.builder().ownerId(requiredOwnerId).branchCode(branchCode).build()).stream().findFirst().orElse(null);
			final JwtUser userDetails = (JwtUser) userDetailsService.loadUserByUsername(user.getEmail_id());
			final JwtUser tokenUser = buildLoginTokenUser(userDetails, login, request, requiredOwnerId, branchCode);
			final String token = jwtTokenUtil.generateToken(tokenUser, request);

			OfficeBranchDto officeBranchDto = (branch != null) ? objectMapper.convertValue(branch, OfficeBranchDto.class) : null;
			if (officeBranchDto != null && branch != null) {
				String bLang = (branch.getLanguage() != null && !branch.getLanguage().trim().isEmpty()) ? branch.getLanguage().trim() : "en";
				officeBranchDto.setLanguage(bLang);
				officeBranchDto.setLanguageName(languageService.getLanguageName(bLang));
				officeBranchDto.setIsRtl(languageService.isRtl(bLang));
			}
			UserSubscriptionDto userSubscriptionDto = Optional.ofNullable(
					subscriptionPlanService.getSubscriptionPlanByOwnerId(ownerId)
			).map(e -> objectMapper.convertValue(e, UserSubscriptionDto.class)).orElse(null);

			
			data.put("access_token", token);
			data.put("user", user);
			data.put("branch", officeBranchDto);
			data.put("subscription_plan", userSubscriptionDto);
			response.put("data", data);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Your account has been logined successfully.");
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}


	@RequestMapping(value = "key/verify", method = RequestMethod.POST)
	public ResponseEntity<Map<String, Object>> verifyKey(
			@RequestBody(required = true) @Valid VerifyKeyRequest verifyKeyRequest, HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		User user = userService.findUserByEmailId(verifyKeyRequest.getUsername(), 0L);
		if (user == null) {
			response.put("status", "BAD_GATEWAY");
			response.put("code", "400");
			response.put("message", "Email id not existing with us.");
			return new ResponseEntity<>(response, HttpStatus.BAD_GATEWAY);
		} else if (user.getSoftwareKey().equalsIgnoreCase(verifyKeyRequest.getSoftwareKey())) {

			userService.saveUser(user);
			response.put("status", "OK");
			response.put("code", "200");
			response.put("message", "Success");
			return new ResponseEntity<>(response, HttpStatus.OK);
		} else {
			response.put("status", "BAD_GATEWAY");
			response.put("code", "400");
			response.put("message", "Invalid Key.");
			return new ResponseEntity<>(response, HttpStatus.BAD_GATEWAY);
		}
	}

	@PostMapping({ "logout", "logOut" })
	public ResponseEntity<Map<String, Object>> logout(HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();
		boolean tokenInvalidated = false;

		String headerName = (jwtConfig != null && jwtConfig.getHeader() != null)
				? jwtConfig.getHeader()
				: "Authorization";
		String authHeader = request.getHeader(headerName);

		if (authHeader != null && authHeader.startsWith("Bearer ")) {
			String token = authHeader.substring(7).trim();
			if (!token.isEmpty() && !"null".equalsIgnoreCase(token) && !"undefined".equalsIgnoreCase(token)) {
				try {
					Claims claims = Jwts.parserBuilder()
							.setSigningKey(jwtTokenUtil.getKey())
							.build()
							.parseClaimsJws(token)
							.getBody();
					long expMillis = claims.getExpiration() != null
							? claims.getExpiration().getTime()
							: (System.currentTimeMillis() + 86_400_000L);
					if (tokenBlacklistService != null) {
						tokenBlacklistService.blacklistToken(token, expMillis);
					}
					if (singleSessionService != null && claims.getSubject() != null) {
						singleSessionService.clearSessionIfMatching(
								SingleSessionService.Scope.ADMIN, claims.getSubject(), token);
						singleSessionService.clearSessionIfMatching(
								SingleSessionService.Scope.SUPERADMIN, claims.getSubject(), token);
					}
					if (userDetailService != null && claims.getSubject() != null) {
						userDetailService.evictUserFromCache(claims.getSubject());
					}
					tokenInvalidated = true;
				} catch (Exception e) {
					logger.debug("Logout called with expired or invalid token: {}", e.getMessage());
				}
			}
		}

		SecurityContextHolder.clearContext();
		data.put("tokenInvalidated", tokenInvalidated);
		response.put("data", data);
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Your account has been logged out successfully.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	// ========================================================
	// EMAIL OTP VERIFICATION -> FORGOT PASSWORD / FORCE LOGOUT
	// ========================================================

	private SingleSessionService.Scope parseScope(String rawScope) {
		if (rawScope != null && "SUPERADMIN".equalsIgnoreCase(rawScope.trim())) {
			return SingleSessionService.Scope.SUPERADMIN;
		}
		return SingleSessionService.Scope.ADMIN;
	}

	private record ResolvedAccount(SingleSessionService.Scope scope, String accountKey, String email, User user, com.rigel.user.model.SuperAdmin superAdmin) {}

	private ResolvedAccount resolveAccountForRecovery(SingleSessionService.Scope scope, String identifier) {
		if (identifier == null || identifier.trim().isEmpty()) {
			throw new TaskTitleException("Registered email address or username is required.");
		}
		String trimmed = identifier.trim();
		if (scope == SingleSessionService.Scope.SUPERADMIN) {
			if (superAdminDao == null) {
				throw new TaskTitleException("Super Admin service is unavailable.");
			}
			com.rigel.user.model.SuperAdmin admin = superAdminDao.findByUsername(trimmed);
			if (admin == null) {
				admin = superAdminDao.findByEmail(trimmed);
			}
			if (admin == null) {
				throw new TaskTitleException("Super Admin account not found for this email/username.");
			}
			String cleanEmail = EmailOtpService.stripScopeSuffix(admin.getEmail());
			if (cleanEmail.isEmpty() || !cleanEmail.contains("@")) {
				throw new TaskTitleException("No valid email address is registered for this Super Admin account.");
			}
			return new ResolvedAccount(scope, admin.getUsername(), cleanEmail, null, admin);
		}

		String cleanLookup = EmailOtpService.stripScopeSuffix(trimmed);
		User user = userService.findUserByEmailId(cleanLookup.endsWith("|admin") ? cleanLookup : (cleanLookup + "|admin"), 0L);
		if (user == null) {
			user = userService.findUserByEmailId(cleanLookup, 0L);
		}
		if (user == null) {
			throw new TaskTitleException("Email id not registered with us.");
		}
		String cleanEmail = EmailOtpService.stripScopeSuffix(user.getEmail_id());
		if (cleanEmail.isEmpty() || !cleanEmail.contains("@")) {
			throw new TaskTitleException("No valid email address is registered for this account.");
		}
		return new ResolvedAccount(scope, user.getEmail_id(), cleanEmail, user, null);
	}

	private ResolvedAccount resolveAccountFromBody(Map<String, String> body) {
		String sessionActionToken = body != null ? body.get("sessionActionToken") : null;
		if (sessionActionToken != null && !sessionActionToken.trim().isEmpty()) {
			if (emailOtpService == null) {
				throw new TaskTitleException("Email OTP service is unavailable.");
			}
			EmailOtpService.SessionActionContext ctx = emailOtpService.resolveSessionActionToken(sessionActionToken);
			if (ctx == null) {
				throw new TaskTitleException("Session verification expired or invalid. Please login again.");
			}
			return resolveAccountForRecovery(ctx.scope(), ctx.accountKey());
		}
		String email = body != null ? body.get("email") : null;
		SingleSessionService.Scope scope = parseScope(body != null ? body.get("scope") : null);
		return resolveAccountForRecovery(scope, email);
	}

	@PostMapping(value = "auth/email-otp/send")
	public ResponseEntity<Map<String, Object>> sendRecoveryEmailOtp(@RequestBody Map<String, String> body) {
		ResolvedAccount resolved = resolveAccountFromBody(body);

		if (emailOtpService == null) {
			throw new TaskTitleException("Email OTP service is unavailable.");
		}
		String otp = emailOtpService.generateOtp(resolved.scope(), resolved.accountKey());
		try {
			emailService.sendOtpEmail(resolved.email(), otp, "QunicApp");
		} catch (Exception e) {
			logger.error("Failed to send recovery OTP email to {}", EmailOtpService.maskEmail(resolved.email()), e);
			throw new TaskTitleException("Could not send OTP email right now. Please try again shortly.");
		}

		Map<String, Object> data = new HashMap<>();
		data.put("maskedEmail", EmailOtpService.maskEmail(resolved.email()));
		data.put("expiresInSeconds", 600);
		data.put("scope", resolved.scope().name());

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "OTP sent to " + EmailOtpService.maskEmail(resolved.email()) + ".");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "auth/email-otp/verify")
	public ResponseEntity<Map<String, Object>> verifyRecoveryEmailOtp(@RequestBody Map<String, String> body) {
		String otp = body != null ? body.get("otp") : null;
		ResolvedAccount resolved = resolveAccountFromBody(body);

		if (emailOtpService == null) {
			throw new TaskTitleException("Email OTP service is unavailable.");
		}
		String verificationToken = emailOtpService.verifyOtpAndIssueToken(resolved.scope(), resolved.accountKey(), otp);

		Map<String, Object> data = new HashMap<>();
		data.put("verified", true);
		data.put("verificationToken", verificationToken);
		data.put("maskedEmail", EmailOtpService.maskEmail(resolved.email()));
		data.put("scope", resolved.scope().name());

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Email OTP verified successfully.");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "auth/forgot-password/reset")
	public ResponseEntity<Map<String, Object>> resetPasswordWithEmailOtp(@RequestBody Map<String, String> body) {
		String verificationToken = body != null ? body.get("verificationToken") : null;
		String sessionActionToken = body != null ? body.get("sessionActionToken") : null;
		String rawNewPassword = body != null ? body.get("newPassword") : null;
		ResolvedAccount resolved = resolveAccountFromBody(body);

		CredentialCryptoUtil crypto = resolveCredentialCrypto();
		String newPassword = crypto.decrypt(rawNewPassword);
		if (newPassword == null || newPassword.trim().length() < 6) {
			throw new TaskTitleException("New password must be at least 6 characters long.");
		}

		if (emailOtpService == null
				|| !emailOtpService.consumeVerificationToken(resolved.scope(), resolved.accountKey(), verificationToken)) {
			throw new TaskTitleException("Email OTP verification expired or invalid. Please verify OTP again.");
		}

		String encodedPassword = User.PASSWORD_ENCODER.encode(newPassword.trim());
		if (resolved.scope() == SingleSessionService.Scope.SUPERADMIN) {
			if (superAdminService != null) {
				superAdminService.resetSuperAdminPassword(resolved.accountKey(), encodedPassword);
			} else {
				com.rigel.user.model.SuperAdmin sa = resolved.superAdmin();
				sa.setPassword(encodedPassword);
				superAdminDao.saveSuperAdmin(sa);
			}
		} else {
			User user = resolved.user();
			user.setPassword(encodedPassword);
			userService.saveUser(user);
		}

		if (userDetailService != null) {
			userDetailService.evictUserFromCache(resolved.accountKey());
			userDetailService.evictUserFromCache(resolved.email());
		}
		if (singleSessionService != null) {
			singleSessionService.revokeActiveSession(resolved.scope(), resolved.accountKey(), tokenBlacklistService);
		}
		if (sessionActionToken != null && !sessionActionToken.isBlank() && emailOtpService != null) {
			emailOtpService.consumeSessionActionToken(resolved.scope(), resolved.accountKey(), sessionActionToken);
		}

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Password reset successfully and existing session cleared. Please login now.");
		response.put("data", Map.of("passwordReset", true, "scope", resolved.scope().name()));
		return ResponseEntity.ok(response);
	}

	@PostMapping({ "auth/session/force-logout", "auth/session/logout-all" })
	public ResponseEntity<Map<String, Object>> forceLogoutActiveSession(@RequestBody Map<String, String> body) {
		String verificationToken = body != null ? body.get("verificationToken") : null;
		String sessionActionToken = body != null ? body.get("sessionActionToken") : null;
		ResolvedAccount resolved = resolveAccountFromBody(body);

		boolean authorized = false;
		if (emailOtpService != null) {
			if (verificationToken != null && !verificationToken.isBlank()) {
				authorized = emailOtpService.consumeVerificationToken(resolved.scope(), resolved.accountKey(), verificationToken);
				if (authorized && sessionActionToken != null && !sessionActionToken.isBlank()) {
					emailOtpService.consumeSessionActionToken(resolved.scope(), resolved.accountKey(), sessionActionToken);
				}
			} else if (sessionActionToken != null && !sessionActionToken.isBlank()) {
				authorized = emailOtpService.consumeSessionActionToken(resolved.scope(), resolved.accountKey(), sessionActionToken);
			}
		}
		if (!authorized) {
			throw new TaskTitleException("Session logout verification expired or invalid. Please login again or verify Email OTP.");
		}

		boolean revoked = singleSessionService != null
				&& singleSessionService.revokeActiveSession(resolved.scope(), resolved.accountKey(), tokenBlacklistService);
		if (userDetailService != null) {
			userDetailService.evictUserFromCache(resolved.accountKey());
			userDetailService.evictUserFromCache(resolved.email());
		}

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "All active device sessions have been logged out. You can now login.");
		response.put("data", Map.of("revoked", revoked, "scope", resolved.scope().name()));
		return ResponseEntity.ok(response);
	}

	@GetMapping("auth/session/status")
	public ResponseEntity<Map<String, Object>> checkActiveSessionStatus() {
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", Map.of("active", true));
		return ResponseEntity.ok(response);
	}

	@PostMapping("auth/session/conflict-status")
	public ResponseEntity<Map<String, Object>> checkConflictSessionStatus(
			@RequestBody(required = false) Map<String, String> body) {
		String sessionActionToken = body != null ? body.get("sessionActionToken") : null;
		Map<String, Object> data = new HashMap<>();
		if (emailOtpService == null || sessionActionToken == null || sessionActionToken.trim().isEmpty()) {
			data.put("active", false);
			data.put("reason", "TOKEN_EXPIRED");
		} else {
			EmailOtpService.SessionActionContext ctx = emailOtpService.resolveSessionActionToken(sessionActionToken);
			if (ctx == null) {
				data.put("active", false);
				data.put("reason", "TOKEN_EXPIRED");
			} else {
				boolean hasActive = singleSessionService != null
						&& singleSessionService.hasActiveSession(ctx.scope(), ctx.accountKey());
				data.put("scope", ctx.scope().name());
				if (!hasActive) {
					data.put("active", false);
					data.put("reason", "SESSION_ENDED");
				} else {
					data.put("active", true);
				}
			}
		}
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}
	
	

	@GetMapping("/view/file")
	public ResponseEntity<Resource> viewFile(@RequestParam String path, @RequestParam String fileName)
			throws IOException {

		Path baseDir = Paths.get(UploadFileUtlity.getPath(path)).toAbsolutePath().normalize();
		Path filePath = baseDir.resolve(fileName).normalize();
		if (!filePath.startsWith(baseDir)) {
			return ResponseEntity.badRequest().build();
		}

		Resource resource = new UrlResource(filePath.toUri());
		if (!resource.exists() || !resource.isReadable()) {
			return ResponseEntity.notFound().build();
		}

		String contentType = Files.probeContentType(filePath);
		if (contentType == null) {
			contentType = "application/octet-stream";
		}

		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(contentType))
				.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
				.body(resource);
	}
	
	@PostMapping("/checkInternet")
	public ResponseEntity<Map<String, Object>> checkInternet() {
	    Map<String, Object> response = new HashMap<>();
	    response.put("status", "OK");
	    response.put("code", 200);
	    response.put("message", "Success");
	    return ResponseEntity.ok(response);
	}
	
	@PostMapping(value = "userSubscription")
	public ResponseEntity<Map<String, Object>> userSubscription(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		} else {
			String rawBranchCode = searchCriteria.getBranchCode();
			String optionalBranchCode = (rawBranchCode != null && !rawBranchCode.trim().isEmpty()) ? rawBranchCode.trim() : null;
			Long ownerId = searchCriteria.getOwnerId() != null ? searchCriteria.getOwnerId() : 0L;
			if (authSecurityHelper != null) {
				authSecurityHelper.requireAdminOwnerAccess(ownerId);
			}
			String subScriptionCode = searchCriteria.getSubscriptionCode();

			LocalDateTime now = LocalDateTime.now();

			// 1. Fetch all subscriptions for this owner to verify active and queued status
			List<UserSubscription> ownerSubs = subscriptionPlanService.userSubscriptionPlanList(
					SearchCriteria.builder().ownerId(searchCriteria.getOwnerId()).build()
			);

			// Check if a renewal is already queued
			UserSubscription existingQueuedSub = ownerSubs.stream()
					.filter(s -> s.isStatus() && (s.isQueued() || "QUEUED".equalsIgnoreCase(s.getQueueStatus())))
					.findFirst()
					.orElse(null);

			if (existingQueuedSub != null) {
				String activateDate = existingQueuedSub.getSubscriptionStartAt() != null
						? existingQueuedSub.getSubscriptionStartAt().toLocalDate().toString()
						: "next billing cycle";
				throw new BadGatewayRequest("A subscription renewal (" + existingQueuedSub.getSubscriptionName()
						+ ") is already queued for your account (scheduled to activate on " + activateDate
						+ "). Multiple renewals or new subscriptions are not allowed.");
			}

			// Check active subscription
			UserSubscription userSubscription = subscriptionPlanService.getSubscriptionPlanByOwnerId(ownerId);
			boolean queueNext = false;
			LocalDateTime activeEndAt = null;

			if (userSubscription != null && userSubscription.isStatus() && userSubscription.isActive() && !userSubscription.isQueued()) {
				activeEndAt = userSubscription.getSubscriptionEndAt();
				if (activeEndAt == null && userSubscription.getSubscriptionStartAt() != null) {
					int durationMonths = userSubscription.getMonth() > 0 ? userSubscription.getMonth()
							: (userSubscription.getSubscriptionDuration() > 0 ? userSubscription.getSubscriptionDuration() : 1);
					activeEndAt = userSubscription.getSubscriptionStartAt().plusMonths(durationMonths);
				}

				if (activeEndAt != null) {
					if (now.isAfter(activeEndAt)) {
						// Current subscription has expired
						userSubscription.setActive(false);
						userSubscription.setStatus(false);
						subscriptionPlanService.saveUserSubscriptionPlan(userSubscription);
						queueNext = false;
					} else if (now.isAfter(activeEndAt.minusMonths(1))) {
						// Within 1 month (30 days) of expiry -> allow 1 renewal cycle queued
						queueNext = true;
					} else {
						long daysLeft = java.time.temporal.ChronoUnit.DAYS.between(now.toLocalDate(), activeEndAt.toLocalDate());
						throw new BadGatewayRequest("You already have an active subscription valid until "
								+ activeEndAt.toLocalDate() + " (" + daysLeft + " days remaining). Renewal opens 30 days before expiry ("
								+ activeEndAt.minusMonths(1).toLocalDate() + "). New subscription is only allowed once.");
					}
				}
			}

			SubscriptionPlan subscriptionPlan = rolesManagementService.findBySubscriptionCode(subScriptionCode);
			if (subscriptionPlan == null) {
				throw new BadGatewayRequest("Invalid subscription Code.");
			}
			if (!subscriptionPlan.isStatus()) {
				throw new BadGatewayRequest("This subscription plan is currently inactive and cannot be purchased.");
			}

			// Resolve Coupon Code (explicit or from pre-created order transaction)
			String requestedCouponCode = searchCriteria.getCouponCode();
			if ((requestedCouponCode == null || requestedCouponCode.trim().isEmpty())
					&& searchCriteria.getRazorpayOrderId() != null && !searchCriteria.getRazorpayOrderId().trim().isEmpty()
					&& superAdminDao != null) {
				try {
					com.rigel.user.model.PaymentTransaction prevTx = superAdminDao
							.findPaymentTransactionByOrderId(searchCriteria.getRazorpayOrderId().trim());
					if (prevTx != null && prevTx.getCouponCode() != null && !prevTx.getCouponCode().trim().isEmpty()) {
						requestedCouponCode = prevTx.getCouponCode().trim();
					}
				} catch (Exception ignored) {}
			}

			double originalAmount = subscriptionPlan.getTotalAmount();
			double discountAmount = 0.0;
			double payableAmount = originalAmount;
			String appliedCouponCode = null;

			if (requestedCouponCode != null && !requestedCouponCode.trim().isEmpty()) {
				if (discountCouponService == null) {
					throw new BadGatewayRequest("Discount coupon service is unavailable.");
				}
				Map<String, Object> calc = discountCouponService.validateAndCalculate(requestedCouponCode, ownerId, subscriptionPlan);
				appliedCouponCode = String.valueOf(calc.get("couponCode"));
				originalAmount = ((Number) calc.get("originalAmount")).doubleValue();
				discountAmount = ((Number) calc.get("discountAmount")).doubleValue();
				payableAmount = ((Number) calc.get("finalAmount")).doubleValue();
			}

			// If payment details are not passed and the plan requires payment, initiate Razorpay Order
			if ((searchCriteria.getRazorpayPaymentId() == null || searchCriteria.getRazorpayPaymentId().trim().isEmpty())
					&& payableAmount > 0) {
				Map<String, String> notes = new HashMap<>();
				notes.put("userId", String.valueOf(ownerId));
				if (optionalBranchCode != null) {
					notes.put("branchCode", optionalBranchCode);
				}
				notes.put("subscriptionCode", subScriptionCode);
				notes.put("subscriptionName", subscriptionPlan.getSubscriptionName());
				notes.put("isQueued", String.valueOf(queueNext));
				if (appliedCouponCode != null) {
					notes.put("couponCode", appliedCouponCode);
					notes.put("originalAmount", String.valueOf(originalAmount));
					notes.put("discountAmount", String.valueOf(discountAmount));
				}

				Map<String, Object> orderDetails = razorpayService.createOrder(
						payableAmount,
						"sub_" + ownerId + "_" + System.currentTimeMillis(),
						"INR",
						notes
				);

				// Pre-create PaymentTransaction
				if (superAdminDao != null) {
					try {
						superAdminDao.savePaymentTransaction(com.rigel.user.model.PaymentTransaction.builder()
								.ownerId(ownerId)
								.branchCode(optionalBranchCode)
								.subscriptionCode(subScriptionCode)
								.subscriptionName(subscriptionPlan.getSubscriptionName())
								.orderId(String.valueOf(orderDetails.get("orderId")))
								.amount(payableAmount)
								.originalAmount(originalAmount)
								.discountAmount(discountAmount)
								.couponCode(appliedCouponCode)
								.currency("INR")
								.status("CREATED")
								.gateway("RAZORPAY")
								.createdAt(now)
								.updatedAt(now)
								.build());
					} catch (Exception ignored) {}
				}

				data.put("razorpayOrder", orderDetails);
				data.put("orderId", orderDetails.get("orderId"));
				data.put("amount", payableAmount);
				data.put("originalAmount", originalAmount);
				data.put("discountAmount", discountAmount);
				data.put("finalAmount", payableAmount);
				data.put("couponCode", appliedCouponCode);
				data.put("amountInPaise", orderDetails.get("amount"));
				data.put("currency", orderDetails.get("currency"));
				data.put("keyId", razorpayService.getKeyId());
				data.put("subscriptionCode", subScriptionCode);
				data.put("subscriptionName", subscriptionPlan.getSubscriptionName());
				data.put("paymentRequired", true);
				data.put("isQueued", queueNext);
				if (queueNext && activeEndAt != null) {
					data.put("effectiveStartDate", activeEndAt.toLocalDate().toString());
				}

				response.put("data", data);
				response.put("status", "OK");
				response.put("code", "200");
				response.put("message", "Razorpay order created successfully. Please complete the payment to activate subscription.");
				return new ResponseEntity<>(response, HttpStatus.OK);
			}

			// If payment details are provided, verify payment signature
			if (searchCriteria.getRazorpayPaymentId() != null && !searchCriteria.getRazorpayPaymentId().trim().isEmpty()) {
				boolean verified = razorpayService.verifyPaymentSignature(
						searchCriteria.getRazorpayOrderId(),
						searchCriteria.getRazorpayPaymentId(),
						searchCriteria.getRazorpaySignature()
				);
				if (!verified) {
					throw new BadGatewayRequest("Invalid Razorpay payment signature. Payment verification failed.");
				}
			}

			String finalOrderId = searchCriteria.getRazorpayOrderId();
			String finalPaymentId = searchCriteria.getRazorpayPaymentId();
			String finalSignature = searchCriteria.getRazorpaySignature();
			String gatewayUsed = "RAZORPAY";
			if (payableAmount <= 0 && appliedCouponCode != null
					&& (finalPaymentId == null || finalPaymentId.trim().isEmpty())) {
				String shortId = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
				finalOrderId = "COUPON-ORD-" + shortId;
				finalPaymentId = "COUPON-" + appliedCouponCode + "-" + shortId;
				finalSignature = "COUPON_100_OFF";
				gatewayUsed = "COUPON";
			}

			int planMonths = subscriptionPlan.getMonth() > 0 ? subscriptionPlan.getMonth() : 1;
			LocalDateTime startAt = queueNext && activeEndAt != null ? activeEndAt : now;
			LocalDateTime endAt = startAt.plusMonths(planMonths);

			SubscriptionPlanDto subscription = objectMapper.convertValue(subscriptionPlan, SubscriptionPlanDto.class);
			UserSubscription userSubscriptionNew = objectMapper.convertValue(subscription, UserSubscription.class);
			userSubscriptionNew.setTabId(subscriptionPlan.getTabId());
			userSubscriptionNew.setAllowedApiList(subscriptionPlan.getAllowedApiList());
			userSubscriptionNew.setId(null);
			userSubscriptionNew.setCreatedAt(now);
			userSubscriptionNew.setSubscriptionStartAt(startAt);
			userSubscriptionNew.setSubscriptionEndAt(endAt);
			userSubscriptionNew.setSubscriptionDuration(planMonths);
			userSubscriptionNew.setOwnerId(ownerId);
			userSubscriptionNew.setActive(!queueNext);
			userSubscriptionNew.setStatus(true);
			userSubscriptionNew.setQueued(queueNext);
			userSubscriptionNew.setQueueStatus(queueNext ? "QUEUED" : "ACTIVE");
			userSubscriptionNew.setTotalAmount(payableAmount);
			userSubscriptionNew.setOriginalAmount(originalAmount);
			userSubscriptionNew.setDiscountAmount(discountAmount);
			userSubscriptionNew.setCouponCode(appliedCouponCode);
			userSubscriptionNew.setRazorpayOrderId(finalOrderId);
			userSubscriptionNew.setRazorpayPaymentId(finalPaymentId);
			userSubscriptionNew.setRazorpaySignature(finalSignature);
			userSubscriptionNew.setPaymentStatus("SUCCESS");

			userSubscriptionNew = subscriptionPlanService.saveUserSubscriptionPlan(userSubscriptionNew);
			UserSubscriptionDto userSubscriptionDto = objectMapper.convertValue(userSubscriptionNew, UserSubscriptionDto.class);
			data.put("userSubscription", userSubscriptionDto);
			data.put("isQueued", queueNext);
			data.put("startDate", startAt.toLocalDate().toString());
			data.put("expiryDate", endAt.toLocalDate().toString());

			if (appliedCouponCode != null && discountCouponService != null) {
				try {
					discountCouponService.recordRedemption(appliedCouponCode, ownerId, optionalBranchCode,
							userSubscriptionNew, gatewayUsed, finalPaymentId);
				} catch (Exception ignored) {}
			}

			// Save or update payment transaction (generates unique FY Invoice No on SUCCESS)
			if (superAdminDao != null) {
				try {
					com.rigel.user.model.PaymentTransaction existingTx = (finalOrderId != null && !finalOrderId.trim().isEmpty())
							? superAdminDao.findPaymentTransactionByOrderId(finalOrderId)
							: null;
					com.rigel.user.model.PaymentTransaction savedTx;
					if (existingTx != null) {
						existingTx.setSubscriptionId(userSubscriptionNew.getId());
						existingTx.setPaymentId(finalPaymentId);
						existingTx.setAmount(payableAmount);
						existingTx.setOriginalAmount(originalAmount);
						existingTx.setDiscountAmount(discountAmount);
						existingTx.setCouponCode(appliedCouponCode);
						existingTx.setStatus("SUCCESS");
						existingTx.setPaymentTimestamp(now);
						existingTx.setUpdatedAt(now);
						savedTx = superAdminDao.savePaymentTransaction(existingTx);
					} else {
						savedTx = superAdminDao.savePaymentTransaction(com.rigel.user.model.PaymentTransaction.builder()
								.ownerId(ownerId)
								.branchCode(optionalBranchCode)
								.subscriptionId(userSubscriptionNew.getId())
								.subscriptionCode(subScriptionCode)
								.subscriptionName(subscriptionPlan.getSubscriptionName())
								.orderId(finalOrderId)
								.paymentId(finalPaymentId)
								.paymentTimestamp(now)
								.amount(payableAmount)
								.originalAmount(originalAmount)
								.discountAmount(discountAmount)
								.couponCode(appliedCouponCode)
								.currency("INR")
								.status("SUCCESS")
								.gateway(gatewayUsed)
								.createdAt(now)
								.updatedAt(now)
								.build());
					}
					if (savedTx != null && savedTx.getInvoiceNumber() != null) {
						userSubscriptionNew.setInvoiceNumber(savedTx.getInvoiceNumber());
						userSubscriptionNew.setInvoiceDate(savedTx.getInvoiceDate());
						userSubscriptionNew = subscriptionPlanService.saveUserSubscriptionPlan(userSubscriptionNew);
						userSubscriptionDto.setInvoiceNumber(savedTx.getInvoiceNumber());
						userSubscriptionDto.setInvoiceDate(savedTx.getInvoiceDate());
						userSubscriptionDto.setRazorpayOrderId(finalOrderId);
						userSubscriptionDto.setRazorpayPaymentId(finalPaymentId);
						data.put("userSubscription", userSubscriptionDto);
						data.put("invoiceNumber", savedTx.getInvoiceNumber());
						data.put("invoiceDate", savedTx.getInvoiceDate());
					}
				} catch (Exception ignored) {}
			}

			// Audit Log
			UserSubscriptionLog userSubscriptionLog = objectMapper.convertValue(userSubscriptionNew, UserSubscriptionLog.class);
			userSubscriptionLog.setId(null);
			subscriptionPlanService.saveUserSubscriptionLogPlan(userSubscriptionLog);

			response.put("data", data);
			response.put("status", "CREATED");
			response.put("code", "201");
			response.put("message", queueNext
					? "Subscription has been queued successfully. It will activate on " + startAt.toLocalDate() + "."
					: "Subscription has been activated successfully.");
			return new ResponseEntity<>(response, HttpStatus.CREATED);
		}
	}

	@PostMapping(value = "createSubscriptionOrder")
	public ResponseEntity<Map<String, Object>> createSubscriptionOrder(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		if (searchCriteria == null) {
			throw new BadGatewayRequest("Invalid Request");
		} else if (result.hasFieldErrors()) {
			throw new BadGatewayRequest(result.getFieldError().getDefaultMessage());
		}

		String rawBranchCode = searchCriteria.getBranchCode();
		String optionalBranchCode = (rawBranchCode != null && !rawBranchCode.trim().isEmpty()) ? rawBranchCode.trim() : null;
		Long ownerId = searchCriteria.getOwnerId() != null ? searchCriteria.getOwnerId() : 0L;
		if (authSecurityHelper != null) {
			authSecurityHelper.requireAdminOwnerAccess(ownerId);
		}
		String subScriptionCode = searchCriteria.getSubscriptionCode();

		UserSubscription userSubscription = subscriptionPlanService.getSubscriptionPlanByOwnerId(ownerId);
		LocalDateTime now = LocalDateTime.now();
		boolean queueNext = false;
		LocalDateTime activeEndAt = null;

		if (userSubscription != null && userSubscription.isStatus() && userSubscription.isActive() && !userSubscription.isQueued()) {
			activeEndAt = userSubscription.getSubscriptionEndAt();
			if (activeEndAt == null && userSubscription.getSubscriptionStartAt() != null) {
				int durationMonths = userSubscription.getMonth() > 0 ? userSubscription.getMonth()
						: (userSubscription.getSubscriptionDuration() > 0 ? userSubscription.getSubscriptionDuration() : 1);
				activeEndAt = userSubscription.getSubscriptionStartAt().plusMonths(durationMonths);
			}

			if (activeEndAt != null) {
				if (now.isAfter(activeEndAt)) {
					userSubscription.setActive(false);
					userSubscription.setStatus(false);
					subscriptionPlanService.saveUserSubscriptionPlan(userSubscription);
				} else if (now.isAfter(activeEndAt.minusMonths(1)) || Boolean.TRUE.equals(searchCriteria.getIsQueued())) {
					queueNext = true;
				} else {
					throw new BadGatewayRequest("You already have an active subscription valid until "
							+ activeEndAt.toLocalDate() + ". Renewal starts 1 month before expiry ("
							+ activeEndAt.minusMonths(1).toLocalDate() + "), or you may queue your next subscription.");
				}
			}
		}

		SubscriptionPlan subscriptionPlan = rolesManagementService.findBySubscriptionCode(subScriptionCode);
		if (subscriptionPlan == null) {
			throw new BadGatewayRequest("Invalid subscription Code.");
		}
		if (!subscriptionPlan.isStatus()) {
			throw new BadGatewayRequest("This subscription plan is currently inactive and cannot be purchased.");
		}

		double originalAmount = subscriptionPlan.getTotalAmount();
		double discountAmount = 0.0;
		double payableAmount = originalAmount;
		String appliedCouponCode = null;
		if (searchCriteria.getCouponCode() != null && !searchCriteria.getCouponCode().trim().isEmpty()) {
			if (discountCouponService == null) {
				throw new BadGatewayRequest("Discount coupon service is unavailable.");
			}
			Map<String, Object> calc = discountCouponService.validateAndCalculate(
					searchCriteria.getCouponCode(), ownerId, subscriptionPlan);
			appliedCouponCode = String.valueOf(calc.get("couponCode"));
			originalAmount = ((Number) calc.get("originalAmount")).doubleValue();
			discountAmount = ((Number) calc.get("discountAmount")).doubleValue();
			payableAmount = ((Number) calc.get("finalAmount")).doubleValue();
		}

		Map<String, String> notes = new HashMap<>();
		notes.put("userId", String.valueOf(ownerId));
		if (optionalBranchCode != null) {
			notes.put("branchCode", optionalBranchCode);
		}
		notes.put("subscriptionCode", subScriptionCode);
		notes.put("subscriptionName", subscriptionPlan.getSubscriptionName());
		notes.put("isQueued", String.valueOf(queueNext));
		if (appliedCouponCode != null) {
			notes.put("couponCode", appliedCouponCode);
			notes.put("originalAmount", String.valueOf(originalAmount));
			notes.put("discountAmount", String.valueOf(discountAmount));
		}

		Map<String, Object> orderDetails = razorpayService.createOrder(
				payableAmount,
				"sub_" + ownerId + "_" + System.currentTimeMillis(),
				"INR",
				notes
		);

		// Record in PaymentTransaction as CREATED
		if (superAdminDao != null) {
			try {
				superAdminDao.savePaymentTransaction(com.rigel.user.model.PaymentTransaction.builder()
						.ownerId(ownerId)
						.branchCode(optionalBranchCode)
						.subscriptionCode(subScriptionCode)
						.subscriptionName(subscriptionPlan.getSubscriptionName())
						.orderId(String.valueOf(orderDetails.get("orderId")))
						.amount(payableAmount)
						.originalAmount(originalAmount)
						.discountAmount(discountAmount)
						.couponCode(appliedCouponCode)
						.currency("INR")
						.status("CREATED")
						.gateway("RAZORPAY")
						.createdAt(now)
						.updatedAt(now)
						.build());
			} catch (Exception ignored) {}
		}

		data.put("razorpayOrder", orderDetails);
		data.put("orderId", orderDetails.get("orderId"));
		data.put("amount", payableAmount);
		data.put("originalAmount", originalAmount);
		data.put("discountAmount", discountAmount);
		data.put("finalAmount", payableAmount);
		data.put("couponCode", appliedCouponCode);
		data.put("amountInPaise", orderDetails.get("amount"));
		data.put("currency", orderDetails.get("currency"));
		data.put("keyId", razorpayService.getKeyId());
		data.put("subscriptionCode", subScriptionCode);
		data.put("subscriptionName", subscriptionPlan.getSubscriptionName());
		data.put("isQueued", queueNext);
		if (queueNext && activeEndAt != null) {
			data.put("effectiveStartDate", activeEndAt.toLocalDate().toString());
		}

		response.put("data", data);
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Razorpay order created successfully.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@PostMapping(value = "coupons/available")
	public ResponseEntity<Map<String, Object>> getAvailableCoupons(
			@RequestBody(required = true) Map<String, Object> body) {
		Object rawOwnerId = body != null ? (body.get("ownerId") != null ? body.get("ownerId") : body.get("userId")) : null;
		if (rawOwnerId == null) {
			throw new BadGatewayRequest("ownerId is required.");
		}
		Long ownerId = Long.parseLong(String.valueOf(rawOwnerId).trim());
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(ownerId);
		}
		String subscriptionCode = body.get("subscriptionCode") != null
				? String.valueOf(body.get("subscriptionCode")).trim()
				: null;

		List<Map<String, Object>> coupons = discountCouponService != null
				? discountCouponService.getAvailableCouponsForOwner(ownerId, subscriptionCode)
				: Collections.emptyList();

		Map<String, Object> data = new HashMap<>();
		data.put("coupons", coupons);
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "coupons/validate")
	public ResponseEntity<Map<String, Object>> validateCoupon(
			@RequestBody(required = true) Map<String, Object> body) {
		Object rawOwnerId = body != null ? (body.get("ownerId") != null ? body.get("ownerId") : body.get("userId")) : null;
		if (rawOwnerId == null || body.get("subscriptionCode") == null
				|| body.get("couponCode") == null) {
			throw new BadGatewayRequest("ownerId, subscriptionCode, and couponCode are required.");
		}
		if (discountCouponService == null) {
			throw new BadGatewayRequest("Discount coupon service is unavailable.");
		}
		Long ownerId = Long.parseLong(String.valueOf(rawOwnerId).trim());
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(ownerId);
		}
		String subscriptionCode = String.valueOf(body.get("subscriptionCode")).trim();
		String couponCode = String.valueOf(body.get("couponCode")).trim();

		SubscriptionPlan subscriptionPlan = rolesManagementService.findBySubscriptionCode(subscriptionCode);
		if (subscriptionPlan == null) {
			throw new BadGatewayRequest("Invalid subscription plan code.");
		}

		Map<String, Object> calc = discountCouponService.validateAndCalculate(couponCode, ownerId, subscriptionPlan);
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", calc.get("message"));
		response.put("data", calc);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "custom-offers/list")
	public ResponseEntity<Map<String, Object>> listOwnerCustomOffers(
			@RequestBody(required = true) Map<String, Object> body) {
		Object rawOwnerId = body != null ? (body.get("ownerId") != null ? body.get("ownerId") : body.get("userId")) : null;
		if (rawOwnerId == null) {
			throw new BadGatewayRequest("ownerId is required.");
		}
		Long ownerId = Long.parseLong(String.valueOf(rawOwnerId).trim());
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(ownerId);
		}
		List<Map<String, Object>> offers = customPaymentOfferService != null
				? customPaymentOfferService.getOwnerOffers(ownerId)
				: Collections.emptyList();

		Map<String, Object> data = new HashMap<>();
		data.put("offers", offers);
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "custom-offers/pay")
	public ResponseEntity<Map<String, Object>> initiateCustomOfferPayment(
			@RequestBody(required = true) Map<String, Object> body) {
		Object rawOwnerId = body != null ? (body.get("ownerId") != null ? body.get("ownerId") : body.get("userId")) : null;
		if (rawOwnerId == null || body.get("offerId") == null
				|| body.get("branchCode") == null) {
			throw new BadGatewayRequest("ownerId, offerId, and branchCode are required.");
		}
		if (customPaymentOfferService == null) {
			throw new BadGatewayRequest("Custom offer service is unavailable.");
		}
		Long ownerId = Long.parseLong(String.valueOf(rawOwnerId).trim());
		if (authSecurityHelper != null) {
			authSecurityHelper.requireAdminOwnerAccess(ownerId);
		}
		String offerId = String.valueOf(body.get("offerId")).trim();
		if (offerId.isEmpty()) {
			throw new BadGatewayRequest("offerId is required.");
		}
		String branchCode = String.valueOf(body.get("branchCode")).trim();

		Map<String, Object> data = customPaymentOfferService.initiateOfferPayment(ownerId, offerId, branchCode);
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Razorpay order created for service offer.");
		response.put("data", data);
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "custom-offers/verify")
	public ResponseEntity<Map<String, Object>> verifyCustomOfferPayment(
			@RequestBody(required = true) Map<String, Object> body) {
		Object rawOwnerId = body != null ? (body.get("ownerId") != null ? body.get("ownerId") : body.get("userId")) : null;
		if (rawOwnerId == null || body.get("offerId") == null
				|| body.get("razorpayOrderId") == null || body.get("razorpayPaymentId") == null
				|| body.get("razorpaySignature") == null) {
			throw new BadGatewayRequest("ownerId, offerId, and Razorpay verification fields are required.");
		}
		if (customPaymentOfferService == null) {
			throw new BadGatewayRequest("Custom offer service is unavailable.");
		}
		Long ownerId = Long.parseLong(String.valueOf(rawOwnerId).trim());
		if (authSecurityHelper != null) {
			authSecurityHelper.requireAdminOwnerAccess(ownerId);
		}
		String offerId = String.valueOf(body.get("offerId")).trim();
		if (offerId.isEmpty()) {
			throw new BadGatewayRequest("offerId is required.");
		}
		String branchCode = body.get("branchCode") != null ? String.valueOf(body.get("branchCode")).trim() : null;
		String orderId = String.valueOf(body.get("razorpayOrderId")).trim();
		String paymentId = String.valueOf(body.get("razorpayPaymentId")).trim();
		String signature = String.valueOf(body.get("razorpaySignature")).trim();

		Map<String, Object> data = customPaymentOfferService.verifyOfferPayment(
				ownerId, offerId, branchCode, orderId, paymentId, signature);
		Map<String, Object> response = new HashMap<>();
		response.put("status", "CREATED");
		response.put("code", "201");
		response.put("message", String.valueOf(data.getOrDefault("message", "Offer payment verified!")));
		response.put("data", data);
		return new ResponseEntity<>(response, HttpStatus.CREATED);
	}

	@PostMapping(value = "subscriptionEligibility")
	public ResponseEntity<Map<String, Object>> subscriptionEligibility(
			@RequestBody(required = true) SearchCriteria searchCriteria) {
		Map<String, Object> response = new HashMap<>();
		Map<String, Object> data = new HashMap<>();

		Long ownerId = searchCriteria.getOwnerId() != null ? searchCriteria.getOwnerId() : 0L;
		if (authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(ownerId);
		}
		Map<String, Object> summary = subscriptionPlanService.buildSubscriptionSummary(ownerId);
		boolean hasActive = Boolean.TRUE.equals(summary.get("hasActiveSubscription"));
		UserSubscription sub = subscriptionPlanService.getSubscriptionPlanByOwnerId(ownerId);
		LocalDateTime now = LocalDateTime.now();

		data.put("multipleBranch", Boolean.TRUE.equals(summary.get("multipleBranch")));
		data.put("allowLowStockAlert", Boolean.TRUE.equals(summary.get("allowLowStockAlert")));
		data.put("branchCount", summary.get("branchCount"));
		data.put("perBranchUser", summary.get("perBranchUser"));
		data.put("allowMultiUserLogin", summary.get("allowMultiUserLogin"));
		data.put("totalUserCount", summary.get("totalUserCount"));
		data.put("employeeCount", summary.get("employeeCount"));
		data.put("allowedPageCount", summary.get("allowedPageCount"));
		data.put("expired", summary.get("expired"));
		data.put("message", summary.get("message"));

		if (hasActive && sub != null) {
			LocalDateTime endAt = sub.getSubscriptionEndAt();
			if (endAt == null && sub.getSubscriptionStartAt() != null) {
				int m = sub.getMonth() > 0 ? sub.getMonth() : (sub.getSubscriptionDuration() > 0 ? sub.getSubscriptionDuration() : 1);
				endAt = sub.getSubscriptionStartAt().plusMonths(m);
			}

			long daysRemaining = 0;
			if (endAt != null) {
				daysRemaining = java.time.temporal.ChronoUnit.DAYS.between(now.toLocalDate(), endAt.toLocalDate());
			}

			boolean canRenew = endAt == null || now.isAfter(endAt.minusMonths(1)) || now.isAfter(endAt);
			data.put("hasActiveSubscription", true);
			data.put("currentPlanName", sub.getSubscriptionName());
			data.put("currentPlanCode", sub.getSubscriptionCode());
			data.put("startDate", sub.getSubscriptionStartAt());
			data.put("expiryDate", endAt);
			data.put("daysRemaining", Math.max(0, daysRemaining));
			data.put("canRenew", canRenew);
			data.put("canQueue", true);
			data.put("renewalWindowStartDate", endAt != null ? endAt.minusMonths(1).toLocalDate().toString() : now.toLocalDate().toString());
		} else {
			data.put("hasActiveSubscription", false);
			data.put("canRenew", true);
			data.put("canQueue", false);
			data.put("daysRemaining", 0);
		}

		response.put("data", data);
		response.put("status", "OK");
		response.put("code", "200");
		return ResponseEntity.ok(response);
	}

	@PostMapping(value = "verifySubscriptionPayment")
	public ResponseEntity<Map<String, Object>> verifySubscriptionPayment(
			@RequestBody(required = true) @Valid SearchCriteria searchCriteria, BindingResult result,
			HttpServletRequest request) {
		return userSubscription(searchCriteria, result, request);
	}

	@PostMapping(value = "razorpay/webhook")
	public ResponseEntity<Map<String, Object>> razorpayWebhook(
			@RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
			@RequestBody(required = false) String payload) {
		Map<String, Object> response = new HashMap<>();
		logger.info("Received Razorpay Webhook notification");

		boolean isValid = razorpayService.verifyWebhookSignature(payload, signature);
		if (!isValid) {
			logger.warn("Invalid Razorpay webhook signature");
			response.put("status", "BAD_REQUEST");
			response.put("code", "400");
			response.put("message", "Invalid webhook signature");
			return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
		}

		logger.info("Razorpay webhook signature verified successfully. Payload: {}", payload);
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Webhook received and verified successfully.");
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	private User authenticateUser(HttpServletRequest request) {
		String authHeader = request.getHeader("Authorization");
		if (authHeader == null || !authHeader.startsWith("Bearer ")) {
			throw new BadGatewayRequest("Missing or invalid Authorization header.");
		}
		String token = authHeader.substring(7);
		try {
			String username = jwtTokenUtil.getUsernameFromToken(token);
			if (username == null) {
				throw new BadGatewayRequest("Invalid token.");
			}
			User user = userService.findUserByEmailId(username, 0L);
			if (user == null && !username.endsWith("|admin")) {
				user = userService.findUserByEmailId(username + "|admin", 0L);
			}
			if (user == null) {
				throw new BadGatewayRequest("User not found.");
			}
			return user;
		} catch (Exception e) {
			throw new BadGatewayRequest("Invalid or expired session.");
		}
	}

	@PutMapping(value = "language")
	public ResponseEntity<Map<String, Object>> updatePersonalLanguage(
			@RequestBody Map<String, String> body, HttpServletRequest request) {
		User user = authenticateUser(request);
		String role = (user.getRole() != null) ? user.getRole().trim().toLowerCase() : "";
		boolean isOwner = "admin".equals(role)
				|| user.getOwnerId() == null
				|| user.getOwnerId() <= 0L
				|| java.util.Objects.equals(user.getOwnerId(), user.getId());
		if (!isOwner) {
			throw new BadGatewayRequest("Child users cannot change language. Language is managed by assigned branch.");
		}

		String langCode = body.get("language");
		if (langCode == null || langCode.trim().isEmpty()) {
			throw new BadGatewayRequest("Language code is required.");
		}

		User updated = languageService.updateOwnerPersonalLanguage(user.getId(), langCode.trim());
		Map<String, Object> langInfo = languageService.resolveLanguage(updated, null);

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Personal language updated successfully to " + langInfo.get("languageName") + ".");
		response.put("data", langInfo);
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@PostMapping(value = "language/reset")
	public ResponseEntity<Map<String, Object>> resetPersonalLanguage(HttpServletRequest request) {
		User user = authenticateUser(request);
		String role = (user.getRole() != null) ? user.getRole().trim().toLowerCase() : "";
		boolean isOwner = "admin".equals(role)
				|| user.getOwnerId() == null
				|| user.getOwnerId() <= 0L
				|| java.util.Objects.equals(user.getOwnerId(), user.getId());
		if (!isOwner) {
			throw new BadGatewayRequest("Child users cannot change language. Language is managed by assigned branch.");
		}

		User updated = languageService.resetOwnerPersonalLanguage(user.getId());
		Map<String, Object> langInfo = languageService.resolveLanguage(updated, null);

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("message", "Language reset to account default (" + langInfo.get("languageName") + ").");
		response.put("data", langInfo);
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@GetMapping(value = "language/current")
	public ResponseEntity<Map<String, Object>> getCurrentLanguage(HttpServletRequest request) {
		try {
			User user = authenticateUser(request);
			OfficeBranch branch = null;
			if (user.getBranchCode() != null && !user.getBranchCode().trim().isEmpty()) {
				try {
					branch = superAdminDao.getBranchByCode(user.getBranchCode().trim());
				} catch (Exception ignored) {}
			}
			Map<String, Object> langInfo = languageService.resolveLanguage(user, branch);
			Map<String, Object> response = new HashMap<>();
			response.put("status", "OK");
			response.put("code", "200");
			response.put("data", langInfo);
			return new ResponseEntity<>(response, HttpStatus.OK);
		} catch (Exception e) {
			Map<String, Object> response = new HashMap<>();
			response.put("status", "OK");
			response.put("code", "200");
			Map<String, Object> fallback = new HashMap<>();
			fallback.put("language", "en");
			fallback.put("languageName", "English");
			fallback.put("isRtl", false);
			response.put("data", fallback);
			return new ResponseEntity<>(response, HttpStatus.OK);
		}
	}

	@GetMapping(value = "languages")
	public ResponseEntity<Map<String, Object>> getLanguages() {
		List<LanguageMaster> languages = languageService.getActiveLanguages();
		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", languages);
		return new ResponseEntity<>(response, HttpStatus.OK);
	}

	@GetMapping(value = "company-billing-info")
	public ResponseEntity<Map<String, Object>> getCompanyBillingInfo(
			@RequestParam(required = false) Long ownerId,
			@RequestParam(required = false) Long userId) {
		com.rigel.user.model.SuperAdmin admin = null;
		if (superAdminDao != null) {
			try {
				admin = superAdminDao.findByUsername("superadmin");
			} catch (Exception ignored) {}
		}
		String gstin = (admin != null && admin.getGstin() != null && !admin.getGstin().trim().isEmpty())
				? admin.getGstin().trim()
				: com.rigel.user.model.SuperAdmin.DEFAULT_GSTIN;
		String email = "support@qunicapp.com";
		if (admin != null && admin.getEmail() != null && !admin.getEmail().trim().isEmpty()) {
			email = admin.getEmail().trim();
		}

		Map<String, Object> info = new HashMap<>();
		info.put("legalName", "Rigel Automation");
		info.put("companyName", "Rigel Automation");
		info.put("brandLine", "QunicApp - a product of Rigel Automation");
		info.put("gstin", gstin);
		info.put("address", "Sahibzada Ajit Singh Nagar, Mohali, Punjab - 160055, India");
		info.put("state", "Punjab");
		info.put("stateCode", "03");
		info.put("email", email);
		info.put("phone", "+91 98729 04782");

		Long effectiveId = ownerId != null ? ownerId : userId;
		if (effectiveId != null && effectiveId > 0L && authSecurityHelper != null) {
			authSecurityHelper.requireOwnerAccess(effectiveId);
		}
		if (effectiveId != null && effectiveId > 0L && superAdminDao != null) {
			try {
				User owner = superAdminDao.getOwnerById(effectiveId);
				if (owner != null) {
					Map<String, Object> customer = new HashMap<>();
					customer.put("id", owner.getId());
					customer.put("name", owner.getName());
					String rawEmail = owner.getEmail_id() != null ? owner.getEmail_id() : "";
					customer.put("email", rawEmail.contains("|") ? rawEmail.split("\\|")[0].trim() : rawEmail.trim());
					String rawMobile = owner.getMobile_no() != null ? owner.getMobile_no() : "";
					customer.put("mobile", rawMobile.contains("|") ? rawMobile.split("\\|")[0].trim() : rawMobile.trim());
					info.put("customer", customer);
				}
			} catch (Exception ignored) {}
		}

		Map<String, Object> response = new HashMap<>();
		response.put("status", "OK");
		response.put("code", "200");
		response.put("data", info);
		return new ResponseEntity<>(response, HttpStatus.OK);
	}
}
