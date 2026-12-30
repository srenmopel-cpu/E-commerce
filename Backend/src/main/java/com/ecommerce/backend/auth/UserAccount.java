package com.ecommerce.backend.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_accounts")
public class UserAccount {
    @Id
    @Column(nullable = false, length = 320)
    private String email;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 64)
    private String salt;

    @Column(name = "password_hash", nullable = false, length = 128)
    private String passwordHash;

    protected UserAccount() {}

    public UserAccount(String email, String name, String salt, String passwordHash) {
        this.email = email;
        this.name = name;
        this.salt = salt;
        this.passwordHash = passwordHash;
    }

    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getSalt() { return salt; }
    public String getPasswordHash() { return passwordHash; }
}
