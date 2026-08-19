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
@RequestMapping("/api/order")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService service;

    @PutMapping()
    public ResponseEntity<ApiResponse<OrderDto>> update(@RequestBody OrderUpdateRequest request) {
        try {
            ApiResponse<OrderDto> apiResponse = ApiResponse.<OrderDto>builder()
                    .body(service.update(request))
                    .message("Cập nhật đơn món thành công")
                    .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
            ApiResponse<OrderDto> apiResponse = ApiResponse.<OrderDto>builder()
                    .body(null)
                    .message(e.getMessage())
                    .build();
            return ResponseEntity.badRequest().body(apiResponse);
        }
    }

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
    public ResponseEntity<ApiResponse<List<OrderDto>>> findAllDto() {
        List<OrderDto> orders = service.findAllDto();
        ApiResponse<List<OrderDto>> response = ApiResponse.<List<OrderDto>>builder()
                .message("Lấy danh sách đơn hàng thành công")
                .body(orders)
                .build();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> findByIdDto(@PathVariable Long id) {
        OrderDto entity = service.findByIdDto(id);
        ApiResponse<OrderDto> response = ApiResponse.<OrderDto>builder()
                .message("Lấy thông tin đơn hàng thành công")
                .body(entity)
                .build();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Boolean>> delete(@PathVariable Long id) {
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
    public ResponseEntity<?> completeOrder(@PathVariable Long id) {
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

    @GetMapping("/pay")
    public ResponseEntity<?> findOrderToPayByTable(@RequestParam Long tableId) {
        ApiResponse<?> apiResponse = ApiResponse.builder()
                .body(service.findByTableIdAndStatus(tableId, OrderStatus.valueOf("COOKED")))
                .message("Tìm đơn món của bàn để thanh toán")
                .build();
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/customer/table")
    public ResponseEntity<?> findByCustomerTable(@RequestParam("tableId") Long tableId) {
        ApiResponse<List<OrderDto>> apiResponse = ApiResponse.<List<OrderDto>>builder()
                .body(service.findByCustomerTable(tableId))
                .message("Lấy thông tin danh sách đơn món theo bàn khách hàng thành công")
                .build();
        return ResponseEntity.ok(apiResponse);
    }

    @PostMapping("/confirm")
    public ResponseEntity<?> confirm(@RequestParam("orderId") Long orderId) {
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
            @PathVariable String customerPhone) {
        ApiResponse<List<OrderDto>> apiResponse = ApiResponse.<List<OrderDto>>builder()
                .body(service.findByCustomerPhone(customerPhone))
                .message("Lấy danh sách đơn món bởi khách hàng thành công")
                .build();
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/table")
    public ResponseEntity<?> findByTableOrder(@RequestParam("tableId") Long tableId) {
        ApiResponse<List<OrderDto>> apiResponse = ApiResponse.<List<OrderDto>>builder()
                .body(service.findByTableOrder(tableId))
                .message("Lấy danh sách đơn món bởi bàn trong order thành công")
                .build();
        return ResponseEntity.ok(apiResponse);
    }
}


dưới đây là các class liên quan:

public class OrderUpdateRequest {
    private String customerPhone;
    private String customerName;
    private BigDecimal totalPrice;
    List<Food> foods;
    private Long restaurantId;
    private Long floorId;
    private Long tableId;
    private Long id;
    private String status;
}

public class OrderCreateRequest {
    private String customerPhone;
    private String customerName;
    private BigDecimal totalPrice;
    List<Food> foods;
    private Long restaurantId;
    private Long floorId;
    private Long tableId;
}


public class ApiResponse<T> {
    private String message;
    private T body;
}

public class OrderDto {
    private Long id;
    private String status; // WAIT_CONFIRM, COOKING, COOKED, PENDING, COMPLETED;
    private Long restaurantId;
    private Long floorId;
    private Long tableId;
    private String customerPhone;
    private String customerName;
    private Instant createdAt;
    private List<OrderDetailDto> orderDetailDtos;
}

public class OrderDetailDto {
    private String foodName;
    private int quantity;
    private BigDecimal currentPrice;
    private String status; // WAIT_CONFIRM, COOKING, COOKED, SOLD_OUT;
}

public enum OrderStatus {
    WAIT_CONFIRM, COOKING, COOKED, PENDING, COMPLETED;

    public Set<OrderStatus> nextValidStatuses() {
        return switch (this) {
            case WAIT_CONFIRM -> Set.of(COOKING);
            case COOKING -> Set.of(COOKED);
            case COOKED -> Set.of(PENDING);
            case PENDING -> Set.of(COMPLETED);
            case COMPLETED -> Set.of();
        };
    }

    public Boolean canTransitionTo(OrderStatus status){
        return this.nextValidStatuses().contains(status);
    }
}

public enum OrderDetailStatus {
    WAIT_CONFIRM, COOKING, COOKED, SOLD_OUT;
    
    public Set<OrderDetailStatus> nextValidStatuses() {
        return switch (this) {
            case WAIT_CONFIRM -> Set.of(COOKING);
            case COOKING -> Set.of(COOKED, SOLD_OUT);
            case COOKED, SOLD_OUT -> Set.of();
        };
    }
    public Boolean canTransitionTo(OrderDetailStatus status){
        return this.nextValidStatuses().contains(status);
    }
}



```