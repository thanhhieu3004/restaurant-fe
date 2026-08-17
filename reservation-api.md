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
            .pathMatchers("/restaurant/api/table/**").hasAnyRole("WAITER") // nhân viên cập nhật status bàn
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

dưới đây là api reservation service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/reservation")
@RequiredArgsConstructor
public class ReservationController {
    private final ReserveService reserveService;

    @PostMapping("/reserve")
    public ResponseEntity<ApiResponse<Boolean>> reserve(@RequestBody ReserveTableRequest request, @RequestHeader("X-User-Id") String userId) {
        try {
            reserveService.reserveTable(request, userId);
            return ResponseEntity.ok(ApiResponse.<Boolean>builder().body(true).message("Đặt bàn thành công").build());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                    ApiResponse.<Boolean>builder().body(false).message(e.getMessage()).build());
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ReserveEntity>>> findAll() {
        List<ReserveEntity> entities = reserveService.findAll();
        return ResponseEntity.ok(ApiResponse.<List<ReserveEntity>>builder().body(entities)
                .message("Lấy danh sách đặt bàn thành công").build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReserveEntity>> findById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.<ReserveEntity>builder().body(reserveService.findById(id))
                .message("Lấy thông tin đặt bàn thành công").build());
    }

    @PostMapping("/checkin/{id}")
    public ResponseEntity<ApiResponse<ReserveEntity>> checkinReserve(@PathVariable Long id,
                                                                @RequestHeader("X-User-Id") String userId) {
        try {
            return ResponseEntity.ok(ApiResponse.<ReserveEntity>builder()
                .body(reserveService.checkinReserve(id, userId))
                .message("Checkin bàn thành công")
                .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.<ReserveEntity>builder()
                                .body(null)
                                .message(e.getMessage())
                                .build());
        }
    }

    @PostMapping("/cancel/{id}")
    public ResponseEntity<ApiResponse<ReserveEntity>> cancelReserve(@PathVariable Long id, 
                                            @RequestHeader("X-User-Id") String userId) {
        return ResponseEntity.ok(ApiResponse.<ReserveEntity>builder()
                .body(reserveService.cancelReserve(id, userId))
                .message("Hủy đặt bàn thành công")
                .build());
    }

    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<ApiResponse<List<ReserveEntity>>> findByRestaurantId(@PathVariable Long restaurantId){
        return ResponseEntity.ok(ApiResponse.<List<ReserveEntity>>builder()
                .body(reserveService.findByRestaurantId(restaurantId))
                .message("Lấy danh sách lịch đặt bàn theo nhà hàng thành công")
                .build());
    }

    @GetMapping("/customer/{customerPhone}")
    public ResponseEntity<ApiResponse<List<ReserveEntity>>> findByCustomerPhone(@PathVariable String phone){
        ApiResponse<List<ReserveEntity>> apiResponse = ApiResponse.<List<ReserveEntity>>builder()
                        .body(reserveService.findByCustomerPhone(phone))
                        .message("Lấy danh sách lịch đặt bàn của khách hàng thành công")
                        .build();
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/reserve")
    public ResponseEntity<?> findReservationForReserve(
        @RequestParam("restaurantId") Long restaurantId,
        @RequestParam("floorId") Long floorId
    ){
        ApiResponse<List<ReserveEntity>> apiResponse = ApiResponse.<List<ReserveEntity>>builder()
                                .body(reserveService.findReservationForReserve(restaurantId, floorId))
                                .message("Tìm lịch đặt bàn theo nhà hàng, lầu, trạng thái CONFIRMED thành công")
                                .build();
        return ResponseEntity.ok(apiResponse);
    
    }

    @DeleteMapping("/reserve/checkin")
    public ResponseEntity<?> deleteByStatusCheckin(@RequestBody List<Long> ids){
        ApiResponse<?> apiResponse = ApiResponse.builder()
                        .body(reserveService.deleteByStatusCheckin(ids))
                        .message("Xóa các lịch đặt bàn đã checkin thành công")
                        .build();
        return ResponseEntity.ok(apiResponse);
    }
}



class Page sài mặc định của spring boot


dưới đây là các class liên quan:

public class ReserveTableRequest {
    private Long restaurantId;
    private Long floorId;
    private Long tableId;
    private int numberOfGuests;
    private Instant checkin;
    private String customerPhone;
    private String customerName;
    private String note;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}


@Entity
@Table(name = "reservations")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReserveEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_phone", nullable = false)
    private String customerPhone;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(name = "restaurant_id", nullable = false)
    private Long restaurantId;
    
    @Column(name = "floor_id", nullable = false)
     private Long floorId;

    @Column(name = "table_id", nullable = false)
    private Long tableId;

    @Column(name = "checkin", nullable = false)
    private Instant checkin;

    @Column(name = "number_of_guests", nullable = false)
    private int numberOfGuests;

    @Column
    private String note;

    @Column
    @Enumerated(EnumType.STRING)
    private ReserveStatus status;

    @Column(name = "employee_id")
    private String employeeId;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

public enum ReserveStatus {
    CONFIRMED, CHECKED_IN, CANCELLED;

    public Set<ReserveStatus> nextValidStatus(){
        return switch (this) {
            case CONFIRMED -> Set.of(CHECKED_IN, CANCELLED);
            case CANCELLED, CHECKED_IN -> Set.of();
        };
    }

    public Boolean canTransitionTo(ReserveStatus reservationStatus){
        return this.nextValidStatus().contains(reservationStatus);
    }
}




```