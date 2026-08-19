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

dưới đây là api menu service đằng sau api_gateway ở backend:


@RestController
@RequestMapping("/api/food")
@RequiredArgsConstructor
public class FoodController {
    private final FoodService foodService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FoodEntity>>> getAllFoods() {
        List<FoodEntity> allFoods = foodService.findAll();
        ApiResponse<List<FoodEntity>> response = ApiResponse.<List<FoodEntity>>builder()
                .message("Lấy danh sách tất cả món ăn thành công")
                .body(allFoods)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FoodEntity>> createFood(@RequestBody FoodCreateRequest request) {
        try {
            FoodEntity createdFood = foodService.create(request);
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message("Tạo món ăn thành công")
                    .body(createdFood)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<FoodEntity>> update(@PathVariable Long foodId, @RequestBody FoodUpdateRequest request) {
        try {
            FoodEntity updatedFood = foodService.update(foodId, request);
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message("Cập nhật món ăn thành công")
                    .body(updatedFood)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @PutMapping("/delete/{id}")
    public ResponseEntity<ApiResponse<FoodEntity>> deleteFood(@PathVariable Long id) {
        try {
            FoodEntity deletedFood = foodService.deleteFood(id);
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message("Xóa món ăn thành công")
                    .body(deletedFood)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<FoodEntity> response = ApiResponse.<FoodEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/category/{id}")
    public ResponseEntity<ApiResponse<List<FoodEntity>>> getAllFoods(@PathVariable Long id) {
        List<FoodEntity> allFoods = foodService.findByCategoryId(id);
        ApiResponse<List<FoodEntity>> response = ApiResponse.<List<FoodEntity>>builder()
                .message("Lấy danh sách món ăn theo danh mục thành công")
                .body(allFoods)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping("/active/{foodId}")
    public ResponseEntity<?> active(@PathVariable Long foodId){
        foodService.active(foodId);
        ApiResponse<?> apiResponse = ApiResponse.builder()
                                        .body(null)
                                        .message("ACTIVE thành công")
                                        .build();
        return ResponseEntity.ok(apiResponse);
    }
}





dưới đây là các class liên quan:
@Entity
@Table(name = "foods")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FoodEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column
    private BigDecimal price;

    @Column
    private String name;

    @Column
    private String url;

    @Column(name = "category_id")
    private Long categoryId;

    @Column
    private String status; //ACTIVE, INACTIVE

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}

public class FoodCreateRequest {
    private String url;
    private BigDecimal price;
    private Long categoryId;
}


@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FoodUpdateRequest {
    private String url;
    private BigDecimal price;
    private Long categoryId;
}


```