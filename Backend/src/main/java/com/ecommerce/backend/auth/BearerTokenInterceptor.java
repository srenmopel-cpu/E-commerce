package com.ecommerce.backend.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

@Component
public class BearerTokenInterceptor implements HandlerInterceptor {
    private final byte[] secret;
    private final JsonMapper json;

    public BearerTokenInterceptor(@Value("${app.jwt-secret:local-development-secret-change-before-deploy}") String secret, JsonMapper json) {
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.json = json;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // Browsers send CORS preflight requests without the bearer token.
        if ("OPTIONS".equals(request.getMethod())) return true;
        String authorization = request.getHeader("Authorization");
        if (authorization == null || !authorization.startsWith("Bearer ")) unauthorized();
        String[] parts = authorization.substring(7).split("\\.");
        if (parts.length != 3) unauthorized();
        String unsigned = parts[0] + "." + parts[1];
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        byte[] expected = mac.doFinal(unsigned.getBytes(StandardCharsets.UTF_8));
        byte[] actual;
        try { actual = Base64.getUrlDecoder().decode(parts[2]); }
        catch (IllegalArgumentException e) { unauthorized(); return false; }
        if (!MessageDigest.isEqual(expected, actual)) unauthorized();
        try {
            byte[] payload = Base64.getUrlDecoder().decode(parts[1]);
            var claims = json.readValue(payload, java.util.Map.class);
            Object expiration = claims.get("exp");
            Object subject = claims.get("sub");
            if (!(expiration instanceof Number) || ((Number) expiration).longValue() <= System.currentTimeMillis() / 1000 || !(subject instanceof String) || ((String) subject).isBlank()) unauthorized();
            if (request.getRequestURI().startsWith("/api/admin/") && !Boolean.TRUE.equals(claims.get("admin"))) unauthorized();
            request.setAttribute("authenticatedEmail", ((String) subject).trim().toLowerCase(java.util.Locale.ROOT));
            Object name = claims.get("name");
            if (name instanceof String) request.setAttribute("authenticatedName", name);
        } catch (ResponseStatusException e) { throw e; }
        catch (Exception e) { unauthorized(); }
        return true;
    }

    private static void unauthorized() { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access this resource."); }
}
