package com.rigel.user.service;

import java.util.List;
import java.util.Map;

import com.rigel.user.model.Mail;
import com.rigel.user.model.User;
import com.rigel.user.model.UserOtp;
import com.rigel.user.model.dto.SearchCriteria;
import com.rigel.user.model.dto.UserDto;

public interface IUserService {
	public User saveUser(User user);
	
	public User saveSubUser(User user);
	
	public User persistUser(User user);
	
	public User saveUserDto(UserDto userDto);
	
	public User findUserById(Long id);
	
	public User findUserByEmailId(String email, Long existingId);

	public User findOtherUserByEmail(String email, Long excludeUserId);

	public User findOtherUserByMobile(String mobile, Long excludeUserId);
	
	public Map<String,Object> sendEmailToAll(Mail emailDetails);
	
	public UserOtp saveUserOTP(UserOtp otp);

	public UserOtp findUserOtpByMobileNo(String mobileNo);
	
	public List<User> findUsers(SearchCriteria searcCriteria);
	public List<User> findUsersByOwnerIdAndBranch(SearchCriteria searchCriteria);
	
}
