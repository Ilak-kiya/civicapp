package com.civic.service;

import com.civic.enums.NotificationType;
import com.civic.model.Complaint;
import com.civic.model.Notification;
import com.civic.model.User;
import com.civic.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;

    @Async
    public void sendPushNotification(User user, String title, String body, NotificationType type, Complaint complaint) {
        // Save to database
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .body(body)
                .type(type)
                .complaint(complaint)
                .read(false)
                .build();

        notificationRepository.save(notification);

        // FCM push notification
        if (user.getFcmToken() != null && !user.getFcmToken().isEmpty()) {
            try {
                sendFcmMessage(user.getFcmToken(), title, body, complaint.getId());
            } catch (Exception e) {
                log.error("Failed to send FCM notification to user {}: {}", user.getId(), e.getMessage());
            }
        }
    }

    private void sendFcmMessage(String fcmToken, String title, String body, String complaintId) {
        // Firebase FCM integration - requires firebase-admin SDK configured
        // This is a stub - actual implementation requires FirebaseApp initialization
        log.info("FCM notification sent to token: {} - Title: {}, Body: {}", fcmToken, title, body);
    }
}