package com.rigel.user.serviceimpl;

import java.util.concurrent.CompletableFuture;

import jakarta.mail.internet.MimeMessage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    @Value("${mail.from:}")
    private String configuredFrom;

//	@Autowired
    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendHtmlEmail(String toEmail,String licenceKey,String username,String password,String software) throws Exception {

        MimeMessage message = mailSender.createMimeMessage();

        MimeMessageHelper helper = new MimeMessageHelper(message, true);

        helper.setTo(toEmail);
        helper.setSubject("QunicApp Team");

        // 👇 HTML CONTENT HERE
        String htmlContent =
                "<html>" +
                "<body style='margin:0; padding:0; background-color:#f4f6f9; font-family:Arial, sans-serif;'>" +

                "<div style='max-width:600px; margin:30px auto; background:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);'>" +

                // Header
                "<div style='background:linear-gradient(135deg,#0d6efd,#6610f2); padding:20px; text-align:center; color:white;'>" +
                "<h1 style='margin:0;'>"+software+"</h1>" +
                "</div>" +

                // Body
                "<div style='padding:30px; color:#333;'>" +

                "<h2 style='color:#0d6efd;'>Welcome to QunicApp Family !!</h2>" +

                "<p style='font-size:15px; line-height:1.6;'>" +
                "Our team is very happy to have you join the <b>QunicApp Team</b>." +
                "</p>" +

                "<hr style='border:none; border-top:1px solid #eee; margin:20px 0;'/>" +

                "<p><b>Your Login Details:</b></p>" +

                "<p style='background:#f8f9fa; padding:10px; border-radius:5px;'>" +
                "&#128100; Licence key: <b>" + licenceKey + "</b><br/>" +
                "&#128100; Username: <b>" + username + "</b><br/>" +
                "&#128273; Password: <b>" + password + "</b>"+
                "</p>" +

                "<p style='margin-top:20px; font-size:14px; color:#555;'>" +
                "Please change your password after first login for security purpose." +
                "</p>" +

                "</div>" +

                // Footer
                "<div style='background:#f1f1f1; text-align:center; padding:15px; font-size:13px; color:#666;'>" +
                "Thanks & Regards<br/><b>QunicApp Team</b>" +
                "</div>" +

                "</div>" +

                "</body>" +
                "</html>";

        helper.setText(htmlContent, true); // 👉 true = HTML enable

        mailSender.send(message);
    }
    
    public void sendOtpEmail(String toEmail, String otp,String software) throws Exception {

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true);

        helper.setTo(toEmail);
        helper.setSubject(software+" OTP");

        String htmlContent =
                "<html>" +
                "<body style='margin:0; padding:0; background-color:#f4f6f9; font-family:Arial, sans-serif;'>" +

                "<div style='max-width:600px; margin:30px auto; background:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);'>" +

                // Header
                "<div style='background:linear-gradient(135deg,#0d6efd,#6610f2); padding:20px; text-align:center; color:white;'>" +
                "<h1 style='margin:0;'>Welcome to "+software+"</h1>" +
                "</div>" +

                // Body
                "<div style='padding:30px; color:#333;'>" +

                "<h2 style='color:#0d6efd;'>OTP Verification</h2>" +

                "<p style='font-size:15px; line-height:1.6;'>" +
                "Use the following One Time Password (OTP) to complete your verification:" +
                "</p>" +

                // OTP BOX
                "<div style='text-align:center; margin:25px 0;'>" +
                "<span style='display:inline-block; font-size:28px; letter-spacing:5px; font-weight:bold; " +
                "background:#f8f9fa; padding:15px 25px; border-radius:8px; color:#0d6efd;'>" +
                otp +
                "</span>" +
                "</div>" +

                "<p style='font-size:14px; color:#555;'>" +
                "⏳ This OTP is valid for <b>15 minutes</b>.<br/>" +
                "🔒 Do not share this OTP with anyone." +
                "</p>" +

                "</div>" +

                // Footer
                "<div style='background:#f1f1f1; text-align:center; padding:15px; font-size:13px; color:#666;'>" +
                "Thanks & Regards<br/><b>QunicApp Team</b>" +
                "</div>" +

                "</div>" +
                "</body>" +
                "</html>";

        helper.setText(htmlContent, true);

        mailSender.send(message);
    }

    public void sendGenericHtmlEmailAsync(String toEmail, String subject, String htmlBody) {
        if (toEmail == null || toEmail.trim().isEmpty()) {
            return;
        }
        CompletableFuture.runAsync(() -> {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
                String fromAddress = configuredFrom;
                if ((fromAddress == null || fromAddress.trim().isEmpty()) && mailSender instanceof JavaMailSenderImpl) {
                    fromAddress = ((JavaMailSenderImpl) mailSender).getUsername();
                }
                if (fromAddress != null && !fromAddress.trim().isEmpty()) {
                    helper.setFrom(fromAddress.trim(), "QunicApp");
                }
                helper.setTo(toEmail.trim());
                helper.setSubject(subject);
                helper.setText(htmlBody, true);
                mailSender.send(message);
                logger.info("Sent email '{}' to {}", subject, toEmail);
            } catch (Exception e) {
                logger.warn("Email delivery skipped/failed for {}: {}", toEmail, e.getMessage());
            }
        });
    }

    public String wrapBrandedEmail(String title, String subtitle, String contentHtml) {
        return "<html><body style='margin:0;padding:0;background-color:#f4f6f9;font-family:Arial,sans-serif;'>"
                + "<div style='max-width:620px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.08);'>"
                + "<div style='background:linear-gradient(135deg,#2563eb,#0b2545);padding:22px 28px;color:#ffffff;'>"
                + "<h2 style='margin:0;font-size:22px;'>QunicApp</h2>"
                + "<p style='margin:6px 0 0;font-size:13px;color:#cbd5e1;'>" + subtitle + "</p>"
                + "</div>"
                + "<div style='padding:26px 28px;color:#1e293b;font-size:14px;line-height:1.6;'>"
                + "<h3 style='margin-top:0;color:#0f172a;'>" + title + "</h3>"
                + contentHtml
                + "</div>"
                + "<div style='background:#f8fafc;padding:14px 28px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;'>"
                + "Thanks & Regards,<br/><b>QunicApp Team</b>"
                + "</div></div></body></html>";
    }
}