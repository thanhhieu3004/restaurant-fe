```
đây là các api của api_gateway service ở backend:
@Bean
public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
    http
        .csrf(csrf -> csrf.disable())
        .authorizeExchange(exchanges -> exchanges
            .pathMatchers("/identity/api/auth/login").permitAll()
            .pathMatchers("/identity/api/**").hasAnyRole("ADMIN")
            .pathMatchers("/kitchen/api/**").hasAnyRole("ADMIN", "KITCHEN")

            .pathMatchers("/order/api/order/table").permitAll()
            .pathMatchers(HttpMethod.POST, "/order/api/order").permitAll()
            .pathMatchers("/order/api/**").hasAnyRole("WAITER", "ADMIN")
            
            .pathMatchers(HttpMethod.GET, "/menu/api/**").permitAll()
            .pathMatchers("/menu/api/**").hasAnyRole("ADMIN", "KITCHEN")

            .pathMatchers("/reservation/api/**").hasAnyRole("WAITER", "ADMIN")

            .pathMatchers("/restaurant/api/table/qrCode/**").permitAll()
            .pathMatchers("/restaurant/api/table/**").hasAnyRole("WAITER", "ADMIN") // nhân viên cập nhật status bàn
            .pathMatchers("/restaurant/api/**").hasAnyRole("ADMIN")
            
            .pathMatchers("/payment/api/**").hasAnyRole("WAITER", "ADMIN")
            .pathMatchers("/customer/api/**").hasAnyRole("ADMIN", "WAITER")
        )
        .oauth2ResourceServer(oauth2 -> oauth2
            .jwt(jwt -> jwt.jwtAuthenticationConverter(grantedAuthoritiesExtractor()))
        );
    return http.build();
}

url_api_gateway: http://localhost:8087/

dưới đây là api payment service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/invoice")
@RequiredArgsConstructor
public class InvoiceController {
    private final InvoiceService service;

    @PostMapping("/direct")
    public ResponseEntity<?> processDirect(@RequestBody InvoiceCreateRequest request, 
                                        @RequestHeader("X-User-Id") String userId) {
        try {
            ApiResponse<InvoiceEntity> apiResponse = ApiResponse.<InvoiceEntity>builder()
                                    .body(service.processDirect(request, userId))
                                    .message("Tạo hóa đơn thanh toán tiền mặt thành công")
                                    .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
            ApiResponse<InvoiceEntity> apiResponse = ApiResponse.<InvoiceEntity>builder()
                                    .body(null)
                                    .message(e.getMessage())
                                    .build();
            return ResponseEntity.badRequest().body(apiResponse);
        }
    }

    @PostMapping("/online")
    public ResponseEntity<?> processOnline(@RequestBody InvoiceCreateRequest request,
                                        @RequestHeader("X-User-Id") String userId) {
        try {
            ApiResponse<Map<?, ?>> apiResponse = ApiResponse.<Map<?, ?>>builder()
                                    .body(service.processOnline(request, userId))
                                    .message("Tạo hóa đơn thanh toán tiền mặt thành công")
                                    .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
            ApiResponse<Map<?, ?>> apiResponse = ApiResponse.<Map<?, ?>>builder()
                                    .body(null)
                                    .message(e.getMessage())
                                    .build();
            return ResponseEntity.badRequest().body(apiResponse);
        }
    }

    @GetMapping("/confirm")
    public ResponseEntity<?> confirmPaidDirect(@RequestParam Long invoiceId, String userId){
        try {
            ApiResponse<Boolean> apiResponse = ApiResponse.<Boolean>builder()
                                    .body(service.confirmPaidDirect(invoiceId, userId))
                                    .message("Xác nhận hóa đơn thanh toán tiền mặt thành công")
                                    .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
             ApiResponse<Boolean> apiResponse = ApiResponse.<Boolean>builder()
                                    .body(false)
                                    .message(e.getMessage())
                                    .build();
            return ResponseEntity.badRequest().body(apiResponse);
        }
    }

    @GetMapping("/customer/{customerPhone}")
    public ResponseEntity<?> findByCustomerPhone(@PathVariable String customerPhone){
        ApiResponse<List<InvoiceDto>> apiResponse = ApiResponse.<List<InvoiceDto>>builder()
                                                        .body(service.findByCustomerPhone(customerPhone))
                                                        .message("Lấy danh sách hóa đơn thành công")
                                                        .build();
        return ResponseEntity.ok(apiResponse);
    }

    @DeleteMapping("/{invoiceId}")
    public ResponseEntity<?> cancelInvoice(@PathVariable Long invoiceId){
        ApiResponse<Boolean> apiResponse = ApiResponse.<Boolean>builder()
                                        .body(service.cancelInvoice(invoiceId))
                                        .message("Hủy hóa đơn thành công")
                                        .build();
        return ResponseEntity.ok(apiResponse);
    }

}

dưới đây là method processOnline ở class service trả về kiểu Map:
public Map<?, ?> processOnline(InvoiceCreateRequest request, String userId){
        InvoiceEntity entity = create(request, "ONLINE", userId);
        TransactionCreateRequest tCreateRequest = TransactionCreateRequest.builder()
                                                .customerName(entity.getCustomerName())
                                                .customerPhone(entity.getCustomerPhone())
                                                .method("ONLINE")
                                                .invoiceId(entity.getId())
                                                .totalPrice(entity.getTotalPrice())
                                                .build();
        TransactionEntity transactionEntity = transactionService.create(tCreateRequest);

        entity.setStatus("PAID");
        update(entity);

        sendEventSuccessPayment(entity.getId());

        String qrImageUrl = vietQrService.generateVietQrUrl(transactionEntity.getTotalPrice(), transactionEntity.getReferenceCode());

        return Map.of(
                "success", true,
                "invoice", entity,
                "referenceCode", transactionEntity.getReferenceCode(),
                "qrImageUrl", qrImageUrl, // Frontend chỉ cần bỏ link này vào thẻ <img src="qrImageUrl"> là xong
                "message", "Vui lòng quét mã QR để thực hiện thanh toán chuyển khoản ngân hàng.");
    }

dưới đây là các class liên quan:
@Entity
@Table(name = "invoices")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class InvoiceEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id")
    private String employeeId;
    
    @Column(name = "customer_phone")
    private String customerPhone;

    @Column(name = "customer_name")
    private String customerName;

    @Column
    private String status; // UNPAID, PAID, CANCELLED

    @Column
    private String method;

    @Column
    private BigDecimal totalPrice;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;
}

public class InvoiceCreateRequest {
    private Long tableId;
    private Long floorId;
    private Long restaurantId;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class InvoiceDto {
    private Long id;

    private String employeeId;
    
    private String customerPhone;

    private String customerName;

    private String status; // UNPAID, PAID, CANCELLED

    private String method;

    
    private BigDecimal totalPrice;

    
    private Instant updatedAt;

    private Instant createdAt;

    private List<InvoiceDetailDto> lDetailDtos;
}

public class InvoiceDetailDto {
    private Long invoiceId;
    private Long orderId;
    private BigDecimal price;

}


```