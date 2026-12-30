package com.ecommerce.backend.catalog;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name="products")
public class Product {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false, unique=true, length=140) private String handle;
    @Column(nullable=false, length=180) private String title;
    @Column(length=4000) private String description;
    @Column(name="product_type", length=100) private String productType;
    @Column(nullable=false, precision=12, scale=2) private BigDecimal price;
    @Column(length=3, nullable=false) private String currency="USD";
    @Column(length=1000) private String imageUrl;
    @Column(length=180) private String imageAlt;
    @Column(nullable=false) private int stock=0;
    @Column(nullable=false) private boolean active=true;
    @Column(nullable=false, updatable=false) private Instant createdAt=Instant.now();
    protected Product() {}
    public Product(String handle,String title,String description,String productType,BigDecimal price,String currency,String imageUrl,String imageAlt,int stock,boolean active){update(handle,title,description,productType,price,currency,imageUrl,imageAlt,stock,active);}
    public void update(String handle,String title,String description,String productType,BigDecimal price,String currency,String imageUrl,String imageAlt,int stock,boolean active){this.handle=handle;this.title=title;this.description=description;this.productType=productType;this.price=price;this.currency=currency;this.imageUrl=imageUrl;this.imageAlt=imageAlt;this.stock=stock;this.active=active;}
    public void decreaseStock(int quantity) { if (quantity < 1 || quantity > stock) throw new IllegalArgumentException("Insufficient stock"); stock -= quantity; }
    public Long getId(){return id;} public String getHandle(){return handle;} public String getTitle(){return title;} public String getDescription(){return description;} public String getProductType(){return productType;} public BigDecimal getPrice(){return price;} public String getCurrency(){return currency;} public String getImageUrl(){return imageUrl;} public String getImageAlt(){return imageAlt;} public int getStock(){return stock;} public boolean isActive(){return active;} public Instant getCreatedAt(){return createdAt;}
}
