package com.rigel.user.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/files")
public class FileUploadController {

    private static final Logger logger = LoggerFactory.getLogger(FileUploadController.class);

    private final Path uploadDir = Paths.get("uploads");


    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        try {
            // Validate file type
            String contentType = file.getContentType();
            if (contentType == null || 
               (!contentType.equals("application/pdf") &&
                !contentType.startsWith("image/"))) {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                        .body("Only images and PDF files are allowed.");
            }

            // Generate unique file name
            String originalFilename = StringUtils.cleanPath(file.getOriginalFilename());
            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String filename = UUID.randomUUID().toString() + extension;

            // Create directories if not exists
            Path uploadPath = Paths.get(uploadDir.getFileName().toString());
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            // Save file to disk safely with try-with-resources
            Path filePath = uploadPath.resolve(filename);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, filePath, StandardCopyOption.REPLACE_EXISTING);
            }

            // Return file URL or path
            String fileUrl = "/files/" + filename;
            return ResponseEntity.ok().body(fileUrl);

        } catch (IOException e) {
            logger.error("Could not upload file", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Could not upload file: " + e.getMessage());
        }
    }
    
    @GetMapping("/view/{filename:.+}")
    public ResponseEntity<Resource> viewFile(@PathVariable String filename) {
        try {
            Path normalizedDir = uploadDir.toAbsolutePath().normalize();
            Path filePath = normalizedDir.resolve(filename).normalize();
            if (!filePath.startsWith(normalizedDir)) {
                return ResponseEntity.badRequest().build();
            }
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists()) {
                return ResponseEntity.notFound().build();
            }

            // Detect content type based on file extension
            String contentType = "application/octet-stream"; // fallback

            String lowerFile = filename.toLowerCase();
            if (lowerFile.endsWith(".png")) {
                contentType = "image/png";
            } else if (lowerFile.endsWith(".jpg") || lowerFile.endsWith(".jpeg")) {
                contentType = "image/jpeg";
            } else if (lowerFile.endsWith(".gif")) {
                contentType = "image/gif";
            } else if (lowerFile.endsWith(".bmp")) {
                contentType = "image/bmp";
            } else if (lowerFile.endsWith(".webp")) {
                contentType = "image/webp";
            } else if (lowerFile.endsWith(".pdf")) {
                contentType = "application/pdf";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                    .body(resource);

        } catch (MalformedURLException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}