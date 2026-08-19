package com.civic.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class FileUploadService {

    @Value("${app.upload.dir:uploads/complaints}")
    private String uploadDir;

    private Path uploadPath;

    @PostConstruct
    public void init() {
        uploadPath = Paths.get(uploadDir).toAbsolutePath();
        try {
            Files.createDirectories(uploadPath);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory: " + uploadDir, e);
        }
    }

    public String uploadFile(MultipartFile file) {
        try {
            String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
            Path targetPath = uploadPath.resolve(filename);
            Files.copy(file.getInputStream(), targetPath);
            return filename;
        } catch (IOException e) {
            throw new RuntimeException("Failed to upload file", e);
        }
    }

    public String saveBase64Image(String base64Data) {
        try {
            // Remove data:image/...;base64, prefix if present
            String data = base64Data;
            if (data.contains(",")) {
                data = data.substring(data.indexOf(",") + 1);
            }

            byte[] imageBytes = Base64.getDecoder().decode(data);
            String filename = UUID.randomUUID() + ".jpg";
            Path targetPath = uploadPath.resolve(filename);
            Files.write(targetPath, imageBytes);
            return filename;
        } catch (IOException e) {
            throw new RuntimeException("Failed to save image", e);
        }
    }

    public byte[] getFile(String filename) {
        try {
            Path filePath = uploadPath.resolve(filename);
            return Files.readAllBytes(filePath);
        } catch (IOException e) {
            throw new RuntimeException("File not found: " + filename, e);
        }
    }

    /**
     * Computes SHA-256 hex digest of raw image bytes.
     * Returns null on failure — caller must handle null safely.
     */
    public String computeSha256(byte[] imageBytes) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(imageBytes);
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Analyses image bytes for basic authenticity signals.
     * Checks: file size, JPEG/PNG magic bytes, EXIF-like header patterns.
     * Returns a map with: authenticityStatus, authenticityRisk.
     *
     * Labels:
     *   ORIGINAL_LIKELY       — no suspicious signals detected
     *   POSSIBLE_EDITED_OR_DOWNLOADED — suspicious metadata or header patterns
     *   UNKNOWN               — could not analyse
     */
    public Map<String, Object> analyzeImageAuthenticity(byte[] imageBytes) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (imageBytes == null || imageBytes.length < 4) {
                result.put("authenticityStatus", "UNKNOWN");
                result.put("authenticityRisk", 0.5);
                return result;
            }

            double risk = 0.05; // baseline low risk

            // Check for JPEG magic bytes FF D8 FF
            boolean isJpeg = (imageBytes[0] & 0xFF) == 0xFF && (imageBytes[1] & 0xFF) == 0xD8;
            // Check for PNG magic bytes 89 50 4E 47
            boolean isPng = (imageBytes[0] & 0xFF) == 0x89 && (imageBytes[1] & 0xFF) == 0x50;

            if (!isJpeg && !isPng) {
                // Not a standard image format — slightly higher risk
                risk += 0.15;
            }

            // Scan for "Photoshop" or "GIMP" strings in first 8KB (editing software markers)
            int scanLen = Math.min(imageBytes.length, 8192);
            String header = new String(imageBytes, 0, scanLen, java.nio.charset.StandardCharsets.ISO_8859_1);
            if (header.contains("Photoshop") || header.contains("GIMP") || header.contains("Adobe")) {
                risk += 0.35;
            }

            // Very small file size for a photo is suspicious (< 5KB)
            if (imageBytes.length < 5120) {
                risk += 0.20;
            }

            String status = risk >= 0.40 ? "POSSIBLE_EDITED_OR_DOWNLOADED" : "ORIGINAL_LIKELY";
            result.put("authenticityStatus", status);
            result.put("authenticityRisk", Math.min(risk, 1.0));
        } catch (Exception e) {
            result.put("authenticityStatus", "UNKNOWN");
            result.put("authenticityRisk", 0.5);
        }
        return result;
    }
}