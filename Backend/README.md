# Ecommerce Backend

Spring Boot REST API for the storefront. It runs on port `8081` and uses a local file-based H2 database by default, so the API can start without a separate database service. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to override the connection settings.

## Use XAMPP MySQL (optional)

1. Open the XAMPP Control Panel and start **MySQL**.
2. In phpMyAdmin (`http://localhost/phpmyadmin`), create a database named `ecommerce` with `utf8mb4` character set and collation (for example, `utf8mb4_unicode_ci`).
3. Start the backend with the `mysql` profile enabled:

   ```powershell
   $env:SPRING_PROFILES_ACTIVE = "mysql"
   mvn spring-boot:run
   ```

The profile uses `localhost:3306`, user `root`, and an empty password, which are common XAMPP defaults. Hibernate creates/updates the app tables inside the existing `ecommerce` database. If your MySQL port or credentials differ, set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` before starting the backend. For example:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3307/ecommerce?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-password"
```

Keep the MySQL service running while the backend is in use. Without this profile, the backend uses its local H2 database.

## Run

Requirements: Java 21 and Maven 3.9+.

```sh
mvn spring-boot:run
```

The frontend's default API URL is `http://localhost:8081`. Set `VITE_API_URL` in the frontend if the backend runs elsewhere. CORS allows the frontend origins `http://localhost:8080` and `http://127.0.0.1:8080`, along with Vite's `http://localhost:5173` and `http://127.0.0.1:5173`; override the primary origin with `FRONTEND_ORIGIN`.

## Endpoints

- `GET /api/health`
- `POST /api/auth/register`, `/login`, `/logout`, `/forgot-password`
- `GET /api/products`, `GET /api/products/{handle}`
- `POST /api/admin/products`, `PUT` or `DELETE /api/admin/products/{id}`
- `GET /api/categories`; admin create, update, and delete under `/api/admin/categories`
- `POST /api/orders`, `GET /api/orders`, `GET /api/orders/{id}`
- `PATCH /api/admin/orders/{id}/status`, `POST /api/admin/orders/{id}/verify-payment`
- `GET /api/customers`, `GET /api/admin/payments`

Order creation accepts an ID, payment method (`COD` or `Online`), total, currency, optional customer details, and an items array. Catalog admin endpoints accept fields matching the `Product` entity. All money values use decimal strings or numbers representing the major currency unit.

The account endpoints hash passwords with PBKDF2 and return one-hour signed tokens. Admin endpoints, customer listings, and order reads require a valid `Authorization: Bearer <token>` header. Set `JWT_SECRET` to a long, random secret before deployment; the built-in default is only for local development. `ADMIN_EMAIL` determines which account receives admin access at login. The frontend sends that account to `/admin` and sends other accounts to the storefront. Password reset currently returns a generic response but does not send email. Payment endpoints are demo records only: no payment provider or card data is collected.

# Admin account

Set the `ADMIN_EMAIL` environment variable to the email address of the account
that should have admin access, then create or sign in to that account through
the storefront account page. Admin access is included in the signed login
session; the account password is stored only as a salted password hash.

### Recover a local H2 account password

For local development, run this from PowerShell in the `Backend` directory:

```powershell
.\scripts\reset-local-account-password.ps1
```

The tool prompts for a new password without displaying it and updates the configured H2 database. It defaults to the configured admin email; pass another email as an argument when needed. It does not work with the optional MySQL profile. Sign in again after it reports success.

