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
@RequestMapping("/api/table")
@RequiredArgsConstructor
public class TableController {
    private final TableService tableService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TableEntity>>> findByRestaurantIdAndFloorId(
        @RequestParam("restaurantId") Long restaurantId,
        @RequestParam("floorId") Long floorId
    ) {
        List<TableEntity> list = tableService.findByRestaurantIdAndFloorId(restaurantId, floorId);
        return ResponseEntity.ok(ApiResponse.<List<TableEntity>>builder()
                .body(list)
                .message("Lấy danh sách bàn theo nhà hàng và lầu thành công")
                .build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TableEntity>> getById(@PathVariable Long id) {
        try {
            TableEntity table = tableService.getById(id);
            return ResponseEntity
                    .ok(ApiResponse.<TableEntity>builder().body(table).message("Lấy thông tin bàn").build());
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.<TableEntity>builder()
                            .message(e.getMessage())
                            .build());
        }

    }

    @PostMapping
    public ResponseEntity<ApiResponse<TableEntity>> create(@RequestBody CreateRequest createRequest) {
        TableEntity tableEntity = tableService.create(createRequest);
        return ResponseEntity.ok(ApiResponse.<TableEntity>builder()
                                            .body(tableEntity)
                                            .message("Tạo bàn thành công")
                                            .build());
    }

    @PostMapping("/reserve")
    public ResponseEntity<?> reserveTable(@RequestBody ReserveRequest request) {
        try {
            tableService.reserveTable(request);
            ApiResponse<?> apiResponse = ApiResponse.builder()
                                    .body(null)
                                    .message("Đặt bàn thành công")
                                    .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                                    .body(null)
                                    .message(e.getMessage())
                                    .build();
            return ResponseEntity.badRequest().body(apiResponse);
        }
    }

    @GetMapping("/qrCode/{qrCode}") // hiển thị thông tin bàn ở khách hàng
    public ResponseEntity<?> findByQrCode(@PathVariable String qrCode){
        ApiResponse<TableDto> apiResponse = ApiResponse.<TableDto>builder() 
                                            .body(tableService.findByQrCode(qrCode))
                                            .message("Lấy thông tin bàn thành công")
                                            .build();
        return ResponseEntity.ok(apiResponse);
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<TableEntity>>> findAll() {
        List<TableEntity> list = tableService.findAll();
        return ResponseEntity.ok(ApiResponse.<List<TableEntity>>builder()
                .body(list)
                .message("Lấy danh sách tất cả bàn thành công công")
                .build());
    }

    @PostMapping("/empty")
    public ResponseEntity<?> empty(
        @RequestParam("restaurantId") Long restaurantId,
        @RequestParam("floorId") Long floorId,
        @RequestParam("tableId") Long tableID
    ){
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                            .body(tableService.empty(restaurantId, floorId, tableID))
                            .message("EMPTY bàn thành công")
                            .build();
            return ResponseEntity.ok(apiResponse);
        } catch (Exception e) {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                            .body(null)
                            .message(e.getMessage())
                            .build();
            return ResponseEntity.ok(apiResponse);
        }
    }

    @PostMapping("/block")
    public ResponseEntity<?> block(
        @RequestParam("tableId") Long tableId
    ){
        ApiResponse<?> apiResponse = ApiResponse.builder()
                            .body(tableService.block(tableId))
                            .message("BLOCK bàn thành công")
                            .build();
        return ResponseEntity.ok(apiResponse);
    }

    @PutMapping
    public ResponseEntity<?> update(@RequestBody TableUpdateRequest request){
        ApiResponse<?> apiResponse = ApiResponse.builder()
                                    .body(tableService.update(request))
                                    .message("Cập nhật bàn ăn thành công")
                                    .build();
        return ResponseEntity.ok(apiResponse);
    }
}






dưới đây là các class liên quan:
@Entity
@Table(name = "tables")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Column(name = "floor_id")
    private Long floorId;

    @Column(name = "table_number", nullable = false, unique = true)    
    private int index;

    @Column(name = "qr_code", unique = true)
    private String qrCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TableStatus status;

    @CreationTimestamp
    @Column(name = "created_at")
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column
    private int maxPerson;
}

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateRequest {
    private Long floorId;
    private Long restaurantId;
    private int index;
    private String qrCode;
    private int maxPerson;
}


@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ReserveRequest {
    private String customerPhone;
    private String customerName;
    private Long restaurantId;
    private Long floorId;
    private Long tableId;
    private int numberOfGuests;
}

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class TableDto {
    private Long id;

    private Long restaurantId;

    private String restaurantAddress;

    private Long floorId;

    private int index;

    private String qrCode;

    private String status;

    private Instant createdAt;

    private Instant updatedAt;

    private int maxPerson;

    private String restaurantName;

    private int floorIndex;
}

public class TableUpdateRequest {
    private int maxPerson;
    private String qrCode;
    private Long tableId;
}





```