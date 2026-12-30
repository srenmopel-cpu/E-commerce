package com.ecommerce.backend.payments;

import com.ecommerce.backend.orders.*;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api")
public class PaymentController {
    private final PaymentRepository payments; private final OrderRepository orders;
    public PaymentController(PaymentRepository payments,OrderRepository orders){this.payments=payments;this.orders=orders;}
    @GetMapping("/admin/payments") public List<Payment> all(){
        for (StoreOrder order : orders.findAll()) {
            if (payments.findAll().stream().noneMatch(payment -> payment.getOrderId().equals(order.getId()))) {
                payments.save(new Payment(order.getId(), order.getPaymentMethod(), order.getPaymentStatus(), order.getTotal(), order.getCurrency()));
            }
        }
        return payments.findAll();
    }
    @PostMapping("/admin/payments/{orderId}/record") public Payment record(@PathVariable String orderId){StoreOrder order=orders.findById(orderId).orElseThrow();return payments.findAll().stream().filter(p->p.getOrderId().equals(orderId)).findFirst().orElseGet(()->payments.save(new Payment(orderId,order.getPaymentMethod(),order.getPaymentStatus(),order.getTotal(),order.getCurrency())));}
    @PostMapping("/admin/payments/{orderId}/refund") public Payment refund(@PathVariable String orderId){return payments.findAll().stream().filter(p->p.getOrderId().equals(orderId)).findFirst().map(p->{p.setStatus("Refund requested");return payments.save(p);}).orElseThrow();}
}
