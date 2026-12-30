package com.ecommerce.backend.catalog;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface ProductRepository extends JpaRepository<Product,Long> {
    Optional<Product> findByHandle(String handle);
    // MariaDB accepts FOR UPDATE but rejects Hibernate's generated
    // `FOR UPDATE OF <alias>` variant. Keep the row lock in portable SQL.
    @Query(value = "select * from products where handle = :handle for update", nativeQuery = true)
    Optional<Product> findByHandleForUpdate(@Param("handle") String handle);
}
