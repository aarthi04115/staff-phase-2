package com.marveltech.staff_backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
    }

    @Test
    void contextLoadsWithSecurityConfigured() {
        assertThat(applicationContext).isNotNull();
    }

    @Test
    void securityConfigBeanIsRegistered() {
        assertThat(applicationContext.containsBean("apiSecurityFilterChain")).isTrue();
    }

    @Test
    void userDetailsServiceBeanIsRegistered() {
        UserDetailsService userDetailsService = applicationContext.getBean(UserDetailsService.class);
        assertThat(userDetailsService).isNotNull();
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/hello"))
                .andExpect(status().isOk())
                .andExpect(content().string("STAFF backend is working!"));
    }

    @Test
    void corsPreflightIsHandledBeforeAuthentication() throws Exception {
        mockMvc.perform(options("/api/employees")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                        org.hamcrest.Matchers.containsString("GET")));
    }

    @Test
    void malformedRequestsUseClientErrorStatuses() throws Exception {
        mockMvc.perform(get("/api/capacity-snapshots").with(httpBasic("admin", "admin")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/route-that-does-not-exist").with(httpBasic("admin", "admin")))
                .andExpect(status().isNotFound());
    }

    @Test
    void employeeCreateReadUpdateDeleteFlowWorks() throws Exception {
        String email = "crud-check-" + java.util.UUID.randomUUID() + "@example.test";
        String createBody = """
                {"firstName":"Ari","lastName":"Check","email":"%s"}
                """.formatted(email);
        MvcResult create = mockMvc.perform(post("/api/employees")
                        .with(httpBasic("admin", "admin"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email))
                .andReturn();
        Matcher idMatcher = Pattern.compile("\\\"id\\\":(\\d+)")
                .matcher(create.getResponse().getContentAsString());
        assertThat(idMatcher.find()).isTrue();
        long id = Long.parseLong(idMatcher.group(1));

        mockMvc.perform(get("/api/employees/{id}", id).with(httpBasic("admin", "admin")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Ari"));

        String updateBody = """
                {"firstName":"Aria","lastName":"Updated","email":"%s"}
                """.formatted(email);
        mockMvc.perform(put("/api/employees/{id}", id)
                        .with(httpBasic("admin", "admin"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Aria"));

        mockMvc.perform(delete("/api/employees/{id}", id).with(httpBasic("admin", "admin")))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/employees/{id}", id).with(httpBasic("admin", "admin")))
                .andExpect(status().isNotFound());
    }

    @Test
    void dashboardReportIsAProtectedDownloadablePdf() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/dashboard/report.pdf")
                        .with(httpBasic("admin", "admin")))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        org.hamcrest.Matchers.containsString("attachment")))
                .andReturn();

        String pdf = new String(result.getResponse().getContentAsByteArray(), StandardCharsets.US_ASCII);
        assertThat(pdf).startsWith("%PDF-1.4").contains("STAFF Workforce Report");

        mockMvc.perform(get("/api/dashboard/report.pdf").with(user("employee").roles("EMPLOYEE")))
                .andExpect(status().isForbidden());
    }
}
