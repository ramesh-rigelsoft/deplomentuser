package com.rigel.user.daoimpl;

import jakarta.persistence.EntityManager;
import jakarta.persistence.NoResultException;
import jakarta.validation.ValidationException;

import java.util.Arrays;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.rigel.user.dao.IUserDao;
import com.rigel.user.model.Roles;
import com.rigel.user.model.User;
import com.rigel.user.model.UserOtp;
import com.rigel.user.model.UserSubscription;
import com.rigel.user.model.dto.SearchCriteria;

@Repository
@Transactional
public class UserDaoimpl implements IUserDao {

	@Autowired
	EntityManager entityManager;

	@Override
	public User saveUser(User user) {
		return entityManager.merge(user);
	}

	@Override
	public User saveSubUser(User user) {
		return entityManager.merge(user);
	}

	@Override
	public User persistUser(User user) {
		User user1 = entityManager.merge(user);
		user1.setOwnerId(user1.getId());
		return entityManager.merge(user1);
	}

	@Override
	public User findUserById(Long id) {
		if (id == null || id < 1L) {
			return null;
		}
		return entityManager.find(User.class, id);
	}

	@Override
	public User findUserByEmailId(String username, Long existingId) {
		if (username == null || username.trim().isEmpty()) {
			return null;
		}
		String cleanUsername = username.trim();
		String adminUsername = cleanUsername.endsWith("|admin") ? cleanUsername : cleanUsername + "|admin";
		try {
			if (existingId == null || existingId < 1L) {
				java.util.List<User> list = entityManager
						.createQuery("SELECT u FROM User u WHERE u.email_id = :username OR u.email_id = :adminUsername OR u.mobile_no = :username OR u.mobile_no = :adminUsername ORDER BY u.id ASC",
								User.class)
						.setParameter("username", cleanUsername)
						.setParameter("adminUsername", adminUsername)
						.getResultList();
				return list.isEmpty() ? null : list.get(0);
			} else {
				java.util.List<User> list = entityManager.createQuery(
						"SELECT u FROM User u WHERE u.id != :userId AND (u.email_id = :username OR u.email_id = :adminUsername OR u.mobile_no = :username OR u.mobile_no = :adminUsername) ORDER BY u.id ASC",
						User.class)
						.setParameter("userId", existingId)
						.setParameter("username", cleanUsername)
						.setParameter("adminUsername", adminUsername)
						.getResultList();
				return list.isEmpty() ? null : list.get(0);
			}
		} catch (Exception e) {
			return null;
		}
	}

	@Override
	public User findOtherUserByEmail(String email, Long excludeUserId) {
		if (email == null || email.trim().isEmpty()) {
			return null;
		}
		try {
			boolean hasExclude = excludeUserId != null && excludeUserId > 0L;
			String jpql = hasExclude
					? "SELECT u FROM User u WHERE u.id != :excludeId AND LOWER(u.email_id) = LOWER(:email)"
					: "SELECT u FROM User u WHERE LOWER(u.email_id) = LOWER(:email)";
			var query = entityManager.createQuery(jpql, User.class)
					.setParameter("email", email.trim());
			if (hasExclude) {
				query.setParameter("excludeId", excludeUserId);
			}
			List<User> list = query.getResultList();
			return list.isEmpty() ? null : list.get(0);
		} catch (Exception e) {
			return null;
		}
	}

	@Override
	public User findOtherUserByMobile(String mobile, Long excludeUserId) {
		if (mobile == null || mobile.trim().isEmpty()) {
			return null;
		}
		try {
			boolean hasExclude = excludeUserId != null && excludeUserId > 0L;
			String jpql = hasExclude
					? "SELECT u FROM User u WHERE u.id != :excludeId AND u.mobile_no = :mobile"
					: "SELECT u FROM User u WHERE u.mobile_no = :mobile";
			var query = entityManager.createQuery(jpql, User.class)
					.setParameter("mobile", mobile.trim());
			if (hasExclude) {
				query.setParameter("excludeId", excludeUserId);
			}
			List<User> list = query.getResultList();
			return list.isEmpty() ? null : list.get(0);
		} catch (Exception e) {
			return null;
		}
	}

	@Override
	public UserOtp saveUserOTP(UserOtp otp) {
		return entityManager.merge(otp);
	}

	@Override
	public UserOtp findUserOtpByMobileNo(String mobileNo) {
		try {
			return entityManager
					.createQuery("SELECT u FROM UserOtp u WHERE u.mobile_no = :mobileNo ORDER BY u.created_at DESC",
							UserOtp.class)
					.setParameter("mobileNo", mobileNo).setMaxResults(1).getSingleResult();

		} catch (NoResultException e) {
			return null;
		} catch (Exception e) {
			e.printStackTrace(); // optional logging
			return null;
		}
	}

	@Override
	public List<User> findUsers(SearchCriteria searchCriteria) {

		String jpql = """
				SELECT DISTINCT u
				FROM User u
				WHERE LOWER(u.role) <> 'admin'
				AND u.ownerId = :ownerId
				""";

		return entityManager.createQuery(jpql, User.class).setParameter("ownerId", searchCriteria.getOwnerId())
				.getResultList();
	}

	@Override
	public List<User> findUsersByOwnerIdAndBranch(SearchCriteria searchCriteria) {
		try {
			String jpql = """
					SELECT DISTINCT u
					FROM User u
					WHERE LOWER(u.role) <> 'admin'
					AND status=1
					AND u.ownerId = :ownerId
					AND u.branchCode = :branchCode
					""";

			return entityManager.createQuery(jpql, User.class).setParameter("ownerId", searchCriteria.getOwnerId())
					.setParameter("branchCode", searchCriteria.getBranchCode()).getResultList();
		} catch (Exception e) {
			e.printStackTrace();
			return List.of();
		}
	}

	@Override
	public UserSubscription saveUserSubscription(UserSubscription userSubscription) {
		return entityManager.merge(userSubscription);
	}

}
