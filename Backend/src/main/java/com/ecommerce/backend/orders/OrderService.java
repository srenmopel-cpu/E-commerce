package com.ecommerce.backend.orders;

import com.ecommerce.backend.catalog.Product;
import com.ecommerce.backend.catalog.ProductRepository;
import com.ecommerce.backend.catalog.StockChange;
import com.ecommerce.backend.catalog.StockChangeRepository;
import com.ecommerce.backend.payments.Payment;
import com.ecommerce.backend.payments.PaymentRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

@Service
public class OrderService {
    private static final Logger logger = LoggerFactory.getLogger(OrderService.class);
    private final OrderRepository orders;
    private final ProductRepository products;
    private final StockChangeRepository stockChanges;
    private final PaymentRepository payments;
    private final JsonMapper json;

    public OrderService(OrderRepository orders, ProductRepository products,
            StockChangeRepository stockChanges, PaymentRepository payments, JsonMapper json) {
        this.orders = orders;
        this.products = products;
        this.stockChanges = stockChanges;
        this.payments = payments;
        this.json = json;
    }

    @Transactional
    public StoreOrder place(OrderController.OrderInput input, String customerEmail, String customerName) {
        if (input.items() == null || input.items().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order items are required.");
        }
        if (!"COD".equals(input.paymentMethod()) && !"Online".equals(input.paymentMethod())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported payment method.");
        }
        // The server owns order IDs. Client generated short IDs could collide and
        // cause a valid repeat checkout to fail against the order/payment unique keys.
        String orderId = "Pel-" + UUID.randomUUID().toString().toUpperCase(java.util.Locale.ROOT);

        Map<Product, Integer> quantities = new LinkedHashMap<>();
        List<Map<String, Object>> orderLines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        String currency = null;
        for (Map<String, Object> line : input.items()) {
            Object handleValue = line.get("productHandle");
            Object quantityValue = line.get("quantity");
            if (!(handleValue instanceof String handle) || handle.isBlank()
                    || !(quantityValue instanceof Number number)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each order item needs a product and quantity.");
            }
            int quantity = number.intValue();
            if (quantity < 1 || number.doubleValue() != quantity) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item quantities must be positive whole numbers.");
            }
            Product product = products.findByHandleForUpdate(handle)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "A product in this order no longer exists."));
            if (!product.isActive()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, product.getTitle() + " is no longer available.");
            }
            try {
                quantities.merge(product, quantity, Math::addExact);
            } catch (ArithmeticException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item quantities are too large.");
            }
            String productCurrency = product.getCurrency() == null ? "USD" : product.getCurrency();
            if (currency != null && !currency.equals(productCurrency)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Products with different currencies cannot be checked out together.");
            }
            currency = productCurrency;
            BigDecimal unitPrice = product.getPrice().setScale(2, RoundingMode.HALF_UP);
            total = total.add(unitPrice.multiply(BigDecimal.valueOf(quantity)));
            if (total.precision() > 12) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The order total is too large.");
            }
            Map<String, Object> savedLine = new LinkedHashMap<>();
            savedLine.put("lineId", line.getOrDefault("lineId", product.getHandle()));
            savedLine.put("productHandle", product.getHandle());
            savedLine.put("productTitle", product.getTitle());
            savedLine.put("variantId", line.getOrDefault("variantId", "default"));
            savedLine.put("variantTitle", line.getOrDefault("variantTitle", "Default Title"));
            savedLine.put("price", unitPrice);
            savedLine.put("currency", productCurrency);
            savedLine.put("quantity", quantity);
            orderLines.add(savedLine);
        }

        for (Map.Entry<Product, Integer> entry : quantities.entrySet()) {
            Product product = entry.getKey();
            int previous = product.getStock();
            int requested = entry.getValue();
            if (requested > previous) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Not enough stock for " + product.getTitle() + ". Available: " + previous + ".");
            }
            product.decreaseStock(requested);
            products.save(product);
            stockChanges.save(new StockChange(product.getId(), product.getTitle(), "PRD-" + product.getId(),
                    previous, product.getStock(), "Customer order " + orderId));
        }

        String paymentStatus = "COD".equals(input.paymentMethod()) ? "Due on delivery" : "Pending verification";
        StoreOrder order;
        try {
            order = new StoreOrder(orderId, input.paymentMethod(), paymentStatus, total,
                    currency == null ? "USD" : currency, customerEmail, customerName, input.shippingAddress(),
                    json.writeValueAsString(orderLines));
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid order items.");
        }
        try {
            StoreOrder saved = orders.save(order);
            payments.save(new Payment(saved.getId(), saved.getPaymentMethod(), saved.getPaymentStatus(),
                    saved.getTotal(), saved.getCurrency()));
            return saved;
        } catch (DataIntegrityViolationException exception) {
            logger.error("Database constraint rejected order {} during checkout", orderId, exception);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The database rejected this order. Check the backend log for the exact constraint error.");
        }
    }
}
