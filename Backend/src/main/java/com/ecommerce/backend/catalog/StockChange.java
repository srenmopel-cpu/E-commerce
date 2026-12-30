package com.ecommerce.backend.catalog;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "stock_changes")
public class StockChange {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long productId;
    @Column(nullable = false) private String productName;
    @Column(nullable = false) private String sku;
    @Column(nullable = false) private int previousStock;
    @Column(nullable = false) private int newStock;
    @Column(nullable = false) private int changeAmount;
    @Column(nullable = false) private String reason;
    @Column(nullable = false, updatable = false) private Instant createdAt = Instant.now();
    protected StockChange() {}
    public StockChange(Long productId, String productName, String sku, int previousStock, int newStock, String reason) {
        this.productId=productId; this.productName=productName; this.sku=sku;
        this.previousStock=previousStock; this.newStock=newStock; this.changeAmount=newStock-previousStock; this.reason=reason;
    }
    public Long getId(){return id;} public Long getProductId(){return productId;} public String getProductName(){return productName;}
    public String getSku(){return sku;} public int getPreviousStock(){return previousStock;} public int getNewStock(){return newStock;}
    public int getChangeAmount(){return changeAmount;} public String getReason(){return reason;} public Instant getCreatedAt(){return createdAt;}
}
