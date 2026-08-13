```
url_api_gateway: http://localhost:8087/
.authorizeExchange(exchanges -> exchanges
                .pathMatchers("/identity/api/auth/login").permitAll()
                .pathMatchers("/identity/api/**").hasAnyRole("ADMIN")
                .pathMatchers("/kitchen/api/**").hasAnyRole("ADMIN", "KITCHEN")
                .pathMatchers("/order/api/**").hasAnyRole("WAITER", "ADMIN")
                .pathMatchers(HttpMethod.GET, "/menu/api/**").permitAll()
                .pathMatchers("/menu/api/**").hasAnyRole("ADMIN", "KITCHEN")
                .pathMatchers("/reservation/api/**").hasAnyRole("WAITER", "ADMIN")
                .pathMatchers("/restaurant/api/**").hasAnyRole("ADMIN")
                .pathMatchers(HttpMethod.GET, "/restaurant/api/**").hasAnyRole("WAITER")
                .pathMatchers("/payment/api/**").hasAnyRole("WAITER", "ADMIN")
                .pathMatchers("/customer/api/**").hasAnyRole("ADMIN", "WAITER")
            )

```