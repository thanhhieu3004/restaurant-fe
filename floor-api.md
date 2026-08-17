```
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
@RequestMapping("api/floor")
@RequiredArgsConstructor
public class FloorController {
    private final FloorService floorService;

    @GetMapping("/restaurant")
    public ResponseEntity<?> findByRestaurantId(@RequestParam Long restaurantId){
        return ResponseEntity.ok(ApiResponse.<List<FloorEntity>>builder()
            .message("Lấy danh sách lầu thành công")
            .body(floorService.findByRestaurantId(restaurantId))
            .build());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody FloorCreateRequest request){
        try {
            FloorEntity floorEntity = floorService.create(request);
            return ResponseEntity.ok(ApiResponse.<FloorEntity>builder()
                .message("Tạo lầu thành công")
                .body(floorEntity)
                .build());
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.builder()
                .message(e.getMessage())
                .build());
        }
    }

    @DeleteMapping
    public ResponseEntity<?> delete(@RequestParam Long restaurantId, @RequestParam Long floorId){
        restaurantStatusService.updateStatusFloor(restaurantId, floorId, "INACTIVE");
            return ResponseEntity.ok(ApiResponse.<FloorEntity>builder()
                .message("Xóa lầu thành công")
                .body(null)
                .build());
    }

    @GetMapping()
    public ResponseEntity<?> findAll(){
        return ResponseEntity.ok(ApiResponse.<List<FloorEntity>>builder()
            .message("Lấy danh sách lầu thành công")
            .body(floorService.findAll())
            .build());
    }

    @PostMapping("/active")
    public ResponseEntity<?> active(
        @RequestParam("restaurantId") Long restaurantId,
        @RequestParam("floorId") Long floorId
    ){
        restaurantStatusService.updateStatusFloor(restaurantId, floorId, "ACTIVE");
        ApiResponse<?> apiResponse = ApiResponse.builder()
                            .body(null)
                            .message("ACTIVE lầu thành công")
                            .build();
        return ResponseEntity.ok(apiResponse);
    }
}

dưới đây là các class liên quan:
@Entity
@Table(name = "floors")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class FloorEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column
    private int index;

    @Column
    private String status; // ACTIVE, INACTIVE

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FloorCreateRequest {
    private int index;
    private Long restaurantId;
}


























```