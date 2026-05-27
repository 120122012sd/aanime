const SEARCH_API = "https://api.jikan.moe/v4/anime";

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const searchResults = document.getElementById('searchResults');
const episodeList = document.getElementById('episodeList');
const playerPlaceholder = document.getElementById('playerPlaceholder');

let currentAnime = null;
let currentEpisode = 1;
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const videoLibrary = document.getElementById('videoLibrary');

if (searchBtn) {
    searchBtn.addEventListener('click', performSearch);
}

if (searchInput) {
    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            performSearch();
        }
    });
}

async function performSearch() {
    const query = searchInput.value.trim();
    if (!query) {
        return showMessage(searchResults, 'Please type an anime or movie name.');
    }

    showMessage(searchResults, 'Searching anime database...');
    showMessage(episodeList, 'Awaiting selection...');
    resetPlayerPlaceholder();

    try {
        const response = await fetch(`${SEARCH_API}?q=${encodeURIComponent(query)}&limit=25`);
        if (!response.ok) {
            throw new Error(`API error ${response.status}`);
        }

        const data = await response.json();
        if (!data.data || data.data.length === 0) {
            return showMessage(searchResults, 'No records found. Try a different title.');
        }

        searchResults.innerHTML = '';
        data.data.forEach((anime) => {
            const card = document.createElement('div');
            card.className = 'anime-card';
            card.innerHTML = `
                <img src="${anime.images.jpg.image_url}" alt="${anime.title}" onerror="this.src='https://placehold.co/60x80?text=No+Image'">
                <div class="anime-info">
                    <h4>${anime.title}</h4>
                    <p>${anime.type || 'Anime'} • ${anime.episodes ? anime.episodes + ' eps' : 'Episodes unknown'} • ${anime.status || 'Status unknown'}</p>
                    <p>${anime.score ? `Score: ${anime.score}` : 'Score: N/A'}</p>
                </div>
            `;

            card.addEventListener('click', () => selectAnime(anime, card));
            searchResults.appendChild(card);
        });
    } catch (err) {
        console.error(err);
        showMessage(searchResults, 'Unable to fetch results. Please try again later.', true);
    }
}

function showMessage(container, text, isError = false) {
    if (!container) return;
    container.innerHTML = `<p class="notice" style="${isError ? 'color:#ff7b72;' : ''}">${text}</p>`;
}

function resetPlayerPlaceholder() {
    if (!playerPlaceholder) return;
    playerPlaceholder.innerHTML = `
        <div class="placeholder-text">
            <p>No Media Loaded</p>
            <span>Search for a title and select an episode to open free streaming search links.</span>
        </div>
    `;
}

function selectAnime(anime, card) {
    currentAnime = anime;
    currentEpisode = 1;

    document.querySelectorAll('.anime-card').forEach((item) => item.classList.remove('active'));
    card.classList.add('active');

    renderWatchPanel(anime);
    loadEpisodes(anime.title, anime.episodes);
    updateWatchLinks(anime.title, 1, !anime.episodes);
}

function loadEpisodes(title, totalEpisodes) {
    episodeList.innerHTML = '';
    const hasEpisodeCount = Number.isInteger(totalEpisodes) && totalEpisodes > 0;

    if (!hasEpisodeCount) {
        showMessage(episodeList, 'Episode count unavailable. Use the server links to search directly instead.');
        return;
    }

    for (let i = 1; i <= totalEpisodes; i++) {
        const btn = document.createElement('div');
        btn.className = 'ep-btn';
        btn.innerText = `${i}`;
        btn.addEventListener('click', () => {
            document.querySelectorAll('.ep-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentEpisode = i;
            updateWatchLinks(title, i, false);
        });
        episodeList.appendChild(btn);
    }

    const firstBtn = episodeList.querySelector('.ep-btn');
    if (firstBtn) {
        firstBtn.classList.add('active');
    }
}

function renderWatchPanel(anime) {
    if (!playerPlaceholder) return;

    const synopsisText = anime.synopsis ? anime.synopsis : 'Synopsis not available for this title.';

    playerPlaceholder.innerHTML = `
        <div class="watch-card">
            <div class="watch-thumb">
                <img src="${anime.images.jpg.image_url}" alt="${anime.title}" onerror="this.src='https://placehold.co/220x320?text=No+Image'">
            </div>
            <div class="watch-info">
                <h2>${anime.title}</h2>
                <p class="meta">${anime.type || 'Anime'} • ${anime.episodes ? anime.episodes + ' eps' : 'Episodes unknown'} • ${anime.status || 'Status unknown'}</p>
                <p class="synopsis">${synopsisText}</p>
                <div class="server-buttons">
                    <button class="server-btn" data-url="https://gogoanime.gg/search.html?keyword=${encodeURIComponent(anime.title)}">GogoAnime Search</button>
                    <button class="server-btn" data-url="https://zoro.to/search?keyword=${encodeURIComponent(anime.title)}">Zoro Search</button>
                    <button class="server-btn" data-url="https://9anime.pl/search?keyword=${encodeURIComponent(anime.title)}">9Anime Search</button>
                </div>
                <p class="note">Click a server link to open a free streaming search page. Use episode buttons to narrow results.</p>
            </div>
        </div>
    `;

    // remove any existing embedded frame and restore player layout
    const existingFrame = document.getElementById('frameContainer');
    if (existingFrame && existingFrame.parentNode) existingFrame.parentNode.removeChild(existingFrame);
    const playerWrapper = document.querySelector('.player-wrapper');
    if (playerWrapper) playerWrapper.classList.remove('player-active');

    // attach click handlers to server buttons to open inside player
    setTimeout(() => {
        const buttons = playerPlaceholder.querySelectorAll('.server-btn');
        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const url = btn.getAttribute('data-url');
                // if episode is available, append episode to search
                const ep = currentEpisode || 1;
                const finalUrl = url.includes('keyword=') ? url.replace(/keyword=[^&]*/,'keyword=' + encodeURIComponent(`${anime.title} episode ${ep}`)) : url;
                openInPlayer(finalUrl);
            });
        });
    }, 50);
}

function updateWatchLinks(title, episode, isUnknownEpisode) {
    const searchQuery = isUnknownEpisode ? encodeURIComponent(title) : encodeURIComponent(`${title} episode ${episode}`);
    // Update any server buttons inside the placeholder to include episode info
    if (playerPlaceholder) {
        const buttons = playerPlaceholder.querySelectorAll('.server-btn');
        buttons.forEach((btn) => {
            // Buttons were initially created with a base search URL; replace keyword param if present
            const base = btn.getAttribute('data-url') || '';
            let updated = base;
            try {
                // If url contains 'keyword=', replace the value
                if (base.includes('keyword=')) {
                    updated = base.replace(/keyword=[^&]*/, 'keyword=' + (isUnknownEpisode ? encodeURIComponent(title) : encodeURIComponent(`${title} episode ${episode}`)));
                } else if (base.includes('search?')) {
                    updated = base + `?keyword=${isUnknownEpisode ? encodeURIComponent(title) : encodeURIComponent(`${title} episode ${episode}`)}`;
                }
            } catch (e) {
                updated = base;
            }
            btn.setAttribute('data-url', updated);
        });
    }
}

function openInPlayer(url) {
    // append frame into the main player wrapper so it fills the video area
    const playerWrapper = document.querySelector('.player-wrapper');
    if (!playerWrapper) return;

    // create or replace frame container
    let frameContainer = document.getElementById('frameContainer');
    if (frameContainer && frameContainer.parentNode) frameContainer.parentNode.removeChild(frameContainer);

    frameContainer = document.createElement('div');
    frameContainer.id = 'frameContainer';
    frameContainer.style.position = 'absolute';
    frameContainer.style.left = '0';
    frameContainer.style.right = '0';
    frameContainer.style.bottom = '0';
    frameContainer.style.top = '220px';
    frameContainer.style.background = '#000';

    // mark wrapper as active to expand it
    playerWrapper.classList.add('player-active');

    const controls = document.createElement('div');
    controls.style.position = 'absolute';
    controls.style.top = '6px';
    controls.style.right = '8px';
    controls.style.zIndex = '20';
    controls.innerHTML = `
        <button id="closePlayerBtn" style="margin-right:8px;padding:6px 10px;border-radius:6px;border:none;background:#ff7b72;color:#fff;cursor:pointer;">Close</button>
        <a id="openNewTab" href="${url}" target="_blank" rel="noopener noreferrer" style="padding:6px 10px;border-radius:6px;background:#45f3ff;color:#000;font-weight:700;text-decoration:none;">Open in New Tab</a>
    `;
    frameContainer.appendChild(controls);

    const iframe = document.createElement('iframe');
    iframe.id = 'embeddedPlayer';
    iframe.src = url;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.setAttribute('allowfullscreen', 'true');
    frameContainer.appendChild(iframe);

    playerWrapper.appendChild(frameContainer);

    const closeBtn = controls.querySelector('#closePlayerBtn');
    closeBtn.addEventListener('click', () => {
        if (frameContainer && frameContainer.parentNode) frameContainer.parentNode.removeChild(frameContainer);
        playerWrapper.classList.remove('player-active');
    });

    // If embedding is blocked by X-Frame-Options, show a hint and keep the new-tab option visible.
    setTimeout(() => {
        const hintId = 'embedHint';
        if (!document.getElementById(hintId)) {
            const hint = document.createElement('div');
            hint.id = hintId;
            hint.style.position = 'absolute';
            hint.style.left = '8px';
            hint.style.top = '6px';
            hint.style.zIndex = '20';
            hint.style.color = '#fff';
            hint.style.background = 'rgba(0,0,0,0.45)';
            hint.style.padding = '6px 8px';
            hint.style.borderRadius = '6px';
            hint.innerText = 'If the player appears blank, click "Open in New Tab".';
            frameContainer.appendChild(hint);
        }
    }, 1500);
}
 
// Upload flow
async function uploadSelectedFile() {
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) return alert('Choose a video file to upload.');
    const file = fileInput.files[0];
    const fd = new FormData();
    fd.append('file', file);
    uploadBtn.disabled = true;
    uploadBtn.innerText = 'Uploading...';
    try {
        const resp = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Upload failed');
        fileInput.value = '';
        fetchLibrary();
    } catch (e) {
        alert('Upload failed: ' + e.message);
    } finally {
        uploadBtn.disabled = false;
        uploadBtn.innerText = 'Upload';
    }
}

// Library
async function fetchLibrary() {
    if (!videoLibrary) return;
    videoLibrary.innerHTML = '<p class="notice">Loading library...</p>';
    try {
        const resp = await fetch('/api/videos');
        const data = await resp.json();
        if (!data.data || data.data.length === 0) {
            videoLibrary.innerHTML = '<p class="notice">No videos uploaded yet.</p>';
            return;
        }
        videoLibrary.innerHTML = '';
        data.data.forEach(v => {
            const item = document.createElement('div');
            item.className = 'anime-card';
            item.innerHTML = `
                <div class="anime-info">
                    <h4>${v.name}</h4>
                    <p class="note">Local file</p>
                    <div style="margin-top:8px; display:flex; gap:8px;">
                        <button class="play-local" data-url="${v.url}">Play</button>
                        <a class="download-local" href="${v.url}" download>Download</a>
                        <button class="delete-local" data-name="${encodeURIComponent(v.name)}" style="background:#ff7b72;color:#fff;border:none;padding:8px;border-radius:6px;">Delete</button>
                        <button class="rename-local" data-name="${encodeURIComponent(v.name)}" style="background:#1f2833;color:#fff;border:none;padding:8px;border-radius:6px;">Rename</button>
                    </div>
                </div>
            `;
            videoLibrary.appendChild(item);
        });

        // attach play handlers
        document.querySelectorAll('.play-local').forEach(btn => {
            btn.addEventListener('click', () => playLocalVideo(btn.getAttribute('data-url')));
        });
        document.querySelectorAll('.delete-local').forEach(btn => {
            btn.addEventListener('click', () => {
                const name = btn.getAttribute('data-name');
                if (!confirm('Delete this file?')) return;
                deleteLocalVideo(name);
            });
        });
        document.querySelectorAll('.rename-local').forEach(btn => {
            btn.addEventListener('click', () => {
                const name = decodeURIComponent(btn.getAttribute('data-name'));
                const newName = prompt('Enter new filename (include extension):', name);
                if (!newName) return;
                renameLocalVideo(name, newName);
            });
        });
    } catch (e) {
        videoLibrary.innerHTML = '<p class="notice">Unable to load library.</p>';
    }
}

function playLocalVideo(url) {
    if (!mainPlayer) return;
    // ensure URL is absolute path
    mainPlayer.src = url;
    mainPlayer.style.display = 'block';
    mainPlayer.play().catch(()=>{});
    // hide placeholder
    const playerWrapper = document.querySelector('.player-wrapper');
    if (playerWrapper) playerWrapper.classList.add('player-active');
    const placeholder = document.getElementById('playerPlaceholder');
    if (placeholder) placeholder.style.display = 'none';
}

async function deleteLocalVideo(encodedName) {
    try {
        const resp = await fetch('/api/videos/' + encodedName, { method: 'DELETE' });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Delete failed');
        fetchLibrary();
    } catch (e) {
        alert('Delete failed: ' + e.message);
    }
}

async function renameLocalVideo(oldName, newName) {
    try {
        const resp = await fetch('/api/videos/rename', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oldName, newName }) });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Rename failed');
        fetchLibrary();
    } catch (e) {
        alert('Rename failed: ' + e.message);
    }
}

// on load fetch library
window.addEventListener('load', () => fetchLibrary());
