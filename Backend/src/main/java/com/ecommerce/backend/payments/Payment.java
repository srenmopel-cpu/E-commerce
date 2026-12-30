package com.ecommerce.backend.payments;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity @Table(name="payments")
public class Payment {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,unique=true) private String orderId;
    @Column(nullable=false) private String method;
    @Column(nullable=false) private String status;
    @Column(nullable=false,precision=12,scale=2) private BigDecimal amount;
    @Column(nullable=false,length=3) private String currency;
    @Column(nullable=false) private Instant createdAt=Instant.now();
    protected Payment(){}
    public Payment(String orderId,String method,String status,BigDecimal amount,String currency){this.orderId=orderId;this.method=method;this.status=status;this.amount=amount;this.currency=currency;}
    public Long getId(){return id;} public String getOrderId(){return orderId;} public String getMethod(){return method;} public String getStatus(){return status;} public BigDecimal getAmount(){return amount;} public String getCurrency(){return currency;} public Instant getCreatedAt(){return createdAt;}
    public void setStatus(String status){this.status=status;}
}
