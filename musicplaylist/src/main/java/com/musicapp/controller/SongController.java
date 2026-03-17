package com.musicapp.controller;

import com.musicapp.model.Song;
import com.musicapp.service.SongService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.*;

@RestController
@RequestMapping("/api/songs")
@CrossOrigin(origins = "*")
public class SongController {

    @Autowired
    private SongService songService;

    // ─── Upload a song ────────────────────────────────────────────────────────
    @PostMapping("/upload")
    public ResponseEntity<?> uploadSong(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "artist", required = false) String artist,
            @RequestParam(value = "album", required = false) String album,
            @RequestParam(value = "genre", required = false) String genre,
            @RequestParam(value = "playlistName", required = false) String playlistName) {

        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please select a file to upload"));
            }

            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("audio/")) {
                // Also allow by extension for files with generic content type
                String originalName = file.getOriginalFilename();
                if (originalName == null ||
                    (!originalName.endsWith(".mp3") &&
                     !originalName.endsWith(".wav") &&
                     !originalName.endsWith(".ogg") &&
                     !originalName.endsWith(".flac") &&
                     !originalName.endsWith(".m4a") &&
                     !originalName.endsWith(".aac"))) {
                    return ResponseEntity.badRequest()
                        .body(Map.of("error", "Only audio files are allowed (mp3, wav, ogg, flac, m4a, aac)"));
                }
            }

            Song song = songService.uploadSong(file, title, artist, album, genre, playlistName);
            return ResponseEntity.ok(song);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to upload file: " + e.getMessage()));
        }
    }

    // ─── Get all songs ────────────────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<Song>> getAllSongs() {
        return ResponseEntity.ok(songService.getAllSongs());
    }

    // ─── Get song by ID ───────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getSongById(@PathVariable Long id) {
        return songService.getSongById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    // ─── Stream / Play song ───────────────────────────────────────────────────
    @GetMapping("/stream/{id}")
    public ResponseEntity<Resource> streamSong(@PathVariable Long id) {
        try {
            Path filePath = songService.getFilePath(id);
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            // Increment play count
            songService.incrementPlayCount(id);

            // Determine content type
            String contentType = "audio/mpeg";
            String fileName = filePath.getFileName().toString().toLowerCase();
            if (fileName.endsWith(".wav")) contentType = "audio/wav";
            else if (fileName.endsWith(".ogg")) contentType = "audio/ogg";
            else if (fileName.endsWith(".flac")) contentType = "audio/flac";
            else if (fileName.endsWith(".m4a")) contentType = "audio/mp4";
            else if (fileName.endsWith(".aac")) contentType = "audio/aac";

            return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + resource.getFilename() + "\"")
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .contentType(MediaType.parseMediaType(contentType))
                .body(resource);

        } catch (MalformedURLException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    // ─── Toggle Favorite ──────────────────────────────────────────────────────
    @PutMapping("/{id}/favorite")
    public ResponseEntity<?> toggleFavorite(@PathVariable Long id) {
        try {
            Song song = songService.toggleFavorite(id);
            return ResponseEntity.ok(song);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ─── Get all favorites ────────────────────────────────────────────────────
    @GetMapping("/favorites")
    public ResponseEntity<List<Song>> getFavorites() {
        return ResponseEntity.ok(songService.getFavorites());
    }

    // ─── Delete a song ────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSong(@PathVariable Long id) {
        try {
            songService.deleteSong(id);
            return ResponseEntity.ok(Map.of("message", "Song deleted successfully"));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Failed to delete file: " + e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ─── Search songs ─────────────────────────────────────────────────────────
    @GetMapping("/search")
    public ResponseEntity<List<Song>> searchSongs(
            @RequestParam(value = "q", required = false) String query) {
        return ResponseEntity.ok(songService.searchSongs(query));
    }

    // ─── Update playlist for a song ───────────────────────────────────────────
    @PutMapping("/{id}/playlist")
    public ResponseEntity<?> updatePlaylist(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        try {
            Song song = songService.updatePlaylist(id, body.get("playlistName"));
            return ResponseEntity.ok(song);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ─── Get songs by playlist name ───────────────────────────────────────────
    @GetMapping("/playlist/{name}")
    public ResponseEntity<List<Song>> getSongsByPlaylist(@PathVariable String name) {
        return ResponseEntity.ok(songService.getSongsByPlaylist(name));
    }

    // ─── Get all playlist names ───────────────────────────────────────────────
    @GetMapping("/playlists")
    public ResponseEntity<List<String>> getAllPlaylistNames() {
        return ResponseEntity.ok(songService.getAllPlaylistNames());
    }

    // ─── Get top played songs ─────────────────────────────────────────────────
    @GetMapping("/top-played")
    public ResponseEntity<List<Song>> getTopPlayed() {
        return ResponseEntity.ok(songService.getTopPlayed());
    }

    // ─── Update song metadata ─────────────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<?> updateSong(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        try {
            Song song = songService.updateSong(
                id,
                body.get("title"),
                body.get("artist"),
                body.get("album"),
                body.get("genre")
            );
            return ResponseEntity.ok(song);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
