package com.civiclens.ai.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

@Service
public class SmsService {
    private static final Logger log = LoggerFactory.getLogger(SmsService.class);

    public record DeliveryResult(String status, String message) {}

    private final String provider;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public SmsService(
            @Value("${app.sms.provider:none}") String provider,
            @Value("${app.sms.twilio.account-sid:}") String twilioSid,
            @Value("${app.sms.twilio.auth-token:}") String twilioToken,
            @Value("${app.sms.twilio.from-number:}") String twilioFrom
    ) {
        this.provider = provider == null ? "none" : provider.trim().toLowerCase();
        this.twilioSid = twilioSid;
        this.twilioToken = twilioToken;
        this.twilioFrom = twilioFrom;
    }

    public boolean isConfigured() {
        return "twilio".equals(provider)
                && StringUtils.hasText(twilioSid)
                && StringUtils.hasText(twilioToken)
                && StringUtils.hasText(twilioFrom);
    }

    public DeliveryResult sendSms(String toPhone, String messageBody) {
        if (!isConfigured()) {
            log.info("SMS provider not configured (SMS_PROVIDER={}). Skipping SMS delivery to {}.", provider, toPhone);
            return new DeliveryResult(
                    "NOT_CONFIGURED",
                    "SMS provider is not configured. Set SMS_PROVIDER=twilio, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in backend environment variables."
            );
        }
        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioSid + "/Messages.json";
            String form = "To=" + URLEncoder.encode(toPhone, StandardCharsets.UTF_8)
                    + "&From=" + URLEncoder.encode(twilioFrom, StandardCharsets.UTF_8)
                    + "&Body=" + URLEncoder.encode(messageBody, StandardCharsets.UTF_8);

            String basicAuth = Base64.getEncoder().encodeToString(
                    (twilioSid + ":" + twilioToken).getBytes(StandardCharsets.UTF_8));

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return new DeliveryResult("SENT", "SMS sent via Twilio.");
            }
            log.error("Twilio SMS returned HTTP {}: {}", resp.statusCode(), resp.body());
            return new DeliveryResult("FAILED", "SMS provider rejected the request (HTTP " + resp.statusCode() + ").");
        } catch (Exception ex) {
            log.error("Failed to send SMS to {}: {}", toPhone, ex.getMessage());
            return new DeliveryResult("FAILED", "SMS delivery failed: " + ex.getMessage());
        }
    }
}

