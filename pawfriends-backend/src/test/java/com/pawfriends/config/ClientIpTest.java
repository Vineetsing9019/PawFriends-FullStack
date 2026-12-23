package com.pawfriends.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;

class ClientIpTest {

    private static ClientIp clientIp(boolean trustProxy, int hops) {
        ClientIp c = new ClientIp();
        ReflectionTestUtils.setField(c, "trustProxy", trustProxy);
        ReflectionTestUtils.setField(c, "proxyHops", hops);
        return c;
    }

    private static MockHttpServletRequest request(String socket, String... forwardedFor) {
        MockHttpServletRequest r = new MockHttpServletRequest();
        r.setRemoteAddr(socket);
        for (String line : forwardedFor) {
            r.addHeader("X-Forwarded-For", line);
        }
        return r;
    }

    // what Spring's ForwardedHeaderFilter does: getRemoteAddr() becomes the FIRST (client-written) entry
    private static HttpServletRequest asSpringShowsIt(HttpServletRequest raw, String fakeRemoteAddr) {
        return new HttpServletRequestWrapper(raw) {
            @Override
            public String getRemoteAddr() {
                return fakeRemoteAddr;
            }

            @Override
            public String getHeader(String name) {
                return "X-Forwarded-For".equalsIgnoreCase(name) ? null : super.getHeader(name);
            }
        };
    }

    @Test
    void withoutAProxyTheHeaderIsIgnored() {
        ClientIp direct = clientIp(false, 1);

        assertThat(direct.of(request("198.51.100.7"))).isEqualTo("198.51.100.7");
        assertThat(direct.of(request("198.51.100.7", "1.2.3.4"))).isEqualTo("198.51.100.7");
    }

    @Test
    void behindTheProxyTheLastEntryCountsNotTheOneTheVisitorWrote() {
        ClientIp behindProxy = clientIp(true, 1);

        // the visitor sent "X-Forwarded-For: 1.2.3.4"; the host's proxy added the real address at the end
        assertThat(behindProxy.of(request("10.0.0.5", "1.2.3.4, 203.0.113.9"))).isEqualTo("203.0.113.9");
        assertThat(behindProxy.of(request("10.0.0.5", "9.9.9.9", "8.8.8.8 , 203.0.113.9"))).isEqualTo("203.0.113.9");
        // a different made-up first entry every time is still the same visitor
        assertThat(behindProxy.of(request("10.0.0.5", "5.6.7.8, 203.0.113.9"))).isEqualTo("203.0.113.9");
        assertThat(behindProxy.of(request("10.0.0.5", "2001:db8::1"))).isEqualTo("2001:db8::1");
    }

    @Test
    void springsOwnForwardedRequestIsLookedThrough() {
        ClientIp behindProxy = clientIp(true, 1);
        HttpServletRequest wrapped = asSpringShowsIt(request("10.0.0.5", "1.2.3.4, 203.0.113.9"), "1.2.3.4");

        assertThat(wrapped.getRemoteAddr()).isEqualTo("1.2.3.4");                 // what the old code used
        assertThat(behindProxy.of(wrapped)).isEqualTo("203.0.113.9");

        assertThat(clientIp(false, 1).of(wrapped)).isEqualTo("10.0.0.5");
    }

    @Test
    void noHeaderOrRubbishFallsBackToTheSocketAddress() {
        ClientIp behindProxy = clientIp(true, 1);

        assertThat(behindProxy.of(request("10.0.0.5"))).isEqualTo("10.0.0.5");
        assertThat(behindProxy.of(request("10.0.0.5", "1.2.3.4, <script>"))).isEqualTo("10.0.0.5");
        assertThat(behindProxy.of(request("10.0.0.5", " , "))).isEqualTo("10.0.0.5");
    }

    @Test
    void twoProxiesTakeTheEntryBeforeTheLast() {
        ClientIp twoHops = clientIp(true, 2);

        assertThat(twoHops.of(request("10.0.0.5", "1.2.3.4, 203.0.113.9, 172.16.0.1"))).isEqualTo("203.0.113.9");
        assertThat(twoHops.of(request("10.0.0.5", "172.16.0.1"))).isEqualTo("10.0.0.5");
    }
}
