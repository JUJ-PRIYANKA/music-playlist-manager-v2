// ═══════════════════════════════════════════════════════════════
//  MusicFlow — Frontend Application
// ═══════════════════════════════════════════════════════════════

const API = '/api/songs';

// ─── State ──────────────────────────────────────────────────────
const state = {
  allSongs:       [],
  queue:          [],
  currentIndex:   -1,
  isPlaying:      false,
  isShuffle:      false,
  isRepeat:       false,
  currentSection: 'home',
  currentPlaylist: null,
  searchDebounce:  null,
  isDragging:      false,
};

// ─── DOM Refs ────────────────────────────────────────────────────
const audio          = document.getElementById('audioPlayer');
const btnPlayPause   = document.getElementById('btnPlayPause');
const btnPrev        = document.getElementById('btnPrev');
const btnNext        = document.getElementById('btnNext');
const btnShuffle     = document.getElementById('btnShuffle');
const btnRepeat      = document.getElementById('btnRepeat');
const progressTrack  = document.getElementById('progressTrack');
const progressFill   = document.getElementById('progressFill');
const progressThumb  = document.getElementById('progressThumb');
const currentTimeEl  = document.getElementById('currentTime');
const totalTimeEl    = document.getElementById('totalTime');
const playerTitle    = document.getElementById('playerTitle');
const playerArtist   = document.getElementById('playerArtist');
const playerCover    = document.getElementById('playerCover');
const playerFavBtn   = document.getElementById('playerFavBtn');
const volumeSlider   = document.getElementById('volumeSlider');
const volumeFill     = document.getElementById('volumeFill');
const searchInput    = document.getElementById('searchInput');
const searchInputBig = document.getElementById('searchInputBig');

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
window.addEventListener('DOMContentLoaded', async () => {
  await loadAllSongs();
  await loadPlaylists();
  setupEventListeners();
  setupUploadHandlers(); 
  setupSearch();  
  audio.volume = 0.8;
});

// ═══════════════════════════════════════════════════════════════
//  API HELPERS
// ═══════════════════════════════════════════════════════════════
async function apiFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(err.error || `Request failed: ${res.status}`);
    }
    return res.json();
  } catch (e) {
    console.error('API Error:', e.message);
    showToast('❌ ' + e.message, true);
    throw e;
  }
}

// ═══════════════════════════════════════════════════════════════
//  LOAD DATA
// ═══════════════════════════════════════════════════════════════
async function loadAllSongs() {
  try {
    state.allSongs = await apiFetch(API);
    renderSongsTable(state.allSongs, 'songsList');
    updateStats();
    updateQueueIfPlaying();
  } catch (_) {}
}

async function loadPlaylists() {
  try {
    const names = await apiFetch(`${API}/playlists`);
    renderSidebarPlaylists(names);
    populatePlaylistSelects(names);
  } catch (_) {}
}

async function loadFavorites() {
  try {
    const favs = await apiFetch(`${API}/favorites`);
    renderSongsTable(favs, 'favoritesList', true);
    document.getElementById('favCount').textContent = `${favs.length} song${favs.length !== 1 ? 's' : ''}`;
    const emptyFav = document.getElementById('emptyFavorites');
    emptyFav.style.display = favs.length === 0 ? 'flex' : 'none';
  } catch (_) {}
}

async function loadPlaylistSongs(playlistName) {
  try {
    const songs = await apiFetch(`${API}/playlist/${encodeURIComponent(playlistName)}`);
    renderSongsTable(songs, 'playlistSongsList', false, true);
    document.getElementById('playlistHeroTitle').textContent = playlistName;
    document.getElementById('playlistHeroCount').textContent = `${songs.length} song${songs.length !== 1 ? 's' : ''}`;
    const emptyPl = document.getElementById('emptyPlaylist');
    emptyPl.style.display = songs.length === 0 ? 'flex' : 'none';

    // Assign color to playlist hero icon
    const colors = ['#1DB954','#E91E63','#9C27B0','#3F51B5','#2196F3','#FF5722'];
    const color = colors[Math.abs(hashStr(playlistName)) % colors.length];
    const heroIcon = document.getElementById('playlistHeroIcon');
    heroIcon.style.background = `linear-gradient(135deg, ${color}88 0%, ${color} 100%)`;

    // Setup playlist play buttons
    document.getElementById('btnPlayPlaylist').onclick = () => {
      if (songs.length) startQueue(songs, 0);
    };
    document.getElementById('btnShufflePlaylist').onclick = () => {
      if (songs.length) startQueue(shuffleArray([...songs]), 0);
    };
  } catch (_) {}
}

// ═══════════════════════════════════════════════════════════════
//  RENDER SONGS TABLE
// ═══════════════════════════════════════════════════════════════
function renderSongsTable(songs, tbodyId, isFav = false, isPlaylist = false) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  if (songs.length === 0) {
    tbody.innerHTML = '';
    return;
  }

  tbody.innerHTML = songs.map((song, index) => `
    <tr data-id="${song.id}"
        class="${isCurrentlyPlaying(song.id) ? 'playing' : ''}"
        ondblclick="playSongFromList(${song.id}, '${tbodyId}')">
      <td class="cell-num">${index + 1}</td>
      <td>
        <div class="cell-title">
          <div class="mini-cover"
               style="background:${song.coverColor || '#1DB954'}">
            ${isCurrentlyPlaying(song.id) ? '🎵' : '<i class="fas fa-music"></i>'}
          </div>
          <div class="cell-title-text">
            <span class="title">${escHtml(song.title)}</span>
            <span class="subtitle">${escHtml(song.artist || '')}</span>
          </div>
        </div>
      </td>
      ${!isFav ? `<td class="cell-artist">${escHtml(song.artist || '–')}</td>` : ''}
      ${!isFav ? `<td class="cell-album">${escHtml(song.album || '–')}</td>` : ''}
      ${!isFav && !isPlaylist ? `<td class="cell-genre">${escHtml(song.genre || '–')}</td>` : ''}
      ${!isPlaylist ? `<td class="cell-playlist">
        <span class="playlist-badge">${escHtml(song.playlistName || '–')}</span>
      </td>` : ''}
      ${!isFav ? `<td class="cell-duration">${song.duration || '–'}</td>` : ''}
      <td>
        <div class="cell-actions">
          <button class="action-btn ${song.favorite ? 'active-heart' : ''}"
                  title="${song.favorite ? 'Unlike' : 'Like'}"
                  onclick="toggleFav(event, ${song.id})">
            <i class="fas fa-heart"></i>
          </button>
          <button class="action-btn" title="Play"
                  onclick="playSongFromList(${song.id}, '${tbodyId}')">
            <i class="fas fa-play"></i>
          </button>
          <button class="action-btn" title="Move to playlist"
                  onclick="openMovePlaylist(event, ${song.id})">
            <i class="fas fa-list"></i>
          </button>
          <button class="action-btn" title="Edit"
                  onclick="openEditSong(event, ${song.id})">
            <i class="fas fa-edit"></i>
          </button>
          <button class="action-btn danger" title="Delete"
                  onclick="openDeleteModal(event, ${song.id}, '${escHtml(song.title)}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function isCurrentlyPlaying(id) {
  return state.currentIndex >= 0 &&
         state.queue[state.currentIndex]?.id === id &&
         state.isPlaying;
}

// ═══════════════════════════════════════════════════════════════
//  SIDEBAR PLAYLISTS
// ═══════════════════════════════════════════════════════════════
function renderSidebarPlaylists(names) {
  const list = document.getElementById('playlistList');
  list.innerHTML = names.map(name => `
    <li class="playlist-list-item" onclick="openPlaylist('${escHtml(name)}')">
      <i class="fas fa-music"></i>
      <span>${escHtml(name)}</span>
    </li>
  `).join('');
}

function openPlaylist(name) {
  state.currentPlaylist = name;
  showSection('playlist');
  loadPlaylistSongs(name);
  // Highlight active playlist
  document.querySelectorAll('.playlist-list-item').forEach(el => {
    el.classList.toggle('active', el.querySelector('span')?.textContent === name);
  });
}

function populatePlaylistSelects(names) {
  const selects = [
    document.getElementById('uploadPlaylist'),
    document.getElementById('movePlaylistSelect')
  ];
  selects.forEach(sel => {
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = '<option value="">Select playlist...</option>' +
      names.map(n => `<option value="${escHtml(n)}">${escHtml(n)}</option>`).join('');
    if (current) sel.value = current;
  });
}

// ═══════════════════════════════════════════════════════════════
//  PLAYER LOGIC
// ═══════════════════════════════════════════════════════════════
function playSongFromList(songId, tbodyId) {
  let songsInView = state.allSongs;

  if (tbodyId === 'favoritesList') {
    songsInView = state.allSongs.filter(s => s.favorite);
  } else if (tbodyId === 'playlistSongsList' && state.currentPlaylist) {
    songsInView = state.allSongs.filter(s => s.playlistName === state.currentPlaylist);
  } else if (tbodyId === 'searchResults') {
    songsInView = state.lastSearchResults || state.allSongs;
  }

  const idx = songsInView.findIndex(s => s.id === songId);
  if (idx === -1) {
    // Try allSongs fallback
    const fallback = state.allSongs.findIndex(s => s.id === songId);
    if (fallback !== -1) startQueue(state.allSongs, fallback);
    return;
  }
  startQueue(songsInView, idx);
}

function startQueue(songs, index) {
  state.queue = [...songs];
  state.currentIndex = index;
  loadAndPlayCurrent();
}

function loadAndPlayCurrent() {
  if (state.currentIndex < 0 || state.currentIndex >= state.queue.length) return;

  const song = state.queue[state.currentIndex];
  audio.src = `${API}/stream/${song.id}`;
  audio.load();
  audio.play().catch(e => console.warn('Autoplay blocked:', e));

  // Update player bar UI
  playerTitle.textContent  = song.title;
  playerArtist.textContent = song.artist || 'Unknown Artist';
  playerCover.style.background = song.coverColor || '#1DB954';
  playerCover.innerHTML = '<i class="fas fa-music" style="color:rgba(255,255,255,0.8)"></i>';

  playerFavBtn.classList.toggle('liked', song.favorite);

  // Update playing row highlights
  document.querySelectorAll('.songs-table tbody tr').forEach(tr => {
    tr.classList.remove('playing');
    if (parseInt(tr.dataset.id) === song.id) tr.classList.add('playing');
  });

  updatePlayPauseIcon(true);
  state.isPlaying = true;
  document.title = `▶ ${song.title} — MusicFlow`;
}

function updatePlayPauseIcon(playing) {
  btnPlayPause.innerHTML = playing
    ? '<i class="fas fa-pause"></i>'
    : '<i class="fas fa-play"></i>';
}

// ─── Controls ────────────────────────────────────────────────────
btnPlayPause.addEventListener('click', () => {
  if (state.queue.length === 0) { showToast('No song loaded'); return; }
  if (audio.paused) {
    audio.play();
    state.isPlaying = true;
    updatePlayPauseIcon(true);
  } else {
    audio.pause();
    state.isPlaying = false;
    updatePlayPauseIcon(false);
  }
});

btnNext.addEventListener('click', () => playNext());
btnPrev.addEventListener('click', () => playPrev());

function playNext() {
  if (state.queue.length === 0) return;
  if (state.isShuffle) {
    state.currentIndex = Math.floor(Math.random() * state.queue.length);
  } else {
    state.currentIndex = (state.currentIndex + 1) % state.queue.length;
  }
  loadAndPlayCurrent();
}

function playPrev() {
  if (state.queue.length === 0) return;
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  state.currentIndex = state.currentIndex > 0
    ? state.currentIndex - 1
    : state.queue.length - 1;
  loadAndPlayCurrent();
}

// Shuffle toggle
btnShuffle.addEventListener('click', () => {
  state.isShuffle = !state.isShuffle;
  btnShuffle.classList.toggle('active', state.isShuffle);
  showToast(state.isShuffle ? '🔀 Shuffle ON' : '🔀 Shuffle OFF');
});

// Repeat toggle
btnRepeat.addEventListener('click', () => {
  state.isRepeat = !state.isRepeat;
  btnRepeat.classList.toggle('active', state.isRepeat);
  audio.loop = state.isRepeat;
  showToast(state.isRepeat ? '🔁 Repeat ON' : '🔁 Repeat OFF');
});

// Auto play next
audio.addEventListener('ended', () => {
  if (!state.isRepeat) playNext();
});

// ─── Progress Bar ─────────────────────────────────────────────
audio.addEventListener('timeupdate', () => {
  if (!audio.duration || state.isDragging) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  progressFill.style.width = pct + '%';
  progressThumb.style.left = pct + '%';
  currentTimeEl.textContent = formatTime(audio.currentTime);
});

audio.addEventListener('loadedmetadata', () => {
  totalTimeEl.textContent = formatTime(audio.duration);
  // Update duration in state
  const song = state.queue[state.currentIndex];
  if (song) song.duration = formatTime(audio.duration);
});

// Click on progress track to seek
progressTrack.addEventListener('click', e => {
  if (!audio.duration) return;
  const rect = progressTrack.getBoundingClientRect();
  const pct  = (e.clientX - rect.left) / rect.width;
  audio.currentTime = pct * audio.duration;
});

// Drag support for progress
progressTrack.addEventListener('mousedown', e => {
  state.isDragging = true;
  seekFromEvent(e);
});

document.addEventListener('mousemove', e => {
  if (!state.isDragging) return;
  seekFromEvent(e);
});

document.addEventListener('mouseup', () => { state.isDragging = false; });

function seekFromEvent(e) {
  if (!audio.duration) return;
  const rect = progressTrack.getBoundingClientRect();
  const pct  = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  audio.currentTime = pct * audio.duration;
  progressFill.style.width = (pct * 100) + '%';
  progressThumb.style.left  = (pct * 100) + '%';
}

// ─── Volume ───────────────────────────────────────────────────
volumeSlider.addEventListener('input', () => {
  const v = volumeSlider.value / 100;
  audio.volume = v;
  volumeFill.style.width = volumeSlider.value + '%';
  updateVolumeIcon(v);
});

function updateVolumeIcon(v) {
  const icon = document.querySelector('#btnVolume i');
  if (v === 0) icon.className = 'fas fa-volume-mute';
  else if (v < 0.5) icon.className = 'fas fa-volume-down';
  else icon.className = 'fas fa-volume-up';
}

document.getElementById('btnVolume').addEventListener('click', () => {
  if (audio.volume > 0) {
    audio.volume = 0;
    volumeSlider.value = 0;
    volumeFill.style.width = '0%';
  } else {
    audio.volume = 0.8;
    volumeSlider.value = 80;
    volumeFill.style.width = '80%';
  }
  updateVolumeIcon(audio.volume);
});

// ─── Player Fav Button ────────────────────────────────────────
playerFavBtn.addEventListener('click', async () => {
  const song = state.queue[state.currentIndex];
  if (!song) return;
  await toggleFav(null, song.id);
});

// ═══════════════════════════════════════════════════════════════
//  FAVORITES
// ═══════════════════════════════════════════════════════════════
async function toggleFav(event, songId) {
  if (event) event.stopPropagation();
  try {
    const updated = await apiFetch(`${API}/${songId}/favorite`, { method: 'PUT' });

    // Update local state
    const idx = state.allSongs.findIndex(s => s.id === songId);
    if (idx !== -1) state.allSongs[idx].favorite = updated.favorite;

    // Update queue song if it matches
    const qIdx = state.queue.findIndex(s => s.id === songId);
    if (qIdx !== -1) state.queue[qIdx].favorite = updated.favorite;

    // Update player heart if current song
    const currentSong = state.queue[state.currentIndex];
    if (currentSong?.id === songId) {
      playerFavBtn.classList.toggle('liked', updated.favorite);
    }

    // Re-render tables
    renderSongsTable(state.allSongs, 'songsList');
    if (state.currentSection === 'favorites') loadFavorites();

    showToast(updated.favorite ? '❤️ Added to Liked Songs' : '💔 Removed from Liked Songs');
  } catch (_) {}
}

// ═══════════════════════════════════════════════════════════════
//  UPLOAD
// ═══════════════════════════════════════════════════════════════
function setupUploadHandlers() {
  const fileInput = document.getElementById('fileInput');
  const dropZone  = document.getElementById('dropZone');

  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) handleFileSelected(e.target.files[0]);
  });

  dropZone.addEventListener('dragover', e => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));

  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelected(file);
  });

  document.getElementById('btnRemoveFile').addEventListener('click', () => {
    resetFileInput();
  });

  document.getElementById('btnUpload').addEventListener('click', doUpload);
}

function handleFileSelected(file) {
  const preview = document.getElementById('filePreview');
  const drop    = document.getElementById('dropZone');

  document.getElementById('previewFileName').textContent = file.name;
  document.getElementById('previewFileSize').textContent = formatBytes(file.size);
  preview.style.display = 'flex';
  drop.style.display    = 'none';

  // Auto-fill title from filename
  const titleInput = document.getElementById('uploadTitle');
  if (!titleInput.value) {
    titleInput.value = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
  }

  document.getElementById('btnUpload').disabled = false;
  document.getElementById('fileInput')._file = file;
}

function resetFileInput() {
  document.getElementById('filePreview').style.display = 'none';
  document.getElementById('dropZone').style.display    = 'block';
  document.getElementById('fileInput').value           = '';
  document.getElementById('fileInput')._file          = null;
  document.getElementById('btnUpload').disabled        = true;
}

async function doUpload() {
  const fileInput    = document.getElementById('fileInput');
  const file         = fileInput._file || fileInput.files[0];
  if (!file) { showToast('Please select a file first'); return; }

  const title       = document.getElementById('uploadTitle').value.trim();
  const artist      = document.getElementById('uploadArtist').value.trim();
  const album       = document.getElementById('uploadAlbum').value.trim();
  const genre       = document.getElementById('uploadGenre').value;
  const selPlaylist = document.getElementById('uploadPlaylist').value.trim();
  const newPlaylist = document.getElementById('uploadNewPlaylist').value.trim();
  const playlist    = newPlaylist || selPlaylist || 'My Playlist';

  const formData = new FormData();
  formData.append('file', file);
  if (title)    formData.append('title', title);
  if (artist)   formData.append('artist', artist);
  if (album)    formData.append('album', album);
  if (genre)    formData.append('genre', genre);
  formData.append('playlistName', playlist);

  // Show progress
  const progressDiv = document.getElementById('uploadProgress');
  const progressBar = document.getElementById('progressBar');
  const progressTxt = document.getElementById('progressText');
  progressDiv.style.display = 'flex';

  // Animate progress (simulated)
  let pct = 0;
  const progressInterval = setInterval(() => {
    pct = Math.min(pct + Math.random() * 12, 90);
    progressBar.style.width = pct + '%';
    progressTxt.textContent = `Uploading… ${Math.round(pct)}%`;
  }, 150);

  const uploadBtn = document.getElementById('btnUpload');
  uploadBtn.disabled = true;
  uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading…';

  try {
    const song = await fetch(`${API}/upload`, {
      method: 'POST',
      body: formData
    });

    clearInterval(progressInterval);

    if (!song.ok) {
      const err = await song.json();
      throw new Error(err.error || 'Upload failed');
    }

    progressBar.style.width = '100%';
    progressTxt.textContent = 'Upload complete!';

    // Reset form
    setTimeout(() => {
      progressDiv.style.display = 'none';
      progressBar.style.width   = '0%';
      document.getElementById('uploadForm').reset();
      document.getElementById('uploadNewPlaylist').value = '';
      resetFileInput();
      uploadBtn.disabled = false;
      uploadBtn.innerHTML = '<i class="fas fa-upload"></i> Upload Song';
    }, 1500);

    await loadAllSongs();
    await loadPlaylists();
    showToast('✅ Song uploaded successfully!');
    
    location.reload(); 

  } catch (e) {
    clearInterval(progressInterval);
    progressDiv.style.display = 'none';
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = '<i class="fas fa-upload"></i> Upload Song';
    showToast('❌ ' + e.message, true);
  }
}

// ═══════════════════════════════════════════════════════════════
//  SEARCH
// ═══════════════════════════════════════════════════════════════
function setupSearch() {
  // Topbar search
  searchInput.addEventListener('input', () => {
    clearTimeout(state.searchDebounce);
    const q = searchInput.value.trim();
    if (q.length === 0) {
      renderSongsTable(state.allSongs, 'songsList');
      return;
    }
    state.searchDebounce = setTimeout(async () => {
      const results = await apiFetch(`${API}/search?q=${encodeURIComponent(q)}`);
      renderSongsTable(results, 'songsList');
    }, 300);
  });

  // Big search
  searchInputBig.addEventListener('input', () => {
    clearTimeout(state.searchDebounce);
    const q = searchInputBig.value.trim();
    if (q.length < 1) {
      document.getElementById('searchResults').innerHTML = `
        <div class="empty-state">
          <i class="fas fa-search"></i>
          <h3>Search for something</h3>
          <p>Find your favorite songs, artists, or albums</p>
        </div>`;
      return;
    }
    state.searchDebounce = setTimeout(async () => {
      const results = await apiFetch(`${API}/search?q=${encodeURIComponent(q)}`);
      state.lastSearchResults = results;
      const container = document.getElementById('searchResults');
      if (results.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-search"></i>
            <h3>No results for "${escHtml(q)}"</h3>
            <p>Try different keywords</p>
          </div>`;
        return;
      }
      container.innerHTML = `
        <h3 style="padding:0 24px 16px; font-size:1rem; color:var(--text-secondary)">
          ${results.length} result${results.length !== 1 ? 's' : ''} for "${escHtml(q)}"
        </h3>
        <div class="songs-table-container">
          <table class="songs-table">
            <thead>
              <tr>
                <th>#</th><th>Title</th><th>Artist</th>
                <th>Album</th><th>Playlist</th><th>Actions</th>
              </tr>
            </thead>
            <tbody id="searchResultsList"></tbody>
          </table>
        </div>`;
      renderSongsTable(results, 'searchResultsList');
    }, 300);
  });
}

// ═══════════════════════════════════════════════════════════════
//  MODALS
// ═══════════════════════════════════════════════════════════════
function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// Close modal when clicking backdrop
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ─── New Playlist ─────────────────────────────────────────────
document.getElementById('btnNewPlaylist').addEventListener('click', () => {
  document.getElementById('newPlaylistName').value = '';
  openModal('modalNewPlaylist');
});

document.getElementById('btnCreatePlaylist').addEventListener('click', async () => {
  const name = document.getElementById('newPlaylistName').value.trim();
  if (!name) { showToast('Enter a playlist name'); return; }
  // We can't create empty playlists in our model, so just add to sidebar UI
  closeModal('modalNewPlaylist');
  document.getElementById('uploadNewPlaylist').value = name;
  showSection('upload');
  showToast(`✅ Created playlist "${name}" — upload songs to it`);
});

// ─── Edit Song ───────────────────────────────────────────────
function openEditSong(event, songId) {
  event.stopPropagation();
  const song = state.allSongs.find(s => s.id === songId);
  if (!song) return;
  document.getElementById('editSongId').value = songId;
  document.getElementById('editTitle').value  = song.title || '';
  document.getElementById('editArtist').value = song.artist || '';
  document.getElementById('editAlbum').value  = song.album || '';
  document.getElementById('editGenre').value  = song.genre || '';
  openModal('modalEditSong');
}

document.getElementById('btnSaveEdit').addEventListener('click', async () => {
  const id = document.getElementById('editSongId').value;
  try {
    await apiFetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title:  document.getElementById('editTitle').value.trim(),
        artist: document.getElementById('editArtist').value.trim(),
        album:  document.getElementById('editAlbum').value.trim(),
        genre:  document.getElementById('editGenre').value.trim(),
      })
    });
    closeModal('modalEditSong');
    await loadAllSongs();
    showToast('✅ Song updated');
  } catch (_) {}
});

// ─── Move to Playlist ─────────────────────────────────────────
function openMovePlaylist(event, songId) {
  event.stopPropagation();
  document.getElementById('moveSongId').value  = songId;
  document.getElementById('moveNewPlaylistName').value = '';
  openModal('modalMovePlaylist');
}

document.getElementById('btnConfirmMove').addEventListener('click', async () => {
  const id   = document.getElementById('moveSongId').value;
  const sel  = document.getElementById('movePlaylistSelect').value.trim();
  const newP = document.getElementById('moveNewPlaylistName').value.trim();
  const name = newP || sel;
  if (!name) { showToast('Select or enter a playlist name'); return; }
  try {
    await apiFetch(`${API}/${id}/playlist`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playlistName: name })
    });
    closeModal('modalMovePlaylist');
    await loadAllSongs();
    await loadPlaylists();
    showToast(`✅ Moved to "${name}"`);
  } catch (_) {}
});

// ─── Delete Song ─────────────────────────────────────────────
let pendingDeleteId = null;

function openDeleteModal(event, songId, title) {
  event.stopPropagation();
  pendingDeleteId = songId;
  document.getElementById('deleteSongName').textContent = title;
  openModal('modalDelete');
}

document.getElementById('btnConfirmDelete').addEventListener('click', async () => {
  if (!pendingDeleteId) return;
  try {
    await apiFetch(`${API}/${pendingDeleteId}`, { method: 'DELETE' });

    // Remove from queue if playing
    const qIdx = state.queue.findIndex(s => s.id === pendingDeleteId);
    if (qIdx !== -1) {
      state.queue.splice(qIdx, 1);
      if (qIdx === state.currentIndex) {
        if (state.queue.length > 0) {
          state.currentIndex = Math.min(qIdx, state.queue.length - 1);
          loadAndPlayCurrent();
        } else {
          audio.pause();
          state.isPlaying = false;
          state.currentIndex = -1;
          playerTitle.textContent  = 'No song playing';
          playerArtist.textContent = '–';
          updatePlayPauseIcon(false);
        }
      } else if (qIdx < state.currentIndex) {
        state.currentIndex--;
      }
    }

    pendingDeleteId = null;
    closeModal('modalDelete');
    await loadAllSongs();
    await loadPlaylists();
    showToast('🗑️ Song deleted');
  } catch (_) {}
});

// ─── Queue Modal ─────────────────────────────────────────────
document.getElementById('btnQueue').addEventListener('click', () => {
  renderQueueModal();
  openModal('modalQueue');
});

function renderQueueModal() {
  const list = document.getElementById('queueList');
  if (state.queue.length === 0) {
    list.innerHTML = '<li style="padding:20px;color:var(--text-secondary);text-align:center">Queue is empty</li>';
    return;
  }
  list.innerHTML = state.queue.map((song, i) => `
    <li class="queue-item ${i === state.currentIndex ? 'current' : ''}"
        onclick="jumpToQueueItem(${i})">
      <div class="queue-item-cover" style="background:${song.coverColor || '#1DB954'}">
        ${i === state.currentIndex ? '🎵' : '<i class="fas fa-music" style="color:rgba(255,255,255,0.7)"></i>'}
      </div>
      <div class="queue-item-info">
        <div class="queue-item-title">${escHtml(song.title)}</div>
        <div class="queue-item-artist">${escHtml(song.artist || 'Unknown')}</div>
      </div>
      ${i === state.currentIndex ? '<i class="fas fa-volume-up" style="color:var(--accent)"></i>' : ''}
    </li>
  `).join('');
}

function jumpToQueueItem(idx) {
  state.currentIndex = idx;
  loadAndPlayCurrent();
  closeModal('modalQueue');
}

// ═══════════════════════════════════════════════════════════════
//  SECTION NAVIGATION
// ═══════════════════════════════════════════════════════════════
function showSection(name) {
  state.currentSection = name;

  document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`section-${name}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.section === name);
  });

  if (name === 'favorites') loadFavorites();
  if (name === 'home')      loadAllSongs();
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => showSection(item.dataset.section));
});

// Shuffle/Play all buttons
document.getElementById('btnShuffleAll').addEventListener('click', () => {
  if (state.allSongs.length === 0) { showToast('No songs to shuffle'); return; }
  startQueue(shuffleArray([...state.allSongs]), 0);
  showToast('🔀 Playing all songs shuffled');
});

document.getElementById('btnPlayAll').addEventListener('click', () => {
  if (state.allSongs.length === 0) { showToast('No songs to play'); return; }
  startQueue([...state.allSongs], 0);
});

document.getElementById('btnPlayFavorites').addEventListener('click', async () => {
  const favs = await apiFetch(`${API}/favorites`);
  if (favs.length === 0) { showToast('No liked songs'); return; }
  startQueue(favs, 0);
});

document.getElementById('btnShuffleFavorites').addEventListener('click', async () => {
  const favs = await apiFetch(`${API}/favorites`);
  if (favs.length === 0) { showToast('No liked songs'); return; }
  startQueue(shuffleArray([...favs]), 0);
});

// Back / Forward (basic navigation)
const navHistory = ['home'];
let navPos = 0;

document.getElementById('btnBack').addEventListener('click', () => {
  if (navPos > 0) { navPos--; showSection(navHistory[navPos]); }
});

document.getElementById('btnForward').addEventListener('click', () => {
  if (navPos < navHistory.length - 1) { navPos++; showSection(navHistory[navPos]); }
});

// ═══════════════════════════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════════════════════════
function updateStats() {
  document.getElementById('totalSongs').textContent = state.allSongs.length;
  document.getElementById('totalFavorites').textContent =
    state.allSongs.filter(s => s.favorite).length;
  const playlists = [...new Set(state.allSongs.map(s => s.playlistName).filter(Boolean))];
  document.getElementById('totalPlaylists').textContent = playlists.length;

  const emptyHome = document.getElementById('emptyHome');
  emptyHome.style.display = state.allSongs.length === 0 ? 'flex' : 'none';
}

function updateQueueIfPlaying() {
  if (state.queue.length > 0 && state.currentIndex >= 0) {
    // Sync favorites status in queue
    state.queue.forEach(qs => {
      const fresh = state.allSongs.find(s => s.id === qs.id);
      if (fresh) qs.favorite = fresh.favorite;
    });
  }
}
// ===== UPLOAD SONG =====
function setupEventListeners() {
  console.log("Event listeners initialized");
}
function showToast(message, isError = false) {
  alert(message); // simple version for now
}
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
// ═══════════════════════════════════════════
function escHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function escHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}