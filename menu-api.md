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

dưới đây là api restaurant service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/category")
@RequiredArgsConstructor
public class CategoryController {
    private final CategoryService categoryService;

    @PostMapping
    public ResponseEntity<ApiResponse<CategoryEntity>> create(@RequestBody CategoryCreateRequest request) {
        try {
            CategoryEntity createdCategory = categoryService.create(request);
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message("Tạo danh mục thành công")
                    .body(createdCategory)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @DeleteMapping("/{categoryId}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long categoryId) {
        try {
            categoryService.delete(categoryId);
            ApiResponse<Void> response = ApiResponse.<Void>builder()
                    .message("Xóa danh mục thành công")
                    .body(null)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<Void> response = ApiResponse.<Void>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryEntity>> findById(@PathVariable Long id) {
        try {
            CategoryEntity category = categoryService.findById(id);
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message("Lấy danh mục thành công")
                    .body(category)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryEntity>>> findAll() {
        List<CategoryEntity> activeCategories = categoryService.findAll();
        ApiResponse<List<CategoryEntity>> response = ApiResponse.<List<CategoryEntity>>builder()
                .message("Lấy danh sách danh mục thành công")
                .body(activeCategories)
                .build();
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryEntity>> update(@RequestBody CategoryUpdateRequest request,
                                                                @PathVariable Long id) {
        try {
            CategoryEntity createdCategory = categoryService.update(id, request);
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message("Sửa danh mục thành công")
                    .body(createdCategory)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<CategoryEntity> response = ApiResponse.<CategoryEntity>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }
}








dưới đây là các class liên quan:
@Entity
@Table(name = "categories")
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class CategoryEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String name;

    @Column
    private String status;

    @Column(name = "created_at")
    @CreationTimestamp
    private Instant createdAt;

    @Column(name = "updated_at")
    @UpdateTimestamp
    private Instant updatedAt;
}
public class CategoryCreateRequest {
    private String name;
}
public class ApiResponse<T> {
    private String message;
    private T body;
}
public class CategoryUpdateRequest {
    private String name;
}











```