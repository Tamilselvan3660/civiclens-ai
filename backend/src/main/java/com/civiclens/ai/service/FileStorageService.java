package com.civiclens.ai.service;

import com.civiclens.ai.entity.MediaType;
import com.civiclens.ai.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final long MAX_FILE_SIZE = 10L * 1024L * 1024L;
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );
    private static final Set<String> ALLOWED_IMAGE_EXT = Set.of(".jpg", ".jpeg", ".png", ".webp");

    private static final Set<String> ALLOWED_AUDIO_TYPES = Set.of(
            "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/m4a"
    );
    private static final Set<String> ALLOWED_AUDIO_EXT = Set.of(".webm", ".ogg", ".mp3", ".wav", ".m4a", ".mp4");

    private final Path uploadRoot;

    public FileStorageService(@Value("${app.storage.upload-dir:./uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException ex) {
            throw new RuntimeException("Could not initialize upload directory", ex);
        }
    }

    public record StoredFile(String originalFilename, String storedFilename, String contentType, long size, String url) {}

    public StoredFile store(MultipartFile file, MediaType mediaType) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds maximum allowed size of 10MB");
        }

        String originalName = file.getOriginalFilename() == null ? "file" : Paths.get(file.getOriginalFilename()).getFileName().toString();
        String ext = extractExt(originalName);
        String contentType = file.getContentType() == null ? "application/octet-stream" : file.getContentType().toLowerCase(Locale.ROOT);
        // Strip codec parameters e.g. audio/webm;codecs=opus
        if (contentType.contains(";")) {
            contentType = contentType.substring(0, contentType.indexOf(';')).trim();
        }

        if (mediaType == MediaType.VOICE_NOTE) {
            if (!ALLOWED_AUDIO_TYPES.contains(contentType) && !ALLOWED_AUDIO_EXT.contains(ext)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported audio format. Allowed: WEBM, OGG, MP3, WAV, M4A");
            }
            if (ext.isEmpty()) ext = ".webm";
        } else {
            if (!ALLOWED_IMAGE_TYPES.contains(contentType) || !ALLOWED_IMAGE_EXT.contains(ext)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP");
            }
        }

        String storedName = UUID.randomUUID().toString().replace("-", "") + ext;
        Path target = this.uploadRoot.resolve(storedName).normalize();
        if (!target.startsWith(this.uploadRoot)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file");
        }

        return new StoredFile(originalName, storedName, contentType, file.getSize(), "/api/files/" + storedName);
    }

    public Resource loadAsResource(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid filename");
        }
        try {
            Path filePath = this.uploadRoot.resolve(filename).normalize();
            if (!filePath.startsWith(this.uploadRoot)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path");
            }
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
            }
            return resource;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
        }
    }

    public String probeContentType(String filename) {
        try {
            Path filePath = this.uploadRoot.resolve(filename).normalize();
            String probed = Files.probeContentType(filePath);
            if (probed != null) return probed;
        } catch (IOException ignored) {}
        String ext = extractExt(filename);
        return switch (ext) {
            case ".png" -> "image/png";
            case ".webp" -> "image/webp";
            case ".webm" -> "audio/webm";
            case ".ogg" -> "audio/ogg";
            case ".mp3" -> "audio/mpeg";
            case ".wav" -> "audio/wav";
            case ".m4a" -> "audio/mp4";
            default -> "image/jpeg";
        };
    }

    private String extractExt(String name) {
        int idx = name.lastIndexOf('.');
        if (idx < 0 || idx == name.length() - 1) return "";
        return name.substring(idx).toLowerCase(Locale.ROOT);
    }
}

