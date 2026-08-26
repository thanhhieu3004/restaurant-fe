```
đây là các api của api_gateway service ở backend:
@Bean
public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
    http
        .csrf(csrf -> csrf.disable())
        .authorizeExchange(exchanges -> exchanges
            .pathMatchers("/identity/api/auth/login").permitAll()
            .pathMatchers("/identity/api/auth/logout").permitAll()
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
@RequestMapping("/api/transaction")
@RequiredArgsConstructor
public class TransactionController {
    private final TransactionService transactionService;
    
    @GetMapping
    public ResponseEntity<?> findAll(){
        ApiResponse<?> apiResponse = ApiResponse.builder()
                                        .body(transactionService.findAll())
                                        .message("Lấy danh sách giao dịch thành công")
                                        .build();
        return ResponseEntity.ok(apiResponse);
    }
}


dưới đây là các class liên quan:

@Entity
@Table(name = "transactions")
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class TransactionEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_id")
    private Long invoiceId;

    @Column(name = "customer_phone")
    private String customerPhone;

    @Column(name = "customer_name")
    private String customerName;

    @Column
    private BigDecimal totalPrice;

    @Column(name = "reference_code", unique = true)
    private String referenceCode;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status; // PENDING, PAID, UNPAID

    @Column
    private String method;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

public enum TransactionStatus {
    PENDING, PAID, UNPAID;
    
    public Set<TransactionStatus> nextValidStatuses() {
        return switch (this) {
            case PENDING -> Set.of(PAID, UNPAID);
            case PAID, UNPAID -> Set.of();
        };
    }

    public Boolean canTransitionTo(TransactionStatus status){
        return this.nextValidStatuses().contains(status);
    }
}







```