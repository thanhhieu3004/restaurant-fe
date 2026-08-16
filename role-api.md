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





















```