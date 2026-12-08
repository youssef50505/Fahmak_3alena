package com.fahmak.alena.user.controller;

import com.fahmak.alena.user.entity.AuthProvider;
import com.fahmak.alena.user.entity.Role;
import com.fahmak.alena.user.entity.User;
import com.fahmak.alena.user.repository.UserRepository;
import com.fahmak.alena.user.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * A STUDENT token must not reach an ADMIN-only endpoint, and the token itself
 * must carry only the account's real role.
 */
@SpringBootTest
@ActiveProfiles("test")
class AdminEndpointAuthorizationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private User createUser(Role role) {
        User user = new User();
        user.setEmail(role.name().toLowerCase() + "-probe-" + UUID.randomUUID() + "@fahmak.test");
        user.setUsername("probe-" + UUID.randomUUID());
        user.setPasswordHash("not-used-by-these-tests");
        user.setFirstName("Probe");
        user.setLastName(role.name());
        user.setRole(role);
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setRegistrationDate(LocalDateTime.now());
        user.setStatus("ACTIVE");
        return userRepository.save(user);
    }

    @Test
    void studentTokenIsForbiddenOnAnAdminEndpoint() throws Exception {
        String token = jwtService.generateToken(createUser(Role.STUDENT));

        int status = mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getStatus();

        assertThat(status).isEqualTo(403);
    }

    @Test
    void instructorTokenIsForbiddenOnAnAdminEndpoint() throws Exception {
        String token = jwtService.generateToken(createUser(Role.INSTRUCTOR));

        int status = mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getStatus();

        assertThat(status).isEqualTo(403);
    }

    @Test
    void adminTokenIsNotRejectedOnAnAdminEndpoint() throws Exception {
        String token = jwtService.generateToken(createUser(Role.ADMIN));

        int status = mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getStatus();

        assertThat(status).isNotIn(401, 403);
    }

    @Test
    void tokenCarriesTheRealRoleAndNothingSensitive() {
        String token = jwtService.generateToken(createUser(Role.STUDENT));
        String payload = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);

        assertThat(payload).contains("STUDENT");
        assertThat(payload).doesNotContain("ADMIN");
        assertThat(payload).doesNotContain("password");
        assertThat(payload).doesNotContain("passwordHash");
    }
}
