package com.pawfriends.config;

import java.nio.file.Paths;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;

import com.pawfriends.DemoData;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Uploaded pet photos are served at http://localhost:8085/uploads/<file>.
// Until the sample data is ready (first start), every /api call answers 503 "please wait",
// so nobody sees an empty pet list; the React app waits and tries again.
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload-dir}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String folder = Paths.get(uploadDir).toAbsolutePath().toUri().toString();
        // every upload has a new random name and never changes, so phones may keep it for a year
        registry.addResourceHandler("/uploads/**").addResourceLocations(folder)
                .setCacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable());
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
                if (DemoData.ready) return true;
                response.setStatus(503);
                response.setContentType("application/json");
                response.getWriter().write("{\"message\":\"The server is starting, please wait a few seconds\"}");
                return false;
            }
        }).addPathPatterns("/api/**");
    }
}
