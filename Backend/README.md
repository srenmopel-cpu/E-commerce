# Ecommerce Backend

A small Spring Boot REST API for the Ecommerce storefront.

## Requirements

- Java 21
- Maven 3.9+

## Run

From this directory:

```sh
mvn spring-boot:run
```

The API starts at `http://localhost:8080`. Check it with:

```sh
curl http://localhost:8080/api/health
```

Expected response:

```json
{"status":"UP","service":"ecommerce-backend"}
```

CORS is enabled for the local Vite development server at `http://localhost:5173` and `http://127.0.0.1:5173`.
