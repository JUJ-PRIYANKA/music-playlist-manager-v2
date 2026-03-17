package com.musicapp.service;

import com.musicapp.model.Song;
import com.musicapp.repository.SongRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Service
public class SongService {

    @Autowired
    private SongRepository songRepository;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    private static final String[] COVER_COLORS = {
        "#1DB954", "#E91E63", "#9C27B0", "#3F51B5",
        "#2196F3", "#00BCD4", "#FF5722", "#FF9800",
        "#4CAF50", "#F44336", "#673AB7", "#009688"
    };

    // ─── Upload Song ────────────────────────────────────────────────────────
    public Song uploadSong(MultipartFile file, String title, String artist,
                           String album, String genre, String playlistName) throws IOException {

        // Create uploads directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        // Generate a unique file name to avoid conflicts
        String originalName = file.getOriginalFilename();
        String extension = "";
        if (originalName != null && originalName.contains(".")) {
            extension = originalName.substring(originalName.lastIndexOf("."));
        }
        String storedFileName = UUID.randomUUID().toString() + extension;
        Path targetPath = uploadPath.resolve(storedFileName);

        // Save the file
        Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

        // Auto-detect title from filename if not provided
        if (title == null || title.trim().isEmpty()) {
            title = originalName != null
                ? originalName.replaceAll("\\.[^.]+$", "").replace("_", " ").replace("-", " ")
                : "Unknown Title";
        }

        // Build and save entity
        Song song = new Song();
        song.setTitle(title.trim());
        song.setArtist(artist != null && !artist.trim().isEmpty() ? artist.trim() : "Unknown Artist");
        song.setAlbum(album != null && !album.trim().isEmpty() ? album.trim() : "Unknown Album");
        song.setGenre(genre != null && !genre.trim().isEmpty() ? genre.trim() : "General");
        song.setFileName(storedFileName);
        song.setFilePath(targetPath.toAbsolutePath().toString());
        song.setPlaylistName(playlistName != null && !playlistName.trim().isEmpty()
            ? playlistName.trim() : "My Playlist");
        song.setFileSize(file.getSize());
        song.setCoverColor(COVER_COLORS[new Random().nextInt(COVER_COLORS.length)]);

        return songRepository.save(song);
    }

    // ─── Get all songs ───────────────────────────────────────────────────────
    public List<Song> getAllSongs() {
        return songRepository.findAll();
    }

    // ─── Get song by ID ──────────────────────────────────────────────────────
    public Optional<Song> getSongById(Long id) {
        return songRepository.findById(id);
    }

    // ─── Toggle Favorite ─────────────────────────────────────────────────────
    public Song toggleFavorite(Long id) {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));
        song.setFavorite(!song.isFavorite());
        return songRepository.save(song);
    }

    // ─── Get all favorites ───────────────────────────────────────────────────
    public List<Song> getFavorites() {
        return songRepository.findByFavoriteTrue();
    }

    // ─── Delete song ─────────────────────────────────────────────────────────
    public void deleteSong(Long id) throws IOException {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));

        // Delete the actual file from disk
        Path filePath = Paths.get(song.getFilePath());
        Files.deleteIfExists(filePath);

        songRepository.deleteById(id);
    }

    // ─── Search songs ─────────────────────────────────────────────────────────
    public List<Song> searchSongs(String query) {
        if (query == null || query.trim().isEmpty()) {
            return songRepository.findAll();
        }
        return songRepository.searchSongs(query.trim());
    }

    // ─── Update playlist ─────────────────────────────────────────────────────
    public Song updatePlaylist(Long id, String playlistName) {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));
        song.setPlaylistName(playlistName);
        return songRepository.save(song);
    }

    // ─── Get songs by playlist ────────────────────────────────────────────────
    public List<Song> getSongsByPlaylist(String playlistName) {
        return songRepository.findByPlaylistName(playlistName);
    }

    // ─── Get all playlist names ───────────────────────────────────────────────
    public List<String> getAllPlaylistNames() {
        return songRepository.findAllPlaylistNames();
    }

    // ─── Increment play count ─────────────────────────────────────────────────
    public Song incrementPlayCount(Long id) {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));
        song.setPlayCount(song.getPlayCount() + 1);
        return songRepository.save(song);
    }

    // ─── Get top played songs ─────────────────────────────────────────────────
    public List<Song> getTopPlayed() {
        return songRepository.findTop10ByOrderByPlayCountDesc();
    }

    // ─── Update song details ──────────────────────────────────────────────────
    public Song updateSong(Long id, String title, String artist, String album, String genre) {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));
        if (title != null && !title.trim().isEmpty()) song.setTitle(title.trim());
        if (artist != null && !artist.trim().isEmpty()) song.setArtist(artist.trim());
        if (album != null && !album.trim().isEmpty()) song.setAlbum(album.trim());
        if (genre != null && !genre.trim().isEmpty()) song.setGenre(genre.trim());
        return songRepository.save(song);
    }

    // ─── Get the file path on disk ─────────────────────────────────────────────
    public Path getFilePath(Long id) {
        Song song = songRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Song not found with id: " + id));
        return Paths.get(song.getFilePath());
    }
}
