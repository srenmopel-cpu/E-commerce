package com.ecommerce.backend.customers;

import com.ecommerce.backend.auth.UserRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Value;

@RestController
@RequestMapping("/api/admin/customers")
public class CustomerController {
    private final UserRepository users;
    private final String adminEmail;

    public CustomerController(UserRepository users, @Value("${app.admin-email:}") String adminEmail) {
        this.users = users;
        this.adminEmail = adminEmail.trim().toLowerCase(java.util.Locale.ROOT);
    }

    @GetMapping
    public List<CustomerSummary> customers() {
        return users.findAll().stream()
                .filter(user -> !user.getEmail().equalsIgnoreCase(adminEmail))
                .map(user -> new CustomerSummary(user.getEmail(), user.getName()))
                .sorted(Comparator.comparing(CustomerSummary::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public record CustomerSummary(String email, String name) {}
}
