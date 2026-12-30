package com.ecommerce.backend.orders;

import java.sql.Connection;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Expands the order item JSON column in existing MySQL databases. */
@Component
public class OrderSchemaMigration implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(OrderSchemaMigration.class);

    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    public OrderSchemaMigration(DataSource dataSource, JdbcTemplate jdbcTemplate) {
        this.dataSource = dataSource;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            String database = connection.getMetaData().getDatabaseProductName();
            if (database == null || (!database.toLowerCase().contains("mysql")
                    && !database.toLowerCase().contains("mariadb"))) {
                return;
            }
        }

        // MySQL's automatic schema update does not reliably widen an existing
        // VARCHAR/TEXT column when the entity is changed to a LOB.
        jdbcTemplate.execute("ALTER TABLE store_orders MODIFY COLUMN items_json LONGTEXT NOT NULL");
        logger.info("Ensured store_orders.items_json can store complete order item data");
    }
}
