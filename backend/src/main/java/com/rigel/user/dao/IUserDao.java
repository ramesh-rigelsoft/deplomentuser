package com.rigel.user.dao;

import java.util.List;

import com.rigel.user.model.User;
import com.rigel.user.model.UserOtp;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.dto.SearchCriteria;

public interface IUserDao {
	
    public User saveUser(User user);
    
    public UserSubscription saveUserSubscription(UserSubscription userSubscription);
    
    public User saveSubUser(User user);
    
    public User persistUser(User user);
	
	public User findUserById(Long id);
	
	public User findUserByEmailId(String email, Long existingId);

	public User findOtherUserByEmail(String email, Long excludeUserId);

	public User findOtherUserByMobile(String mobile, Long excludeUserId);
	
	public UserOtp saveUserOTP(UserOtp otp);

	public UserOtp findUserOtpByMobileNo(String mobileNo);
	
	public List<User> findUsers(SearchCriteria searcCriteria);
	public List<User> findUsersByOwnerIdAndBranch(SearchCriteria searchCriteria);
	
}
