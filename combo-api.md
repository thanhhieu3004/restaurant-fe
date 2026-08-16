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
@RequestMapping("/api/combo")
@RequiredArgsConstructor
public class ComboController {
    private final ComboService comboService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ComboDto>>> getCombosDto() {
        List<ComboDto> activeCombos = comboService.findAllDto();
        ApiResponse<List<ComboDto>> response = ApiResponse.<List<ComboDto>>builder()
                .message("Lấy danh sách combo thành công")
                .body(activeCombos)
                .build();
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ComboDto>> createCombo(@RequestBody ComboCreateRequest request) {
        try {
            ComboDto createdCombo = comboService.create(request);
            ApiResponse<ComboDto> response = ApiResponse.<ComboDto>builder()
                    .message("Tạo combo thành công")
                    .body(createdCombo)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<ComboDto> response = ApiResponse.<ComboDto>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }

    @DeleteMapping("/{comboId}")
    public ResponseEntity<ApiResponse<Void>> deleteCombo(@PathVariable Long comboId) {
        try {
            comboService.delete(comboId);
            ApiResponse<Void> response = ApiResponse.<Void>builder()
                    .message("Xóa combo thành công")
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

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ComboDto>> update(@RequestBody ComboUpdateRequest request,
                                                            @PathVariable Long id) {
        try {
            ComboDto createdCombo = comboService.update(id, request);
            ApiResponse<ComboDto> response = ApiResponse.<ComboDto>builder()
                    .message("Sửa combo thành công")
                    .body(createdCombo)
                    .build();
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            ApiResponse<ComboDto> response = ApiResponse.<ComboDto>builder()
                    .message(e.getMessage())
                    .body(null)
                    .build();
            return ResponseEntity.badRequest().body(response);
        }
    }
}







dưới đây là các class liên quan:
@AllArgsConstructor @NoArgsConstructor @Data @Builder
public class ComboDto {
    private Long id;

    private String name;

    private String status; // ACTIVE, INACTIVE

    private Instant createdAt;

    private Instant updatedAt;

    private List<ComboDetailDto> comboDetailDtos;
}

public class ComboDetailDto {
    private Long comboId;
    private Long foodId;
    private Instant createdAt;
}


public class ComboCreateRequest {
    private String name;
    List<ComboDetailRequest> details;
}


public class ComboDetailRequest {
    public Long comboId;
    public Long foodId;
}


public class ComboUpdateRequest {
    private String name;
    List<ComboDetailRequest> details;
}



```