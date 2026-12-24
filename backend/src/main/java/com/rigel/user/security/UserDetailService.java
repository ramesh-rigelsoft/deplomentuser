package com.rigel.user.security;

import java.util.HashSet;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.rigel.user.dao.ISuperAdminDao;
import com.rigel.user.dao.IUserDao;
import com.rigel.user.model.SuperAdmin;
import com.rigel.user.model.User;

@Service
public class UserDetailService implements UserDetailsService {

    private final IUserDao userDao;

    @Autowired(required = false)
    private ISuperAdminDao superAdminDao;

    @Autowired(required = false)
    private CacheManager cacheManager;

    public UserDetailService(IUserDao userDao) {
        this.userDao = userDao;
    }

    @Override
    @Cacheable(cacheNames = "userCache", key = "#username", unless = "#result == null")
    public UserDetails loadUserByUsername(String username)
            throws UsernameNotFoundException {

        User user = userDao.findUserByEmailId(username, 0L);
        if (user == null && username != null && !username.endsWith("|admin")) {
            user = userDao.findUserByEmailId(username + "|admin", 0L);
        }

        if (user == null) {
            if (superAdminDao != null) {
                SuperAdmin superAdmin = superAdminDao.findByUsername(username);
                if (superAdmin == null) {
                    superAdmin = superAdminDao.findByEmail(username);
                }
                if (superAdmin != null) {
                    Set<GrantedAuthority> authorities = new HashSet<>();
                    authorities.add(new SimpleGrantedAuthority("ROLE_SUPERADMIN"));
                    authorities.add(new SimpleGrantedAuthority("SUPERADMIN"));
                    return new JwtUser(
                            UserPayload.builder()
                                    .ownerId(superAdmin.getId())
                                    .userId(superAdmin.getId())
                                    .build(),
                        superAdmin.getUsername(),
                        superAdmin.getPassword(),
                        authorities,
                        superAdmin.getStatus(),
                        null
                    );
                }
            }
            throw new UsernameNotFoundException(
                "No user found with username '" + username + "'."
            );
        }

        String email = user.getEmail_id();

        String usernames = email != null && email.contains("|")
                ? email.split("\\|", 2)[0]
                : email;

        long effectiveOwnerId = (user.getOwnerId() != null && user.getOwnerId() > 0L)
                ? user.getOwnerId()
                : (user.getId() != null ? user.getId() : 0L);
        long effectiveUserId = user.getId() != null ? user.getId() : 0L;

        return new JwtUser(
                UserPayload.builder()
                        .ownerId(effectiveOwnerId)
                        .userId(effectiveUserId)
                        .branchCode(user.getBranchCode())
                        .build(),
            usernames,
            user.getPassword(),
            mapToGrantedAuthorities(user.getRole()),
            user.getStatus(),
            user.getLastPasswordResetDate()
        );
    }

    private static Set<GrantedAuthority> mapToGrantedAuthorities(String role) {

        Set<GrantedAuthority> grantedAuthorities = new HashSet<>();

        if (role != null && !role.isBlank()) {
            grantedAuthorities.add(new SimpleGrantedAuthority(role));
            if (!role.startsWith("ROLE_")) {
                grantedAuthorities.add(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));
            }
        }

        return grantedAuthorities;
    }

    public void evictUserFromCache(String email) {
        if (cacheManager == null || email == null || email.isBlank()) {
            return;
        }
        Cache cache = cacheManager.getCache("userCache");
        if (cache == null) {
            return;
        }
        String trimmed = email.trim();
        cache.evict(trimmed);
        if (trimmed.endsWith("|admin")) {
            cache.evict(trimmed.substring(0, trimmed.length() - "|admin".length()));
        } else {
            cache.evict(trimmed + "|admin");
        }
        if (trimmed.contains("|")) {
            cache.evict(trimmed.split("\\|", 2)[0]);
        }
    }
}


//package com.rigel.user.security;
//
//import java.util.HashSet;
//import java.util.Set;
//
//import org.springframework.beans.factory.annotation.Autowired;
//import org.springframework.security.core.GrantedAuthority;
//import org.springframework.security.core.authority.SimpleGrantedAuthority;
//import org.springframework.security.core.userdetails.UserDetails;
//import org.springframework.security.core.userdetails.UserDetailsService;
//import org.springframework.security.core.userdetails.UsernameNotFoundException;
//import org.springframework.stereotype.Component;
//import org.springframework.stereotype.Service;
//
//import com.rigel.user.dao.IUserDao;
//import com.rigel.user.model.Roles;
//import com.rigel.user.model.User;
//
//
//@Component
//@Service
//public class UserDetailService implements UserDetailsService {
//
//	@Autowired
//	IUserDao userDao;
//	
//	@Override
//	public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
////		System.out.println("User name >>> "+username);
//		User user = userDao.findUserByEmailId(username,0);
//		String usernames=user.getEmail_id().contains("|")?user.getEmail_id().split("|")[0]:user.getEmail_id();
////		System.out.println("User name >>> "+user.getId());
//        if (user!= null) {
//        	return new JwtUser(user.getOwnerId(), usernames,
//        			user.getPassword(), mapToGrantedAuthorities(user.getRole()),
//        			user.getStatus(), user.getLastPasswordResetDate());
//          }else {
//        	throw new UsernameNotFoundException(String.format("No user found with username '%s'.", username));	
//        }
//	}
//	
//	 private static Set<GrantedAuthority> mapToGrantedAuthorities(String roles) {
//		Set<GrantedAuthority> grantedAuthorities = new HashSet<>();
//	    grantedAuthorities.add(new SimpleGrantedAuthority(roles));
////	    System.out.println(grantedAuthorities.contains(new SimpleGrantedAuthority("user")));
//    	return grantedAuthorities;
//    }
//
//}
