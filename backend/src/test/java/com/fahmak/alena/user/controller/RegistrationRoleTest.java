package com.fahmak.alena.user.controller;

import com.fahmak.alena.user.entity.Role;
import com.fahmak.alena.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Public registration must never hand out authority. Anyone can post to
 * /api/auth/register, so the role in the body has to be ignored.
 */
@SpringBootTest
@ActiveProfiles("test")
class RegistrationRoleTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private String body(String email, String role) {
        return """
                {"email":"%s","password":"Passw0rd!x","firstName":"Mallory","lastName":"Tester","role":"%s"}
                """.formatted(email, role);
    }

    @Test
    void registeringWithAdminInTheBodyCreatesAStudent() throws Exception {
        String email = "admin-probe-" + UUID.randomUUID() + "@fahmak.test";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "ADMIN")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"));

        assertThat(userRepository.findByEmail(email).orElseThrow().getRole()).isEqualTo(Role.STUDENT);
    }

    @Test
    void registeringWithInstructorInTheBodyCreatesAStudent() throws Exception {
        String email = "instructor-probe-" + UUID.randomUUID() + "@fahmak.test";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(email, "INSTRUCTOR")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"));

        assertThat(userRepository.findByEmail(email).orElseThrow().getRole()).isEqualTo(Role.STUDENT);
    }
}
