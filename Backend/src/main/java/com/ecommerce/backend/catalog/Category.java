package com.ecommerce.backend.catalog;

import jakarta.persistence.*;

@Entity
@Table(name="categories")
public class Category {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false, unique=true, length=100) private String name;
    @Column(length=500) private String description;
    @Column(nullable=false) private boolean active = true;
    protected Category() {}
    public Category(String name, String description, boolean active) { this.name=name; this.description=description; this.active=active; }
    public Long getId(){return id;} public String getName(){return name;} public String getDescription(){return description;} public boolean isActive(){return active;}
    public void update(String name,String description,boolean active){this.name=name;this.description=description;this.active=active;}
}
