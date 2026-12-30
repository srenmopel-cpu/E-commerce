import java.io.Console;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Local-only password recovery for the configured H2 development database. */
public final class ResetLocalAccountPassword {
    private static final int ITERATIONS = 210_000;
    private static final int KEY_BITS = 256;

    private ResetLocalAccountPassword() {}

    public static void main(String[] args) throws Exception {
        Console console = System.console();
        if (console == null) {
            System.err.println("Run this tool from an interactive PowerShell terminal so the password can be entered without being displayed.");
            System.exit(2);
        }

        String email = args.length > 0 ? args[0].trim().toLowerCase() : "srenmopel@gmail.com";
        String url = envOrDefault("DB_URL", "jdbc:h2:file:./data/ecommerce;MODE=MySQL;AUTO_SERVER=TRUE");
        if (!url.startsWith("jdbc:h2:")) {
            System.err.println("This local recovery tool supports the H2 database only. No password was changed.");
            System.exit(2);
        }

        char[] password = console.readPassword("New password (8+ characters): ");
        char[] confirmation = console.readPassword("Confirm new password: ");
        try {
            if (password == null || password.length < 8) {
                System.err.println("Password must contain at least 8 characters. No password was changed.");
                System.exit(2);
            }
            if (!java.util.Arrays.equals(password, confirmation)) {
                System.err.println("Passwords do not match. No password was changed.");
                System.exit(2);
            }

            byte[] salt = new byte[16];
            new SecureRandom().nextBytes(salt);
            byte[] hash = hash(password, salt);
            String encodedSalt = Base64.getEncoder().encodeToString(salt);
            String encodedHash = Base64.getEncoder().encodeToString(hash);

            String username = envOrDefault("DB_USERNAME", "sa");
            String dbPassword = System.getenv().getOrDefault("DB_PASSWORD", "");
            try (Connection connection = DriverManager.getConnection(url, username, dbPassword);
                 PreparedStatement statement = connection.prepareStatement(
                     "UPDATE user_accounts SET salt = ?, password_hash = ? WHERE email = ?")) {
                statement.setString(1, encodedSalt);
                statement.setString(2, encodedHash);
                statement.setString(3, email);
                int updated = statement.executeUpdate();
                if (updated != 1) {
                    System.err.println("No single account matched that email. No password was changed.");
                    System.exit(1);
                }
            } catch (SQLException e) {
                System.err.println("Could not update the local account: " + e.getMessage());
                System.exit(1);
            }
            System.out.println("Password updated for " + email + ". Sign in again in the browser.");
        } finally {
            if (password != null) java.util.Arrays.fill(password, '\0');
            if (confirmation != null) java.util.Arrays.fill(confirmation, '\0');
        }
    }

    private static byte[] hash(char[] password, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(password, salt, ITERATIONS, KEY_BITS);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }

    private static String envOrDefault(String key, String fallback) {
        String value = System.getenv(key);
        return value == null || value.isBlank() ? fallback : value;
    }
}
