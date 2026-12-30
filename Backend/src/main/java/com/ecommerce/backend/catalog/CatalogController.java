package com.ecommerce.backend.catalog;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final ProductRepository products; private final CategoryRepository categories;
    public CatalogController(ProductRepository products,CategoryRepository categories){this.products=products;this.categories=categories;}
    @GetMapping("/products") public List<Product> products(@RequestParam(required=false) String category,@RequestParam(required=false) String q){return products.findAll().stream().filter(Product::isActive).filter(p->category==null||category.isBlank()||category.equalsIgnoreCase(p.getProductType())).filter(p->q==null||q.isBlank()||p.getTitle().toLowerCase().contains(q.toLowerCase())).toList();}
    @GetMapping("/admin/products") public List<Product> adminProducts(){return products.findAll();}
    @GetMapping("/products/{handle}") public Product product(@PathVariable String handle){return products.findByHandle(handle).filter(Product::isActive).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found"));}
    @PostMapping("/admin/products") @ResponseStatus(HttpStatus.CREATED) public Product create(@RequestBody ProductInput input){validate(input);return products.save(input.toProduct());}
    @PutMapping("/admin/products/{id}") public Product update(@PathVariable Long id,@RequestBody ProductInput input){validate(input);Product p=products.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));p.update(input.handle(),input.title(),input.description(),input.productType(),input.price(),input.currency(),input.imageUrl(),input.imageAlt(),input.stock(),input.active());return products.save(p);}
    @DeleteMapping("/admin/products/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteProduct(@PathVariable Long id){products.delete(products.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND)));}
    @GetMapping("/categories") public List<Category> categories(){return categories.findAll().stream().filter(Category::isActive).toList();}
    @GetMapping("/admin/categories") public List<Category> adminCategories(){return categories.findAll();}
    @PostMapping("/admin/categories") @ResponseStatus(HttpStatus.CREATED) public Category createCategory(@RequestBody CategoryInput i){if(i.name()==null||i.name().isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Category name is required");return categories.save(new Category(i.name().trim(),i.description(),i.active()));}
    @PutMapping("/admin/categories/{id}") public Category updateCategory(@PathVariable Long id,@RequestBody CategoryInput i){Category c=categories.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));c.update(i.name(),i.description(),i.active());return categories.save(c);}
    @DeleteMapping("/admin/categories/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteCategory(@PathVariable Long id){categories.delete(categories.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND)));}
    private void validate(ProductInput i){if(i.handle()==null||i.handle().isBlank()||i.title()==null||i.title().isBlank()||i.price()==null||i.price().signum()<0||i.stock()<0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Handle, title, non-negative price and stock are required");}
    public record ProductInput(String handle,String title,String description,String productType,BigDecimal price,String currency,String imageUrl,String imageAlt,int stock,boolean active){Product toProduct(){return new Product(handle,title,description,productType,price,currency==null?"USD":currency,imageUrl,imageAlt,stock,active);}}
    public record CategoryInput(String name,String description,boolean active){}
}
