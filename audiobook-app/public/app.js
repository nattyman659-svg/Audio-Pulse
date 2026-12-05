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