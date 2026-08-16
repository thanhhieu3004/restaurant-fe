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

dưới đây là api customer service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/customer")
@RequiredArgsConstructor
public class CustomerController {
    private final CustomerService customerService;

    @PostMapping
    public ResponseEntity<ApiResponse<CustomerEntity>> create(@RequestBody CustomerCreateRequest request){
        try {
            CustomerEntity entity = customerService.create(request);
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                                .body(entity)
                                                .message("Tạo khách hàng thành công")
                                                .build()                                  
            );                                    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
        
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerEntity>> findById(@PathVariable Long id){
        try {
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                            .body(customerService.findById(id))
                                            .message("Lấy khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }

    @GetMapping()
    public ResponseEntity<ApiResponse<List<CustomerEntity>>> findAll(){
        try {
            return ResponseEntity.ok(ApiResponse.<List<CustomerEntity>>builder()
                                            .body(customerService.findAll())
                                            .message("Lấy khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<List<CustomerEntity>>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerEntity>> delete(@PathVariable Long id){
        try {
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                            .body(customerService.delete(id))
                                            .message("Xóa khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }

    @PostMapping("/block")
    public ResponseEntity<ApiResponse<CustomerEntity>> block(@PathVariable Long id){
        try {
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                            .body(customerService.block(id))
                                            .message("Khóa khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }

    @PostMapping("/unblock")
    public ResponseEntity<ApiResponse<CustomerEntity>> unblock(@PathVariable Long id){
        try {
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                            .body(customerService.unblock(id))
                                            .message("Mở khóa khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerEntity>> update(@PathVariable Long id, @RequestBody CustomerUpdateRequest request){
        try {
            return ResponseEntity.ok(ApiResponse.<CustomerEntity>builder()
                                            .body(customerService.update(id, request))
                                            .message("Cập nhật khách hàng thành công")
                                            .build()    
            );
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(ApiResponse.<CustomerEntity>builder()
                                                                .message(e.getMessage())
                                                                .body(null)
                                                                .build()
                                );
        }
    }
}




dưới đây là các class liên quan:

@Entity
@Table(name = "customers")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class CustomerEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column
    private String fullName;

    @Column(unique = true)
    private String phone;

    @Column
    private String status; // ACTIVE, INACTIVE
}

@Builder
public class CustomerCreateRequest {
    private String fullName;
    private String phone;
}
public class ApiResponse<T> {
    private String message;
    private T body;
}


public class CustomerUpdateRequest {
    private String fullName;
}





```