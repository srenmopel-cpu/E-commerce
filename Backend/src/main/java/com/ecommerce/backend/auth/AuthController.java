package com.ecommerce.backend.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Value;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final SecureRandom random = new SecureRandom();
    private final String jwtSecret;
    private final String adminEmail;

    public AuthController(UserRepository users, @Value("${app.jwt-secret:local-development-secret-change-before-deploy}") String jwtSecret, @Value("${app.admin-email:}") String adminEmail) { this.users = users; this.jwtSecret = jwtSecret; this.adminEmail = normalize(adminEmail); }

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody RegisterRequest request) {
        String email = normalize(request.email());
        if (request.name() == null || request.name().isBlank() || !email.contains("@") || request.password() == null || request.password().length() < 8)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a name, valid email and password with at least 8 characters.");
        byte[] salt = new byte[16]; random.nextBytes(salt);
        UserAccount account = new UserAccount(email, request.name().trim(), Base64.getEncoder().encodeToString(salt), Base64.getEncoder().encodeToString(hash(request.password().toCharArray(), salt)));
        if (users.existsById(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        try { users.save(account); }
        catch (DataIntegrityViolationException e) { throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists."); }
        return session(email, account);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest request) {
        UserAccount account = users.findById(normalize(request.email())).orElse(null);
        if (account == null || request.password() == null || !MessageDigest.isEqual(Base64.getDecoder().decode(account.getPasswordHash()), hash(request.password().toCharArray(), Base64.getDecoder().decode(account.getSalt()))))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        return session(normalize(request.email()), account);
    }

    @PostMapping("/logout")
    public Map<String, String> logout() { return Map.of("message", "Signed out. Please discard the session token."); }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@RequestBody EmailRequest request) {
        // Keep the response private so callers cannot discover which emails have accounts.
        // Delivery is connected when an email provider is configured.
        return Map.of("message", "If an account exists for this email, password reset instructions will be sent.");
    }

    private Map<String, Object> session(String email, UserAccount account) {
        long issued = System.currentTimeMillis() / 1000;
        boolean isAdmin = !adminEmail.isBlank() && adminEmail.equals(email);
        String header = encode("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
        String payload = encode("{\"sub\":\"" + escape(email) + "\",\"name\":\"" + escape(account.getName()) + "\",\"admin\":" + isAdmin + ",\"iat\":" + issued + ",\"exp\":" + (issued + 3600) + "}");
        String unsigned = header + "." + payload;
        return Map.of("token", unsigned + "." + sign(unsigned), "name", account.getName(), "email", email, "isAdmin", isAdmin);
    }

    private String sign(String value) {
        try { Mac mac = Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(jwtSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256")); return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception e) { throw new IllegalStateException("Unable to sign session", e); }
    }
    private byte[] hash(char[] password, byte[] salt) {
        try { PBEKeySpec spec = new PBEKeySpec(password, salt, 210_000, 256); byte[] result = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(); spec.clearPassword(); return result; }
        catch (Exception e) { throw new IllegalStateException("Unable to hash password", e); }
    }
    private String encode(String value) { return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8)); }
    private String normalize(String email) { return email == null ? "" : email.trim().toLowerCase(Locale.ROOT); }
    private String escape(String value) { return value.replace("\\", "\\\\").replace("\"", "\\\""); }
    public record RegisterRequest(String name, String email, String password) {}
    public record LoginRequest(String email, String password) {}
    public record EmailRequest(String email) {}
}
