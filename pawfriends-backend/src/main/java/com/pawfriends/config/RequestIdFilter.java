package com.pawfriends.config;

import java.io.IOException;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Gives every request a short id and puts it on every log line written while that request runs
// (logging.pattern.level in application.properties prints it as [a1b2c3d4]).
// The same id goes back in the X-Request-Id header, so one bug report can be traced through the log.
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestIdFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger("http");

    public static final String HEADER = "X-Request-Id";
    public static final String MDC_KEY = "rid";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String id = request.getHeader(HEADER);
        // keep an id sent by a caller only if it is short and plain (it is printed in the log)
        if (id == null || !id.matches("[A-Za-z0-9-]{6,40}")) {
            id = UUID.randomUUID().toString().substring(0, 8);
        }
        MDC.put(MDC_KEY, id);
        response.setHeader(HEADER, id);
        long start = System.currentTimeMillis();
        try {
            chain.doFilter(request, response);
        } finally {
            String path = request.getRequestURI();
            // one line per API call; health checks and photos would only be noise
            if (path.startsWith("/api/") && !path.equals("/api/ping")) {
                log.info("{} {} -> {} in {} ms", request.getMethod(), path, response.getStatus(), System.currentTimeMillis() - start);
            }
            MDC.remove(MDC_KEY);
        }
    }
}
