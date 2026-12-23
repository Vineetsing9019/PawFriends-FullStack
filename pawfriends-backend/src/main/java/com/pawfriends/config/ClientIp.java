package com.pawfriends.config;

import java.util.Enumeration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletRequestWrapper;
import jakarta.servlet.http.HttpServletRequest;

// The visitor's IP address for the rate limits, in a way the visitor cannot fake.
//
// The X-Forwarded-For header is a list: "what the browser sent, ..., what the host's proxy added".
// Anyone can write the first part, so request.getRemoteAddr() (which, with
// server.forward-headers-strategy=framework, is the FIRST entry) lets a script pick a new "IP" for
// every call and skip every limit. Only the entry added by the host's own proxy is true: the LAST one.
//
// app.trust-proxy=false (local run, tests): the header is ignored, the real socket address is used.
// app.trust-proxy=true  (online demo on Render): the last entry of X-Forwarded-For is used
//                        (app.proxy-hops=2 would take the one before it, if the host ever adds two).
@Component
public class ClientIp {

    @Value("${app.trust-proxy:false}")
    private boolean trustProxy;

    @Value("${app.proxy-hops:1}")
    private int proxyHops;

    public String of(HttpServletRequest request) {
        // Spring's ForwardedHeaderFilter hides the header and changes getRemoteAddr(): go back to the real request
        ServletRequest raw = request;
        while (raw instanceof ServletRequestWrapper wrapper && wrapper.getRequest() != null) {
            raw = wrapper.getRequest();
        }
        String socket = raw.getRemoteAddr();
        if (!trustProxy || !(raw instanceof HttpServletRequest http)) {
            return socket;
        }
        // several X-Forwarded-For lines count as one list, in order
        StringBuilder all = new StringBuilder();
        Enumeration<String> lines = http.getHeaders("X-Forwarded-For");
        while (lines != null && lines.hasMoreElements()) {
            all.append(lines.nextElement()).append(',');
        }
        String[] parts = all.toString().split(",");
        int skip = Math.max(1, proxyHops) - 1;
        for (int i = parts.length - 1; i >= 0; i--) {
            String ip = parts[i].trim();
            if (ip.isEmpty()) continue;
            if (skip-- > 0) continue;
            // only something that looks like an IPv4 / IPv6 address, and not too long to be a map key
            return ip.length() <= 45 && ip.matches("[0-9A-Fa-f:.]+") ? ip : socket;
        }
        return socket;      // no header at all: a direct call
    }
}
