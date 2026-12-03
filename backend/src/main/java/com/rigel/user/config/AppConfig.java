package com.rigel.user.config;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Properties;

import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.rigel.user.util.Constaints;


@Configuration
public class AppConfig implements WebMvcConfigurer {

	@Autowired
	HeadersInterceptors headersInterceptors;

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		registry.addMapping("/**")
				.allowedOriginPatterns("*")
				.allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
				.allowedHeaders("*")
				.exposedHeaders("Authorization", "Content-Type", "multipleBranch", "branchCode")
				.allowCredentials(true)
				.maxAge(3600);
	}

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {

		registry.addResourceHandler("/logo/**").addResourceLocations("file:" + Constaints.LOGO_PATH);
//		registry.addResourceHandler("/uploads/**").addResourceLocations("file:" + uploadPath + "/");
	}

	@Bean
	public ModelMapper modelMapper() {
		ModelMapper mapper = new ModelMapper();
//		mapper.setVisibility(
//				((Object) mapper)
////				.getSerializationConfig()
//				.getDefaultVisibilityChecker()
////				withFieldVisibility(JsonAutoDetect.Visibility.ANY)
//                .withGetterVisibility(JsonAutoDetect.Visibility.NONE)
//                .withSetterVisibility(JsonAutoDetect.Visibility.NONE)
//                .withCreatorVisibility(JsonAutoDetect.Visibility.NONE));
		return mapper;
	}

	@Override
	public void addInterceptors(InterceptorRegistry registry) {
		registry.addInterceptor(headersInterceptors);
	}
	
	@Value("${mail.host:smtp.gmail.com}")
	private String mailHost;

	@Value("${mail.port:587}")
	private int mailPort;

	@Value("${mail.username:rameshjavadeveloper.sb@gmail.com}")
	private String mailUsername;

	@Value("${mail.password:gazm jyaz quto egpu}")
	private String mailPassword;

	@Value("${mail.ssl:false}")
	private boolean mailSsl;

	@Bean
	public JavaMailSender javaMailService() {
	    JavaMailSenderImpl mailSender = new JavaMailSenderImpl();

	    mailSender.setHost(mailHost);
	    mailSender.setPort(mailPort);
	    mailSender.setUsername(mailUsername);
	    mailSender.setPassword(mailPassword);

	    Properties props = mailSender.getJavaMailProperties();
	    props.put("mail.transport.protocol", "smtp");
	    props.put("mail.smtp.auth", "true");
	    if (mailSsl) {
	        props.put("mail.smtp.ssl.enable", "true");
	        props.put("mail.smtp.ssl.trust", mailHost);
	    } else {
	        props.put("mail.smtp.starttls.enable", "true");
	    }
	    props.put("mail.smtp.connectiontimeout", "8000");
	    props.put("mail.smtp.timeout", "8000");
	    props.put("mail.debug", "false");

	    return mailSender;
	}
	
//	@Bean
//	public JavaMailSender javaMailService() {
//	    JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
//	    mailSender.setHost("mail.rigelautomation.com");
//	    mailSender.setPort(465);
//
//	    mailSender.setUsername("info@rigelautomation.com");
//	    mailSender.setPassword("Rigel@2026@@");
//
//	    Properties props = mailSender.getJavaMailProperties();
//	    props.put("mail.transport.protocol", "smtp");
//	    props.put("mail.smtp.auth", "true");
//	    props.put("mail.smtp.ssl.enable", "true");
//	    props.put("mail.smtp.ssl.trust", "mail.rigelautomation.com");
//
//	    return mailSender;
//	}
}
