package com.rigel.user.model;

import java.io.Serializable;
import java.sql.Timestamp;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.fasterxml.jackson.annotation.JsonIgnore;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonManagedReference;


//@Builder
//@NoArgsConstructor
//@AllArgsConstructor
@Setter
@Getter
@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_users_email_id", columnList = "email_id"),
    @Index(name = "idx_users_mobile_no", columnList = "mobile_no"),
    @Index(name = "idx_users_owner_id", columnList = "owner_id"),
    @Index(name = "idx_users_owner_branch_status", columnList = "owner_id, branch_code, status")
})
public class User implements Serializable{
	
	/**
	 * 
	 */
	private static final long serialVersionUID = -7016888389920150869L;
	/// its not be Serialize

	public static final PasswordEncoder PASSWORD_ENCODER = new BCryptPasswordEncoder();
	
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	
//	@Pattern(
//		    regexp = "^[A-Za-z]+(\\s[A-Za-z]+){0,3}$",
//		    message = "Name must contain maximum 4 words (letters only)"
//	)
	private String name;
//	@Email
//	@NotBlank(message = "Email is mandatory")
	private String email_id;
	
//	@Pattern(regexp = "^[0-9]{10,10}$",message="Enter valid mobile number") 
	private String mobile_no;
	
//	@Pattern(regexp = "^[0-9]{1,3}$",message="Enter valid contry code") 
	private String country_code;
	
//	@NotBlank(message = "Password is mandatory")
	private String password;
	
	private int status;// 1-active,2-InActive,3-delete
	private Timestamp created_at;
	private String role;// 1- admin,2-user
	
	private String gender;
	private Date lastPasswordResetDate;
	
	private int branchCount;
	private String branchCode;
	private String profileLogo;
    private String softwareKey;
    private String softwareType;
        
    private Long ownerId;

    @JsonIgnore
    @Column(name = "language", length = 20)
    private String language = "en";

    @JsonIgnore
    @Column(name = "default_language", length = 20)
    private String defaultLanguage = "en";

    @JsonIgnore
    @Column(name = "personal_language", length = 20)
    private String personalLanguage;
    
	public static PasswordEncoder getPasswordEncoder() {
		return PASSWORD_ENCODER;
	}
	
}

