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

dưới đây là api identity service đằng sau api_gateway ở backend:
@RequestMapping("/api/auth")
public class AuthController {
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



```