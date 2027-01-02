package com.pawfriends.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;

// Swagger UI: http://localhost:8085/swagger-ui/index.html
// Click "Authorize" and paste the token from POST /api/auth/login to call the protected endpoints.
@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearerAuth";

    @Bean
    public OpenAPI pawFriendsOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Animal Haven API")
                        .version("1.0.0")
                        .description("REST API of Animal Haven, a free pet adoption website. "
                                + "Public endpoints work without a token; the others need the JWT from /api/auth/login, "
                                + "and /api/admin/** needs an admin account.")
                        .contact(new Contact().name("Vineetsing Girase").url("https://github.com/Vineetsing9019"))
                        .license(new License().name("MIT").url("https://opensource.org/licenses/MIT")))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
