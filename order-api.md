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

dưới đây là api order service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/order")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService service;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderDto>> create(@RequestBody OrderCreateRequest request) {
        try {
            OrderDto entity = service.create(request);
            ApiResponse<OrderDto> response = ApiResponse.<OrderDto>builder()
                    .message("Đặt món thành công")
                    .body(entity)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<OrderDto> response = ApiResponse.<OrderDto>builder()
                                            .message(e.getMessage()).body(null)
                                            .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<OrderDto>>> findAllDto(
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "10") int size) {
        Page<OrderDto> orders = service.findAllDto(page, size);
        ApiResponse<Page<OrderDto>> response = ApiResponse.<Page<OrderDto>>builder()
                .message("Lấy danh sách đơn hàng thành công")
                .body(orders)
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> findByIdDto(@PathVariable Long id){
        OrderDto entity = service.findByIdDto(id);
        ApiResponse<OrderDto> response = ApiResponse.<OrderDto>builder()
                .message("Lấy thông tin đơn hàng thành công")
                .body(entity)
                .build();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Boolean>> delete(@PathVariable Long id){
        try {
            service.delete(id);
            ApiResponse<Boolean> response = ApiResponse.<Boolean>builder()
                    .message("Hủy đơn hàng thành công")
                    .body(true)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Boolean>builder()
                            .body(false)
                            .message(e.getMessage())
                            .build());
        }
    }

    @PostMapping("/complete/{id}")
    public ResponseEntity<?> completeOrder(@PathVariable Long id){
        try {
            service.completeOrder(id);
            ApiResponse<Boolean> response = ApiResponse.<Boolean>builder()
                    .message("Hoàn thành đơn hàng thành công")
                    .body(true)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Boolean>builder()
                            .body(false)
                            .message(e.getMessage())
                            .build());
        }
    }

    @GetMapping("/update-quantity")
    public ResponseEntity<?> updateQuantity(@RequestParam Long orderId, @RequestParam Long foodId, @RequestParam int quantity){
        service.updateQuantityDetail(orderId, foodId, quantity);
        ApiResponse<?> apiResponse = ApiResponse.builder()
                                                .body(null)
                                                .message("Cập nhật thành công")
                                                .build();
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/pay")
    public ResponseEntity<?> findOrderToPayByTable(@RequestParam Long tableId,
                                                @RequestParam Long restaurantId,
                                                @RequestParam Long floorId){
                                                    
        return ResponseEntity.ok(service.findByTableIdAndRestaurantIdAndFloorIdAndStatus(tableId, restaurantId, floorId, OrderStatus.valueOf("PENDING")));
    }
    

    @GetMapping("/table")
    public ResponseEntity<?> findByTable(
            @RequestParam Long tableId,
            @RequestParam Long floorId,
            @RequestParam Long restaurantId
    ){
        ApiResponse<List<OrderDto>> apiResponse = ApiResponse.<List<OrderDto>>builder()
                                    .body(service.findByTableIdAndRestaurantIdAndFloorIdAndStatus(tableId, restaurantId, floorId, OrderStatus.valueOf("WAIT_CONFIRM")))
                                    .message("Lấy thông tin danh sách đơn món thành công")
                                    .build();
        return ResponseEntity.ok(apiResponse);
    }

    @PostMapping("/confirm/{orderId}")
    public ResponseEntity<?> confirm(@PathVariable Long orderId){
        try {
            service.confirm(orderId);
            ApiResponse<Boolean> response = ApiResponse.<Boolean>builder()
                    .message("Xác nhận đơn món thành công")
                    .body(true)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<Boolean>builder()
                            .body(false)
                            .message(e.getMessage())
                            .build());
        }
    }

    @GetMapping("/customer/{customerPhone}")
    public ResponseEntity<?> findByTable(
          @PathVariable String customerPhone
    ){
        ApiResponse<List<OrderDto>> apiResponse = ApiResponse.<List<OrderDto>>builder()
                                    .body(service.findByCustomerPhone(customerPhone))
                                    .message("Lấy danh sách đơn món bởi khách hàng thành công")
                                    .build();
        return ResponseEntity.ok(apiResponse);
    }
}


dưới đây là các class liên quan:

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderCreateRequest {
    private String customerPhone;
    private String customerName;
    private BigDecimal totalPrice;
    List<Food> foods;
    private Long tableId;
    private Long floorId;
    private Long restaurantId;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}

@AllArgsConstructor @NoArgsConstructor @Builder @Data
public class OrderDto {
    private String status; //WAIT_CONFIRM, WAITING, PENDING, COMPLETED, CANCELED
    private String customerPhone;
    private String customerName;
    private Instant createdAt;
    private List<OrderDetailDto> orderDetailDtos;
}

public class OrderDetailDto {
    private String foodName;
    private int quantity;
    private BigDecimal currentPrice;
    private String status; //WAIT_CONFIRM, COOKING, COOKED, CANCELED, SOLD_OUT;
}





```