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

dưới đây là api order service đằng sau api_gateway ở backend:
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/food-order")
public class FoodOrderController {
    private final FoodOrderService service;

    @PostMapping("/detail/cook")
    public ResponseEntity<?> cookFood(@RequestParam Long foodOrderId,
                                        @RequestParam Long foodId,
                                        @RequestParam Long orderId){
        try {
            ApiResponse<FoodOrderDetailEntity> apiResponse = ApiResponse.<FoodOrderDetailEntity>builder()
                                        .body(service.cookFood(foodOrderId, foodId, orderId))
                                        .message("Món ăn đã nấu xong")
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

    @PostMapping("/detail/sold-out")
    public ResponseEntity<?> soldOutFood(@RequestParam Long foodOrderId,
                                        @RequestParam Long foodId,
                                        @RequestParam Long orderId){
        try {
            ApiResponse<FoodOrderDetailEntity> apiResponse = ApiResponse.<FoodOrderDetailEntity>builder()
                                        .body(service.soldOutFood(foodOrderId, foodId, orderId))
                                        .message("Cập nhật trạng thái hết món thành công")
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


    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<?> findByRestaurantId(@PathVariable Long restaurantId){
        ApiResponse<List<FoodOrderDto>> apiResponse = ApiResponse.<List<FoodOrderDto>>builder()
                                        .body(service.findByRestaurantId(restaurantId))
                                        .message("Lấy danh sách đơn bếp theo nhà hàng thành công")
                                        .build();
        return ResponseEntity.ok(apiResponse);
    }
    
}


dưới đây là các class liên quan:

public class FoodOrderDetailEntity {
    @EmbeddedId
    private FoodOrderDetailId id;

    @Column(name = "food_name")
    private String foodName;

    @Column
    private int quantity;

    @Column
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    private DetailStatus status;
}

public class FoodOrderDto {
    private Long id;

    private FoodOrderStatus status;

    private Long tableId;

    private Long floorId;

    private Long restaurantId;

    private Long orderId;

    private Instant createdAt;

    private Instant updatedAt;

    private List<FoodOrderDetailDto> lDetailDtos;
}

public class FoodOrderDetailDto {
    private String foodName;
    private Long foodId;
    private Long foodOrderId;
    private int quantity;
    private DetailStatus status;
}

public enum DetailStatus {
    WAITING, SOLD_OUT, COOKED;
    
    public Set<DetailStatus> nextValidStatuses() {
        return switch (this) {
            case WAITING -> Set.of(SOLD_OUT, COOKED);
            case COOKED, SOLD_OUT -> Set.of();
        };
    }

    public Boolean canTransitionTo(DetailStatus status){
        return this.nextValidStatuses().contains(status);
    }
}


public enum FoodOrderStatus {
    WAITING, COMPLETED;
    
    public FoodOrderStatus nextValidStatuses() {
        return switch (this) {
            case WAITING -> COMPLETED;
            case COMPLETED -> null;
        };
    }

    public Boolean canTransitionTo(FoodOrderStatus status){
        return this.nextValidStatuses().equals(status);
    }
}


```