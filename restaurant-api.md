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

dưới đây là api restaurant service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/restaurant")
@RequiredArgsConstructor
public class RestaurantController {
    private final RestaurantService restaurantService;

    @GetMapping("/{id}")
    public ResponseEntity<?> getRestaurantById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.<RestaurantEntity>builder()
                .body(restaurantService.getById(id))
                .message("Lấy thông tin nhà hàng thành công")
                .build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRestaurant(@PathVariable Long id) {
        restaurantStatusService.updateStatusRestaurant(id, "INACTIVE");
        return ResponseEntity.ok(ApiResponse.builder()
                .message("Inactive nhà hàng thành công")
                .body(null)
                .build());
    }

    @PostMapping
    public ResponseEntity<?> createRestaurant(@RequestBody RestaurantCreateRequest request) {
        return ResponseEntity.ok(ApiResponse.<RestaurantEntity>builder()
                .body(restaurantService.create(request))
                .message("Tạo nhà hàng thành công")
                .build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateRestaurant(@PathVariable Long id, @RequestBody RestaurantUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.<RestaurantEntity>builder()
                .body(restaurantService.update(id, request))
                .message("Cập nhật nhà hàng thành công")
                .build());
    }

    @GetMapping
    public ResponseEntity<?> findAllRestaurant() {
        return ResponseEntity.ok(ApiResponse.<List<RestaurantEntity>>builder()
                .body(restaurantService.findAll())
                .message("Lấy danh sách nhà hàng thành công")
                .build());
    }

    @PutMapping("/active/{id}")
    public ResponseEntity<?> active(@PathVariable Long id) {
        restaurantStatusService.updateStatusRestaurant(id, "ACTIVE");
        return ResponseEntity.ok(ApiResponse.<RestaurantEntity>builder()
                .body(null)
                .message("Active nhà hàng thành công")
                .build());
    }

}

dưới đây là các class liên quan:
@Entity
@Table(name = "restaurants")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class RestaurantEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private String name;

    @Column
    private String address;

    @Column
    private String phone;

    @Column
    private String status;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}

public class RestaurantCreateRequest {
    private String name;

    private String address;

    private String phone;
}

public class RestaurantUpdateRequest {
    private String name;

    private String address;

    private String phone;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}

```