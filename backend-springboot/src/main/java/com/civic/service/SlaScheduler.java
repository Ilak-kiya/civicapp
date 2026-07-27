package com.civic.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class SlaScheduler {

    private final EscalationService escalationService;

    /**
     * Runs every hour to check for overdue complaints and escalate them.
     * Cron: second, minute, hour, day-of-month, month, day-of-week
     * "0 0 * * * *" = every hour at minute 0
     */
    @Scheduled(cron = "0 0 * * * *")
    public void checkSlaBreaches() {
        log.info("Starting SLA breach check...");
        escalationService.checkAndEscalateOverdueComplaints();
        log.info("SLA breach check completed.");
    }
}