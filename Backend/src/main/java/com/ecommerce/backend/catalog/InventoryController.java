package com.ecommerce.backend.catalog;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/inventory")
public class InventoryController {
    private final ProductRepository products;
    private final StockChangeRepository changes;
    public InventoryController(ProductRepository products, StockChangeRepository changes) { this.products=products; this.changes=changes; }
    @GetMapping("/history") public List<StockChange> history() { return changes.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")); }
    @PostMapping("/adjust") public StockChange adjust(@RequestBody Adjustment input) {
        Product product=products.findById(input.productId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
        if (input.newStock()<0 || input.reason()==null || input.reason().isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A non-negative stock value and reason are required");
        product.update(product.getHandle(), product.getTitle(), product.getDescription(), product.getProductType(), product.getPrice(), product.getCurrency(), product.getImageUrl(), product.getImageAlt(), input.newStock(), product.isActive());
        products.save(product);
        return changes.save(new StockChange(product.getId(), product.getTitle(), "PRD-"+product.getId(), input.previousStock(), input.newStock(), input.reason()));
    }
    public record Adjustment(Long productId, int previousStock, int newStock, String reason) {}
}
