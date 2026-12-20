package com.civiclens.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("h2")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:civiclens_test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "app.rate-limit.auth-per-minute=200",
        "app.rate-limit.otp-per-minute=200"
})
class CivicLensIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullEndToEndWorkflowPasses() throws Exception {
        // 1. Public metadata
        mockMvc.perform(get("/api/public/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        MvcResult catsRes = mockMvc.perform(get("/api/public/categories"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode cats = objectMapper.readTree(catsRes.getResponse().getContentAsString()).get("data");
        assertThat(cats.size()).isGreaterThanOrEqualTo(8);

        // 2. Register new citizen -> unverified login must be rejected with 403
        String regJson = objectMapper.writeValueAsString(Map.of(
                "fullName", "Integration Citizen",
                "email", "int.citizen@example.com",
                "phone", "+919988776655",
                "password", "Strong@1234",
                "confirmPassword", "Strong@1234",
                "acceptTerms", true
        ));
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.active").value(false))
                .andExpect(jsonPath("$.data.emailOtp.deliveryStatus").value("NOT_CONFIGURED"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "int.citizen@example.com",
                                "password", "Strong@1234",
                                "rememberMe", false
                        ))))
                .andExpect(status().isForbidden());

        // 3. Login seeded Citizen, Officer, Admin
        String citizenToken = login("citizen@civiclens.ai", "Citizen@12345");
        String officerToken = login("officer@civiclens.ai", "Officer@12345");
        String adminToken = login("admin@civiclens.ai", "Admin@12345");

        // 4. RBAC check
        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + citizenToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + officerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 5. Citizen creates complaint
        long catId = cats.get(0).get("id").asLong();
        MvcResult createRes = mockMvc.perform(post("/api/complaints")
                        .header("Authorization", "Bearer " + citizenToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Test Pothole on Main St",
                                "description", "Deep pothole near school gate.",
                                "categoryId", catId,
                                "address", "10 Main Street, Sector 2",
                                "priority", "HIGH"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long complaintId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .get("data").get("id").asLong();

        // 6. Admin assigns Officer (find officer@civiclens.ai)
        MvcResult officersRes = mockMvc.perform(get("/api/admin/officers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode officers = objectMapper.readTree(officersRes.getResponse().getContentAsString()).get("data");
        long officerId = -1;
        for (JsonNode o : officers) {
            if ("officer@civiclens.ai".equals(o.get("email").asText())) {
                officerId = o.get("id").asLong();
                break;
            }
        }
        assertThat(officerId).isPositive();

        mockMvc.perform(post("/api/admin/complaints/" + complaintId + "/assign")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("officerId", officerId, "notes", "Check site"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ASSIGNED"));

        // 7. Officer updates status to IN_PROGRESS and RESOLVED
        mockMvc.perform(patch("/api/officer/complaints/" + complaintId + "/status")
                        .header("Authorization", "Bearer " + officerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "IN_PROGRESS", "remarks", "Started"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        mockMvc.perform(patch("/api/officer/complaints/" + complaintId + "/status")
                        .header("Authorization", "Bearer " + officerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "RESOLVED", "remarks", "Fixed"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("RESOLVED"));

        // 8. Citizen notifications
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + citizenToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        // 9. Logout revokes JWT
        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + citizenToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + citizenToken))
                .andExpect(status().isUnauthorized());
    }

    private String login(String identifier, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", identifier,
                                "password", password,
                                "rememberMe", false
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .get("data").get("token").asText();
    }
}
