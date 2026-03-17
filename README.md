# 🎵 Music Playlist Manager

## 📌 Project Description

The **Music Playlist Manager** is a full-stack web application developed using **Spring Boot** and **JavaScript** that allows users to upload, manage, and play audio files efficiently. The system provides a seamless music experience with dynamic playlist handling and real-time interaction between frontend and backend.

---

## 🎯 Objectives

* To develop a web-based music management system
* To implement RESTful APIs using Spring Boot
* To enable dynamic interaction between frontend and backend
* To provide features like search, favorites, and playlist organization

---

## 🚀 Key Features

* Upload and store audio files
* Play, pause, and control music playback
* Mark songs as favorite
* Delete songs from the library
* Search songs by title or artist
* Shuffle and manage playback queue
* Organize songs into playlists
* Real-time updates without page reload

---

## 🛠️ Technology Stack

### Backend

* Java
* Spring Boot
* Spring Data JPA

### Frontend

* HTML
* CSS
* JavaScript

### Database

* H2 Database (In-memory / File-based)

### Tools & Environment

* VS Code
* Maven
* Git & GitHub

---

## 📂 System Architecture

The application follows a layered architecture:

* **Controller Layer** → Handles HTTP requests and APIs
* **Service Layer** → Contains business logic
* **Repository Layer** → Manages database operations
* **Frontend Layer** → Handles user interaction and UI

---

## ⚙️ Installation & Setup

1. Clone the repository:
   git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

2. Navigate to the project directory:
   cd music-playlist-manager

3. Run the application:
   mvn spring-boot:run

4. Open in browser:
   http://localhost:8080/index.html

---

## 🔗 API Endpoints

* GET /api/songs → Fetch all songs
* POST /api/songs/upload → Upload a new song
* PUT /api/songs/{id}/favorite → Mark song as favorite
* DELETE /api/songs/{id} → Delete song
* GET /api/songs/search?q= → Search songs
* GET /api/songs/stream/{id} → Stream audio

---

## 💡 Working Principle

The frontend sends HTTP requests to the backend using JavaScript (Fetch API). The backend processes these requests using Spring Boot controllers and interacts with the database using JPA repositories. The response is then rendered dynamically on the UI without reloading the page.

---

## ⚠️ Limitations

* No user authentication system
* Uses H2 database (not suitable for production)
* Playlist creation depends on song upload

---

## 🔮 Future Enhancements

* Add user login and authentication
* Integrate MySQL or PostgreSQL database
* Improve UI with modern frameworks
* Add cloud storage support for songs
* Make application mobile responsive

---

## 📌 Conclusion

This project demonstrates the implementation of a complete full-stack application with real-time interaction, REST API integration, and dynamic UI rendering. It serves as a strong foundation for building scalable music streaming platforms.

