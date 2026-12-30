package com.ecommerce.backend.orders;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;
import com.ecommerce.backend.payments.PaymentRepository;

@RestController
@RequestMapping("/api")
public class OrderController {

    private static final List<String> ORDER_STATUSES =
            List.of("Pending", "Confirmed", "Processing", "Shipped", "Delivered");

    private final OrderRepository orders;
    private final OrderService orderService;
    private final PaymentRepository payments;

    public OrderController(OrderRepository orders, OrderService orderService, PaymentRepository payments) {
        this.orders = orders;
        this.orderService = orderService;
        this.payments = payments;
    }

    @GetMapping("/orders")
    public List<StoreOrder> orders(HttpServletRequest request) {
        String email = authenticatedEmail(request);
        return orders.findAll().stream()
                .filter(order -> order.getCustomerEmail() != null && email.equalsIgnoreCase(order.getCustomerEmail()))
                .toList();
    }

    @GetMapping("/admin/orders")
    public List<StoreOrder> adminOrders() {
        return orders.findAll();
    }

    @GetMapping("/orders/{id}")
    public StoreOrder order(@PathVariable String id, HttpServletRequest request) {
        StoreOrder order = find(id);
        if (order.getCustomerEmail() == null || !order.getCustomerEmail().equalsIgnoreCase(authenticatedEmail(request))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found");
        }
        return order;
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public StoreOrder create(@RequestBody OrderInput input, HttpServletRequest request) {
        return orderService.place(input, authenticatedEmail(request), authenticatedName(request));
    }

    @PatchMapping("/admin/orders/{id}/status")
    public StoreOrder status(@PathVariable String id, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (!ORDER_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported order status");
        }

        StoreOrder order = find(id);
        order.setStatus(status);
        return orders.save(order);
    }

    @PostMapping("/admin/orders/{id}/verify-payment")
    public StoreOrder verify(@PathVariable String id) {
        StoreOrder order = find(id);
        order.setPaymentStatus("Verified");
        payments.findAll().stream().filter(payment -> payment.getOrderId().equals(id)).findFirst()
                .ifPresent(payment -> { payment.setStatus("Verified"); payments.save(payment); });
        return orders.save(order);
    }

    private StoreOrder find(String id) {
        return orders.findById(id)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private String authenticatedEmail(HttpServletRequest request) {
        Object email = request.getAttribute("authenticatedEmail");
        if (!(email instanceof String value) || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to access your orders.");
        }
        return value;
    }

    private String authenticatedName(HttpServletRequest request) {
        Object name = request.getAttribute("authenticatedName");
        return name instanceof String value ? value : "Customer";
    }

    public record OrderInput(
            String id,
            String paymentMethod,
            java.math.BigDecimal total,
            String currency,
            String customerEmail,
            String customerName,
            String shippingAddress,
            List<Map<String, Object>> items) {}
}
