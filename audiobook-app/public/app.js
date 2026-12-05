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

