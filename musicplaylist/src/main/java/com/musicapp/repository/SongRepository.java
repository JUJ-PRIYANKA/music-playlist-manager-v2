package com.musicapp.repository;

import com.musicapp.model.Song;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SongRepository extends JpaRepository<Song, Long> {

    // Find all favorites
    List<Song> findByFavoriteTrue();

    // Find by playlist name
    List<Song> findByPlaylistName(String playlistName);

    // Search by title, artist, or album (case-insensitive)
    @Query("SELECT s FROM Song s WHERE " +
           "LOWER(s.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(s.artist) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(s.album) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<Song> searchSongs(@Param("query") String query);

    // Get all distinct playlist names
    @Query("SELECT DISTINCT s.playlistName FROM Song s WHERE s.playlistName IS NOT NULL")
    List<String> findAllPlaylistNames();

    // Find top played songs
    List<Song> findTop10ByOrderByPlayCountDesc();

    // Find by genre
    List<Song> findByGenreIgnoreCase(String genre);
}
