package com.ecommerce.backend.orders;
import org.springframework.data.jpa.repository.JpaRepository;
public interface OrderRepository extends JpaRepository<StoreOrder,String> {}
