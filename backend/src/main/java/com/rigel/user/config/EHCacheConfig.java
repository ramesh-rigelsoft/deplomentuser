package com.rigel.user.config;

import javax.cache.Caching;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.jcache.JCacheCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableCaching
public class EHCacheConfig {

	private static final Logger logger = LoggerFactory.getLogger(EHCacheConfig.class);

	@Bean
	public CacheManager cacheManager() {
		try {
			return new JCacheCacheManager(
				Caching.getCachingProvider().getCacheManager(
					getClass().getResource("/ehcache.xml").toURI(),
					getClass().getClassLoader()
				)
			);
		} catch (Exception e) {
			logger.error("Failed to initialize EhCache CacheManager", e);
			return null;
		}
	}
}
