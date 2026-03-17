package com.musicapp.model;

import jakarta.persistence.*;

@Entity
@Table(name = "songs")
public class Song {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column
    private String artist;

    @Column
    private String album;

    @Column
    private String genre;

    @Column
    private String duration;  // e.g. "3:45"

    @Column(nullable = false)
    private String fileName;  // stored file name on disk

    @Column(nullable = false)
    private String filePath;  // full path on server

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean favorite = false;

    @Column
    private String playlistName;  // which playlist it belongs to

    @Column
    private String coverColor;  // random color for album art placeholder

    @Column
    private Long fileSize;  // bytes

    @Column(name = "play_count", columnDefinition = "int default 0")
    private int playCount = 0;

    // ─── Constructors ────────────────────────────────────────────────────────
    public Song() {}

    public Song(String title, String artist, String album, String genre,
                String fileName, String filePath, String playlistName) {
        this.title = title;
        this.artist = artist;
        this.album = album;
        this.genre = genre;
        this.fileName = fileName;
        this.filePath = filePath;
        this.playlistName = playlistName;
    }

    // ─── Getters & Setters ───────────────────────────────────────────────────
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getArtist() { return artist; }
    public void setArtist(String artist) { this.artist = artist; }

    public String getAlbum() { return album; }
    public void setAlbum(String album) { this.album = album; }

    public String getGenre() { return genre; }
    public void setGenre(String genre) { this.genre = genre; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }

    public String getFilePath() { return filePath; }
    public void setFilePath(String filePath) { this.filePath = filePath; }

    public boolean isFavorite() { return favorite; }
    public void setFavorite(boolean favorite) { this.favorite = favorite; }

    public String getPlaylistName() { return playlistName; }
    public void setPlaylistName(String playlistName) { this.playlistName = playlistName; }

    public String getCoverColor() { return coverColor; }
    public void setCoverColor(String coverColor) { this.coverColor = coverColor; }

    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long fileSize) { this.fileSize = fileSize; }

    public int getPlayCount() { return playCount; }
    public void setPlayCount(int playCount) { this.playCount = playCount; }
}
