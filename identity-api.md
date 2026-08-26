```

đây là các api của api_gateway service ở backend:
@Bean
public SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http) {
    http
        .csrf(csrf -> csrf.disable())
        .authorizeExchange(exchanges -> exchanges
            .pathMatchers("/identity/api/identity/login").permitAll()
            .pathMatchers("/identity/api/identity/refresh").permitAll()
            .pathMatchers("/identity/api/identity/logout").permitAll()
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

dưới đây là api identity service đằng sau api_gateway ở backend:
@RestController
@RequestMapping("/api/identity")
@RequiredArgsConstructor
public class IdentityController {

    private final IdentityService service;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterDto dto) {
        ApiResponse<?> apiResponse = ApiResponse.builder()
                .body(service.register(dto))
                .message("Đăng ký thành công")
                .build();
        return ResponseEntity.ok(apiResponse);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestParam String username, @RequestParam String password) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.login(username, password))
                    .message("Đăng nhập thành công")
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

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@RequestParam String refreshToken) {
        return ResponseEntity.ok(service.refreshToken(refreshToken));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestParam String refreshToken) {
        service.logout(refreshToken);
        return ResponseEntity.ok("Logged out successfully");
    }

    // 5. LẤY MỘT USER THEO ID
    @GetMapping("/users/{userId}")
    public ResponseEntity<?> getUserById(@PathVariable String userId) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.getUserById(userId))
                    .message("Lấy thông tin user thành công")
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

    // 5b. LẤY USER THEO USERNAME
    @GetMapping("/users/search")
    public ResponseEntity<?> getUserByUsername(@RequestParam String username) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.getUserByUsername(username))
                    .message("Lấy thông tin user thành công")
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

    // 6. LẤY TẤT CẢ USER
    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.getAllUsers())
                    .message("Lấy danh sách user thành công")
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

    // 7. CẬP NHẬT THÔNG TIN USER
    @PutMapping("/users/{userId}")
    public ResponseEntity<?> updateUser(@PathVariable String userId, @RequestBody UpdateUserDto dto) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.updateUser(userId, dto))
                    .message("Cập nhật user thành công")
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

    // 8. CẬP NHẬT MẬT KHẨU
    @PutMapping("/users/{userId}/password")
    public ResponseEntity<?> updatePassword(@PathVariable String userId, @RequestParam String newPassword) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.updatePassword(userId, newPassword))
                    .message("Cập nhật mật khẩu thành công")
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

    // 9. CẬP NHẬT ROLES (thay thế toàn bộ role)
    @PutMapping("/users/{userId}/roles")
    public ResponseEntity<?> updateUserRoles(@PathVariable String userId, @RequestBody List<String> roles) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.updateUserRoles(userId, roles))
                    .message("Cập nhật roles thành công")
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

    // 9b. THÊM ROLE (không xóa role cũ)
    @PostMapping("/users/{userId}/roles")
    public ResponseEntity<?> addRolesToUser(@PathVariable String userId, @RequestBody List<String> roles) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.addRolesToUser(userId, roles))
                    .message("Thêm roles thành công")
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

    // 9c. LẤY DANH SÁCH ROLE CỦA USER
    @GetMapping("/users/{userId}/roles")
    public ResponseEntity<?> getUserRoles(@PathVariable String userId) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.getUserRoles(userId))
                    .message("Lấy roles thành công")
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

    // 10. XÓA USER
    @DeleteMapping("/users/{userId}")
    public ResponseEntity<?> deleteUser(@PathVariable String userId) {
        try {
            ApiResponse<?> apiResponse = ApiResponse.builder()
                    .body(service.deleteUser(userId))
                    .message("Xóa user thành công")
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
}

@Service
@RequiredArgsConstructor
public class IdentityService {
    private final Keycloak keycloak;

    @Value("${keycloak.auth-server-url}")
    private String authUrl;
    @Value("${keycloak.realm}")
    private String realm;
    @Value("${keycloak.client-id}")
    private String clientId;
    @Value("${keycloak.client-secret}")
    private String clientSecret;

    // 1. REGISTER (Đăng ký User và gán Role)
    public String register(RegisterDto dto) {
        UserRepresentation user = new UserRepresentation();
        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setEnabled(true);

        // Đặt mật khẩu
        CredentialRepresentation credential = new CredentialRepresentation();
        credential.setType(CredentialRepresentation.PASSWORD);
        credential.setValue(dto.getPassword());
        credential.setTemporary(false);
        user.setCredentials(Collections.singletonList(credential));

        UsersResource usersResource = keycloak.realm(realm).users();
        Response response = usersResource.create(user);

        if (response.getStatus() == 201) {
            // Lấy User ID vừa tạo để gán Role
            String userId = CreatedResponseUtil.getCreatedId(response);
            assignRoleToUser(userId, dto.getRole()); // Ví dụ: "CUSTOMER"
            return "User registered successfully";
        }
        throw new RuntimeException("Registration failed: " + response.getStatusInfo());
    }

    private void assignRoleToUser(String userId, String roleName) {
        RoleRepresentation role = keycloak.realm(realm).roles().get(roleName).toRepresentation();
        keycloak.realm(realm).users().get(userId).roles().realmLevel().add(Collections.singletonList(role));
    }

    // 2. LOGIN (Lấy Access Token & Refresh Token)
    public Map<String, Object> login(String username, String password) {
        try {
            String tokenUrl = authUrl + "/realms/" + realm + "/protocol/openid-connect/token";

            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
            map.add("grant_type", "password");
            map.add("client_id", clientId);
            map.add("client_secret", clientSecret);
            map.add("username", username);
            map.add("password", password);

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(map, headers);
            return restTemplate.postForObject(tokenUrl, request, Map.class);
        } catch (HttpClientErrorException.Unauthorized e) {
            throw new RuntimeException("Sài tài khoản/mật khẩu");
        } catch (Exception e) {
            throw new RuntimeException(e.getMessage());
        }
    }

    // 3. REFRESH TOKEN
    public Map<String, Object> refreshToken(String refreshToken) {
        String tokenUrl = authUrl + "/realms/" + realm + "/protocol/openid-connect/token";

        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
        map.add("grant_type", "refresh_token");
        map.add("client_id", clientId);
        map.add("client_secret", clientSecret);
        map.add("refresh_token", refreshToken);

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(map, headers);
        return restTemplate.postForObject(tokenUrl, request, Map.class);
    }

    // 4. LOGOUT
    public void logout(String refreshToken) {
        String logoutUrl = authUrl + "/realms/" + realm + "/protocol/openid-connect/logout";

        RestTemplate restTemplate = new RestTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> map = new LinkedMultiValueMap<>();
        map.add("client_id", clientId);
        map.add("client_secret", clientSecret);
        map.add("refresh_token", refreshToken);

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(map, headers);
        restTemplate.postForEntity(logoutUrl, request, String.class);
    }

    // 5. LẤY MỘT USER THEO ID
    public UserRepresentation getUserById(String userId) {
        try {
            return keycloak.realm(realm).users().get(userId).toRepresentation();
        } catch (NotFoundException e) {
            throw new RuntimeException("User not found: " + userId);
        }
    }

    // 5b. LẤY USER THEO USERNAME (tiện dùng khi không có sẵn userId)
    public UserRepresentation getUserByUsername(String username) {
        List<UserRepresentation> users = keycloak.realm(realm).users().search(username, true);
        if (users.isEmpty()) {
            throw new RuntimeException("User not found: " + username);
        }
        return users.get(0);
    }

    public List<UserRepresentation> getAllUsers() {
        return keycloak.realm(realm).users().list();
    }

    // 7. CẬP NHẬT THÔNG TIN USER (email, tên, ...)
    public String updateUser(String userId, UpdateUserDto dto) {
        UserResource userResource = keycloak.realm(realm).users().get(userId);
        UserRepresentation user = userResource.toRepresentation();

        if (dto.getEmail() != null) {
            user.setEmail(dto.getEmail());
        }
        if (dto.getFirstName() != null) {
            user.setFirstName(dto.getFirstName());
        }
        if (dto.getLastName() != null) {
            user.setLastName(dto.getLastName());
        }
        if (dto.getEnabled() != null) {
            user.setEnabled(dto.getEnabled());
        }

        userResource.update(user);
        return "User updated successfully";
    }

    // 8. CẬP NHẬT MẬT KHẨU (RESET PASSWORD)
    public String updatePassword(String userId, String newPassword) {
        CredentialRepresentation credential = new CredentialRepresentation();
        credential.setType(CredentialRepresentation.PASSWORD);
        credential.setValue(newPassword);
        credential.setTemporary(false); // true nếu muốn bắt user đổi mật khẩu ở lần login kế tiếp

        keycloak.realm(realm).users().get(userId).resetPassword(credential);
        return "Password updated successfully";
    }

    // 9. CẬP NHẬT ROLES (gỡ role cũ, gán role mới)
    public String updateUserRoles(String userId, List<String> newRoleNames) {
        UserResource userResource = keycloak.realm(realm).users().get(userId);
        RoleMappingResource roleMappingResource = userResource.roles();

        // Gỡ toàn bộ realm role hiện tại (trừ role mặc định như "default-roles-xxx" nếu
        // cần giữ lại)
        List<RoleRepresentation> currentRoles = roleMappingResource.realmLevel().listAll();
        if (!currentRoles.isEmpty()) {
            roleMappingResource.realmLevel().remove(currentRoles);
        }

        // Gán role mới
        List<RoleRepresentation> rolesToAdd = newRoleNames.stream()
                .map(roleName -> keycloak.realm(realm).roles().get(roleName).toRepresentation())
                .collect(Collectors.toList());
        roleMappingResource.realmLevel().add(rolesToAdd);

        return "User roles updated successfully";
    }

    // 9b. CHỈ THÊM ROLE (không xóa role cũ)
    public String addRolesToUser(String userId, List<String> roleNames) {
        List<RoleRepresentation> rolesToAdd = roleNames.stream()
                .map(roleName -> keycloak.realm(realm).roles().get(roleName).toRepresentation())
                .collect(Collectors.toList());
        keycloak.realm(realm).users().get(userId).roles().realmLevel().add(rolesToAdd);
        return "Roles added successfully";
    }

    // 9c. LẤY DANH SÁCH ROLE CỦA USER
    public List<RoleRepresentation> getUserRoles(String userId) {
        return keycloak.realm(realm).users().get(userId).roles().realmLevel().listAll();
    }

    // 10. XÓA USER
    public String deleteUser(String userId) {
        Response response = keycloak.realm(realm).users().delete(userId);
        if (response.getStatus() == 204) {
            return "User deleted successfully";
        }
        throw new RuntimeException("Delete failed: " + response.getStatusInfo());
    }

}



đây là kiểu trả về của /login:
{
    "message": "Đăng nhập thành công",
    "body": {
        "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJiR1RtTkhqWlRVcUFQSjhRbG8yNWQ2RUhwQ1MweXpEb3QtRC1udHhLVGR3In0.eyJleHAiOjE3ODY2ODMyNDUsImlhdCI6MTc4NjY4Mjk0NSwianRpIjoiNGRjMDU0ZTAtMzhkZS00NDdlLWJmYTYtMTQwZTdjYzQ3YTM4IiwiaXNzIjoiaHR0cDovL2xvY2FsaG9zdDo4MTgwL3JlYWxtcy9yZXN0YXVyYW50LXJlYWxtIiwiYXVkIjoiYWNjb3VudCIsInN1YiI6IjA0NGQ3OTYzLWJkYWUtNDc2ZS1hZGE2LWY1MDc4ZjE5MmYyOSIsInR5cCI6IkJlYXJlciIsImF6cCI6InJlc3RhdXJhbnQtYmFja2VuZCIsInNlc3Npb25fc3RhdGUiOiJkNTYyZGQxYi1jZDQ5LTQyMjMtOWRiMy1iZWU5ODY3YTkzNGEiLCJhY3IiOiIxIiwiYWxsb3dlZC1vcmlnaW5zIjpbIi8qIl0sInJlYWxtX2FjY2VzcyI6eyJyb2xlcyI6WyJkZWZhdWx0LXJvbGVzLXJlc3RhdXJhbnQtcmVhbG0iLCJvZmZsaW5lX2FjY2VzcyIsInVtYV9hdXRob3JpemF0aW9uIiwiQURNSU4iXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6InByb2ZpbGUgZW1haWwiLCJzaWQiOiJkNTYyZGQxYi1jZDQ5LTQyMjMtOWRiMy1iZWU5ODY3YTkzNGEiLCJlbWFpbF92ZXJpZmllZCI6ZmFsc2UsIm5hbWUiOiJUaGFuaCBOZ3V54buFbiIsInByZWZlcnJlZF91c2VybmFtZSI6ImFkbWluIiwiZ2l2ZW5fbmFtZSI6IlRoYW5oIiwiZmFtaWx5X25hbWUiOiJOZ3V54buFbiIsImVtYWlsIjoiYWRtaW5AZ21haWwuY29tIn0.CdRZm-RJ6Bk97HTgUJIxIiY2OEb7MYEHO881xudk2tqYHSRwtCpsX53dCE3B8AaA5vTmZgopN9Mx0UgRrqZmuDpDPQc78hewKbckov5-bMYqXmwF3ySruVI8mdbeQZWXyflGhNFZfzwlB3TLGiGOvRuB21KFk6e5UgmM-d6UdJjkfTAqt2d0Ilaf2Qseqb0OPKHNv_pWh7d7uM476bXpTcLy9J5clvw_lLupL9J0A-HAgjOC8XGzfWr90BOWofjwaVKd-4G6JwtHbAaARrcwFEJrDCOlHFj_mN2adfOAMwDSE9J588-mBPEQg48lJm_f9QXSKBzF5xg9Pj6BcKugIg",
        "expires_in": 300,
        "refresh_expires_in": 1799,
        "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICI3NGIwZDFkMC0yZWZlLTRiODYtOGUwMy00YTVkOTg2OGFmNDEifQ.eyJleHAiOjE3ODY2ODQ3NDQsImlhdCI6MTc4NjY4Mjk0NSwianRpIjoiZmYwZDI3OWYtMmQwNi00NmJiLWI4ODMtZDYwYzY0Y2NjYzkzIiwiaXNzIjoiaHR0cDovL2xvY2FsaG9zdDo4MTgwL3JlYWxtcy9yZXN0YXVyYW50LXJlYWxtIiwiYXVkIjoiaHR0cDovL2xvY2FsaG9zdDo4MTgwL3JlYWxtcy9yZXN0YXVyYW50LXJlYWxtIiwic3ViIjoiMDQ0ZDc5NjMtYmRhZS00NzZlLWFkYTYtZjUwNzhmMTkyZjI5IiwidHlwIjoiUmVmcmVzaCIsImF6cCI6InJlc3RhdXJhbnQtYmFja2VuZCIsInNlc3Npb25fc3RhdGUiOiJkNTYyZGQxYi1jZDQ5LTQyMjMtOWRiMy1iZWU5ODY3YTkzNGEiLCJzY29wZSI6InByb2ZpbGUgZW1haWwiLCJzaWQiOiJkNTYyZGQxYi1jZDQ5LTQyMjMtOWRiMy1iZWU5ODY3YTkzNGEifQ.ewyys1eNUSC4BCdsmjiAxOAqi1t0Tw3iQNdX_FRGUEU",
        "token_type": "Bearer",
        "not-before-policy": 0,
        "session_state": "d562dd1b-cd49-4223-9db3-bee9867a934a",
        "scope": "profile email"
    }
}


dưới đây là các class liên quan:
public class RegisterDto {
    private String username;
    private String email;
    private String password;
    private String role;
    private String lastName;
    private String firstName;
}

public class ApiResponse<T> {
    private String message;
    private T body;
}




```