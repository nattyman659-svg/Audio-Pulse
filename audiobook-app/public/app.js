const header = document.querySelector('.site-header');
const libraryView = document.getElementById('library-view');
const playerView = document.getElementById('player-view');
const logoLink = document.getElementById('logo-link');
const searchForm = searchInput.closest('form');
const searchInput = document.getElementById('search-input');
const nowPlayingBtn = document.getElementById('now-playing-btn');
const backToLibraryBtn = document.getElementById('back-to-library-btn');

const PAGE_SIZE =30;
const SPEEDS = [1, 1.25, 1.5,  2, 0.75];
const BACK_SECONDS = 15;
const FORWARD_SECONDS = 30;

const libaryCount = document.getElementById('library-count');
const grid = document.getElementById('grid');
const loadMoreBtn = document.getElementById('load-more-btn');

const coverEl = document.getElementById('player-cover');
const bookTitleEl = document.getElementById('player-book-title');
const chapterTitleEl =document.getElementById('player-chapter-title');
const authorEl = document.getElementById('player-author');
const narratorEl = document.getElementById('player-narrator');
const seekSlider = document.getElementById('seek-slider');
const currentTImeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const prevBtn = document.getElementById('prev-chapter-btn');
const skipBackBtn = document.getElementById('skip-back-btn');
const playBtn = document.getElementById('play-pause-btn');
const skipForwardBtn = document.getElementById('skip-forward-btn');
const nextBtn = document.getElementById('next-chapter-btn');
const speedBtn = document.getElementById('speed-btn');
const chapterCountEl = document.getElementById('chapter-count');
const totalDurationEl = document.getElementById('total-duration');
const chapterListEl = document.getElementById('chapter-list');

const audio = new Audio();
audio.preload ='metadata';

const statusEl = document.createElement('p');
statusEl.className = 'library-count';
statusEl.setAttribute ('role', 'status');
statusEl.style.textAlign = 'center';
statusEl.style.marginTop = '24px';
grid.after(statusEl);


narratorEl.hidden = true;
if (narratorEl.previousElementSibling) narratorEl.previousElementSibling.hidden = true;

seekSlider.step = 'any';

let page =1;
let query = '';
let loading = false;
let currentBook = null;
let chapters = [];
let currentIndex = 0;
let speedIndex = 0;
let openToken = 0;


function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
        '&' : '&amp;','<' : '&alt;' , '>' : '&gt;' ,'"' : '&quot' , "'": '&#39;', }[c]));

    }

function coverUrl(id) {
    return `https://archive.org/services/img/${encodeURIComponent(id)}`;

}

function toSeconds(value) {
    if (value == null || value == '') return 0;
    const s = String(value);
    if (s.includes(':')) return s.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}


function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function formatTotal(sec) {
  if (!sec) return '—';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function speedLabel(s) {
  return (Number.isInteger(s) ? s.toFixed(1) : String(s)) + 'x';
}

function showView(view) {
  header.dataset.view = view;
  libraryView.classList.toggle('hidden', view !== 'library');
  playerView.classList.toggle('hidden', view !== 'player');
  window.scrollTo(0, 0);
}

function bookCard(book) {
  return `
    <a href="#" class="book-card"
       data-id="${escapeHtml(book.id)}"
       data-title="${escapeHtml(book.title)}"
       data-author="${escapeHtml(book.author)}">
      <div class="cover-wrapper">
        <img src="${escapeHtml(book.cover || coverUrl(book.id))}" alt="" class="book-cover" loading="lazy" />
      </div>
      <div class="book-info">
        <h3 class="book-title">${escapeHtml(book.title)}</h3>
        <p class="book-author">${escapeHtml(book.author)}</p>
      </div>
    </a>`;
}

function updateLibraryCount() {
  const n = grid.children.length;
  if (!n) libraryCount.textContent = '';
  else if (query) libraryCount.textContent = `${n} results for “${query}”`;
  else libraryCount.textContent = `Showing ${n} titles`;
}

async function loadBooks(append = false) {
  if (loading) return;
  loading = true;
  statusEl.textContent = 'Loading...';
  loadMoreBtn.classList.add('hidden');

  try {
    const res = await fetch(`/api/books?page=${page}&q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Server error ' + res.status);
    const books = await res.json();

    const html = books.map(bookCard).join('');
    if (append) grid.insertAdjacentHTML('beforeend', html);
    else grid.innerHTML = html;

    statusEl.textContent = !append && books.length === 0 ? 'No books found.' : '';
    loadMoreBtn.classList.toggle('hidden', books.length < PAGE_SIZE);
    updateLibraryCount();
  } catch (err) {
    statusEl.textContent = 'Could not load books: ' + err.message;
    if (append) {
      page--;
      loadMoreBtn.classList.remove('hidden');
    }
  } finally {
    loading = false;
  }
}

grid.addEventListener('click', (e) => {
  const card = e.target.closest('.book-card');
  if (!card) return;
  e.preventDefault();
  openBook({
    id: card.dataset.id,
    title: card.dataset.title,
    author: card.dataset.author,
  });
});

grid.addEventListener('error', (e) => {
  if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden';
}, true);

coverEl.addEventListener('error', () => {
  coverEl.style.visibility = 'hidden';
});

loadMoreBtn.addEventListener('click', () => {
  page++;
  loadBooks(true);
});

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  query = searchInput.value.trim();
  page = 1;
  loadBooks(false);
});
function setPlayingState(isPlaying) {
  // \uFE0E forces the plain text arrow instead of an emoji on phones
  playBtn.textContent = isPlaying ? '❚❚' : '▶\uFE0E';
}

function updateProgressUI() {
  const dur = audio.duration;
  const cur = audio.currentTime || 0;
  currentTimeEl.textContent = formatTime(cur);

  if (Number.isFinite(dur) && dur > 0) {
    seekSlider.max = dur;
    seekSlider.value = cur;
    totalTimeEl.textContent = formatTime(dur);
  } else {
    seekSlider.max = 100;
    seekSlider.value = 0;
    totalTimeEl.textContent = '0:00';
  }
}

function updateChapterSummary() {
  const n = chapters.length;
  chapterCountEl.textContent = `${n} ${n === 1 ? 'chapter' : 'chapters'}`;
  const total = chapters.reduce((sum, c) => sum + toSeconds(c.length), 0);
  totalDurationEl.textContent = formatTotal(total);
}

function renderChapters() {
  chapterListEl.innerHTML = chapters
    .map((c, i) => {
      const secs = toSeconds(c.length);
      return `
        <li class="chapter-item" data-index="${i}">
          <span class="chapter-title">${i + 1}. ${escapeHtml(c.name)}</span>
          <span class="chapter-duration">${secs ? formatTime(secs) : ''}</span>
        </li>`;
    })
    .join('');
}

function highlightChapter() {
  [...chapterListEl.children].forEach((li, i) => li.classList.toggle('is-active', i === currentIndex));
  chapterListEl.children[currentIndex]?.scrollIntoView({ block: 'nearest' });
}

function loadChapter(index, autoplay = true) {
  if (index < 0 || index >= chapters.length) return;
  currentIndex = index;
  const chapter = chapters[index];

  audio.src = chapter.url;
  audio.defaultPlaybackRate = SPEEDS[speedIndex];
  audio.playbackRate = SPEEDS[speedIndex];

  chapterTitleEl.textContent = `${index + 1}. ${chapter.name}`;
  highlightChapter();
  updateProgressUI();

  if (autoplay) audio.play().catch(() => {});
}

async function openBook(book) {
  // Same book already loaded: just go back to the player
  if (currentBook && currentBook.id === book.id && chapters.length) {
    showView('player');
    return;
  }

  const token = ++openToken;
  currentBook = book;
  chapters = [];
  currentIndex = 0;

  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  setPlayingState(false);

  coverEl.style.visibility = 'visible';
  coverEl.src = coverUrl(book.id);
  coverEl.alt = book.title;
  bookTitleEl.textContent = book.title;
  authorEl.textContent = `By ${book.author}`;
  chapterTitleEl.textContent = 'Loading chapters...';
  chapterListEl.innerHTML = '';
  updateChapterSummary();
  updateProgressUI();
  showView('player');

  try {
    const res = await fetch(`/api/books/${encodeURIComponent(book.id)}/chapters`);
    if (!res.ok) throw new Error('Server error ' + res.status);
    const data = await res.json();
    if (token !== openToken) return; // user opened another book meanwhile

    chapters = data;
    if (!chapters.length) {
      chapterTitleEl.textContent = 'No chapters found for this book.';
      return;
    }
    renderChapters();
    updateChapterSummary();
    loadChapter(0, false); // browsers block autoplay until the user clicks play
  } catch (err) {
    if (token !== openToken) return;
    chapterTitleEl.textContent = 'Could not load chapters: ' + err.message;
  }
}

function togglePlay() {
  if (!audio.getAttribute('src')) return;
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

// Controls
playBtn.addEventListener('click', togglePlay);

prevBtn.addEventListener('click', () => {
  // Past 5 seconds: restart this chapter. Otherwise go to the previous one.
  if (audio.currentTime > 5 || currentIndex === 0) audio.currentTime = 0;
  else loadChapter(currentIndex - 1);
});

nextBtn.addEventListener('click', () => {
  if (currentIndex < chapters.length - 1) loadChapter(currentIndex + 1);
});

skipBackBtn.addEventListener('click', () => {
  audio.currentTime = Math.max(0, audio.currentTime - BACK_SECONDS);
});

skipForwardBtn.addEventListener('click', () => {
  const limit = Number.isFinite(audio.duration) ? audio.duration : Infinity;
  audio.currentTime = Math.min(limit, audio.currentTime + FORWARD_SECONDS);
});

speedBtn.addEventListener('click', () => {
  speedIndex = (speedIndex + 1) % SPEEDS.length;
  audio.defaultPlaybackRate = SPEEDS[speedIndex];
  audio.playbackRate = SPEEDS[speedIndex];
  speedBtn.textContent = speedLabel(SPEEDS[speedIndex]);
});

seekSlider.addEventListener('input', () => {
  audio.currentTime = Number(seekSlider.value);
  updateProgressUI();
});

chapterListEl.addEventListener('click', (e) => {
  const li = e.target.closest('.chapter-item');
  if (li) loadChapter(Number(li.dataset.index));
});

// Audio events
audio.addEventListener('play', () => setPlayingState(true));
audio.addEventListener('pause', () => setPlayingState(false));
audio.addEventListener('loadedmetadata', updateProgressUI);
audio.addEventListener('durationchange', updateProgressUI);
audio.addEventListener('timeupdate', updateProgressUI);

audio.addEventListener('ended', () => {
  if (currentIndex < chapters.length - 1) loadChapter(currentIndex + 1);
  else setPlayingState(false);
});

audio.addEventListener('error', () => {
  if (audio.getAttribute('src')) {
    chapterTitleEl.textContent = 'Could not play this chapter. Try another one.';
    setPlayingState(false);
  }
});

// Spacebar toggles play on the player page
document.addEventListener('keydown', (e) => {
  if (playerView.classList.contains('hidden')) return;
  const tag = e.target.tagName;
  if (e.code === 'Space' && !['INPUT', 'BUTTON', 'TEXTAREA'].includes(tag)) {
    e.preventDefault();
    togglePlay();
  }
});

/* ---------- Navigation ---------- */

backToLibraryBtn.addEventListener('click', () => showView('library'));

nowPlayingBtn.addEventListener('click', () => {
  if (currentBook) showView('player');
  else statusEl.textContent = 'Pick a book to start listening.';
});

/* ---------- Start ---------- */

setPlayingState(false);
loadBooks();

function loadChapter(index) {
  if (!state.currentBook || !state.currentBook.chapters[index]) return;

  const chapter = state.currentBook.chapters[index];
  elements.audio.src = chapter.audioUrl;
  elements.audio.playbackRate = state.playbackSpeed;

  elements.audio.addEventListener('loadedmetadata', () => {
    elements.durationEl.textContent = formatTime(elements.audio.duration);
  }, { once: true });
}