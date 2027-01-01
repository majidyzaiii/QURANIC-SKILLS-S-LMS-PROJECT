// Quranic Skills LMS — Library and annotation editor (lazy-loaded).
// Split out of app.js on 2026-12-29 so the dashboard cold open does
// not download or parse this code. Loaded by ensureLibraryLoaded()
// in app.js the first time the Library is opened.
// ==========================================
// LIBRARY (Empty For Now)
// The Library stays as an empty shell. Its contents (books and reading
// material) will be added later. All Quran reader and printed-Mushaf
// (PDF) code was removed at the owner's request on 2026-11-24.
// ==========================================

// ==========================================
// LIBRARY — folder home + The Noble Quran folder
// (Majid 2026-12-13, modelled on the Quran Kids reference he shared:
// surah cards in reverse order, ayah cards, Listen / Translation /
// Wrong / Correct, one translation language at a time — English or
// Urdu, never both. Font: Scheherazade New, his "Font C" choice.)
// Data: quran-data.json (Uthmani text, Sahih International English,
// Fateh Muhammad Jalandhry Urdu), fetched once when the folder opens.
// Audio: per-ayah recitation from the Islamic Network CDN.
// ==========================================
// The Noble Quran folder was restored on 2026-12-24 with the preview v4
// design: floral surah band and green Bismillah on the first ayah only,
// Listen / Translation / Tafsir (Ma'arif al-Qur'an) on every ayah.
const LIBRARY_NOBLE_ENABLED = true;
const LibraryState = {
  view: 'home', // 'home' | 'list' | 'surah'
  surah: null,
  tab: 'all', // 'all' | 'juz-amma' | 'short'
  query: '',
  reciter: 'ar.raadalkurdi',
  listenVoice: (() => { try { const v = Number(localStorage.getItem('qs-library-listen-voice')); return [4,5,6,7].includes(v) ? v : 4; } catch (e) { return 4; } })(),
  audioSpeed: (() => { try { const v = Number(localStorage.getItem('qs-library-audio-speed')); return [0.75,1,1.25,1.5].includes(v) ? v : 1; } catch (e) { return 1; } })(),
  audioSpeedChosen: true,
  listenVoiceChosen: (() => { try { return !!localStorage.getItem('qs-library-listen-voice'); } catch (e) { return false; } })(), // Raad Al-Kurdi is the default reciter (owner request 2026-12-24)
  repeat: 3,
  lang: 'en', // 'en' | 'ur' — one translation at a time
  langChosen: false, // front shows "Select language" until picked; English is the inside default
  font: 'A', // 'A' app font (Scheherazade New) | 'C' mushaf font (IndoPak Nastaleeq)
  fontChosen: false, // front shows "Select font" until picked; App font is the inside default
  tajweed: false,
  juz: null,
  mushafPage: 1,
  mushafZoom: 1,
  mushafBlurred: false,
  qaidaPage: 1,
  qaidaZoom: 1,
  qaidaBlurred: false,
  qaida2Page: 1,
  qaida2Zoom: 1,
  qaida2Blurred: false,
  ahsanulPage: 1,
  ahsanulZoom: 1,
  ahsanulBlurred: false,
  prophetStory: 0,
  prophetShowLesson: {},
  prophetShowPoints: {},
  prophetOpenQ: {},
  prophetLang: (() => { try { return localStorage.getItem('qs-library-prophet-lang') === 'ur' ? 'ur' : 'en'; } catch (e) { return 'en'; } })(),
  prophetLangChosen: (() => { try { return !!localStorage.getItem('qs-library-prophet-lang'); } catch (e) { return false; } })(),
  prophetQuery: '',
  taleemGroup: 'aqaid',
  taleemTopic: 1,
  taleemShowPoints: {},
  taleemLang: (() => { try { return localStorage.getItem('qs-library-taleem-lang') === 'ur' ? 'ur' : 'en'; } catch (e) { return 'en'; } })(),
  taleemLangChosen: (() => { try { return !!localStorage.getItem('qs-library-taleem-lang'); } catch (e) { return false; } })(),
  taleemQuery: '',
  seeratGrade: 'grade1',
  seeratTopic: 1,
  seeratShowLesson: {},
  seeratShowPoints: {},
  seeratOpenQ: {},
  seeratLang: (() => { try { return localStorage.getItem('qs-library-seerat-lang') === 'ur' ? 'ur' : 'en'; } catch (e) { return 'en'; } })(),
  seeratLangChosen: (() => { try { return !!localStorage.getItem('qs-library-seerat-lang'); } catch (e) { return false; } })(),
  seeratQuery: '',
  panelZoom: {}, // per library view, side panel zoom (Duas, Kalimas, ...)
  panelBlurred: {}, // per library view, side panel eye hide/show
  mushafData: null,
  mushafSize: 42,
  shareMode: false,
  playerSettingsOpen: false,
  rangeOpen: false,
  nobleMode: (() => { try { return localStorage.getItem('qs-library-noble-mode') === 'full' ? 'full' : 'ayahs'; } catch (e) { return 'ayahs'; } })(), // 'ayahs' cards | 'full' flowing surah
  nobleTranslation: (() => { try { const v = localStorage.getItem('qs-library-noble-translation'); return ['en', 'ur', 'off'].includes(v) ? v : 'en'; } catch (e) { return 'en'; } })(),
  presentMode: false,
  kalimaShowTr: {},
  kalimaShowPurpose: {},
  hadithShowTr: {},
  hadithShowExplain: {},
  duaShowTr: {},
  duaShowWhen: {},
  duaShowPic: {},
  kalimaQuery: '',
  hadithQuery: '',
  duaQuery: '',
  wuduTab: 'men', // 'men' | 'women'
  wuduQuery: '',
  wuduShowHow: {},
  wuduShowPic: {},
  salahTab: 'men', // 'men' | 'women'
  salahQuery: '',
  salahShowHow: {},
  salahShowPic: {},
  salahShowTr: {},
  rangeFrom: null,
  rangeTo: null,
  wordMarks: {},
  playing: false,
  paused: false,
  playingKey: null, // 'surah:ayah' currently being recited, highlighted in sync
  openTranslation: {},
  openTafsir: {},
  tafsirCache: {},
  tafsirLoading: {},
  tafsirError: {},
  data: null,
  loading: false,
  loadError: false
};
let libraryAudio = null;
let libraryPlayQueue = null;
// Group 5 (25a/25c): a Kurdi recitation still fetching its server /
// timings is a real pending playback. Pause, Stop, reciter and range
// changes cancel its token, and leaving the Library pauses it into a
// resume state instead of letting it start (or keep playing) unseen.
let libraryAudioPending = null;
let libraryAudioRestoreView = null;

const LIBRARY_ICONS = {
  book: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#0E4D45" stroke-width="1.6"><path d="M12 5c-2-1.5-4.5-2-8-2v16c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V3c-3.5 0-6 .5-8 2z"/><path d="M12 5v16"/></svg>',
  listen: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 4.5v15l13-7.5z" stroke-linejoin="round"/></svg>',
  globe: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg>'
};


const LIBRARY_JUZ = [{"1": "1-7", "2": "1-141"}, {"2": "142-252"}, {"2": "253-286", "3": "1-92"}, {"3": "93-200", "4": "1-23"}, {"4": "24-147"}, {"4": "148-176", "5": "1-81"}, {"5": "82-120", "6": "1-110"}, {"6": "111-165", "7": "1-87"}, {"7": "88-206", "8": "1-40"}, {"8": "41-75", "9": "1-92"}, {"9": "93-129", "10": "1-109", "11": "1-5"}, {"11": "6-123", "12": "1-52"}, {"12": "53-111", "13": "1-43", "14": "1-52"}, {"15": "1-99", "16": "1-128"}, {"17": "1-111", "18": "1-74"}, {"18": "75-110", "19": "1-98", "20": "1-135"}, {"21": "1-112", "22": "1-78"}, {"23": "1-118", "24": "1-64", "25": "1-20"}, {"25": "21-77", "26": "1-227", "27": "1-55"}, {"27": "56-93", "28": "1-88", "29": "1-45"}, {"29": "46-69", "30": "1-60", "31": "1-34", "32": "1-30", "33": "1-30"}, {"33": "31-73", "34": "1-54", "35": "1-45", "36": "1-27"}, {"36": "28-83", "37": "1-182", "38": "1-88", "39": "1-31"}, {"39": "32-75", "40": "1-85", "41": "1-46"}, {"41": "47-54", "42": "1-53", "43": "1-89", "44": "1-59", "45": "1-37"}, {"46": "1-35", "47": "1-38", "48": "1-29", "49": "1-18", "50": "1-45", "51": "1-30"}, {"51": "31-60", "52": "1-49", "53": "1-62", "54": "1-55", "55": "1-78", "56": "1-96", "57": "1-29"}, {"58": "1-22", "59": "1-24", "60": "1-13", "61": "1-14", "62": "1-11", "63": "1-11", "64": "1-18", "65": "1-12", "66": "1-12"}, {"67": "1-30", "68": "1-52", "69": "1-52", "70": "1-44", "71": "1-28", "72": "1-28", "73": "1-20", "74": "1-56", "75": "1-40", "76": "1-31", "77": "1-50"}, {"78": "1-40", "79": "1-46", "80": "1-42", "81": "1-29", "82": "1-19", "83": "1-36", "84": "1-25", "85": "1-22", "86": "1-17", "87": "1-19", "88": "1-26", "89": "1-30", "90": "1-20", "91": "1-15", "92": "1-21", "93": "1-11", "94": "1-8", "95": "1-8", "96": "1-19", "97": "1-5", "98": "1-8", "99": "1-8", "100": "1-11", "101": "1-11", "102": "1-8", "103": "1-3", "104": "1-9", "105": "1-5", "106": "1-4", "107": "1-7", "108": "1-3", "109": "1-6", "110": "1-3", "111": "1-5", "112": "1-4", "113": "1-5", "114": "1-6"}];

// Tajweed rule colours for the quran-tajweed markup ([x[letters] spans).
const LIBRARY_TAJWEED_COLORS = {
  h: '#AAAAAA', s: '#AAAAAA', l: '#AAAAAA', // hamzat wasl / silent / lam shamsiyya
  g: '#169200', // ghunnah
  n: '#5374E0', p: '#4050FF', m: '#000EBC', o: '#2144C1', // madd
  q: '#DD0008', // qalqalah
  c: '#9400A8', f: '#9400A8', // ikhfa
  w: '#26BFFD', i: '#26BFFD', a: '#26BFFD', u: '#26BFFD', // idgham / iqlab
  d: '#A1A1A1', b: '#A1A1A1'
};
function libraryTajweedHtml(markup) {
  return libraryEscape(markup).replace(/\[([a-z])(?::\d+)?\[([^\]]*)\]/g, (m, rule, letters) =>
    '<span style="color:' + (LIBRARY_TAJWEED_COLORS[rule] || '#1C2B27') + '">' + letters + '</span>')
    // A rule span can cross a word boundary, so a single-word fragment may
    // hold only half of it; never leave the raw markers on screen.
    .replace(/\[[a-z](?::\d+)?\[/g, '').replace(/\]/g, '');
}
function libraryAyahHtml(a) {
  if (LibraryState.font === 'C') {
    if (!LibraryState.tajweed) return libraryEscape(a[4] || a[0]);
    // Colour each IndoPak word by the tajweed rule of the same word.
    const tjTokens = (a[5] || '').split(' ');
    return (a[4] || a[0]).split(' ').map((word, i) => {
      const m = (tjTokens[i] || '').match(/\[([a-z])(?::\d+)?\[/);
      const color = m ? LIBRARY_TAJWEED_COLORS[m[1]] : null;
      return color ? '<span style="color:' + color + '">' + libraryEscape(word) + '</span>' : libraryEscape(word);
    }).join(' ');
  }
  if (LibraryState.tajweed && a[5]) return libraryTajweedHtml(a[5]);
  return libraryEscape(a[0]);
}
function libraryFontFamily() {
  if (LibraryState.font === 'C') return "'IndoPak Nastaleeq',serif";
  if (LibraryState.font === 'D') return "'Digital Khatt V2',serif";
  return "'Scheherazade New',serif";
}
function librarySetFont(v) {
  LibraryState.font = ['A', 'C', 'D'].includes(v) ? v : 'A';
  LibraryState.fontChosen = true;
  renderApp();
}
window.librarySetFont = librarySetFont;
function librarySetTajweed(v) {
  LibraryState.tajweed = v === 'on';
  renderApp();
}
window.librarySetTajweed = librarySetTajweed;
function libraryOpenJuz(n) {
  if (!LIBRARY_NOBLE_ENABLED) { LibraryState.view = 'home'; renderApp(); window.scrollTo({ top: 0 }); return; }
  LibraryState.juz = n;
  LibraryState.view = 'juz';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenJuz = libraryOpenJuz;
function libraryTogglePause() {
  if (libraryAudioPending && !LibraryState.paused) {
    const pending = libraryAudioPending;
    libraryAudioPending = null;
    libraryAudioGen++;
    LibraryState.playing = true;
    LibraryState.paused = true;
    LibraryState._resumeIdx = pending.idx;
    LibraryState.playingKey = pending.surah + ':' + (pending.idx + 1);
    renderApp();
    return;
  }
  if (!libraryAudio) {
    if (LibraryState.playing && LibraryState.paused) {
      const idx = LibraryState._resumeIdx != null ? LibraryState._resumeIdx
        : (LibraryState.playingKey ? Number(LibraryState.playingKey.split(':')[1]) - 1 : 0);
      LibraryState.paused = false;
      LibraryState._resumeIdx = idx;
      libraryPlayFrom(Math.max(0, idx || 0));
    }
    return;
  }
  if (LibraryState.paused) {
    LibraryState.paused = false;
    const audio = libraryAudio;
    const played = audio.play();
    if (played && played.catch) played.catch(err => {
      if (err && err.name === 'AbortError') return;
      if (libraryAudio === audio && !LibraryState.paused) libraryAudioError();
    });
  } else {
    LibraryState.paused = true;
    libraryAudio.pause();
  }
  renderApp();
}
window.libraryTogglePause = libraryTogglePause;


let __mushafDataLoading = false;
function loadMushafData() {
  if (LibraryState.mushafData || __mushafDataLoading) return;
  __mushafDataLoading = true;
  const fetchPart = n => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    return fetch('mushaf-data-' + n + '.json?v=694375db43', ctrl ? { signal: ctrl.signal } : undefined) // group 4: content-hash version, bump with data
      .then(r => { if (!r.ok) throw new Error('load failed'); return r.json(); })
      .finally(() => { if (timer) clearTimeout(timer); });
  };
  Promise.all([1, 2, 3, 4, 5, 6].map(fetchPart))
    .then(parts => { LibraryState.mushafData = parts.flatMap(p => p.pages); __mushafDataLoading = false; renderApp(); })
    .catch(() => {
      __mushafDataLoading = false;
      LibraryState.loadError = true;
      if (typeof showToastNotification === 'function') showToastNotification('Page audio data could not load. Tap Play to try again.', 'error');
      renderApp();
    });
}
window.loadMushafData = loadMushafData;
function libraryResumeMushafPage() {
  try {
    const saved = Number(localStorage.getItem('qs-library-mushaf-page'));
    if (saved >= 1 && saved <= 549) return Math.floor(saved);
  } catch (e) {}
  return LibraryState.mushafPage || 1;
}
function libraryResumeSurah() {
  try {
    const saved = Number(localStorage.getItem('qs-library-noble-surah'));
    if (saved >= 1 && saved <= 114) return Math.floor(saved);
  } catch (e) {}
  return null;
}
function libraryOpenMushaf() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  LibraryState.mushafPage = libraryResumeMushafPage();
  try { localStorage.setItem('qs-library-mushaf-page', String(LibraryState.mushafPage)); } catch (e) {}
  LibraryState.view = 'mushaf';
  renderApp();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
  window.scrollTo({ top: 0 });
}
window.libraryOpenMushaf = libraryOpenMushaf;
// Qaida Noorania (Majid 2026-12-18): same scroll reader as the Mushaf -
// side bar, eye hide/show, editor and pen - with its own pages (34),
// resume page, zoom, blur state and editor marks. Page 4 of the PDF was
// an oversized logo page; it is replaced by our own cover page in the
// Mushaf cover style. The other poster/certificate pages stay as they are.
function libraryReaderIsQaida() { return LibraryState.view === 'qaida' || LibraryState.view === 'qaida2'; }
function libraryReaderIsAhsanul() { return LibraryState.view === 'ahsanul'; }
function libraryReaderIsQaida2() { return LibraryState.view === 'qaida2'; }
function libraryReaderTotal() { return libraryReaderIsAhsanul() ? 34 : libraryReaderIsQaida2() ? 33 : libraryReaderIsQaida() ? 31 : 549; }
function libraryReaderPage() { return libraryReaderIsAhsanul() ? LibraryState.ahsanulPage : libraryReaderIsQaida2() ? LibraryState.qaida2Page : libraryReaderIsQaida() ? LibraryState.qaidaPage : LibraryState.mushafPage; }
function libraryReaderSetPageState(n) { if (libraryReaderIsAhsanul()) LibraryState.ahsanulPage = n; else if (libraryReaderIsQaida2()) LibraryState.qaida2Page = n; else if (libraryReaderIsQaida()) LibraryState.qaidaPage = n; else LibraryState.mushafPage = n; }
function libraryReaderStorageKey() { return libraryReaderIsAhsanul() ? 'qs-library-ahsanul-page' : libraryReaderIsQaida2() ? 'qs-library-qaida2-page' : libraryReaderIsQaida() ? 'qs-library-qaida-page' : 'qs-library-mushaf-page'; }
function libraryReaderZoom() { return libraryReaderIsAhsanul() ? LibraryState.ahsanulZoom : libraryReaderIsQaida2() ? LibraryState.qaida2Zoom : libraryReaderIsQaida() ? LibraryState.qaidaZoom : LibraryState.mushafZoom; }
function libraryReaderSetZoom(z) { if (libraryReaderIsAhsanul()) LibraryState.ahsanulZoom = z; else if (libraryReaderIsQaida2()) LibraryState.qaida2Zoom = z; else if (libraryReaderIsQaida()) LibraryState.qaidaZoom = z; else LibraryState.mushafZoom = z; }
function libraryReaderBlurred() { return libraryReaderIsAhsanul() ? LibraryState.ahsanulBlurred : libraryReaderIsQaida2() ? LibraryState.qaida2Blurred : libraryReaderIsQaida() ? LibraryState.qaidaBlurred : LibraryState.mushafBlurred; }
function libraryReaderToggleBlur() { if (libraryReaderIsAhsanul()) LibraryState.ahsanulBlurred = !LibraryState.ahsanulBlurred; else if (libraryReaderIsQaida2()) LibraryState.qaida2Blurred = !LibraryState.qaida2Blurred; else if (libraryReaderIsQaida()) LibraryState.qaidaBlurred = !LibraryState.qaidaBlurred; else LibraryState.mushafBlurred = !LibraryState.mushafBlurred; }
// Qaida Noorania holds two separate folders (Majid 2026-12-25,
// preview v2 approved): Part 1 the existing Qaida, Part 2 the Noorani
// Qaida with English Instructions. Opening Qaida Noorania shows the
// two folders; each folder opens its own reader with its own resume
// page, zoom, blur and editor marks.
function libraryOpenQaida() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  LibraryState.view = 'qaida-folders';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenQaida = libraryOpenQaida;
function libraryShowQaidaFolders() {
  libraryStopAudio();
  LibraryState.view = 'qaida-folders';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowQaidaFolders = libraryShowQaidaFolders;
function libraryOpenQaidaPart(part) {
  const is2 = part === 2;
  const key = is2 ? 'qs-library-qaida2-page' : 'qs-library-qaida-page';
  const total = is2 ? 33 : 31;
  try {
    const saved = Number(localStorage.getItem(key));
    if (saved >= 1 && saved <= total) { if (is2) LibraryState.qaida2Page = Math.floor(saved); else LibraryState.qaidaPage = Math.floor(saved); }
  } catch (e) {}
  try { localStorage.setItem(key, String(is2 ? LibraryState.qaida2Page : LibraryState.qaidaPage)); } catch (e) {}
  LibraryState.view = is2 ? 'qaida2' : 'qaida';
  renderApp();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
  window.scrollTo({ top: 0 });
}
window.libraryOpenQaidaPart = libraryOpenQaidaPart;
// Ahsanul Qawaid (Qamar Apps edition, Majid 2026-12-25): same scroll
// reader as the Qaida, 34 pages, own resume/zoom/blur/editor marks.
// Pages are Qamar Apps' CC BY-SA 4.0 eBook pages, resized; the credit
// line under the reader header keeps the attribution visible.
function libraryOpenAhsanul() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  try {
    const saved = Number(localStorage.getItem('qs-library-ahsanul-page'));
    if (saved >= 1 && saved <= 34) LibraryState.ahsanulPage = Math.floor(saved);
  } catch (e) {}
  try { localStorage.setItem('qs-library-ahsanul-page', String(LibraryState.ahsanulPage)); } catch (e) {}
  LibraryState.view = 'ahsanul';
  renderApp();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
  window.scrollTo({ top: 0 });
}
window.libraryOpenAhsanul = libraryOpenAhsanul;

// Stories of the Prophets (Majid 2026-12-25, preview v1 approved): ten
// stories in our own words from the Quran and Qasas ul Anbiya, English
// and Urdu, with a scene picture (never a prophet's face), a lesson,
// Quran references and questions. Pictures are the preview's inline
// SVG scenes, so no image files are needed.
let __prophetSceneId = 0;
function libraryProphetSky(a, b) {
  const id = 'qs-prop-gr' + (++__prophetSceneId);
  return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs><rect width="300" height="160" fill="url(#' + id + ')"/>';
}
function libraryProphetScene(key) {
  const sky = libraryProphetSky;
  const scenes = {
adam:`<svg viewBox="0 0 300 160">${sky('#bfe3d8','#f3ecd7')}<circle cx="248" cy="34" r="20" fill="#e8cf8f"/><path d="M0 132 Q75 112 150 130 T300 126 V160 H0Z" fill="#7fb069"/><rect x="142" y="78" width="14" height="52" rx="5" fill="#7a5230"/><circle cx="149" cy="58" r="34" fill="#2e7d5b"/><circle cx="122" cy="72" r="22" fill="#359268"/><circle cx="176" cy="72" r="22" fill="#359268"/><circle cx="136" cy="52" r="5" fill="#c0392b"/><circle cx="162" cy="66" r="5" fill="#c0392b"/><circle cx="150" cy="40" r="5" fill="#c0392b"/></svg>`,
nuh:`<svg viewBox="0 0 300 160">${sky('#a8d8ea','#e8f4f8')}<path d="M60 96 L240 96 L218 126 L84 126Z" fill="#7a5230"/><rect x="96" y="66" width="108" height="30" rx="4" fill="#96683c"/><path d="M92 66 L150 44 L208 66Z" fill="#5d3f22"/><path d="M0 132 Q37 118 75 132 T150 132 T225 132 T300 132 V160 H0Z" fill="#1b6ca8"/><path d="M0 146 Q37 134 75 146 T150 146 T225 146 T300 146 V160 H0Z" fill="#155a8a"/><circle cx="52" cy="36" r="17" fill="#e8cf8f"/></svg>`,
ibrahim:`<svg viewBox="0 0 300 160">${sky('#f7e3b0','#fdf6e0')}<path d="M0 140 H300 V160 H0Z" fill="#e0c48f"/><g><path d="M105 140 L105 62 L195 40 L195 140Z" fill="#2b2b2b"/><path d="M105 62 L195 40 L228 58 L140 80Z" fill="#3d3d3d"/><path d="M195 40 L228 58 L228 140 L195 140Z" fill="#1f1f1f"/><path d="M105 84 L195 62 L228 80 L140 102Z" fill="#c9a227" opacity=".9"/></g><circle cx="52" cy="34" r="18" fill="#e8a13a"/></svg>`,
ismail:`<svg viewBox="0 0 300 160">${sky('#cdeac0','#f7f3df')}<path d="M0 160 L110 52 L190 118 L238 72 L300 160Z" fill="#9a8a6d"/><path d="M110 52 L142 84 L110 96 L84 76Z" fill="#fff"/><circle cx="52" cy="34" r="18" fill="#e8cf8f"/><g fill="#f5f0e6"><ellipse cx="212" cy="128" rx="26" ry="17"/><circle cx="238" cy="118" r="11"/></g><path d="M232 108 q12-10 16 2 q-8 8-16-2" fill="none" stroke="#8a6d2f" stroke-width="4"/><rect x="196" y="140" width="6" height="16" fill="#6b5b45"/><rect x="222" y="140" width="6" height="16" fill="#6b5b45"/></svg>`,
yusuf:`<svg viewBox="0 0 300 160">${sky('#1d3557','#3a5a80')}<circle cx="240" cy="38" r="21" fill="#f4e9c8"/><g fill="#f4e9c8"><path d="M60 30 l4 10 10 1-8 7 2 10-8-6-8 6 2-10-8-7 10-1Z"/><path d="M120 58 l3 8 8 1-6 5 2 8-7-5-6 5 2-8-6-5 8-1Z"/><path d="M176 24 l3 8 8 1-6 5 2 8-7-5-6 5 2-8-6-5 8-1Z"/></g><path d="M0 160 L70 104 L150 138 L225 100 L300 160Z" fill="#14263f"/><ellipse cx="150" cy="140" rx="34" ry="9" fill="#0a1626"/><path d="M116 140 a34 9 0 0 1 68 0" fill="none" stroke="#8a6d2f" stroke-width="5"/></svg>`,
musa:`<svg viewBox="0 0 300 160">${sky('#a8d8ea','#e8f4f8')}<path d="M0 160 V58 Q52 44 92 78 L112 160Z" fill="#1b6ca8"/><path d="M300 160 V58 Q248 44 208 78 L188 160Z" fill="#155a8a"/><path d="M112 160 L138 96 H162 L188 160Z" fill="#e8d9ae"/><path d="M0 58 Q52 44 92 78" fill="none" stroke="#fff" stroke-width="6"/><path d="M300 58 Q248 44 208 78" fill="none" stroke="#fff" stroke-width="6"/><circle cx="150" cy="34" r="18" fill="#e8cf8f"/></svg>`,
dawud:`<svg viewBox="0 0 300 160">${sky('#f2d8a7','#fdf3dd')}<path d="M0 160 L96 66 L168 122 L226 78 L300 160Z" fill="#a08b62"/><path d="M96 66 L122 92 L96 102 L74 88Z" fill="#fff"/><g stroke="#5d3f22" stroke-width="5" fill="none"><path d="M196 44 q26 30 8 58"/><path d="M196 44 q-16 34 8 58"/></g><circle cx="205" cy="108" r="10" fill="#6b5b45"/><circle cx="52" cy="34" r="18" fill="#e8a13a"/></svg>`,
sulayman:`<svg viewBox="0 0 300 160">${sky('#bfe3d8','#f3ecd7')}<path d="M0 140 H300 V160 H0Z" fill="#7fb069"/><g><path d="M92 140 V84 h14 V66 h16 v18 h16 V60 h24 v24 h16 V66 h16 v18 h14 v56Z" fill="#e8dcc0" stroke="#c9b98a" stroke-width="2"/><rect x="140" y="104" width="20" height="36" rx="9" fill="#0E4D45"/></g><g fill="#2e7d5b"><path d="M52 52 q14-14 26-4 q-14 12-26 4Z"/><path d="M226 40 q14-14 26-4 q-14 12-26 4Z"/></g><circle cx="258" cy="96" r="7" fill="#c9a227"/><path d="M258 89 l5-12 5 12-5 4Z" fill="#c9a227"/></svg>`,
yunus:`<svg viewBox="0 0 300 160">${sky('#7fc4d8','#dff2f5')}<circle cx="52" cy="32" r="17" fill="#f4e9c8"/><path d="M196 62 L252 62 L240 80 L208 80Z" fill="#7a5230"/><rect x="222" y="34" width="5" height="28" fill="#5d3f22"/><path d="M227 34 L248 56 L227 56Z" fill="#fff"/><path d="M0 104 Q37 90 75 104 T150 104 T225 104 T300 104 V160 H0Z" fill="#1b6ca8"/><path d="M36 138 q52-40 116-26 q44 10 62 30 q-30 16-84 14 q-62-2-94-18Z" fill="#0d4a73"/><path d="M204 128 l34-20 q4 24-8 38Z" fill="#0d4a73"/><circle cx="76" cy="128" r="5" fill="#fff"/></svg>`,
isa:`<svg viewBox="0 0 300 160">${sky('#f7e3b0','#fdf6e0')}<path d="M0 142 H300 V160 H0Z" fill="#cbb37e"/><rect x="146" y="66" width="12" height="76" rx="5" fill="#7a5230"/><g stroke="#2e7d5b" stroke-width="7" fill="none" stroke-linecap="round"><path d="M152 68 Q110 34 66 44"/><path d="M152 68 Q128 26 88 22"/><path d="M152 68 Q152 22 150 12"/><path d="M152 68 Q178 26 216 22"/><path d="M152 68 Q196 34 240 44"/></g><g fill="#c9a227"><circle cx="132" cy="82" r="6"/><circle cx="146" cy="90" r="6"/><circle cx="162" cy="82" r="6"/><circle cx="152" cy="98" r="6"/></g><circle cx="52" cy="34" r="17" fill="#e8a13a"/></svg>`};
  return scenes[key] || '';
}
const LIBRARY_PROPHETS = [{"key":"adam","name":"Adam","ar":"آدم","theme":"The First Human","en":["Prophet Adam (Alaihis Salaam) was the first human being, and Allah created him with great honour. Before creating him, Allah told the angels that He would place a khalifah, a caretaker and representative, on the earth. The angels asked whether this new creation would spread harm and shed blood, while they praised Allah and declared His purity. Allah answered that He knew what they did not know. His wisdom was greater than their understanding, and Prophet Adam (Alaihis Salaam) had a special place in Allah's plan.","Allah taught Prophet Adam (Alaihis Salaam) the names of many things. Then Allah asked the angels to tell Him those names, but they could not. They said that they had no knowledge except what Allah had taught them, and that Allah is the All-Knowing, the Most Wise. When Prophet Adam (Alaihis Salaam) told them the names, the angels saw the knowledge Allah had given him. This showed that human beings can learn, understand, and use knowledge to do good on the earth.","Then Allah commanded the angels to prostrate before Prophet Adam (Alaihis Salaam) to honour him. All the angels obeyed Allah at once, but Iblis refused. Allah asked Iblis why he had not prostrated when he was commanded. Iblis answered proudly that he was better than Prophet Adam (Alaihis Salaam), because he was created from fire and Prophet Adam (Alaihis Salaam) was created from clay. Because of his pride and disobedience, Iblis was driven away from Allah's mercy, and he became an enemy to human beings.","Allah placed Prophet Adam (Alaihis Salaam) and his wife Hawwa in Paradise, a beautiful place full of peace and blessings. They could eat freely from its fruits and enjoy its gifts, but Allah told them not to go near one tree. Iblis wanted to lead them away from obedience, so he whispered to them with false promises. He told them that if they ate from the tree, they would live forever and become like angels. He even swore that he was giving them sincere advice, but he was lying to them.","Sadly, Prophet Adam (Alaihis Salaam) and Hawwa forgot the command of Allah and ate from the tree. At once, their shame became clear to them, and they began to cover themselves with leaves from Paradise. Allah called to them and reminded them that He had forbidden that tree and warned them that Iblis was a clear enemy. They realised their mistake and felt deep sorrow in their hearts. They did not blame each other, and they did not make excuses before Allah.","Instead, they turned to Allah with sincere repentance and asked Him to forgive them. They said, \"Our Lord, we have wronged ourselves. If You do not forgive us and show us mercy, we will surely be among the losers.\" Allah is Most Merciful, so He accepted their repentance and forgave them. Allah taught Prophet Adam (Alaihis Salaam) words of repentance, showing all his children that the door of forgiveness is open for those who return to Allah with true regret.","After this, Allah sent Prophet Adam (Alaihis Salaam) and Hawwa to the earth, where their children would live, work, and worship Allah. Life on earth would have tests, hunger, tiredness, and the whispers of Iblis, but Allah promised guidance for those who followed Him. Whoever follows Allah's guidance will have no fear and will not grieve. Prophet Adam (Alaihis Salaam) taught his children to worship Allah alone, to be thankful, to beware of Iblis, and to turn back to Allah whenever they made a mistake."],"ur":["حضرت آدم علیہ السلام پہلے انسان تھے اور اللہ تعالیٰ نے انہیں بڑی عزت کے ساتھ پیدا فرمایا۔ انہیں پیدا کرنے سے پہلے اللہ تعالیٰ نے فرشتوں کو بتایا کہ وہ زمین میں ایک خلیفہ بنائے گا۔ فرشتوں نے پوچھا کہ کیا یہ نئی مخلوق زمین میں فساد پھیلائے گی اور خون بہائے گی، جبکہ وہ اللہ تعالیٰ کی حمد اور پاکی بیان کرتے ہیں۔ اللہ تعالیٰ نے فرمایا کہ وہ جانتا ہے جو فرشتے نہیں جانتے۔ اس کی حکمت ان کی سمجھ سے بڑھ کر تھی اور حضرت آدم علیہ السلام کو اللہ تعالیٰ کے منصوبے میں خاص مقام حاصل تھا۔","اللہ تعالیٰ نے حضرت آدم علیہ السلام کو بہت سی چیزوں کے نام سکھائے۔ پھر اللہ تعالیٰ نے فرشتوں سے ان ناموں کے بارے میں پوچھا، لیکن وہ نہ بتا سکے۔ انہوں نے کہا کہ انہیں صرف اتنا علم ہے جتنا اللہ تعالیٰ نے انہیں سکھایا ہے اور اللہ تعالیٰ ہی سب کچھ جاننے والا، بڑی حکمت والا ہے۔ جب حضرت آدم علیہ السلام نے انہیں نام بتا دیے تو فرشتوں نے دیکھا کہ اللہ تعالیٰ نے انہیں کتنا علم عطا فرمایا ہے۔ اس سے معلوم ہوا کہ انسان سیکھ سکتا ہے، سمجھ سکتا ہے اور علم کو زمین میں بھلائی کے لیے استعمال کر سکتا ہے۔","پھر اللہ تعالیٰ نے فرشتوں کو حکم دیا کہ حضرت آدم علیہ السلام کی عزت کے لیے ان کے سامنے سجدہ کریں۔ تمام فرشتوں نے فوراً اللہ تعالیٰ کی فرمانبرداری کی، لیکن ابلیس نے انکار کر دیا۔ اللہ تعالیٰ نے ابلیس سے پوچھا کہ جب اسے حکم دیا گیا تھا تو اس نے سجدہ کیوں نہ کیا۔ ابلیس نے تکبر سے جواب دیا کہ وہ حضرت آدم علیہ السلام سے بہتر ہے، کیونکہ وہ آگ سے پیدا کیا گیا ہے اور حضرت آدم علیہ السلام مٹی سے پیدا کیے گئے ہیں۔ اپنے تکبر اور نافرمانی کی وجہ سے ابلیس اللہ تعالیٰ کی رحمت سے دور کر دیا گیا اور وہ انسانوں کا دشمن بن گیا۔","اللہ تعالیٰ نے حضرت آدم علیہ السلام اور ان کی زوجہ حوا کو جنت میں رکھا، جو سکون اور نعمتوں سے بھری ہوئی خوبصورت جگہ تھی۔ وہ جنت کے پھل آزادی سے کھا سکتے تھے اور اس کی نعمتوں سے لطف اٹھا سکتے تھے، لیکن اللہ تعالیٰ نے انہیں ایک درخت کے قریب جانے سے منع فرمایا تھا۔ ابلیس انہیں فرمانبرداری سے دور کرنا چاہتا تھا، اس لیے اس نے جھوٹے وعدوں کے ساتھ ان کے دلوں میں وسوسہ ڈالا۔ اس نے کہا کہ اگر وہ اس درخت سے کھائیں گے تو ہمیشہ زندہ رہیں گے اور فرشتوں جیسے ہو جائیں گے۔ اس نے یہاں تک قسم کھائی کہ وہ انہیں سچی نصیحت کر رہا ہے، لیکن وہ ان سے جھوٹ بول رہا تھا۔","افسوس کہ حضرت آدم علیہ السلام اور حوا اللہ تعالیٰ کا حکم بھول گئے اور اس درخت سے کھا لیا۔ فوراً ان کی شرم ان پر ظاہر ہو گئی اور وہ جنت کے پتوں سے اپنے آپ کو ڈھانپنے لگے۔ اللہ تعالیٰ نے انہیں پکارا اور یاد دلایا کہ اس نے انہیں اس درخت سے منع کیا تھا اور خبردار کیا تھا کہ ابلیس ان کا کھلا دشمن ہے۔ انہیں اپنی غلطی کا احساس ہوا اور ان کے دلوں میں گہرا دکھ پیدا ہوا۔ انہوں نے نہ ایک دوسرے کو الزام دیا اور نہ اللہ تعالیٰ کے سامنے بہانے بنائے۔","اس کے بجائے وہ سچی توبہ کے ساتھ اللہ تعالیٰ کی طرف متوجہ ہوئے اور اس سے معافی مانگی۔ انہوں نے کہا کہ اے ہمارے رب، ہم نے اپنی جانوں پر ظلم کیا ہے، اگر تو نے ہمیں معاف نہ فرمایا اور ہم پر رحم نہ کیا تو ہم ضرور نقصان اٹھانے والوں میں سے ہو جائیں گے۔ اللہ تعالیٰ بہت مہربان ہے، اس لیے اس نے ان کی توبہ قبول فرمائی اور انہیں معاف کر دیا۔ اللہ تعالیٰ نے حضرت آدم علیہ السلام کو توبہ کے کلمات سکھائے اور ان کی تمام اولاد کو بتا دیا کہ جو لوگ سچے دکھ کے ساتھ اللہ تعالیٰ کی طرف لوٹتے ہیں، ان کے لیے معافی کا دروازہ کھلا ہے۔","اس کے بعد اللہ تعالیٰ نے حضرت آدم علیہ السلام اور حوا کو زمین پر بھیجا، جہاں ان کی اولاد رہے گی، محنت کرے گی اور اللہ تعالیٰ کی عبادت کرے گی۔ زمین کی زندگی میں آزمائشیں، بھوک، تھکاوٹ اور ابلیس کے وسوسے ہوں گے، لیکن اللہ تعالیٰ نے اپنی فرمانبرداری کرنے والوں کے لیے ہدایت کا وعدہ فرمایا۔ جو اللہ تعالیٰ کی ہدایت پر چلے گا، اسے نہ کوئی خوف ہوگا اور نہ وہ غمگین ہوگا۔ حضرت آدم علیہ السلام نے اپنی اولاد کو سکھایا کہ صرف اللہ تعالیٰ کی عبادت کریں، شکر گزار بنیں، ابلیس سے بچ کر رہیں اور جب بھی غلطی ہو جائے تو اللہ تعالیٰ کی طرف لوٹ آئیں۔"],"lessonEn":"When we make a mistake, we should not hide it or blame others, but turn to Allah with sincere repentance. Allah is Most Merciful and forgives those who truly ask Him for forgiveness.","lessonUr":"جب ہم سے غلطی ہو جائے تو ہمیں اسے چھپانا یا دوسروں کو الزام دینا نہیں چاہیے، بلکہ سچی توبہ کے ساتھ اللہ تعالیٰ کی طرف لوٹنا چاہیے۔ اللہ تعالیٰ بہت مہربان ہے اور جو لوگ سچے دل سے اس سے معافی مانگتے ہیں، وہ انہیں معاف فرما دیتا ہے۔","refs":["Surah Al-Baqarah (2:30-37) — creation of Adam, angels prostrated, Iblis refused, and repentance accepted","Surah Al-A'raf (7:19-25) — Paradise, the forbidden tree, repentance, and being sent to earth","Surah Ta-Ha (20:115-123) — Adam's mistake, Allah's forgiveness, and promise of guidance"],"qEn":["Who was the first human being?","Why did Iblis refuse to prostrate before Prophet Adam (Alaihis Salaam)?","What did Prophet Adam (Alaihis Salaam) and Hawwa do after their mistake?","What did Allah tell the angels before He created Prophet Adam (Alaihis Salaam)?","What did Allah teach Prophet Adam (Alaihis Salaam) that the angels could not tell?","Who was the wife of Prophet Adam (Alaihis Salaam), and where did Allah place them first?","What one thing did Allah tell Prophet Adam (Alaihis Salaam) and Hawwa not to go near in Paradise?","How did Iblis try to trick Prophet Adam (Alaihis Salaam) and Hawwa?","What happened as soon as Prophet Adam (Alaihis Salaam) and Hawwa ate from the tree?","What did Prophet Adam (Alaihis Salaam) teach his children after coming to the earth?"],"qUr":["پہلے انسان کون تھے؟","ابلیس نے حضرت آدم علیہ السلام کے سامنے سجدہ کرنے سے کیوں انکار کیا؟","اپنی غلطی کے بعد حضرت آدم علیہ السلام اور حوا نے کیا کیا؟","حضرت آدم علیہ السلام کو پیدا کرنے سے پہلے اللہ تعالیٰ نے فرشتوں کو کیا بتایا تھا؟","اللہ تعالیٰ نے حضرت آدم علیہ السلام کو کیا سکھایا تھا جو فرشتے نہ بتا سکے؟","حضرت آدم علیہ السلام کی بیوی کون تھیں، اور اللہ تعالیٰ نے انہیں پہلے کہاں رکھا تھا؟","جنت میں اللہ تعالیٰ نے حضرت آدم علیہ السلام اور حضرت حوا کو کس ایک چیز کے قریب جانے سے منع فرمایا تھا؟","ابلیس نے حضرت آدم علیہ السلام اور حضرت حوا کو دھوکا دینے کی کوشش کیسے کی؟","جیسے ہی حضرت آدم علیہ السلام اور حضرت حوا نے درخت سے کھایا، کیا ہوا؟","زمین پر آنے کے بعد حضرت آدم علیہ السلام نے اپنی اولاد کو کیا سکھایا؟"],"pointsEn":["Prophet Adam (Alaihis Salaam) was the first human being, created by Allah with honour.","Allah taught Prophet Adam (Alaihis Salaam) the names of many things.","The angels prostrated to honour Prophet Adam (Alaihis Salaam), but proud Iblis refused.","Prophet Adam (Alaihis Salaam) and Hawwa lived in Paradise and were told not to go near one tree.","Iblis whispered false promises to them, and they ate from the tree.","They repented sincerely, and Allah forgave them.","Allah sent them to earth with the promise of His guidance for those who follow Him."],"pointsUr":["حضرت آدم علیہ السلام پہلے انسان تھے، جنہیں اللہ تعالیٰ نے عزت کے ساتھ پیدا فرمایا۔","اللہ تعالیٰ نے حضرت آدم علیہ السلام کو بہت سی چیزوں کے نام سکھائے۔","فرشتوں نے حضرت آدم علیہ السلام کی عزت کے لیے سجدہ کیا، لیکن مغرور ابلیس نے انکار کر دیا۔","حضرت آدم علیہ السلام اور حوا جنت میں رہے اور انہیں ایک درخت کے قریب جانے سے منع کیا گیا۔","ابلیس نے انہیں جھوٹے وعدوں سے بہکایا اور انہوں نے اس درخت سے کھا لیا۔","انہوں نے سچی توبہ کی اور اللہ تعالیٰ نے انہیں معاف فرما دیا۔","اللہ تعالیٰ نے انہیں زمین پر بھیجا اور اپنی ہدایت پر چلنے والوں کے لیے رہنمائی کا وعدہ فرمایا۔"]},{"key":"nuh","name":"Nuh","ar":"نوح","theme":"The Great Ark","en":["Prophet Nuh (Alaihis Salaam) was sent by Allah to call his people to worship Allah alone. His people worshipped idols and gave them names, hoping the idols would help them, but idols cannot hear or answer anyone. For a very long time, Prophet Nuh (Alaihis Salaam) spoke to them with patience and kindness, day and night, openly and quietly. The Quran tells us he stayed among them for a thousand years minus fifty years, calling them again and again to the truth.","He warned them that worshipping idols would bring them harm, and he invited them to ask Allah for forgiveness. He told them that if they turned back to Allah, Allah would send rain upon them, bless them with wealth and children, and give them gardens and rivers. He also reminded them of Allah's creation: He created them in stages, made the moon a light and the sun a lamp, and spread out the earth for them so they could walk upon its paths.","But most of his people turned away from Prophet Nuh (Alaihis Salaam). They put their fingers in their ears, covered themselves with their clothes, acted proudly, and refused to listen. Only a small number believed in him, while the leaders and many others mocked him and his followers. They laughed at the believers, thought they were better than them, and demanded that he send the poor believers away. He refused, because the believers were honourable in the sight of Allah.","Prophet Nuh (Alaihis Salaam) did not give up, and he kept calling his people to Allah with hope. In the end, Allah told him that no more of his people would believe except those who had already believed, so he should not grieve over what they did. Then Allah commanded Prophet Nuh (Alaihis Salaam) to build a great ark under His watchful care, and not to plead for the wrongdoers, because they would be drowned.","Prophet Nuh (Alaihis Salaam) built the ark by the command of Allah, even though his people laughed at him as he worked. Whenever their leaders passed by, they mocked him, but he trusted Allah and continued building with patience. When the ark was ready, Allah commanded him to take his family, except those already decreed against, the believers, and pairs of animals on board, and to say, \"In the name of Allah, it sails and it anchors.\"","Then heavy rain poured from the sky and water gushed from the earth, and a great flood covered the land. The ark sailed on waves like mountains, carrying Prophet Nuh (Alaihis Salaam) and the believers safely by Allah's mercy. He called to his son, who was standing apart, and asked him to join them and not be with the disbelievers. His son refused and said he would climb a mountain to escape the water. The waves came between them, and his son was among those who drowned.","When Allah commanded the earth to swallow its water and the sky to stop its rain, the flood ended and the ark rested on Mount Judi. Allah told Prophet Nuh (Alaihis Salaam) to come down in peace, with blessings upon him and upon the nations that would come from those with him. He thanked Allah for saving them from the wrongdoing people. He also prayed, \"My Lord, forgive me, my parents, whoever enters my house as a believer, and the believing men and women.\" Allah saved Prophet Nuh (Alaihis Salaam) and the believers, and made his story a sign for all people."],"ur":["حضرت نوح علیہ السلام کو اللہ تعالیٰ نے اپنی قوم کو صرف اللہ تعالیٰ کی عبادت کی دعوت دینے کے لیے بھیجا تھا۔ ان کی قوم بتوں کی عبادت کرتی تھی اور انہیں نام دے رکھے تھے، اس امید پر کہ وہ بت ان کی مدد کریں گے، لیکن بت نہ سن سکتے ہیں اور نہ کسی کو جواب دے سکتے ہیں۔ بہت لمبے عرصے تک حضرت نوح علیہ السلام صبر اور نرمی کے ساتھ دن رات، کھلے عام اور چھپ کر بھی اپنی قوم کو سمجھاتے رہے۔ قرآن ہمیں بتاتا ہے کہ وہ اپنی قوم میں پچاس کم ایک ہزار سال رہے اور بار بار انہیں سچ کی طرف بلاتے رہے۔","انہوں نے خبردار کیا کہ بتوں کی عبادت انہیں نقصان پہنچائے گی اور انہیں اللہ تعالیٰ سے معافی مانگنے کی دعوت دی۔ انہوں نے بتایا کہ اگر وہ اللہ تعالیٰ کی طرف لوٹ آئیں تو اللہ تعالیٰ ان پر بارش برسائے گا، انہیں مال اور اولاد سے نوازے گا اور انہیں باغات اور نہریں عطا فرمائے گا۔ انہوں نے لوگوں کو اللہ تعالیٰ کی تخلیق کی بھی یاد دہانی کرائی کہ اس نے انہیں مرحلوں میں پیدا کیا، چاند کو روشنی اور سورج کو چراغ بنایا اور زمین کو ان کے لیے بچھا دیا تاکہ وہ اس کے راستوں پر چل سکیں۔","لیکن ان کی قوم کے اکثر لوگ حضرت نوح علیہ السلام سے منہ موڑ گئے۔ انہوں نے اپنے کانوں میں انگلیاں ڈال لیں، اپنے کپڑوں سے اپنے آپ کو ڈھانپ لیا، تکبر کیا اور سننے سے انکار کر دیا۔ صرف تھوڑے سے لوگ ان پر ایمان لائے، جبکہ سردار اور بہت سے دوسرے لوگ ان کا اور ان کے ماننے والوں کا مذاق اڑاتے تھے۔ وہ ایمان والوں پر ہنستے تھے، سمجھتے تھے کہ وہ ان سے بہتر ہیں اور مطالبہ کرتے تھے کہ حضرت نوح علیہ السلام غریب ایمان والوں کو دور کر دیں۔ حضرت نوح علیہ السلام نے انکار کر دیا، کیونکہ ایمان والے اللہ تعالیٰ کے نزدیک عزت والے تھے۔","حضرت نوح علیہ السلام نے ہمت نہیں ہاری اور امید کے ساتھ اپنی قوم کو اللہ تعالیٰ کی طرف بلاتے رہے۔ آخر میں اللہ تعالیٰ نے انہیں بتایا کہ جو لوگ ایمان لا چکے ہیں، ان کے سوا ان کی قوم میں سے کوئی اور ایمان نہیں لائے گا، اس لیے وہ ان کے اعمال پر غم نہ کریں۔ پھر اللہ تعالیٰ نے حضرت نوح علیہ السلام کو اپنی نگرانی میں ایک بڑی کشتی بنانے کا حکم دیا اور فرمایا کہ ظالموں کے لیے سفارش نہ کریں، کیونکہ وہ ڈوب جائیں گے۔","حضرت نوح علیہ السلام نے اللہ تعالیٰ کے حکم سے کشتی بنائی، اگرچہ کام کے دوران ان کی قوم ان پر ہنستی تھی۔ جب بھی ان کے سردار پاس سے گزرتے تو مذاق اڑاتے، لیکن حضرت نوح علیہ السلام نے اللہ تعالیٰ پر بھروسا کیا اور صبر کے ساتھ کشتی بناتے رہے۔ جب کشتی تیار ہو گئی تو اللہ تعالیٰ نے حکم دیا کہ اپنے گھر والوں کو، سوائے ان کے جن کے بارے میں فیصلہ ہو چکا تھا، ایمان والوں کو اور جانوروں کے جوڑوں کو کشتی میں سوار کر لیں اور کہیں کہ اللہ کے نام سے یہ چلتی ہے اور اللہ کے نام سے ٹھہرتی ہے۔","پھر آسمان سے تیز بارش ہوئی اور زمین سے پانی ابل پڑا اور ایک بڑا سیلاب ساری زمین پر پھیل گیا۔ کشتی پہاڑوں جیسی لہروں پر چلتی رہی اور اللہ تعالیٰ کی رحمت سے حضرت نوح علیہ السلام اور ایمان والوں کو سلامتی کے ساتھ لے جاتی رہی۔ حضرت نوح علیہ السلام نے اپنے بیٹے کو، جو الگ کھڑا تھا، پکارا اور اسے اپنے ساتھ شامل ہونے اور کافروں کے ساتھ نہ ہونے کو کہا۔ اس کے بیٹے نے انکار کر دیا اور کہا کہ وہ پانی سے بچنے کے لیے پہاڑ پر چڑھ جائے گا۔ لہریں ان کے درمیان آ گئیں اور اس کا بیٹا ڈوبنے والوں میں شامل ہو گیا۔","جب اللہ تعالیٰ نے زمین کو حکم دیا کہ اپنا پانی نگل لے اور آسمان کو حکم دیا کہ بارش روک لے تو سیلاب ختم ہو گیا اور کشتی جودی پہاڑ پر ٹھہر گئی۔ اللہ تعالیٰ نے حضرت نوح علیہ السلام سے فرمایا کہ سلامتی کے ساتھ اتر جاؤ، تم پر اور ان قوموں پر برکتیں ہوں گی جو تمہارے ساتھ والوں سے پیدا ہوں گی۔ حضرت نوح علیہ السلام نے اللہ تعالیٰ کا شکر ادا کیا کہ اس نے انہیں ظالم قوم سے بچا لیا۔ انہوں نے یہ دعا بھی کی کہ اے میرے رب، مجھے، میرے والدین کو، جو ایمان کے ساتھ میرے گھر میں داخل ہو اسے اور ایمان والے مردوں اور عورتوں کو معاف فرما۔ اللہ تعالیٰ نے حضرت نوح علیہ السلام اور ایمان والوں کو بچا لیا اور ان کی کہانی کو تمام لوگوں کے لیے نشانی بنا دیا۔"],"lessonEn":"We should keep doing what is right with patience, even when others laugh at us. Those who trust and obey Allah will be saved by His mercy.","lessonUr":"ہمیں صبر کے ساتھ صحیح کام کرتے رہنا چاہیے، چاہے دوسرے لوگ ہم پر ہنسیں۔ جو لوگ اللہ تعالیٰ پر بھروسا کرتے ہیں اور اس کی فرمانبرداری کرتے ہیں، وہ اس کی رحمت سے بچا لیے جائیں گے۔","refs":["Surah Hud (11:36-48) — building the ark, the flood, the son who refused, and the believers saved","Surah Nuh (71:1-28) — Nuh called his people day and night, invited them to seek forgiveness, and prayed for the believers","Surah Al-Qamar (54:9-14) — the people rejected Nuh, the flood came, and the ark sailed under Allah's care","Surah Al-Ankabut (29:14) — Nuh remained among his people for a thousand years minus fifty"],"qEn":["What did Prophet Nuh (Alaihis Salaam) call his people to do?","What did Allah command Prophet Nuh (Alaihis Salaam) to build?","Why was the son of Prophet Nuh (Alaihis Salaam) not saved?","How long did Prophet Nuh (Alaihis Salaam) stay among his people calling them to the truth?","What blessings did Prophet Nuh (Alaihis Salaam) promise his people if they asked Allah for forgiveness?","How did most of the people refuse to listen to Prophet Nuh (Alaihis Salaam)?","Why did Prophet Nuh (Alaihis Salaam) refuse to send the poor believers away?","Who and what did Allah command Prophet Nuh (Alaihis Salaam) to take on board the ark?","Where did the ark rest when the flood ended?","What lesson do we learn from Prophet Nuh (Alaihis Salaam) when people laughed at him while he worked?"],"qUr":["حضرت نوح علیہ السلام نے اپنی قوم کو کس بات کی دعوت دی؟","اللہ تعالیٰ نے حضرت نوح علیہ السلام کو کیا بنانے کا حکم دیا؟","حضرت نوح علیہ السلام کا بیٹا کیوں نہ بچ سکا؟","حضرت نوح علیہ السلام اپنی قوم کے درمیان کتنی مدت تک انہیں حق کی طرف بلاتے رہے؟","حضرت نوح علیہ السلام نے اپنی قوم سے کیا وعدہ کیا تھا کہ اگر وہ اللہ تعالیٰ سے معافی مانگیں گے تو انہیں کیا نعمتیں ملیں گی؟","اکثر لوگوں نے حضرت نوح علیہ السلام کی بات سننے سے کیسے انکار کیا؟","حضرت نوح علیہ السلام نے غریب مومنوں کو دور بھیجنے سے کیوں انکار کیا؟","اللہ تعالیٰ نے حضرت نوح علیہ السلام کو کشتی میں کن کو اور کیا سوار کرنے کا حکم دیا تھا؟","جب سیلاب ختم ہوا تو کشتی کہاں ٹھہری؟","جب لوگ کام کرتے ہوئے حضرت نوح علیہ السلام کا مذاق اڑاتے تھے تو اس سے ہمیں کیا سبق ملتا ہے؟"],"pointsEn":["Prophet Nuh (Alaihis Salaam) called his people to worship Allah alone for a very long time.","He invited them to seek Allah's forgiveness and promised them rain, wealth, children, and gardens.","Most of his people refused, acted proudly, and mocked him and the believers.","Allah commanded Prophet Nuh (Alaihis Salaam) to build a great ark.","He built the ark patiently while his people laughed at him.","The flood came, and the ark carried the believers and pairs of animals safely.","His son refused to board and drowned, while Allah saved Prophet Nuh (Alaihis Salaam) and the believers."],"pointsUr":["حضرت نوح علیہ السلام بہت لمبے عرصے تک اپنی قوم کو صرف اللہ تعالیٰ کی عبادت کی دعوت دیتے رہے۔","انہوں نے لوگوں کو اللہ تعالیٰ سے معافی مانگنے کی دعوت دی اور بارش، مال، اولاد اور باغات کا وعدہ سنایا۔","ان کی قوم کے اکثر لوگوں نے انکار کیا، تکبر کیا اور ان کا اور ایمان والوں کا مذاق اڑایا۔","اللہ تعالیٰ نے حضرت نوح علیہ السلام کو ایک بڑی کشتی بنانے کا حکم دیا۔","انہوں نے صبر کے ساتھ کشتی بنائی، جبکہ ان کی قوم ان پر ہنستی تھی۔","سیلاب آیا اور کشتی ایمان والوں اور جانوروں کے جوڑوں کو سلامتی کے ساتھ لے گئی۔","ان کے بیٹے نے کشتی میں سوار ہونے سے انکار کیا اور ڈوب گیا، جبکہ اللہ تعالیٰ نے حضرت نوح علیہ السلام اور ایمان والوں کو بچا لیا۔"]},{"key":"ibrahim","name":"Ibrahim","ar":"إبراهيم","theme":"The Friend of Allah","en":["Prophet Ibrahim (Alaihis Salaam) loved Allah and knew that only Allah deserves to be worshipped. When night covered him, he saw a star, but when it disappeared he said he did not love things that disappear. He saw the moon rising, and then the sun, which was greater, but they also set and vanished. Then Prophet Ibrahim (Alaihis Salaam) declared that he turned his face to Allah, who created the heavens and the earth.","His people, and even his own father, worshipped idols, which could not hear, see, or help anyone. Prophet Ibrahim (Alaihis Salaam) spoke to his father gently and asked why he worshipped something that could not hear, see, or benefit him at all. His people could only say they had found their forefathers doing the same. Prophet Ibrahim (Alaihis Salaam) called them to worship Allah, who created him, guides him, feeds him, heals him when he is sick, and will bring him back to life.","One day, when the people had gone away to their festival, Prophet Ibrahim (Alaihis Salaam) broke their idols, leaving only the biggest one. When they returned, they were angry and brought Prophet Ibrahim (Alaihis Salaam) before the people and questioned him. He told them to ask the biggest idol, if it could speak. The people knew in their hearts that idols cannot speak, and for a moment they blamed themselves, yet they still refused the truth. In their anger, they decided to burn Prophet Ibrahim (Alaihis Salaam) and help their gods.","They built a huge fire and threw Prophet Ibrahim (Alaihis Salaam) into it, but Allah commanded the fire, \"O fire, be coolness and safety for Ibrahim.\" So the fire did not burn him, and Allah saved him and made their plan fail. After this, Prophet Ibrahim (Alaihis Salaam) left his home for the sake of Allah, trusting that Allah would guide him. He prayed, \"My Lord, grant me a righteous child,\" and Allah gave him the glad tidings of a gentle, forbearing son. Allah chose Prophet Ibrahim (Alaihis Salaam) as a close friend and made him a leader for the believers.","Prophet Ibrahim (Alaihis Salaam) also asked Allah to show him how He brings the dead back to life, not because he doubted, but so that his heart would be at peace. Allah told him to take four birds, cut them, and place a part of each on a hill, then call them. When he called, the birds came flying to him alive again. His certainty became even stronger.","By Allah's command, Prophet Ibrahim (Alaihis Salaam) settled his wife Hajar and his baby son Prophet Ismail (Alaihis Salaam) in a dry valley near the Sacred House in Makkah. He prayed that Allah would make people's hearts turn towards them with love and provide them with fruits, so that they would be thankful. He also prayed to be kept away from idol worship and for Allah's forgiveness.","Later, Prophet Ibrahim (Alaihis Salaam) and his son Prophet Ismail (Alaihis Salaam) raised the foundations of the Kaaba in Makkah, the House of Allah. As they built, they prayed, \"Our Lord, accept this from us. You are the All-Hearing, the All-Knowing. Our Lord, make us obedient to You, and from our descendants a nation obedient to You.\" Prophet Ibrahim (Alaihis Salaam) also prayed for Makkah, asking Allah to make it a safe city and provide its people with fruits and blessings. Allah answered his dua, and Makkah became a blessed city visited by Muslims from all over the world."],"ur":["حضرت ابراہیم علیہ السلام اللہ تعالیٰ سے محبت کرتے تھے اور جانتے تھے کہ عبادت کے لائق صرف اللہ تعالیٰ ہے۔ جوانی میں بھی وہ اپنے ارد گرد کی دنیا پر گہرائی سے غور کرتے تھے۔ جب رات نے انہیں ڈھانپ لیا تو انہوں نے ایک ستارہ دیکھا، لیکن جب وہ غائب ہو گیا تو انہوں نے کہا کہ وہ غائب ہو جانے والی چیزوں سے محبت نہیں کرتے۔ انہوں نے چاند کو نکلتے دیکھا اور پھر سورج کو، جو اس سے بڑا تھا، لیکن وہ بھی ڈوب گئے اور غائب ہو گئے۔ تب حضرت ابراہیم علیہ السلام نے اعلان کیا کہ وہ اپنا رخ اس اللہ تعالیٰ کی طرف کرتے ہیں جس نے آسمانوں اور زمین کو پیدا کیا۔","ان کی قوم اور حتیٰ کہ ان کے اپنے والد بھی بتوں کی عبادت کرتے تھے، جو نہ سن سکتے تھے، نہ دیکھ سکتے تھے اور نہ کسی کی مدد کر سکتے تھے۔ حضرت ابراہیم علیہ السلام نے اپنے والد سے نرمی سے بات کی اور پوچھا کہ وہ اس چیز کی عبادت کیوں کرتے ہیں جو نہ سن سکتی ہے، نہ دیکھ سکتی ہے اور نہ انہیں کوئی فائدہ پہنچا سکتی ہے۔ انہوں نے اپنی قوم سے پوچھا کہ کیا ان کے بت انہیں سنتے ہیں جب وہ انہیں پکارتے ہیں، یا انہیں فائدہ یا نقصان پہنچاتے ہیں۔ وہ صرف یہ کہہ سکے کہ انہوں نے اپنے باپ دادا کو ایسا ہی کرتے پایا ہے۔ حضرت ابراہیم علیہ السلام نے انہیں اس اللہ تعالیٰ کی عبادت کی دعوت دی جس نے انہیں پیدا کیا، ان کی رہنمائی کرتا ہے، انہیں کھلاتا ہے، بیماری میں شفا دیتا ہے اور انہیں دوبارہ زندگی دے گا۔","ایک دن جب لوگ اپنے تہوار کے لیے گئے ہوئے تھے تو حضرت ابراہیم علیہ السلام نے ان کے بت توڑ دیے اور صرف سب سے بڑے بت کو چھوڑ دیا۔ جب وہ واپس آئے تو غصے میں آ گئے اور حضرت ابراہیم علیہ السلام کو لوگوں کے سامنے لا کر ان سے سوال کیا۔ انہوں نے ان سے کہا کہ سب سے بڑے بت سے پوچھ لو، اگر وہ بول سکتا ہے۔ لوگ اپنے دلوں میں جانتے تھے کہ بت بول نہیں سکتے اور ایک لمحے کے لیے انہوں نے اپنے آپ کو ملامت بھی کی، پھر بھی انہوں نے سچ ماننے سے انکار کر دیا۔ غصے میں انہوں نے حضرت ابراہیم علیہ السلام کو جلانے اور اپنے معبودوں کی مدد کرنے کا فیصلہ کیا۔","انہوں نے ایک بڑی آگ جلائی اور حضرت ابراہیم علیہ السلام کو اس میں ڈال دیا، لیکن اللہ تعالیٰ نے آگ کو حکم دیا کہ اے آگ، ابراہیم کے لیے ٹھنڈی اور سلامتی والی ہو جا۔ چنانچہ آگ نے انہیں نہیں جلایا اور اللہ تعالیٰ نے انہیں بچا لیا اور ان کی تدبیر کو ناکام بنا دیا۔ اس کے بعد حضرت ابراہیم علیہ السلام نے اللہ تعالیٰ کی خاطر اپنا گھر چھوڑ دیا اور بھروسا کیا کہ اللہ تعالیٰ ان کی رہنمائی فرمائے گا۔ انہوں نے دعا کی کہ اے میرے رب، مجھے ایک نیک اولاد عطا فرما، اور اللہ تعالیٰ نے انہیں ایک بردبار بیٹے کی خوشخبری دی۔ اللہ تعالیٰ نے حضرت ابراہیم علیہ السلام کو اپنا خلیل بنایا اور ایمان والوں کے لیے رہنما اور نمونہ بنا دیا۔","حضرت ابراہیم علیہ السلام نے اللہ تعالیٰ سے یہ بھی مانگا کہ انہیں دکھا دے کہ وہ مردوں کو کیسے زندہ کرتا ہے، اس لیے نہیں کہ انہیں شک تھا، بلکہ اس لیے کہ ان کا دل مطمئن ہو جائے۔ اللہ تعالیٰ نے ان سے فرمایا کہ چار پرندے لو، انہیں کاٹ کر ہر ایک کا ایک حصہ ایک پہاڑی پر رکھ دو، پھر انہیں بلاؤ۔ جب انہوں نے بلایا تو پرندے زندہ ہو کر اڑتے ہوئے ان کے پاس آ گئے۔ حضرت ابراہیم علیہ السلام نے دیکھ لیا کہ اللہ تعالیٰ بڑی قدرت والا اور بڑی حکمت والا ہے اور ان کا یقین اور مضبوط ہو گیا۔","اللہ تعالیٰ کے حکم سے حضرت ابراہیم علیہ السلام نے اپنی اہلیہ حضرت ہاجرہ اور اپنے ننھے بیٹے حضرت اسماعیل علیہ السلام کو مکہ مکرمہ میں بیت اللہ کے قریب ایک خشک وادی میں بسایا، جہاں نہ پانی تھا اور نہ کھیتی تھی۔ انہوں نے دعا کی کہ اللہ تعالیٰ لوگوں کے دلوں کو محبت کے ساتھ ان کی طرف مائل کر دے اور انہیں پھل عطا فرمائے تاکہ وہ شکر گزار بنیں۔ انہوں نے یہ دعا بھی کی کہ انہیں اور ان کی اولاد کو بتوں کی عبادت سے بچائے رکھے اور انہیں، ان کے والدین کو اور ایمان والوں کو معاف فرما دے۔","بعد میں حضرت ابراہیم علیہ السلام اور ان کے بیٹے حضرت اسماعیل علیہ السلام نے مکہ مکرمہ میں اللہ تعالیٰ کے گھر خانہ کعبہ کی بنیادیں بلند کیں۔ تعمیر کے دوران وہ دعا کرتے رہے کہ اے ہمارے رب، ہم سے یہ قبول فرما، تو ہی خوب سننے والا، خوب جاننے والا ہے۔ اے ہمارے رب، ہمیں اپنا فرمانبردار بنا اور ہماری اولاد میں سے بھی اپنی فرمانبردار امت بنا۔ حضرت ابراہیم علیہ السلام نے مکہ مکرمہ کے لیے بھی دعا کی اور اللہ تعالیٰ سے مانگا کہ اسے امن والا شہر بنائے اور اس کے لوگوں کو پھل اور برکتیں عطا فرمائے۔ اللہ تعالیٰ نے ان کی دعا قبول فرمائی اور مکہ مکرمہ برکت والا شہر بن گیا، جہاں دنیا بھر سے مسلمان آتے ہیں۔"],"lessonEn":"We should worship Allah alone and stand for the truth with courage, even when it is difficult. When we trust Allah and obey Him, He protects us and blesses our work.","lessonUr":"ہمیں صرف اللہ تعالیٰ کی عبادت کرنی چاہیے اور مشکل وقت میں بھی ہمت کے ساتھ سچ پر قائم رہنا چاہیے۔ جب ہم اللہ تعالیٰ پر بھروسا کرتے ہیں اور اس کی فرمانبرداری کرتے ہیں تو وہ ہماری حفاظت فرماتا ہے اور ہمارے کام میں برکت دیتا ہے۔","refs":["Surah Al-An'am (6:76-79) — Ibrahim reflected on the star, moon, and sun, and turned to their Creator","Surah Al-Anbiya (21:51-70) — Ibrahim challenged idol worship, broke the idols, and the fire was made cool","Surah Ash-Shu'ara (26:69-89) — Ibrahim described Allah as his Creator, Guide, Provider, and Healer","Surah Al-Baqarah (2:124-129, 260) — Ibrahim made a leader, the birds brought back to life, and the Kaaba foundations raised with Ismail","Surah Ibrahim (14:35-41) — Ibrahim settled his family near the Sacred House and prayed for Makkah's safety and provision"],"qEn":["Why did Prophet Ibrahim (Alaihis Salaam) tell his people to leave the idols?","How did Allah save Prophet Ibrahim (Alaihis Salaam) from the fire?","What did Prophet Ibrahim (Alaihis Salaam) build with Prophet Ismail (Alaihis Salaam) in Makkah?","What did Prophet Ibrahim (Alaihis Salaam) learn when he saw the star, the moon, and the sun disappear?","How did Prophet Ibrahim (Alaihis Salaam) speak to his father about idol worship?","When Prophet Ibrahim (Alaihis Salaam) broke the idols, which one did he leave, and what did he tell the people to do?","What prayer did Prophet Ibrahim (Alaihis Salaam) make after leaving his home for Allah, and how did Allah answer it?","Why did Prophet Ibrahim (Alaihis Salaam) ask Allah to show him how He brings the dead back to life?","Where did Prophet Ibrahim (Alaihis Salaam) settle Hajar and baby Prophet Ismail (Alaihis Salaam), and what did he pray for them?","What lesson do we learn from Prophet Ibrahim (Alaihis Salaam) about standing for the truth?"],"qUr":["حضرت ابراہیم علیہ السلام نے اپنی قوم کو بت چھوڑنے کے لیے کیوں کہا؟","اللہ تعالیٰ نے حضرت ابراہیم علیہ السلام کو آگ سے کیسے بچایا؟","حضرت ابراہیم علیہ السلام نے حضرت اسماعیل علیہ السلام کے ساتھ مکہ مکرمہ میں کیا تعمیر کیا؟","جب حضرت ابراہیم علیہ السلام نے ستارے، چاند اور سورج کو غائب ہوتے دیکھا تو انہوں نے کیا سیکھا؟","حضرت ابراہیم علیہ السلام نے بتوں کی عبادت کے بارے میں اپنے والد سے کیسے بات کی؟","جب حضرت ابراہیم علیہ السلام نے بتوں کو توڑا تو کس بت کو چھوڑ دیا، اور لوگوں سے کیا کہا؟","اللہ تعالیٰ کے لیے گھر چھوڑنے کے بعد حضرت ابراہیم علیہ السلام نے کیا دعا کی، اور اللہ تعالیٰ نے اس کا جواب کیسے دیا؟","حضرت ابراہیم علیہ السلام نے اللہ تعالیٰ سے یہ کیوں پوچھا کہ وہ مردوں کو کیسے زندہ کرتا ہے؟","حضرت ابراہیم علیہ السلام نے حضرت ہاجرہ اور ننھے حضرت اسماعیل علیہ السلام کو کہاں بسایا، اور ان کے لیے کیا دعا کی؟","حق پر قائم رہنے کے بارے میں حضرت ابراہیم علیہ السلام سے ہمیں کیا سبق ملتا ہے؟"],"pointsEn":["Prophet Ibrahim (Alaihis Salaam) saw that the star, moon, and sun disappear, so he turned to Allah, their Creator.","He called his father and his people to leave idols that cannot hear, see, or help.","He broke the idols, leaving only the biggest one, to show they could not speak.","His people threw him into a huge fire, but Allah made it coolness and safety for him.","He left his home for Allah and prayed for a righteous child.","Allah showed him four birds coming back to life, strengthening his certainty.","He settled his family near Makkah and raised the foundations of the Kaaba with Prophet Ismail (Alaihis Salaam)."],"pointsUr":["حضرت ابراہیم علیہ السلام نے دیکھا کہ ستارہ، چاند اور سورج غائب ہو جاتے ہیں، اس لیے وہ ان کے پیدا کرنے والے اللہ تعالیٰ کی طرف متوجہ ہوئے۔","انہوں نے اپنے والد اور اپنی قوم کو ان بتوں کو چھوڑنے کی دعوت دی جو نہ سن سکتے ہیں، نہ دیکھ سکتے ہیں اور نہ مدد کر سکتے ہیں۔","انہوں نے بت توڑ دیے اور صرف سب سے بڑے بت کو چھوڑ دیا تاکہ ظاہر ہو جائے کہ بت بول نہیں سکتے۔","ان کی قوم نے انہیں ایک بڑی آگ میں ڈال دیا، لیکن اللہ تعالیٰ نے آگ کو ان کے لیے ٹھنڈی اور سلامتی والی بنا دیا۔","انہوں نے اللہ تعالیٰ کی خاطر اپنا گھر چھوڑا اور نیک اولاد کی دعا کی۔","اللہ تعالیٰ نے انہیں چار پرندوں کو دوبارہ زندہ ہوتے دکھایا، جس سے ان کا یقین اور مضبوط ہو گیا۔","انہوں نے اپنے گھر والوں کو مکہ مکرمہ کے قریب بسایا اور حضرت اسماعیل علیہ السلام کے ساتھ خانہ کعبہ کی بنیادیں بلند کیں۔"]},{"key":"ismail","name":"Ismail","ar":"إسماعيل","theme":"The Obedient Son","en":["Long ago, Prophet Ibrahim (Alaihis Salaam) prayed to Allah for a righteous child, and Allah gave him the glad tidings of a gentle, forbearing son. That son was Prophet Ismail (Alaihis Salaam). When he was still a baby, Allah commanded Prophet Ibrahim (Alaihis Salaam) to leave him and his mother Hajar in a dry valley near Makkah. There was no water, no crops, and no people there. Prophet Ibrahim (Alaihis Salaam) left them with some dates and a skin of water, trusting Allah completely.","Hajar followed him and asked where he was going, leaving them in a valley with nothing. When she understood that Allah had commanded it, she said that Allah would not let them be lost. Soon the water finished, and baby Ismail became very thirsty and cried. Hajar could not bear to watch her baby suffer, so she ran between the hills of Safa and Marwah, searching for water or for anyone who could help. She ran between the two hills seven times, but she found no one.","Then, by Allah's mercy, the spring of Zamzam burst forth near baby Ismail. Hajar gathered the water, filled her skin, drank, and fed her baby. The water kept flowing and never ran dry, and Hajar was deeply thankful to Allah. Birds circled above the valley, passing people found the water, and a tribe settled near them with Hajar's permission. Baby Ismail grew up there, strong and kind.","As Prophet Ismail (Alaihis Salaam) grew, he learned to love Allah and obey Him in everything. When he was old enough to walk and work with his father, Prophet Ibrahim (Alaihis Salaam) told him about a dream he had seen. In the dream, he was sacrificing his beloved son for Allah. A prophet's dream is a command from Allah, so Prophet Ibrahim (Alaihis Salaam) asked his son what he thought. He spoke to him with love and honesty.","Prophet Ismail (Alaihis Salaam) answered with amazing patience and trust. He said, \"O my father, do as you are commanded. If Allah wills, you will find me among the patient.\" He did not run away, argue, or complain. Both father and son submitted to Allah with sincere hearts, loving Allah more than anything in the world. When Prophet Ibrahim (Alaihis Salaam) laid his son down and was ready to carry out Allah's command, Allah called to him and told him that he had fulfilled the dream. It had been a great test, and they had both passed it.","Allah saved Prophet Ismail (Alaihis Salaam) and ransomed him with a great sacrifice, a ram offered in his place. Allah left praise for Prophet Ibrahim (Alaihis Salaam) among later generations: \"Peace be upon Ibrahim.\" Prophet Ismail (Alaihis Salaam) grew up to be a prophet and messenger himself. The Quran describes him as true to his promise, and says that he commanded his family to pray and give zakah, and that he was pleasing to his Lord.","Later, Prophet Ismail (Alaihis Salaam) helped his father raise the foundations of the Kaaba in Makkah. Prophet Ibrahim (Alaihis Salaam) built the walls while Prophet Ismail (Alaihis Salaam) brought him the stones, and together they prayed, \"Our Lord, accept this from us. You are the All-Hearing, the All-Knowing.\" They also prayed for their descendants to remain obedient to Allah and for a messenger to be sent among them. Prophet Ismail (Alaihis Salaam) is remembered as a patient, truthful, and obedient prophet who trusted Allah always."],"ur":["بہت عرصہ پہلے حضرت ابراہیم علیہ السلام نے اللہ تعالیٰ سے نیک اولاد کی دعا کی اور اللہ تعالیٰ نے انہیں ایک بردبار بیٹے کی خوشخبری دی۔ وہ بیٹے حضرت اسماعیل علیہ السلام تھے۔ جب وہ ابھی ننھے بچے تھے تو اللہ تعالیٰ نے حضرت ابراہیم علیہ السلام کو حکم دیا کہ انہیں اور ان کی والدہ حضرت ہاجرہ کو مکہ مکرمہ کے قریب، بیت اللہ کی جگہ کے پاس، ایک خشک وادی میں چھوڑ آئیں۔ وہاں نہ پانی تھا، نہ کھیتی تھی اور نہ لوگ تھے۔ حضرت ابراہیم علیہ السلام انہیں کچھ کھجوریں اور ایک مشکیزہ پانی دے کر، اللہ تعالیٰ پر پورا بھروسا کرتے ہوئے، واپس چلے گئے۔","حضرت ہاجرہ ان کے پیچھے گئیں اور پوچھا کہ وہ انہیں اس وادی میں، جہاں کچھ بھی نہیں، چھوڑ کر کہاں جا رہے ہیں۔ جب انہیں معلوم ہوا کہ یہ اللہ تعالیٰ کا حکم ہے تو انہوں نے کہا کہ اللہ تعالیٰ انہیں ضائع نہیں کرے گا۔ جلد ہی پانی ختم ہو گیا اور ننھے اسماعیل بہت پیاسے ہو کر رونے لگے۔ حضرت ہاجرہ اپنے بچے کی تکلیف دیکھ نہ سکیں، اس لیے وہ پانی یا مدد کرنے والے کسی شخص کی تلاش میں صفا اور مروہ کی پہاڑیوں کے درمیان دوڑتی رہیں۔ وہ دونوں پہاڑیوں کے درمیان سات مرتبہ دوڑیں، لیکن انہیں کوئی نہ ملا۔","پھر اللہ تعالیٰ کی رحمت سے ننھے اسماعیل کے قریب زمزم کا چشمہ پھوٹ پڑا۔ حضرت ہاجرہ نے پانی جمع کیا، اپنا مشکیزہ بھر لیا، خود بھی پیا اور اپنے بچے کو بھی پلایا۔ پانی بہتا رہا اور کبھی خشک نہ ہوا اور حضرت ہاجرہ اللہ تعالیٰ کی بہت شکر گزار ہوئیں۔ پانی کی وجہ سے پرندے وادی کے اوپر چکر لگانے لگے اور گزرنے والے لوگ سمجھ گئے کہ وہاں ضرور پانی ہوگا۔ ایک قبیلہ حضرت ہاجرہ کی اجازت سے ان کے قریب آباد ہو گیا اور وادی آہستہ آہستہ لوگوں کے رہنے کی جگہ بن گئی۔ ننھے اسماعیل وہیں بڑے ہوئے، مضبوط اور مہربان بنے۔","جیسے جیسے حضرت اسماعیل علیہ السلام بڑے ہوئے، انہوں نے اللہ تعالیٰ سے محبت کرنا اور ہر کام میں اس کی اطاعت کرنا سیکھا۔ جب وہ اپنے والد کے ساتھ چلنے اور کام کرنے کے قابل ہو گئے تو حضرت ابراہیم علیہ السلام نے انہیں اپنے دیکھے ہوئے خواب کے بارے میں بتایا۔ خواب میں وہ اپنے پیارے بیٹے کو اللہ تعالیٰ کے لیے قربان کر رہے تھے۔ نبی کا خواب اللہ تعالیٰ کا حکم ہوتا ہے، اس لیے حضرت ابراہیم علیہ السلام نے اپنے بیٹے سے پوچھا کہ اس کی کیا رائے ہے۔ انہوں نے اس سے سخت سچ نہیں چھپایا اور محبت اور سچائی کے ساتھ بات کی۔","حضرت اسماعیل علیہ السلام نے حیران کن صبر اور بھروسے کے ساتھ جواب دیا۔ انہوں نے کہا کہ اے میرے والد، آپ کو جس بات کا حکم دیا گیا ہے وہ کر گزریے، اگر اللہ تعالیٰ نے چاہا تو آپ مجھے صبر کرنے والوں میں پائیں گے۔ وہ نہ بھاگے، نہ بحث کی اور نہ شکایت کی۔ باپ اور بیٹے دونوں نے سچے دل سے اللہ تعالیٰ کے سامنے سر جھکا دیا اور اللہ تعالیٰ سے دنیا کی ہر چیز سے زیادہ محبت کی۔ جب حضرت ابراہیم علیہ السلام نے اپنے بیٹے کو لٹا دیا اور اللہ تعالیٰ کا حکم پورا کرنے کے لیے تیار ہو گئے تو اللہ تعالیٰ نے انہیں پکارا اور فرمایا کہ انہوں نے خواب سچ کر دکھایا ہے۔ یہ ایک بڑی آزمائش تھی اور دونوں اس میں کامیاب ہو گئے تھے۔","اللہ تعالیٰ نے حضرت اسماعیل علیہ السلام کو بچا لیا اور ایک بڑی قربانی کے بدلے انہیں چھڑا لیا، یعنی ان کی جگہ ایک مینڈھا قربان کیا گیا۔ اللہ تعالیٰ نیکی کرنے والوں کو اسی طرح بدلہ دیتا ہے اور اس نے بعد میں آنے والوں میں حضرت ابراہیم علیہ السلام کی تعریف باقی رکھی اور فرمایا کہ ابراہیم پر سلام ہو۔ حضرت اسماعیل علیہ السلام بڑے ہو کر خود بھی نبی اور رسول بنے۔ قرآن انہیں وعدے کا سچا بتاتا ہے اور فرماتا ہے کہ وہ اپنے گھر والوں کو نماز اور زکاۃ کا حکم دیتے تھے اور اپنے رب کے نزدیک پسندیدہ تھے۔","بعد میں حضرت اسماعیل علیہ السلام نے اپنے والد کے ساتھ مل کر مکہ مکرمہ میں خانہ کعبہ کی بنیادیں بلند کیں۔ حضرت ابراہیم علیہ السلام دیواریں بناتے تھے اور حضرت اسماعیل علیہ السلام انہیں پتھر لا کر دیتے تھے اور دونوں مل کر دعا کرتے تھے کہ اے ہمارے رب، ہم سے یہ قبول فرما، تو ہی خوب سننے والا، خوب جاننے والا ہے۔ انہوں نے اپنی آنے والی نسلوں کے لیے بھی دعا کی کہ وہ اللہ تعالیٰ کی فرمانبردار رہیں اور ان میں ایک رسول بھیجا جائے۔ حضرت اسماعیل علیہ السلام کو ایک صابر، سچے اور فرمانبردار نبی کے طور پر یاد کیا جاتا ہے جو ہمیشہ اللہ تعالیٰ پر بھروسا کرتے رہے۔"],"lessonEn":"We should trust Allah and obey Him with patience, even when things are hard. Allah always helps those who are sincere and patient.","lessonUr":"ہمیں چاہیے کہ ہم اللہ پر بھروسا کریں اور مشکل وقت میں بھی صبر کے ساتھ اس کی اطاعت کریں۔ اللہ ہمیشہ مخلص اور صبر کرنے والوں کی مدد کرتا ہے۔","refs":["Surah Ibrahim (14:37) — Ibrahim settles his family in a valley near the Sacred House","Surah As-Saffat (37:100-107) — The glad tidings of a forbearing son, the dream, willing obedience, and the great sacrifice","Surah Maryam (19:54-55) — Ismail was true to his promise and commanded his family to pray and give zakah","Surah Al-Baqarah (2:127-129) — Ibrahim and Ismail raise the foundations of the Kaaba and pray for their descendants"],"qEn":["What was the name of the special spring of water Allah gave to Hajar and Ismail?","What did Prophet Ismail (Alaihis Salaam) say when his father told him about the dream?","Which house did Prophet Ismail (Alaihis Salaam) help his father build in Makkah?","Where was baby Prophet Ismail (Alaihis Salaam) left with his mother Hajar, and what was missing there?","Why did Hajar say that Allah would not let her and baby Prophet Ismail (Alaihis Salaam) be lost?","How many times did Hajar run between the hills of Safa and Marwah, and why?","What happened in the valley after the spring of water appeared for Hajar and Prophet Ismail (Alaihis Salaam)?","How old was Prophet Ismail (Alaihis Salaam) when his father told him about the dream?","What did Allah give in place of Prophet Ismail (Alaihis Salaam) after the great test?","What lesson do we learn from Prophet Ismail (Alaihis Salaam) when things are hard?"],"qUr":["اللہ نے حضرت ہاجرہ اور حضرت اسماعیل علیہ السلام کو پانی کا جو خاص چشمہ دیا، اس کا نام کیا تھا؟","جب والد نے خواب کے بارے میں بتایا تو حضرت اسماعیل علیہ السلام نے کیا کہا؟","حضرت اسماعیل علیہ السلام نے اپنے والد کے ساتھ مل کر مکہ میں کون سا گھر بنایا؟","ننھے حضرت اسماعیل علیہ السلام کو ان کی والدہ حضرت ہاجرہ کے ساتھ کہاں چھوڑا گیا تھا، اور وہاں کیا نہیں تھا؟","حضرت ہاجرہ نے کیوں کہا کہ اللہ تعالیٰ انہیں اور ننھے حضرت اسماعیل علیہ السلام کو ضائع نہیں کرے گا؟","حضرت ہاجرہ صفا اور مروہ کی پہاڑیوں کے درمیان کتنی مرتبہ دوڑیں، اور کیوں؟","حضرت ہاجرہ اور حضرت اسماعیل علیہ السلام کے لیے پانی کا چشمہ ظاہر ہونے کے بعد وادی میں کیا ہوا؟","جب ان کے والد نے انہیں خواب کے بارے میں بتایا تو حضرت اسماعیل علیہ السلام کس عمر کے تھے؟","بڑے امتحان کے بعد اللہ تعالیٰ نے حضرت اسماعیل علیہ السلام کے بدلے میں کیا دیا؟","جب حالات مشکل ہوں تو حضرت اسماعیل علیہ السلام سے ہمیں کیا سبق ملتا ہے؟"],"pointsEn":["Prophet Ismail (Alaihis Salaam) was the forbearing son promised to Prophet Ibrahim (Alaihis Salaam).","As a baby, he and his mother Hajar were left in a dry valley near Makkah by Allah's command.","Hajar ran between Safa and Marwah seven times searching for water.","Allah blessed them with the spring of Zamzam, and people settled in the valley.","Prophet Ibrahim (Alaihis Salaam) dreamed that he was sacrificing his son for Allah.","Prophet Ismail (Alaihis Salaam) patiently agreed to obey Allah's command.","Allah saved him with a great sacrifice, and later he helped his father build the Kaaba."],"pointsUr":["حضرت اسماعیل علیہ السلام وہ بردبار بیٹے تھے جن کی خوشخبری حضرت ابراہیم علیہ السلام کو دی گئی تھی۔","بچپن میں انہیں اور ان کی والدہ حضرت ہاجرہ کو اللہ تعالیٰ کے حکم سے مکہ مکرمہ کے قریب ایک خشک وادی میں چھوڑا گیا۔","حضرت ہاجرہ پانی کی تلاش میں صفا اور مروہ کے درمیان سات مرتبہ دوڑیں۔","اللہ تعالیٰ نے انہیں زمزم کے چشمے سے نوازا اور لوگ اس وادی میں آباد ہو گئے۔","حضرت ابراہیم علیہ السلام نے خواب دیکھا کہ وہ اپنے بیٹے کو اللہ تعالیٰ کے لیے قربان کر رہے ہیں۔","حضرت اسماعیل علیہ السلام نے صبر کے ساتھ اللہ تعالیٰ کے حکم کی فرمانبرداری پر رضامندی ظاہر کی۔","اللہ تعالیٰ نے ایک بڑی قربانی کے بدلے انہیں بچا لیا اور بعد میں انہوں نے اپنے والد کے ساتھ خانہ کعبہ بنایا۔"]},{"key":"yusuf","name":"Yusuf","ar":"يوسف","theme":"The Beautiful Dream","en":["Prophet Yusuf (Alaihis Salaam) was a young boy who loved his father, Prophet Yaqub (Alaihis Salaam), very much. One night, he saw eleven stars, the sun, and the moon prostrating to him in a dream. His father understood that Allah had chosen Yusuf for something great. He told him not to tell his brothers, because they might plot against him out of jealousy, and said Allah would teach him the meaning of dreams.","His brothers were jealous, feeling their father loved Yusuf and his younger brother Binyamin more than them. They took Yusuf far from home, promising to guard him while he played. Instead, they put him in a deep, dark well and left him alone. They returned home crying, showing a shirt with false blood and claiming a wolf had eaten him. Prophet Yaqub (Alaihis Salaam) knew they were lying and chose beautiful patience.","In the well, Yusuf was sad and afraid, but he trusted Allah, who comforted him that one day he would tell his brothers what they had done. Travellers stopped to draw water, and when they lowered their bucket, Yusuf held on and came up with it. They took him to Egypt and sold him for a few coins. He lived in the house of an important official, Al-Aziz, who told his wife to treat him kindly.","As Yusuf grew up, Allah gave him wisdom and knowledge, and he became honest, wise, and handsome. Al-Aziz's wife tried to lead him into sin, but Prophet Yusuf (Alaihis Salaam) refused, saying, \"I seek refuge in Allah.\" He ran to the door, and she tore his shirt from behind, proving he was truthful. Even so, he was later put in prison though he had done nothing wrong. He chose prison rather than disobeying Allah.","In prison, Prophet Yusuf (Alaihis Salaam) stayed patient and kind and called the prisoners to worship Allah alone. Allah had taught him to understand dreams, and he explained two prisoners' dreams truthfully. The freed prisoner forgot to mention him to the king, so Yusuf stayed in prison several more years. Then the king dreamed of seven fat cows eaten by seven thin cows, and seven green ears of grain and seven dry ones. No adviser could explain it, and the freed prisoner remembered Yusuf.","Prophet Yusuf (Alaihis Salaam) explained that seven good years would come, when grain should be stored in its ears and eaten sparingly. Seven hard years would then use up the stores, except a little seed, before a year of rain and plenty. The king wanted to free him, but Yusuf first asked that his innocence be made clear. The women admitted the truth, and Al-Aziz's wife confessed her wrong. The king then put Yusuf in charge of Egypt's storehouses.","During the famine, his brothers came to Egypt for grain. Yusuf recognised them, but they did not recognise him. He treated them generously, asked them to bring Binyamin, and later, by a plan Allah taught him, Binyamin stayed with him. Prophet Yaqub (Alaihis Salaam) grieved until his eyes became white, yet never lost hope in Allah. When the brothers returned poor and hungry, Prophet Yusuf (Alaihis Salaam) revealed himself. They admitted their wrong, and he forgave them, saying, \"No blame will be upon you today. May Allah forgive you.\" His shirt restored his father's sight, the family came to Egypt, and his parents and brothers prostrated before him, fulfilling his childhood dream. Yusuf thanked Allah and prayed to die as a Muslim and join the righteous."],"ur":["حضرت یوسف علیہ السلام ایک چھوٹے لڑکے تھے جو اپنے والد حضرت یعقوب علیہ السلام سے بہت محبت کرتے تھے۔ ایک رات انہوں نے ایک عجیب و غریب خواب دیکھا کہ گیارہ ستارے، سورج اور چاند ان کے سامنے سجدہ کر رہے ہیں۔ ان کے والد سمجھ گئے کہ اللہ تعالیٰ نے ان کے بیٹے کو کسی بڑے کام کے لیے چنا ہے۔ حضرت یعقوب علیہ السلام نے کہا کہ اپنے بھائیوں کو یہ خواب نہ بتانا، کیونکہ وہ حسد کی وجہ سے تمہارے خلاف تدبیر کر سکتے ہیں، اور فرمایا کہ اللہ تعالیٰ انہیں خوابوں کی تعبیر سکھائے گا۔","ان کے بھائی حسد کرتے تھے، کیونکہ انہیں لگتا تھا کہ ان کے والد حضرت یوسف علیہ السلام اور ان کے چھوٹے بھائی بنیامین سے ان کی نسبت زیادہ محبت کرتے ہیں۔ وہ انہیں گھر سے بہت دور لے گئے اور کھیل کے دوران ان کی حفاظت کا وعدہ کیا۔ اس کے بجائے انہوں نے انہیں ایک گہرے، اندھیرے کنویں میں ڈال دیا اور وہاں اکیلا چھوڑ دیا۔ پھر وہ روتے ہوئے گھر واپس آئے، اپنے والد کو جھوٹے خون والی قمیض دکھائی اور کہا کہ بھیڑیے نے انہیں کھا لیا ہے۔ حضرت یعقوب علیہ السلام جانتے تھے کہ وہ جھوٹ بول رہے ہیں اور انہوں نے خوبصورت صبر اختیار کیا۔","کنویں میں حضرت یوسف علیہ السلام اداس اور ڈرے ہوئے تھے، لیکن انہوں نے اللہ تعالیٰ پر بھروسا کیا، جس نے انہیں تسلی دی کہ ایک دن وہ اپنے بھائیوں کو ان کے کیے کے بارے میں بتائیں گے۔ جلد ہی مسافر پانی بھرنے کے لیے رکے اور جب انہوں نے اپنا ڈول نیچے ڈالا تو حضرت یوسف علیہ السلام اسے پکڑ کر اوپر آ گئے۔ مسافر انہیں مصر لے گئے اور چند سکوں کے بدلے بیچ دیا۔ وہ ایک بڑے عہدیدار، عزیز، کے گھر میں رہنے لگے، جس نے اپنی بیوی سے کہا کہ ان کے ساتھ اچھا سلوک کرے۔","جب حضرت یوسف علیہ السلام بڑے ہوئے تو اللہ تعالیٰ نے انہیں حکمت اور علم عطا فرمایا اور وہ ایماندار، عقلمند اور بہت خوبصورت بن گئے۔ عزیز کی بیوی نے انہیں گناہ کی طرف بلانے کی کوشش کی، لیکن انہوں نے انکار کر دیا اور کہا کہ میں اللہ تعالیٰ کی پناہ مانگتا ہوں۔ وہ دروازے کی طرف بھاگے اور اس عورت نے پیچھے سے ان کی قمیض پھاڑ دی۔ عزیز نے قمیض پیچھے سے پھٹی ہوئی دیکھی اور سمجھ گیا کہ وہ سچے ہیں۔ اس کے باوجود حضرت یوسف علیہ السلام کو بعد میں قید خانے میں ڈال دیا گیا، حالانکہ انہوں نے کوئی غلط کام نہیں کیا تھا۔ انہوں نے اللہ تعالیٰ کی نافرمانی کے بجائے قید خانہ پسند کیا۔","قید خانے میں حضرت یوسف علیہ السلام صابر اور مہربان رہے اور قیدیوں کو صرف اللہ تعالیٰ کی عبادت کی دعوت دیتے رہے۔ اللہ تعالیٰ نے انہیں خوابوں کی تعبیر سمجھنا سکھایا تھا اور انہوں نے دو قیدیوں کے خوابوں کی سچائی کے ساتھ تعبیر بتائی۔ انہوں نے آزاد ہونے والے سے کہا کہ بادشاہ کے پاس ان کا ذکر کرے، لیکن وہ آدمی بھول گیا، اس لیے وہ کئی سال اور قید خانے میں رہے۔ پھر بادشاہ نے ایک عجیب خواب دیکھا کہ سات موٹی گایوں کو سات دبلی گائیں کھا رہی ہیں اور سات ہری بالیاں اور سات خشک بالیاں ہیں۔ کوئی مشیر اس خواب کی تعبیر نہ بتا سکا اور آزاد ہونے والے قیدی کو حضرت یوسف علیہ السلام یاد آئے۔","حضرت یوسف علیہ السلام نے بتایا کہ سات اچھے سال آئیں گے جن میں انہیں اناج کو اس کی بالیوں میں محفوظ رکھنا چاہیے اور صرف تھوڑا سا کھانا چاہیے۔ پھر سات مشکل سال آئیں گے جن میں محفوظ کیا ہوا اناج ختم ہو جائے گا، سوائے تھوڑے سے بیج کے، اور اس کے بعد بارش اور خوشحالی کا سال آئے گا۔ بادشاہ انہیں آزاد کرنا چاہا، لیکن حضرت یوسف علیہ السلام نے پہلے مطالبہ کیا کہ ان کی بے گناہی واضح کی جائے۔ عورتوں نے سچ کا اقرار کیا اور عزیز کی بیوی نے مان لیا کہ اس نے انہیں گناہ کی طرف بلانے کی کوشش کی تھی۔ تب بادشاہ نے انہیں مصر کے ذخیرے سنبھالنے کی ذمہ داری دی۔","جب قحط آیا تو ان کے بھائی اناج کے لیے مصر آئے۔ حضرت یوسف علیہ السلام نے انہیں پہچان لیا، لیکن وہ انہیں نہ پہچان سکے۔ انہوں نے بھائیوں کے ساتھ سخاوت سے سلوک کیا، بنیامین کو لانے کو کہا اور بعد میں اللہ تعالیٰ کی سکھائی ہوئی تدبیر سے بنیامین ان کے پاس رہ گئے۔ حضرت یعقوب علیہ السلام اتنے غمگین ہوئے کہ غم سے ان کی آنکھیں سفید ہو گئیں، پھر بھی انہوں نے اللہ تعالیٰ سے امید نہ چھوڑی۔ جب بھائی غریب اور بھوکے ہو کر واپس آئے تو حضرت یوسف علیہ السلام نے اپنا تعارف کرایا۔ بھائیوں نے اپنی غلطی مان لی اور انہوں نے انہیں معاف کر دیا اور کہا کہ آج تم پر کوئی ملامت نہیں، اللہ تعالیٰ تمہیں معاف فرمائے۔ ان کی قمیض سے ان کے والد کی بینائی واپس آ گئی، پورا خاندان مصر آ گیا اور ان کے والدین اور بھائی ان کے سامنے سجدے میں گر گئے اور ان کا بچپن کا خواب پورا ہو گیا۔ حضرت یوسف علیہ السلام نے اللہ تعالیٰ کا شکر ادا کیا اور دعا کی کہ وہ مسلمان ہونے کی حالت میں وفات پائیں اور نیک لوگوں کے ساتھ ملائے جائیں۔"],"lessonEn":"We should remain patient and honest in hard times, because Allah can turn sadness into happiness. We should also forgive others with a kind heart, just as Prophet Yusuf (Alaihis Salaam) did.","lessonUr":"ہمیں مشکل وقت میں صبر اور ایمانداری سے کام لینا چاہیے، کیونکہ اللہ غم کو خوشی میں بدل سکتا ہے۔ ہمیں چاہیے کہ ہم حضرت یوسف علیہ السلام کی طرح مہربان دل کے ساتھ دوسروں کو معاف کر دیں۔","refs":["Surah Yusuf (12:4-18) — Yusuf sees eleven stars, the sun, and the moon in a dream, and his brothers put him in the well","Surah Yusuf (12:19-35) — The caravan takes Yusuf to Egypt, he refuses sin in Al-Aziz's house, and is put in prison","Surah Yusuf (12:36-57) — Yusuf explains dreams in prison, interprets the king's dream of the seven cows, is cleared of blame, and is put in charge of the storehouses","Surah Yusuf (12:58-101) — The brothers come for grain, Binyamin stays in Egypt, Yusuf forgives his brothers, the family is reunited, and the dream is fulfilled"],"qEn":["What did Prophet Yusuf (Alaihis Salaam) see in his dream when he was a boy?","Where did his brothers put Yusuf?","What did Yusuf do when his brothers came to Egypt?","Why did Prophet Yaqub (Alaihis Salaam) tell young Prophet Yusuf (Alaihis Salaam) not to tell his brothers about his dream?","What lie did the brothers tell Prophet Yaqub (Alaihis Salaam) when they returned home without Prophet Yusuf (Alaihis Salaam)?","How did Prophet Yusuf (Alaihis Salaam) get out of the well, and where was he taken?","How did the torn shirt show that Prophet Yusuf (Alaihis Salaam) was truthful in the house of Al-Aziz?","What did the king of Egypt see in his dream?","What plan did Prophet Yusuf (Alaihis Salaam) give for the seven good years and the seven hard years?","What lesson do we learn from Prophet Yusuf (Alaihis Salaam) in hard times?"],"qUr":["حضرت یوسف علیہ السلام نے بچپن میں خواب میں کیا دیکھا تھا؟","ان کے بھائیوں نے یوسف کو کہاں ڈال دیا تھا؟","جب ان کے بھائی مصر آئے تو یوسف نے ان کے ساتھ کیا کیا؟","حضرت یعقوب علیہ السلام نے ننھے حضرت یوسف علیہ السلام سے کیوں کہا کہ وہ اپنے بھائیوں کو خواب نہ بتائیں؟","جب بھائی حضرت یوسف علیہ السلام کے بغیر گھر واپس آئے تو انہوں نے حضرت یعقوب علیہ السلام سے کیا جھوٹ بولا؟","حضرت یوسف علیہ السلام کنویں سے کیسے نکلے، اور انہیں کہاں لے جایا گیا؟","العزیز کے گھر میں پھٹی ہوئی قمیض سے کیسے ثابت ہوا کہ حضرت یوسف علیہ السلام سچے تھے؟","مصر کے بادشاہ نے اپنے خواب میں کیا دیکھا تھا؟","حضرت یوسف علیہ السلام نے سات اچھے سالوں اور سات مشکل سالوں کے لیے کیا منصوبہ بتایا؟","مشکل وقت میں حضرت یوسف علیہ السلام سے ہمیں کیا سبق ملتا ہے؟"],"pointsEn":["Prophet Yusuf (Alaihis Salaam) dreamed of eleven stars, the sun, and the moon prostrating to him.","His jealous brothers put him in a deep well and lied to their father.","Travellers took him to Egypt, where he lived in the house of Al-Aziz.","He refused to sin and was put in prison even though he was innocent.","In prison, Allah taught him to explain dreams, and he later explained the king's dream.","He was cleared of blame and put in charge of Egypt's storehouses during the famine.","He forgave his brothers, reunited his family in Egypt, and his childhood dream came true."],"pointsUr":["حضرت یوسف علیہ السلام نے خواب دیکھا کہ گیارہ ستارے، سورج اور چاند ان کے سامنے سجدہ کر رہے ہیں۔","ان کے حسد کرنے والے بھائیوں نے انہیں ایک گہرے کنویں میں ڈال دیا اور اپنے والد سے جھوٹ بولا۔","مسافر انہیں مصر لے گئے، جہاں وہ عزیز کے گھر میں رہے۔","انہوں نے گناہ سے انکار کیا اور بے گناہ ہونے کے باوجود قید خانے میں ڈال دیے گئے۔","قید خانے میں اللہ تعالیٰ نے انہیں خوابوں کی تعبیر سکھائی اور بعد میں انہوں نے بادشاہ کے خواب کی تعبیر بتائی۔","ان کی بے گناہی واضح ہوئی اور قحط کے زمانے میں انہیں مصر کے ذخیرے سنبھالنے کی ذمہ داری ملی۔","انہوں نے اپنے بھائیوں کو معاف کر دیا، اپنے خاندان کو مصر میں ملا دیا اور ان کا بچپن کا خواب پورا ہو گیا۔"]},{"key":"musa","name":"Musa","ar":"موسى","theme":"The Sea Opened","en":["Long ago in Egypt, a cruel king called Pharaoh ruled the land. He treated Bani Israil very badly and even ordered that their newborn baby boys should be killed. At that difficult time, a baby boy named Musa was born. His mother loved him dearly and feared for his life, but Allah inspired her to place him in a basket and set it gently on the river, promising that He would return her son to her and make him one of His messengers.","The basket floated to Pharaoh's palace, where Pharaoh's wife found the baby. Allah put love for him in her heart, and she asked Pharaoh to let them keep him. Musa's sister followed the basket quietly. In the palace, baby Musa refused to feed from any woman, so his sister offered to show them a family who could care for him. In this way Allah returned Musa to his own mother, who was brought to feed him, and her heart was comforted, just as Allah had promised.","Prophet Musa (Alaihis Salaam) grew up strong and wise, but he loved his own people and hated injustice. One day, when he tried to help in a fight, a man died. Prophet Musa (Alaihis Salaam) was deeply sorry, asked Allah to forgive him, and Allah forgave him. Fearing Pharaoh, he left Egypt and travelled to Madyan. There he kindly helped two women water their animals. Their father invited him home, and he stayed and worked for him for some years.","Later, travelling with his family, Prophet Musa (Alaihis Salaam) saw a fire near a mountain and went towards it. In the holy valley of Tuwa, Allah spoke to him and chose him as a prophet. His staff became a moving snake, and his hand came out shining bright white. Prophet Musa (Alaihis Salaam) prayed, “My Lord, expand my chest for me, make my task easy for me, and loosen the knot from my tongue so that people may understand my speech.” Allah also gave him his brother Harun as a helper.","Allah sent Prophet Musa (Alaihis Salaam) and Prophet Harun (Alaihis Salaam) to Pharaoh: worship Allah alone, stop doing wrong, and let Bani Israil go free. Pharaoh was too proud to listen and claimed he was the greatest lord. When Prophet Musa (Alaihis Salaam) showed him Allah's signs, Pharaoh called his best magicians to challenge him. But the magicians saw the truth, fell down in prostration, and believed, even though Pharaoh threatened them. Pharaoh stayed stubborn and became even crueller to the believers.","At last Allah commanded Prophet Musa (Alaihis Salaam) to lead his people out of Egypt by night. Pharaoh chased them with his huge army until Bani Israil stood before the sea. The people cried that they would be caught, but Prophet Musa (Alaihis Salaam) said, “No! My Lord is with me, and He will guide me.” He struck the sea with his staff by Allah's command, and it split into a dry path. Musa and his people crossed safely, and the sea closed over Pharaoh and his army.","After Allah saved them, Prophet Musa (Alaihis Salaam) went to the mountain to receive the Tawrat, the book Allah gave him for his people, while Prophet Harun (Alaihis Salaam) stayed with Bani Israil. Sadly, some people were misled and worshipped a golden calf. When Prophet Musa (Alaihis Salaam) returned, he reminded them that only Allah deserves worship. The people repented, and Allah forgave them. Prophet Musa (Alaihis Salaam) guided Bani Israil with patience, teaching them to worship Allah alone and trust Him always."],"ur":["بہت عرصہ پہلے مصر میں فرعون نامی ایک ظالم بادشاہ حکومت کرتا تھا۔ وہ بنی اسرائیل کے ساتھ بہت برا سلوک کرتا تھا اور اس نے حکم دے دیا تھا کہ ان کے نومولود لڑکوں کو قتل کر دیا جائے۔ اسی مشکل وقت میں موسیٰ نامی ایک بچہ پیدا ہوا۔ ان کی والدہ ان سے بہت محبت کرتی تھیں اور ان کی زندگی کے لیے ڈرتی تھیں، لیکن اللہ تعالیٰ نے ان کے دل میں یہ بات ڈالی کہ بچے کو ٹوکری میں رکھ کر نرمی سے دریا میں بہا دیں، اور وعدہ فرمایا کہ وہ ان کے بیٹے کو ان کی طرف واپس لوٹائے گا اور اسے اپنے رسولوں میں سے بنائے گا۔","ٹوکری بہتی ہوئی فرعون کے محل تک پہنچ گئی، جہاں فرعون کی بیوی نے بچے کو پا لیا۔ اللہ تعالیٰ نے اس کے دل میں بچے کی محبت ڈال دی اور اس نے فرعون سے کہا کہ انہیں اسے اپنے پاس رکھنے دیا جائے۔ حضرت موسیٰ علیہ السلام کی بہن ٹوکری کے پیچھے خاموشی سے جاتی رہی۔ محل میں ننھے موسیٰ نے کسی عورت کا دودھ پینے سے انکار کر دیا تو ان کی بہن نے کہا کہ وہ انہیں ایک ایسے گھر کا پتہ بتا سکتی ہے جو بچے کی دیکھ بھال کرے۔ اس طرح اللہ تعالیٰ نے حضرت موسیٰ علیہ السلام کو ان کی اپنی والدہ کی طرف واپس لوٹا دیا، جنہیں دودھ پلانے کے لیے بلایا گیا، اور ان کا دل مطمئن ہو گیا، جیسا کہ اللہ تعالیٰ نے وعدہ فرمایا تھا۔","حضرت موسیٰ علیہ السلام مضبوط اور سمجھدار جوان ہوئے، لیکن وہ اپنی قوم سے محبت کرتے تھے اور ناانصافی سے نفرت کرتے تھے۔ ایک دن جب انہوں نے ایک لڑائی میں مدد کرنے کی کوشش کی تو ایک آدمی مر گیا۔ حضرت موسیٰ علیہ السلام کو بہت افسوس ہوا، انہوں نے اللہ تعالیٰ سے معافی مانگی اور اللہ تعالیٰ نے انہیں معاف فرما دیا۔ فرعون کے خوف سے وہ مصر سے نکل کر مدین کی طرف چلے گئے۔ وہاں انہوں نے مہربانی سے دو عورتوں کے جانوروں کو پانی پلانے میں مدد کی۔ ان کے والد نے انہیں گھر بلایا اور حضرت موسیٰ علیہ السلام کچھ سال ان کے پاس رہ کر کام کرتے رہے۔","بعد میں اپنے گھر والوں کے ساتھ سفر کرتے ہوئے حضرت موسیٰ علیہ السلام نے ایک پہاڑ کے قریب آگ دیکھی اور اس کی طرف چلے گئے۔ طویٰ کی مقدس وادی میں اللہ تعالیٰ نے ان سے کلام فرمایا اور انہیں نبی چن لیا۔ ان کی لاٹھی چلتا ہوا سانپ بن گئی اور ان کا ہاتھ چمکدار سفید ہو کر نکلا۔ حضرت موسیٰ علیہ السلام نے دعا کی کہ اے میرے رب، میرے لیے میرا سینہ کھول دے، میرے لیے میرا کام آسان کر دے اور میری زبان کی گرہ کھول دے تاکہ لوگ میری بات سمجھ سکیں۔ اللہ تعالیٰ نے ان کے بھائی حضرت ہارون علیہ السلام کو بھی ان کا مددگار بنا دیا۔","اللہ تعالیٰ نے حضرت موسیٰ علیہ السلام اور حضرت ہارون علیہ السلام کو فرعون کے پاس بھیجا کہ صرف اللہ تعالیٰ کی عبادت کرو، ظلم چھوڑ دو اور بنی اسرائیل کو آزاد کر دو۔ فرعون اتنا مغرور تھا کہ اس نے سننے سے انکار کر دیا اور دعویٰ کیا کہ وہ سب سے بڑا رب ہے۔ جب حضرت موسیٰ علیہ السلام نے اسے اللہ تعالیٰ کی نشانیاں دکھائیں تو فرعون نے اپنے بہترین جادوگروں کو مقابلے کے لیے بلایا۔ لیکن جادوگروں نے سچائی دیکھ لی، سجدے میں گر گئے اور ایمان لے آئے، اگرچہ فرعون نے انہیں دھمکی دی۔ فرعون اپنی ضد پر قائم رہا اور ایمان والوں پر اور زیادہ ظلم کرنے لگا۔","آخرکار اللہ تعالیٰ نے حضرت موسیٰ علیہ السلام کو حکم دیا کہ وہ رات کو اپنی قوم کو مصر سے باہر لے جائیں۔ فرعون نے اپنے بڑے لشکر کے ساتھ ان کا پیچھا کیا یہاں تک کہ بنی اسرائیل سمندر کے سامنے کھڑے ہو گئے۔ لوگ پکارے کہ ہم پکڑے جائیں گے، لیکن حضرت موسیٰ علیہ السلام نے کہا کہ ہرگز نہیں، میرا رب میرے ساتھ ہے اور وہ میری رہنمائی فرمائے گا۔ انہوں نے اللہ تعالیٰ کے حکم سے اپنی لاٹھی سمندر پر ماری تو وہ پھٹ کر خشک راستہ بن گیا۔ حضرت موسیٰ علیہ السلام اور ان کی قوم محفوظ طریقے سے پار ہو گئے اور سمندر فرعون اور اس کے لشکر پر بند ہو گیا۔","جب اللہ تعالیٰ نے انہیں بچا لیا تو حضرت موسیٰ علیہ السلام پہاڑ پر گئے تاکہ تورات حاصل کریں، وہ کتاب جو اللہ تعالیٰ نے انہیں ان کی قوم کے لیے عطا فرمائی، جبکہ حضرت ہارون علیہ السلام بنی اسرائیل کے پاس رہے۔ افسوس کہ کچھ لوگ گمراہ ہو گئے اور سونے کے بچھڑے کی عبادت کرنے لگے۔ جب حضرت موسیٰ علیہ السلام واپس آئے تو انہوں نے لوگوں کو یاد دلایا کہ عبادت کے لائق صرف اللہ تعالیٰ ہے۔ لوگوں نے توبہ کی اور اللہ تعالیٰ نے انہیں معاف فرما دیا۔ حضرت موسیٰ علیہ السلام نے صبر کے ساتھ بنی اسرائیل کی رہنمائی کی اور انہیں سکھایا کہ صرف اللہ تعالیٰ کی عبادت کریں اور ہمیشہ اس پر بھروسا کریں۔"],"lessonEn":"Allah protects those who trust Him and He is stronger than every cruel king. We should be brave, speak the truth, and always rely on Allah.","lessonUr":"اللہ ان لوگوں کی حفاظت کرتا ہے جو اس پر بھروسا کرتے ہیں اور وہ ہر ظالم بادشاہ سے زیادہ طاقتور ہے۔ ہمیں بہادر بننا چاہیے، سچ بولنا چاہیے اور ہمیشہ اللہ پر بھروسا کرنا چاہیے۔","refs":["Surah Al-Qasas (28:7-13) — Baby Musa in the basket, found by Pharaoh's family","Surah Al-Qasas (28:14-28) — Musa leaves Egypt, helps the two women in Madyan, and works there","Surah Ta-Ha (20:9-36) — The fire at Tuwa, the staff, the shining hand, Musa's dua, and Harun as helper","Surah Ash-Shu'ara (26:60-66) — The sea parts and Musa and his people are saved","Surah Ta-Ha (20:83-98) — The golden calf while Musa was on the mountain, and his return"],"qEn":["Where did Musa's mother place baby Musa to keep him safe?","What two signs did Allah give to Prophet Musa (Alaihis Salaam) at Tuwa?","How did Prophet Musa (Alaihis Salaam) and his people cross the sea?","Why did the mother of Prophet Musa (Alaihis Salaam) fear for her baby's life in Egypt?","Who found baby Prophet Musa (Alaihis Salaam) at Pharaoh's palace, and what did she ask?","How did Allah return baby Prophet Musa (Alaihis Salaam) to his own mother?","Where did Prophet Musa (Alaihis Salaam) travel after leaving Egypt, and whom did he kindly help there?","What prayer did Prophet Musa (Alaihis Salaam) make when Allah chose him as a prophet in the valley of Tuwa?","What did Pharaoh's magicians do when they saw the truth of Allah's signs?","What lesson did Prophet Musa (Alaihis Salaam) teach his people after some of them worshipped the golden calf?"],"qUr":["حضرت موسیٰ علیہ السلام کی والدہ نے ننھے موسیٰ کو محفوظ رکھنے کے لیے کہاں رکھا تھا؟","اللہ نے طویٰ میں حضرت موسیٰ علیہ السلام کو کون سی دو نشانیاں دیں؟","حضرت موسیٰ علیہ السلام اور ان کے لوگوں نے سمندر کیسے پار کیا؟","مصر میں حضرت موسیٰ علیہ السلام کی والدہ کو اپنے بچے کی جان کا خوف کیوں تھا؟","فرعون کے محل میں ننھے حضرت موسیٰ علیہ السلام کو کس نے پایا، اور اس نے کیا کہا؟","اللہ تعالیٰ نے ننھے حضرت موسیٰ علیہ السلام کو ان کی اپنی والدہ کے پاس کیسے واپس پہنچایا؟","مصر چھوڑنے کے بعد حضرت موسیٰ علیہ السلام کہاں گئے، اور وہاں انہوں نے مہربانی سے کن کی مدد کی؟","جب اللہ تعالیٰ نے وادیِ طویٰ میں حضرت موسیٰ علیہ السلام کو نبی چنا تو انہوں نے کیا دعا کی؟","جب فرعون کے جادوگروں نے اللہ تعالیٰ کی نشانیوں کی سچائی دیکھی تو انہوں نے کیا کیا؟","جب ان کے کچھ لوگوں نے سنہری بچھڑے کی عبادت کی تو حضرت موسیٰ علیہ السلام نے اپنی قوم کو کیا سبق سکھایا؟"],"pointsEn":["Pharaoh was cruel to Bani Israil, so Allah protected baby Musa in a basket on the river.","Musa grew up in Pharaoh's palace, but Allah returned him to his own mother to feed him.","In Madyan, Musa kindly helped two women and learned patience.","At Tuwa, Allah chose Musa as a prophet and gave him the staff and shining hand as signs.","Musa prayed for an easy task and clear speech, and Allah gave him Harun as a helper.","Pharaoh refused the truth, but his magicians believed when they saw Allah's sign.","Allah parted the sea for Musa and his people and saved them from Pharaoh."],"pointsUr":["فرعون بنی اسرائیل پر ظلم کرتا تھا، اس لیے اللہ تعالیٰ نے ننھے موسیٰ کی حفاظت دریا میں ٹوکری کے ذریعے فرمائی۔","حضرت موسیٰ علیہ السلام فرعون کے محل میں بڑے ہوئے، لیکن اللہ تعالیٰ نے انہیں دودھ پلانے کے لیے ان کی اپنی والدہ کی طرف واپس لوٹا دیا۔","مدین میں حضرت موسیٰ علیہ السلام نے مہربانی سے دو عورتوں کی مدد کی اور صبر سیکھا۔","طویٰ میں اللہ تعالیٰ نے حضرت موسیٰ علیہ السلام کو نبی چنا اور لاٹھی اور چمکتا ہاتھ نشانیوں کے طور پر عطا فرمایا۔","حضرت موسیٰ علیہ السلام نے کام کی آسانی اور واضح گفتگو کی دعا کی اور اللہ تعالیٰ نے حضرت ہارون علیہ السلام کو ان کا مددگار بنا دیا۔","فرعون نے سچ ماننے سے انکار کیا، لیکن اس کے جادوگر اللہ تعالیٰ کی نشانی دیکھ کر ایمان لے آئے۔","اللہ تعالیٰ نے حضرت موسیٰ علیہ السلام اور ان کی قوم کے لیے سمندر پھاڑ دیا اور انہیں فرعون سے بچا لیا۔"]},{"key":"dawud","name":"Dawud","ar":"داود","theme":"The Brave King","en":["Long ago, after the time of Prophet Musa (Alaihis Salaam), the people of Bani Israil asked for a king to lead them against their enemies. Allah chose a man named Talut and gave him knowledge and strength. Allah tested Talut's soldiers at a river, and only a small number of patient believers remained, trusting that Allah helps the patient.","Among the believers was a young man named Dawud. He was brave and kind, loved Allah very much, and had spent his days looking after sheep and remembering Allah. Ahead stood Jalut, a huge, strong enemy leader, with his large army. Some soldiers felt afraid, but the true believers prayed, “Our Lord, pour patience upon us, make our feet firm, and help us against the disbelieving people.” By Allah's permission, the small army defeated the large one, and young Dawud killed Jalut. Allah then gave Prophet Dawud (Alaihis Salaam) kingdom and wisdom.","Allah made Prophet Dawud (Alaihis Salaam) both a prophet and a king over Bani Israil. He ruled with fairness and justice, listening carefully before judging between people. Allah gave him a holy book called the Zabur, full of praise and guidance. Even though he was a king with a palace and an army, Prophet Dawud (Alaihis Salaam) never forgot Allah. He prayed often, thanked Allah for every blessing, and reminded his people that all power and honour come only from Allah.","Prophet Dawud (Alaihis Salaam) had a very beautiful voice. When he recited the Zabur and praised Allah, Allah made the mountains and the birds join him in glorifying Allah, morning and evening. Allah also softened iron for Prophet Dawud (Alaihis Salaam) and taught him to make strong coats of armour, linking the rings carefully, so people could be protected in battle. He worked with his own hands and taught others to work well and thank Allah.","One day, two men came to Prophet Dawud (Alaihis Salaam) with a dispute about sheep. One had many sheep and wanted his brother's single sheep as well. Prophet Dawud (Alaihis Salaam) judged this was unfair, and then realised Allah was testing him. At once he turned to Allah, asked forgiveness, and bowed in humility. Allah forgave him and reminded him to judge with truth and not follow his own desires. Even a great king and prophet quickly turns back to Allah whenever he feels he may have fallen short.","Prophet Dawud (Alaihis Salaam) also judged a case about sheep that had wandered at night and damaged another man's crops. Allah gave his young son, Prophet Sulayman (Alaihis Salaam), a wise understanding of that case, and Allah says He gave both of them judgement and knowledge. Prophet Dawud (Alaihis Salaam) was not proud or jealous; he was happy Allah had blessed his son with wisdom. He taught his family to worship Allah and be grateful. Later, Prophet Sulayman (Alaihis Salaam) inherited the kingdom and continued guiding the people to Allah.","Prophet Dawud (Alaihis Salaam) stayed humble and grateful all his life, even though he was a king. He was brave when his people were afraid, fair when he judged, and quick to ask Allah's forgiveness. His beautiful voice praised Allah, and the mountains and birds praised Allah with him. His story teaches us that victory comes from Allah, not from size or strength alone. It teaches us to trust Allah, be brave and fair, and thank Him for every gift."],"ur":["بہت عرصہ پہلے، حضرت موسیٰ علیہ السلام کے زمانے کے بعد، بنی اسرائیل کے لوگوں نے ایک بادشاہ مانگا جو دشمنوں کے مقابلے میں ان کی رہنمائی کرے۔ اللہ تعالیٰ نے طالوت نامی ایک آدمی کو چنا اور اسے علم اور طاقت عطا فرمائی۔ اللہ تعالیٰ نے طالوت کے سپاہیوں کو ایک دریا پر آزمایا اور صرف تھوڑے سے صبر کرنے والے ایمان والے باقی رہ گئے، جنہیں بھروسا تھا کہ اللہ تعالیٰ صبر کرنے والوں کی مدد کرتا ہے۔","ان ایمان والوں میں داؤد نامی ایک نوجوان بھی تھا۔ وہ بہادر اور مہربان تھا، اللہ تعالیٰ سے بہت محبت کرتا تھا اور اس نے اپنے دن بھیڑوں کی دیکھ بھال کرتے اور اللہ تعالیٰ کو یاد کرتے گزارے تھے۔ سامنے جالوت کھڑا تھا، جو ایک بہت بڑا اور طاقتور دشمن سردار تھا، اور اس کا بڑا لشکر بھی ساتھ تھا۔ کچھ سپاہی ڈر گئے، لیکن سچے ایمان والوں نے دعا کی کہ اے ہمارے رب، ہم پر صبر انڈیل دے، ہمارے قدم جما دے اور کافر قوم کے مقابلے میں ہماری مدد فرما۔ اللہ تعالیٰ کے حکم سے چھوٹے لشکر نے بڑے لشکر کو شکست دے دی اور نوجوان داؤد نے جالوت کو قتل کر دیا۔ پھر اللہ تعالیٰ نے حضرت داؤد علیہ السلام کو بادشاہت اور حکمت عطا فرمائی۔","اللہ تعالیٰ نے حضرت داؤد علیہ السلام کو بنی اسرائیل پر نبی اور بادشاہ دونوں بنایا۔ وہ انصاف کے ساتھ حکومت کرتے تھے اور لوگوں کے درمیان فیصلہ کرنے سے پہلے غور سے بات سنتے تھے۔ اللہ تعالیٰ نے انہیں زبور نامی ایک مقدس کتاب عطا فرمائی، جو حمد اور ہدایت سے بھری ہوئی تھی۔ اگرچہ وہ محل اور لشکر والے بادشاہ تھے، پھر بھی حضرت داؤد علیہ السلام اللہ تعالیٰ کو کبھی نہیں بھولے۔ وہ اکثر دعا کرتے، ہر نعمت پر اللہ تعالیٰ کا شکر ادا کرتے اور اپنی قوم کو یاد دلاتے کہ ساری طاقت اور عزت صرف اللہ تعالیٰ کی طرف سے ہے۔","حضرت داؤد علیہ السلام کی آواز بہت خوبصورت تھی۔ جب وہ زبور کی تلاوت کرتے اور اللہ تعالیٰ کی حمد بیان کرتے تو اللہ تعالیٰ پہاڑوں اور پرندوں کو بھی صبح و شام ان کے ساتھ اپنی تسبیح بیان کرنے میں شامل کر دیتا تھا۔ اللہ تعالیٰ نے حضرت داؤد علیہ السلام کے لیے لوہے کو بھی نرم کر دیا اور انہیں مضبوط زرہیں بنانا سکھایا، جن کے حلقے احتیاط سے جوڑے جاتے تھے، تاکہ جنگ میں لوگوں کی حفاظت ہو سکے۔ وہ اپنے ہاتھوں سے کام کرتے تھے اور دوسروں کو بھی سکھاتے تھے کہ اچھی طرح کام کریں اور اللہ تعالیٰ کا شکر ادا کریں۔","ایک دن دو آدمی بھیڑوں کے ایک جھگڑے کے بارے میں حضرت داؤد علیہ السلام کے پاس آئے۔ ایک کے پاس بہت سی بھیڑیں تھیں اور وہ اپنے بھائی کی اکلوتی بھیڑ بھی چاہتا تھا۔ حضرت داؤد علیہ السلام نے فیصلہ کیا کہ یہ ناانصافی ہے اور پھر انہیں احساس ہوا کہ اللہ تعالیٰ انہیں آزما رہا ہے۔ فوراً وہ اللہ تعالیٰ کی طرف متوجہ ہوئے، معافی مانگی اور عاجزی کے ساتھ جھک گئے۔ اللہ تعالیٰ نے انہیں معاف فرما دیا اور یاد دلایا کہ حق کے ساتھ فیصلہ کریں اور اپنی خواہشات کی پیروی نہ کریں۔ ایک عظیم بادشاہ اور نبی بھی جب محسوس کرے کہ اس سے کوئی کمی رہ گئی ہے تو فوراً اللہ تعالیٰ کی طرف لوٹ آتا ہے۔","حضرت داؤد علیہ السلام نے ایک ایسے معاملے کا بھی فیصلہ کیا جس میں بھیڑیں رات کو بھٹک کر دوسرے آدمی کی فصل کو نقصان پہنچا گئی تھیں۔ اللہ تعالیٰ نے ان کے نوجوان بیٹے حضرت سلیمان علیہ السلام کو اس معاملے کی دانشمندانہ سمجھ عطا فرمائی اور اللہ تعالیٰ فرماتا ہے کہ اس نے دونوں کو فیصلے کی صلاحیت اور علم عطا فرمایا تھا۔ حضرت داؤد علیہ السلام مغرور یا حسد کرنے والے نہیں تھے، وہ خوش ہوئے کہ اللہ تعالیٰ نے ان کے بیٹے کو حکمت سے نوازا ہے۔ انہوں نے اپنے خاندان کو سکھایا کہ اللہ تعالیٰ کی عبادت کریں اور شکر گزار بنیں۔ بعد میں حضرت سلیمان علیہ السلام بادشاہت کے وارث بنے اور لوگوں کو اللہ تعالیٰ کی طرف بلاتے رہے۔","حضرت داؤد علیہ السلام ساری زندگی عاجز اور شکر گزار رہے، اگرچہ وہ بادشاہ تھے۔ جب ان کی قوم ڈری ہوئی تھی تو وہ بہادر تھے، جب فیصلہ کرتے تو انصاف کرتے تھے اور وہ جلدی اللہ تعالیٰ سے معافی مانگ لیتے تھے۔ ان کی خوبصورت آواز اللہ تعالیٰ کی حمد بیان کرتی تھی اور پہاڑ اور پرندے ان کے ساتھ اللہ تعالیٰ کی حمد بیان کرتے تھے۔ ان کی کہانی ہمیں سکھاتی ہے کہ فتح اللہ تعالیٰ کی طرف سے آتی ہے، صرف قد یا طاقت سے نہیں۔ یہ ہمیں سکھاتی ہے کہ ہم اللہ تعالیٰ پر بھروسا کریں، بہادر اور انصاف پسند بنیں اور ہر نعمت پر اس کا شکر ادا کریں۔"],"lessonEn":"Trust Allah and be brave, even when a problem looks very big. Be fair to others and thank Allah for every gift He gives you.","lessonUr":"اللہ پر بھروسا کرو اور بہادر بنو، چاہے مسئلہ کتنا ہی بڑا کیوں نہ لگے۔ دوسروں کے ساتھ انصاف کرو اور اللہ کی ہر نعمت پر اس کا شکر ادا کرو۔","refs":["Surah Al-Baqarah (2:246-251) — Talut's army, the believers' dua, and Dawud defeated Jalut","Surah Saba (34:10-11) — Mountains and birds glorified Allah with Dawud, and he made armour","Surah Al-Anbiya (21:78-79) — The crop case, and Allah gave Dawud understanding and made the mountains and birds glorify with him","Surah Sad (38:17-26) — Dawud's worship, the dispute of the two men, and his seeking forgiveness"],"qEn":["Who did Prophet Dawud (Alaihis Salaam) defeat?","What holy book did Allah give to Prophet Dawud (Alaihis Salaam)?","What glorified Allah along with Prophet Dawud (Alaihis Salaam)?","Who did Allah choose as king to lead Bani Israil, and how were his soldiers tested?","What did the true believers pray before facing Jalut and his large army?","How did Prophet Dawud (Alaihis Salaam) rule as king over Bani Israil?","What skill did Allah teach Prophet Dawud (Alaihis Salaam) with iron?","What did Prophet Dawud (Alaihis Salaam) do when he realised Allah was testing him in the dispute about the sheep?","How did Prophet Dawud (Alaihis Salaam) feel when Allah gave his young son Prophet Sulayman (Alaihis Salaam) a wise understanding of the crops case?","What lesson does the story of Prophet Dawud (Alaihis Salaam) teach us about victory?"],"qUr":["حضرت داؤد علیہ السلام نے کس کو شکست دی تھی؟","اللہ نے حضرت داؤد علیہ السلام کو کون سی مقدس کتاب عطا فرمائی تھی؟","حضرت داؤد علیہ السلام کے ساتھ کون اللہ کی تسبیح بیان کرتے تھے؟","اللہ تعالیٰ نے بنی اسرائیل کی قیادت کے لیے کسے بادشاہ چنا، اور اس کے سپاہیوں کا امتحان کیسے ہوا؟","جالوت اور اس کی بڑی فوج کا سامنا کرنے سے پہلے سچے مومنوں نے کیا دعا کی؟","حضرت داؤد علیہ السلام نے بنی اسرائیل کے بادشاہ کے طور پر کیسے حکومت کی؟","اللہ تعالیٰ نے حضرت داؤد علیہ السلام کو لوہے کے ساتھ کیا ہنر سکھایا؟","جب حضرت داؤد علیہ السلام کو احساس ہوا کہ بھیڑوں کے جھگڑے میں اللہ تعالیٰ ان کا امتحان لے رہا ہے تو انہوں نے کیا کیا؟","جب اللہ تعالیٰ نے ان کے نوجوان بیٹے حضرت سلیمان علیہ السلام کو فصل والے مقدمے کی سمجھ عطا کی تو حضرت داؤد علیہ السلام نے کیسا محسوس کیا؟","حضرت داؤد علیہ السلام کی کہانی ہمیں فتح کے بارے میں کیا سبق سکھاتی ہے؟"],"pointsEn":["Talut's small army of patient believers trusted Allah against a much larger army.","Young Dawud defeated the mighty Jalut by Allah's permission.","Allah made Dawud a prophet and king and gave him the Zabur.","Dawud judged his people with fairness and always thanked Allah.","The mountains and birds glorified Allah along with Dawud's beautiful voice.","Allah softened iron for Dawud so he could make strong armour.","When tested, Dawud quickly asked Allah's forgiveness and stayed humble."],"pointsUr":["طالوت کے صبر کرنے والے ایمان والوں کے چھوٹے لشکر نے بہت بڑے لشکر کے مقابلے میں اللہ تعالیٰ پر بھروسا کیا۔","نوجوان داؤد نے اللہ تعالیٰ کے حکم سے طاقتور جالوت کو شکست دی۔","اللہ تعالیٰ نے حضرت داؤد علیہ السلام کو نبی اور بادشاہ بنایا اور انہیں زبور عطا فرمائی۔","حضرت داؤد علیہ السلام اپنی قوم کے درمیان انصاف سے فیصلہ کرتے تھے اور ہمیشہ اللہ تعالیٰ کا شکر ادا کرتے تھے۔","پہاڑ اور پرندے حضرت داؤد علیہ السلام کی خوبصورت آواز کے ساتھ اللہ تعالیٰ کی تسبیح بیان کرتے تھے۔","اللہ تعالیٰ نے حضرت داؤد علیہ السلام کے لیے لوہے کو نرم کر دیا تاکہ وہ مضبوط زرہیں بنا سکیں۔","آزمائش کے وقت حضرت داؤد علیہ السلام نے فوراً اللہ تعالیٰ سے معافی مانگی اور عاجز رہے۔"]},{"key":"sulayman","name":"Sulayman","ar":"سليمان","theme":"The Wise King","en":["Prophet Sulayman (Alaihis Salaam) was the son of Prophet Dawud (Alaihis Salaam). Even when young, Allah gave him wisdom. Allah gave him a wise way to settle a case about sheep that damaged a man's crops. After Prophet Dawud (Alaihis Salaam), Allah made Sulayman a prophet and a great king. He prayed, “My Lord, forgive me and grant me a kingdom such as will not belong to anyone after me.” Allah answered his dua.","Allah taught Prophet Sulayman (Alaihis Salaam) the language of birds and animals. One day, marching with his huge army through a valley of ants, he heard a little ant warn the others: “O ants, enter your homes, so that Sulayman and his army do not crush you without knowing.” Prophet Sulayman (Alaihis Salaam) smiled, thanked Allah for His blessings on him and his parents, and prayed to do righteous deeds. He was careful not to harm even the smallest creatures.","One day, Prophet Sulayman (Alaihis Salaam) could not find the hoopoe bird in his army. When it returned, it brought surprising news from a faraway land called Saba. Its queen, Bilqis, had a great throne, but she and her people worshipped the sun instead of Allah. Prophet Sulayman (Alaihis Salaam) listened carefully and gave the hoopoe a letter inviting her and her people to submit to Allah.","Bilqis did not want war, so she sent Prophet Sulayman (Alaihis Salaam) a gift. He refused it, saying what Allah had given him was better than their wealth, and he only wanted them to worship Allah alone. Then he asked who could bring her throne before she arrived. By Allah's power, one who had knowledge of the Book brought it in the blink of an eye. Prophet Sulayman (Alaihis Salaam) said this was Allah's favour, testing whether he would be grateful.","When Queen Bilqis arrived, her throne had been slightly changed to see if she would recognise it. She said it was as if it were her own, and she had already submitted to Allah. Then she entered the palace. Seeing its smooth floor, she thought it was water and lifted her dress a little. Prophet Sulayman (Alaihis Salaam) told her it was a palace paved with glass. Then the queen understood completely and said, “My Lord, I have wronged myself, and I submit with Sulayman to Allah, Lord of the worlds.” A whole kingdom was guided to worship Allah alone.","By Allah's permission, the wind obeyed Prophet Sulayman (Alaihis Salaam), and Allah made a spring of molten copper flow for him. The jinn worked for him, building great buildings, large basins like pools, and heavy cooking pots. Even with all this power, he never became proud, knowing every blessing came only from Allah.","When Prophet Sulayman (Alaihis Salaam) died, he was leaning on his staff, and the jinn working for him did not know he had passed away. They kept working until a small creature of the earth ate through his staff and he fell. This showed that only Allah knows the unseen. Prophet Sulayman (Alaihis Salaam) used his kingdom to guide people to Allah. His life teaches us gratitude, kindness to the smallest creatures, and that all power belongs to Allah."],"ur":["حضرت سلیمان علیہ السلام حضرت داؤد علیہ السلام کے بیٹے تھے۔ کم عمری میں ہی اللہ تعالیٰ نے انہیں حکمت عطا فرمائی۔ اللہ تعالیٰ نے انہیں فصل کو نقصان پہنچانے والی بھیڑوں کے معاملے کو حل کرنے کا دانشمندانہ طریقہ سمجھایا۔ حضرت داؤد علیہ السلام کے بعد اللہ تعالیٰ نے حضرت سلیمان علیہ السلام کو نبی اور ایک عظیم بادشاہ بنایا۔ انہوں نے دعا کی کہ اے میرے رب، مجھے معاف فرما اور مجھے ایسی بادشاہت عطا فرما جو میرے بعد کسی کو نہ ملے۔ اللہ تعالیٰ نے ان کی دعا قبول فرمائی۔","اللہ تعالیٰ نے حضرت سلیمان علیہ السلام کو پرندوں اور جانوروں کی زبان سکھائی۔ ایک دن اپنے بڑے لشکر کے ساتھ چیونٹیوں کی وادی سے گزرتے ہوئے انہوں نے ایک چھوٹی چیونٹی کو دوسری چیونٹیوں سے کہتے سنا کہ اے چیونٹیو، اپنے گھروں میں داخل ہو جاؤ تاکہ سلیمان اور ان کا لشکر انجانے میں تمہیں نہ کچل دے۔ حضرت سلیمان علیہ السلام مسکرائے، اپنے اوپر اور اپنے والدین پر اللہ تعالیٰ کی نعمتوں کا شکر ادا کیا اور نیک کام کرنے کی دعا کی۔ وہ سب سے چھوٹی مخلوق کو بھی نقصان نہ پہنچانے کا خیال رکھتے تھے۔","ایک دن حضرت سلیمان علیہ السلام کو اپنے لشکر میں ہدہد پرندہ نہ ملا۔ جب وہ واپس آیا تو سبا نامی ایک دور دراز ملک کی حیران کن خبر لایا۔ وہاں کی ملکہ بلقیس کے پاس ایک عظیم تخت تھا، لیکن وہ اور اس کی قوم اللہ تعالیٰ کے بجائے سورج کی عبادت کرتے تھے۔ حضرت سلیمان علیہ السلام نے غور سے بات سنی اور ہدہد کو ایک خط دیا جس میں اسے اور اس کی قوم کو اللہ تعالیٰ کی فرمانبرداری کی دعوت دی گئی تھی۔","بلقیس جنگ نہیں چاہتی تھی، اس لیے اس نے حضرت سلیمان علیہ السلام کو ایک تحفہ بھیجا۔ انہوں نے اسے قبول کرنے سے انکار کر دیا اور فرمایا کہ جو کچھ اللہ تعالیٰ نے انہیں دیا ہے وہ ان کے مال سے بہتر ہے اور وہ صرف یہ چاہتے ہیں کہ وہ صرف اللہ تعالیٰ کی عبادت کریں۔ پھر انہوں نے پوچھا کہ ملکہ کے آنے سے پہلے اس کا تخت کون لا سکتا ہے۔ اللہ تعالیٰ کی قدرت سے کتاب کا علم رکھنے والے ایک شخص نے پلک جھپکنے میں تخت لا حاضر کیا۔ حضرت سلیمان علیہ السلام نے فرمایا کہ یہ اللہ تعالیٰ کا فضل ہے، جو آزماتا ہے کہ وہ شکر کرتے ہیں یا نہیں۔","جب ملکہ بلقیس آئی تو اس کے تخت میں تھوڑی تبدیلی کر دی گئی تھی تاکہ دیکھا جائے کہ وہ اسے پہچانتی ہے یا نہیں۔ اس نے کہا کہ یہ گویا اس کا اپنا تخت ہے اور وہ پہلے ہی اللہ تعالیٰ کے سامنے جھک چکی ہے۔ پھر وہ محل میں داخل ہوئی۔ محل کا ہموار فرش دیکھ کر اسے پانی سمجھا اور اپنا لباس تھوڑا اٹھا لیا۔ حضرت سلیمان علیہ السلام نے بتایا کہ یہ شیشے سے بنا ہوا محل ہے۔ تب ملکہ کو پوری طرح سمجھ آ گئی اور اس نے کہا کہ اے میرے رب، میں نے اپنی جان پر ظلم کیا اور میں سلیمان کے ساتھ تمام جہانوں کے رب اللہ تعالیٰ کے سامنے جھکتی ہوں۔ اس طرح ایک پوری بادشاہت کو صرف اللہ تعالیٰ کی عبادت کی رہنمائی مل گئی۔","اللہ تعالیٰ کے حکم سے ہوا حضرت سلیمان علیہ السلام کی فرمانبردار تھی اور اللہ تعالیٰ نے ان کے لیے پگھلے ہوئے تانبے کا چشمہ بہا دیا۔ جن ان کے لیے کام کرتے تھے اور بڑی عمارتیں، تالابوں جیسے بڑے حوض اور بھاری دیگیں بناتے تھے۔ اتنی طاقت کے باوجود وہ کبھی مغرور نہیں ہوئے، کیونکہ وہ جانتے تھے کہ ہر نعمت صرف اللہ تعالیٰ کی طرف سے ہے۔","جب حضرت سلیمان علیہ السلام کا انتقال ہوا تو وہ اپنے عصا کے سہارے کھڑے تھے اور ان کے لیے کام کرنے والے جنوں کو معلوم نہیں تھا کہ وہ وفات پا چکے ہیں۔ وہ کام کرتے رہے یہاں تک کہ زمین کے ایک چھوٹے سے کیڑے نے ان کا عصا کھا لیا اور وہ گر گئے۔ اس سے معلوم ہوا کہ غیب صرف اللہ تعالیٰ جانتا ہے۔ حضرت سلیمان علیہ السلام نے اپنی بادشاہت کو لوگوں کو اللہ تعالیٰ کی طرف بلانے کے لیے استعمال کیا۔ ان کی زندگی ہمیں شکر گزاری، سب سے چھوٹی مخلوق کے ساتھ مہربانی اور یہ سکھاتی ہے کہ ساری طاقت اللہ تعالیٰ کی ہے۔"],"lessonEn":"Thank Allah for every blessing and never become proud of what He gives you. Be kind to all creatures, even the very smallest ones.","lessonUr":"ہر نعمت پر اللہ کا شکر ادا کرو اور جو کچھ وہ تمہیں دے اس پر کبھی مغرور نہ ہو۔ تمام مخلوق کے ساتھ مہربانی کرو، چاہے وہ کتنی ہی چھوٹی کیوں نہ ہو۔","refs":["Surah An-Naml (27:15-19) — Sulayman understood birds and animals, and heard the ant's warning","Surah An-Naml (27:20-44) — The hoopoe, the land of Saba, the throne, and Queen Bilqis","Surah Saba (34:12-14) — The wind and jinn worked for Sulayman, and his death leaning on his staff","Surah Sad (38:35-40) — Sulayman's dua for a kingdom unlike any other"],"qEn":["Whose son was Prophet Sulayman (Alaihis Salaam)?","What did the little ant tell the other ants?","Which bird brought news of the land of Saba?","What prayer did Prophet Sulayman (Alaihis Salaam) make for his kingdom, and how did Allah answer it?","Why did Prophet Sulayman (Alaihis Salaam) smile after hearing the ant in the valley?","Whom did Queen Bilqis and her people worship, and what did the letter of Prophet Sulayman (Alaihis Salaam) invite them to do?","Why did Prophet Sulayman (Alaihis Salaam) refuse the gift sent by Queen Bilqis?","How quickly was the throne of Queen Bilqis brought to Prophet Sulayman (Alaihis Salaam), and by whose power?","What did Queen Bilqis think the palace floor was, and what was it really made of?","What happened when Prophet Sulayman (Alaihis Salaam) died while leaning on his staff?"],"qUr":["حضرت سلیمان علیہ السلام کس کے بیٹے تھے؟","چھوٹی چیونٹی نے دوسری چیونٹیوں سے کیا کہا تھا؟","کون سا پرندہ سبا کے ملک کی خبر لایا تھا؟","حضرت سلیمان علیہ السلام نے اپنی بادشاہت کے لیے کیا دعا کی، اور اللہ تعالیٰ نے اس کا جواب کیسے دیا؟","وادی میں چیونٹی کی بات سن کر حضرت سلیمان علیہ السلام کیوں مسکرائے؟","ملکہ بلقیس اور اس کی قوم کس کی عبادت کرتے تھے، اور حضرت سلیمان علیہ السلام کے خط نے انہیں کس بات کی دعوت دی؟","حضرت سلیمان علیہ السلام نے ملکہ بلقیس کا بھیجا ہوا تحفہ کیوں قبول نہیں کیا؟","ملکہ بلقیس کا تخت حضرت سلیمان علیہ السلام کے پاس کتنی جلدی لایا گیا، اور کس کی قدرت سے؟","ملکہ بلقیس نے محل کے فرش کو کیا سمجھا، اور وہ اصل میں کس چیز سے بنا تھا؟","جب حضرت سلیمان علیہ السلام اپنے عصا کے سہارے کھڑے ہوئے وفات پا گئے تو کیا ہوا؟"],"pointsEn":["Sulayman was the son of Dawud and was given wisdom from a young age.","Allah taught Sulayman the language of birds and animals.","He heard a little ant warn the others, smiled, and thanked Allah.","The hoopoe brought news of Saba, where Queen Bilqis and her people worshipped the sun.","Sulayman invited Bilqis to worship Allah alone and refused her gift of wealth.","Bilqis understood the truth and submitted to Allah, Lord of the worlds.","The wind and jinn worked for Sulayman, yet he stayed grateful and humble."],"pointsUr":["حضرت سلیمان علیہ السلام حضرت داؤد علیہ السلام کے بیٹے تھے اور انہیں کم عمری میں ہی حکمت عطا فرمائی گئی۔","اللہ تعالیٰ نے حضرت سلیمان علیہ السلام کو پرندوں اور جانوروں کی زبان سکھائی۔","انہوں نے ایک چھوٹی چیونٹی کو دوسروں کو خبردار کرتے سنا، مسکرائے اور اللہ تعالیٰ کا شکر ادا کیا۔","ہدہد سبا کی خبر لایا، جہاں ملکہ بلقیس اور اس کی قوم سورج کی عبادت کرتے تھے۔","حضرت سلیمان علیہ السلام نے بلقیس کو صرف اللہ تعالیٰ کی عبادت کی دعوت دی اور اس کے مال کے تحفے کو قبول کرنے سے انکار کر دیا۔","بلقیس نے سچائی سمجھ لی اور تمام جہانوں کے رب اللہ تعالیٰ کے سامنے جھک گئی۔","ہوا اور جن حضرت سلیمان علیہ السلام کے لیے کام کرتے تھے، پھر بھی وہ شکر گزار اور عاجز رہے۔"]},{"key":"yunus","name":"Yunus","ar":"يونس","theme":"The Big Fish","en":["Prophet Yunus (Alaihis Salaam) was sent by Allah to the people of a city called Nineveh. He called them again and again to worship Allah alone, leave their wrong ways, and ask Allah for forgiveness. But the people would not listen. They turned away from the truth, and their refusal made Prophet Yunus (Alaihis Salaam) very upset. After calling them for a long time, he left the city in anger before Allah gave him permission to go. A prophet must wait for Allah's command, and this was his mistake.","He went to the sea and boarded a ship full of people and goods. When the ship reached deep water, a great storm rose and huge waves tossed it about. The people feared the ship would sink. To make it lighter, they drew lots to choose who would be thrown into the sea. The lot fell on Prophet Yunus (Alaihis Salaam), and when they drew again, it fell on him again. So he was thrown into the dark, deep water, far from shore, with no helper except Allah.","Allah sent a huge fish, and it swallowed Prophet Yunus (Alaihis Salaam) whole, without harming him. Inside the fish it was completely dark: the darkness of the night, the darkness of the deep sea, and the darkness inside the fish. There, Prophet Yunus (Alaihis Salaam) remembered Allah. He knew he had made a mistake by leaving before Allah's permission, and he blamed no one else. With a sincere, humble heart, he called out to Allah with a beautiful dua that Muslims still love to say today:","Allah heard his dua and forgave him, for He is Most Merciful to those who turn back to Him. Allah commanded the fish to bring Prophet Yunus (Alaihis Salaam) safely to shore, and it cast him onto the land. He was weak and ill, so Allah caused a plant with big, wide leaves to grow over him. It gave him shade and comfort while he rested, until his strength returned. Allah cared for His prophet in the darkness of the sea and in his weakness on the shore, showing that His mercy reaches everywhere.","When Prophet Yunus (Alaihis Salaam) was well again, Allah sent him back to Nineveh. This time something wonderful happened. The people believed in Allah, left their wrong ways, and turned to Him sincerely. Allah removed the punishment coming to them and blessed them with a good life for a time. They were a very large people, one hundred thousand or even more, and their belief was a great mercy from Allah. Prophet Yunus (Alaihis Salaam) was happy to see his people guided at last, and he learned how important patience is.","The story of Prophet Yunus (Alaihis Salaam) teaches us to be patient and never give up too quickly, even when people do not listen. When we make a mistake, we should not hide it or blame others; we should turn back to Allah at once, just as he did in the darkness. Allah hears our dua everywhere, even in the darkest, loneliest place, and forgives those who ask sincerely. And when people truly believe and change their ways, Allah blesses them with His mercy, just as He blessed the people of Nineveh."],"ur":["حضرت یونس علیہ السلام کو اللہ تعالیٰ نے نینویٰ نامی شہر کے لوگوں کی طرف بھیجا۔ آپ بار بار انہیں صرف اللہ تعالیٰ کی عبادت کرنے، اپنے غلط طریقے چھوڑنے اور اللہ تعالیٰ سے معافی مانگنے کی دعوت دیتے رہے۔ لیکن لوگ آپ کی بات نہیں مانتے تھے۔ وہ سچ سے منہ موڑے رہے اور ان کے انکار سے حضرت یونس علیہ السلام بہت ناراض ہوئے۔ لمبے عرصے تک دعوت دینے کے بعد آپ اللہ تعالیٰ کی اجازت ملنے سے پہلے ہی غصے میں شہر سے نکل گئے۔ نبی کو اللہ تعالیٰ کے حکم کا انتظار کرنا چاہیے اور یہی آپ کی غلطی تھی۔","آپ سمندر کی طرف گئے اور ایک کشتی میں سوار ہوئے جس میں بہت سے لوگ اور سامان تھا۔ جب کشتی گہرے پانی میں پہنچی تو ایک بڑا طوفان اٹھا اور بڑی بڑی لہریں اسے ادھر ادھر پھینکنے لگیں۔ لوگوں کو ڈر ہوا کہ کشتی ڈوب جائے گی۔ اسے ہلکا کرنے کے لیے انہوں نے قرعہ ڈالا کہ کسے سمندر میں پھینکا جائے۔ قرعہ حضرت یونس علیہ السلام کے نام نکلا اور جب انہوں نے دوبارہ قرعہ ڈالا تو پھر بھی آپ ہی کے نام نکلا۔ چنانچہ آپ کو گہرے تاریک پانی میں پھینک دیا گیا، کنارے سے بہت دور، جہاں اللہ تعالیٰ کے سوا کوئی مددگار نہیں تھا۔","اللہ تعالیٰ نے ایک بہت بڑی مچھلی بھیجی جس نے حضرت یونس علیہ السلام کو بغیر نقصان پہنچائے پورا نگل لیا۔ مچھلی کے اندر مکمل اندھیرا تھا: رات کا اندھیرا، گہرے سمندر کا اندھیرا اور مچھلی کے اندر کا اندھیرا۔ وہاں حضرت یونس علیہ السلام نے اللہ تعالیٰ کو یاد کیا۔ آپ کو معلوم تھا کہ آپ نے اللہ تعالیٰ کی اجازت سے پہلے نکل کر غلطی کی ہے اور آپ نے کسی اور کو الزام نہیں دیا۔ سچے اور عاجز دل کے ساتھ آپ نے اللہ تعالیٰ کو ایک خوبصورت دعا کے ساتھ پکارا جو مسلمان آج بھی محبت سے پڑھتے ہیں:","اللہ تعالیٰ نے آپ کی دعا سن لی اور آپ کو معاف فرما دیا، کیونکہ وہ ان لوگوں پر بہت مہربان ہے جو اس کی طرف لوٹ آتے ہیں۔ اللہ تعالیٰ نے مچھلی کو حکم دیا کہ وہ حضرت یونس علیہ السلام کو بحفاظت کنارے تک پہنچا دے اور مچھلی نے آپ کو خشکی پر ڈال دیا۔ آپ کمزور اور بیمار تھے، اس لیے اللہ تعالیٰ نے آپ کے اوپر بڑے چوڑے پتوں والا ایک پودا اگا دیا۔ اس نے آپ کو سایہ اور آرام دیا جب آپ آرام کرتے رہے، یہاں تک کہ آپ کی طاقت واپس آ گئی۔ اللہ تعالیٰ نے اپنے نبی کی سمندر کی تاریکی میں بھی حفاظت فرمائی اور کنارے کی کمزوری میں بھی، جس سے معلوم ہوتا ہے کہ اس کی رحمت ہر جگہ پہنچتی ہے۔","جب حضرت یونس علیہ السلام دوبارہ ٹھیک ہو گئے تو اللہ تعالیٰ نے آپ کو نینویٰ واپس بھیجا۔ اس مرتبہ ایک حیران کن بات ہوئی۔ لوگ اللہ تعالیٰ پر ایمان لے آئے، اپنے غلط طریقے چھوڑ دیے اور سچے دل سے اس کی طرف متوجہ ہوئے۔ اللہ تعالیٰ نے ان پر آنے والا عذاب ٹال دیا اور انہیں کچھ عرصے کے لیے اچھی زندگی کی برکت عطا فرمائی۔ وہ بہت بڑی قوم تھی، ایک لاکھ یا اس سے بھی زیادہ، اور ان کا ایمان لانا اللہ تعالیٰ کی بڑی رحمت تھی۔ حضرت یونس علیہ السلام اپنی قوم کو آخرکار ہدایت پاتے دیکھ کر خوش ہوئے اور آپ نے سیکھا کہ صبر کتنا ضروری ہے۔","حضرت یونس علیہ السلام کی کہانی ہمیں سکھاتی ہے کہ ہم صبر کریں اور جلدی ہمت نہ ہاریں، چاہے لوگ ہماری بات نہ سنیں۔ جب ہم سے غلطی ہو جائے تو ہمیں اسے چھپانا یا دوسروں کو الزام دینا نہیں چاہیے، بلکہ فوراً اللہ تعالیٰ کی طرف لوٹنا چاہیے، جیسا کہ آپ نے تاریکی میں کیا۔ اللہ تعالیٰ ہماری دعا ہر جگہ سنتا ہے، تاریک ترین اور تنہا ترین جگہ میں بھی، اور جو سچے دل سے مانگے اسے معاف فرما دیتا ہے۔ اور جب لوگ سچے دل سے ایمان لاتے ہیں اور اپنے طریقے بدل لیتے ہیں تو اللہ تعالیٰ انہیں اپنی رحمت سے نوازتا ہے، جیسا کہ اس نے نینویٰ کے لوگوں کو نوازا۔"],"dua":{"ar":"لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ","tr":"La ilaha illa Anta, Subhanaka, inni kuntu minaz-zalimin.","en":"“There is no god but You. Glory be to You. I have surely been among the wrongdoers.”","ur":"تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی ظالموں میں سے تھا۔","after":3},"lessonEn":"Always be patient and never give up. When we make a mistake, we should turn back to Allah at once, because Allah hears our dua everywhere — even in the darkest place — and He forgives those who ask Him sincerely.","lessonUr":"ہمیشہ صبر کرو اور کبھی ہمت نہ ہارو۔ جب ہم سے غلطی ہو جائے تو فوراً اللہ کی طرف رجوع کرنا چاہیے، کیونکہ اللہ تعالیٰ ہر جگہ ہماری دعا سنتا ہے، تاریک ترین جگہ میں بھی، اور جو سچے دل سے اس سے مانگے اسے معاف کر دیتا ہے۔","refs":["Surah Yunus (10:98) — the people of Yunus believed and the punishment was removed","Surah Al-Anbiya (21:87-88) — the dua in the darkness","Surah As-Saffat (37:139-148) — the ship, the fish and the plant"],"qEn":["Why did Prophet Yunus (Alaihis Salaam) leave his city?","What dua did he make inside the belly of the fish?","What happened when he returned to his people?","To which city was Prophet Yunus (Alaihis Salaam) sent by Allah?","How was Prophet Yunus (Alaihis Salaam) chosen to be thrown from the ship during the storm?","What were the three darknesses around Prophet Yunus (Alaihis Salaam) inside the fish?","How did the huge fish treat Prophet Yunus (Alaihis Salaam)?","How did Allah care for Prophet Yunus (Alaihis Salaam) when he was weak and ill on the shore?","What lesson about patience do we learn from Prophet Yunus (Alaihis Salaam)?","Where can Allah hear our dua, according to the story of Prophet Yunus (Alaihis Salaam)?"],"qUr":["حضرت یونس علیہ السلام نے اپنا شہر کیوں چھوڑا؟","مچھلی کے پیٹ میں آپ نے کون سی دعا مانگی؟","جب آپ اپنی قوم کے پاس واپس گئے تو کیا ہوا؟","اللہ تعالیٰ نے حضرت یونس علیہ السلام کو کس شہر کی طرف بھیجا تھا؟","طوفان کے دوران جہاز سے پھینکے جانے کے لیے حضرت یونس علیہ السلام کا انتخاب کیسے ہوا؟","مچھلی کے اندر حضرت یونس علیہ السلام کے اردگرد تین اندھیرے کون سے تھے؟","بڑی مچھلی نے حضرت یونس علیہ السلام کے ساتھ کیسا سلوک کیا؟","جب حضرت یونس علیہ السلام ساحل پر کمزور اور بیمار تھے تو اللہ تعالیٰ نے ان کی دیکھ بھال کیسے کی؟","حضرت یونس علیہ السلام سے ہمیں صبر کے بارے میں کیا سبق ملتا ہے؟","حضرت یونس علیہ السلام کی کہانی کے مطابق اللہ تعالیٰ ہماری دعا کہاں سن سکتا ہے؟"],"pointsEn":["Yunus called the people of Nineveh to worship Allah alone, but they refused.","He left the city in anger before Allah gave him permission.","On the ship, lots were drawn and Yunus was thrown into the deep sea.","A huge fish swallowed him, and in the darkness he made a sincere dua to Allah.","Allah forgave him, brought him safely to shore, and shaded him with a plant.","He returned to Nineveh, and this time his people believed and were blessed."],"pointsUr":["حضرت یونس علیہ السلام نے نینویٰ کے لوگوں کو صرف اللہ تعالیٰ کی عبادت کی دعوت دی، لیکن انہوں نے انکار کر دیا۔","آپ اللہ تعالیٰ کی اجازت ملنے سے پہلے غصے میں شہر سے نکل گئے۔","کشتی پر قرعہ ڈالا گیا اور حضرت یونس علیہ السلام کو گہرے سمندر میں پھینک دیا گیا۔","ایک بہت بڑی مچھلی نے آپ کو نگل لیا اور تاریکی میں آپ نے اللہ تعالیٰ سے سچی دعا کی۔","اللہ تعالیٰ نے آپ کو معاف فرمایا، بحفاظت کنارے پر پہنچایا اور ایک پودے سے سایہ عطا فرمایا۔","آپ نینویٰ واپس گئے اور اس مرتبہ آپ کی قوم ایمان لے آئی اور برکت پائی۔"]},{"key":"isa","name":"Isa","ar":"عيسى","theme":"The Miracles of Allah","en":["Long ago, there lived a pure and righteous woman named Maryam. Allah chose her and purified her above the women of the worlds. The angels gave her happy news: Allah would give her a son, a word from Him, named Isa, the Messiah, son of Maryam. He would be honoured in this world and the next, speak to people in the cradle and when grown up, and be among the righteous.","Maryam asked how she could have a son when no man had touched her. The angel told her Allah creates whatever He wills; when He decrees a matter, He only says, “Be,” and it is. The angel, who came in the form of a man, said he was a messenger from her Lord, sent to give her a pure son, a sign and a mercy for people. So Maryam conceived Prophet Isa (Alaihis Salaam) by Allah's command and withdrew to a faraway place.","When the time of birth came, Maryam went to the trunk of a palm tree, in pain and sorrow. A voice called to her not to grieve: Allah had placed a stream beneath her, and if she shook the palm trunk, fresh ripe dates would fall. She ate, drank, and was comforted. Then she brought her baby to her people, who accused her of something terrible.","Maryam pointed to the baby, and the people said, “How can we speak to a child in the cradle?” Then, by Allah's permission, baby Isa spoke clearly: “I am the servant of Allah. He has given me the Book and made me a prophet. He has made me blessed wherever I am, and commanded me to pray and give charity as long as I live, and to be dutiful to my mother. Peace is upon me the day I was born, the day I die, and the day I am raised alive.” Allah protected Maryam's honour through her baby son.","When Prophet Isa (Alaihis Salaam) grew up, Allah taught him the Book and wisdom, the Tawrat and the Injil, and sent him to Bani Israil. He confirmed the Tawrat before him and made lawful some things that had been forbidden. Allah gave him clear miracles by His permission: he made a bird from clay and breathed into it, and it became alive; he healed the blind and the leper; and he brought the dead to life. These signs showed he was truly Allah's messenger.","Prophet Isa (Alaihis Salaam) called his people to worship Allah alone, saying, “Allah is my Lord and your Lord, so worship Him; this is the straight path.” His close followers, the Hawariyyun, believed in him and helped his cause. They once asked if his Lord could send down a table of food from heaven so their hearts would rest. Prophet Isa (Alaihis Salaam) prayed, and Allah sent it as a sign, warning against disbelief after such a clear sign.","Many believed in Prophet Isa (Alaihis Salaam), but some leaders rejected him and plotted to harm him. They claimed they had killed him, but Allah says they did not kill him and did not crucify him; it was made to appear so to them. Instead, Allah protected His messenger and raised Prophet Isa (Alaihis Salaam) up to Himself, and Allah is Almighty and All-Wise. Prophet Isa (Alaihis Salaam) is one of Allah's greatest messengers, His servant and messenger, not the son of God. Muslims love him and his mother Maryam."],"ur":["بہت عرصہ پہلے مریم نامی ایک پاکیزہ اور نیک خاتون رہتی تھیں۔ اللہ تعالیٰ نے انہیں چن لیا اور دنیا جہان کی عورتوں پر انہیں پاکیزگی عطا فرمائی۔ فرشتوں نے انہیں خوشخبری دی کہ اللہ تعالیٰ انہیں ایک بیٹا عطا فرمائے گا، جو اس کی طرف سے ایک کلمہ ہوگا، جس کا نام عیسیٰ ہوگا، مسیح، ابن مریم۔ وہ دنیا اور آخرت میں عزت والا ہوگا، گہوارے میں بھی لوگوں سے بات کرے گا اور بڑے ہو کر بھی، اور وہ نیک لوگوں میں سے ہوگا۔","حضرت مریم نے پوچھا کہ ان کے ہاں بیٹا کیسے ہوگا جبکہ کسی مرد نے انہیں چھوا تک نہیں۔ فرشتے نے بتایا کہ اللہ تعالیٰ جو چاہتا ہے پیدا فرماتا ہے، جب وہ کسی کام کا فیصلہ فرماتا ہے تو صرف کہتا ہے کہ ہو جا، تو وہ ہو جاتا ہے۔ مرد کی شکل میں آنے والے فرشتے نے کہا کہ وہ ان کے رب کا بھیجا ہوا ہے تاکہ انہیں ایک پاکیزہ بیٹا عطا کرے، جو لوگوں کے لیے نشانی اور رحمت ہوگا۔ چنانچہ اللہ تعالیٰ کے حکم سے حضرت مریم کے ہاں حضرت عیسیٰ علیہ السلام کا حمل ٹھہرا اور وہ ایک دور جگہ کی طرف چلی گئیں۔","جب پیدائش کا وقت آیا تو حضرت مریم درد اور غم کی حالت میں کھجور کے تنے کے پاس گئیں۔ ایک آواز نے انہیں پکارا کہ غم نہ کرو، اللہ تعالیٰ نے تمہارے نیچے ایک چشمہ جاری کر دیا ہے اور اگر تم کھجور کے تنے کو ہلاؤ تو تازہ پکی کھجوریں گریں گی۔ انہوں نے کھایا، پیا اور آنکھیں ٹھنڈی کیں۔ پھر وہ اپنے بچے کو اپنی قوم کے پاس لائیں تو لوگوں نے ان پر ایک بہت بری بات کا الزام لگایا۔","حضرت مریم نے بچے کی طرف اشارہ کیا تو لوگ کہنے لگے کہ ہم گہوارے میں پڑے بچے سے کیسے بات کریں؟ تب اللہ تعالیٰ کے حکم سے ننھے عیسیٰ نے واضح طور پر بات کی کہ میں اللہ کا بندہ ہوں، اس نے مجھے کتاب عطا فرمائی ہے اور مجھے نبی بنایا ہے۔ اس نے مجھے جہاں بھی ہوں برکت والا بنایا ہے اور مجھے حکم دیا ہے کہ جب تک زندہ رہوں نماز پڑھوں اور زکاۃ دوں اور اپنی والدہ کے ساتھ نیک سلوک کروں۔ مجھ پر سلام ہو جس دن میں پیدا ہوا، جس دن مروں گا اور جس دن زندہ اٹھایا جاؤں گا۔ اللہ تعالیٰ نے ان کے ننھے بیٹے کے ذریعے حضرت مریم کی عزت کی حفاظت فرمائی۔","جب حضرت عیسیٰ علیہ السلام بڑے ہوئے تو اللہ تعالیٰ نے انہیں کتاب اور حکمت، تورات اور انجیل سکھائی اور انہیں بنی اسرائیل کی طرف بھیجا۔ انہوں نے اپنے سے پہلے آئی ہوئی تورات کی تصدیق کی اور کچھ چیزیں جو ان پر حرام کی گئی تھیں، حلال کر دیں۔ اللہ تعالیٰ نے اپنے حکم سے انہیں واضح معجزے عطا فرمائے: وہ مٹی سے پرندہ بناتے اور اس میں پھونک مارتے تو وہ زندہ ہو جاتا، وہ اندھے اور کوڑھی کو شفا دیتے تھے اور مردوں کو زندہ کرتے تھے۔ ان نشانیوں سے معلوم ہوا کہ وہ واقعی اللہ تعالیٰ کے رسول ہیں۔","حضرت عیسیٰ علیہ السلام نے اپنی قوم کو صرف اللہ تعالیٰ کی عبادت کی دعوت دی اور فرمایا کہ اللہ میرا رب بھی ہے اور تمہارا رب بھی، اس لیے اسی کی عبادت کرو، یہی سیدھا راستہ ہے۔ ان کے قریبی ساتھی حواری ان پر ایمان لے آئے اور ان کے دین کے مددگار بنے۔ ایک مرتبہ انہوں نے پوچھا کہ کیا آپ کا رب آسمان سے کھانے کا دسترخوان اتار سکتا ہے تاکہ ان کے دل مطمئن ہو جائیں؟ حضرت عیسیٰ علیہ السلام نے دعا کی اور اللہ تعالیٰ نے اسے ایک نشانی کے طور پر اتار دیا اور ایسی واضح نشانی کے بعد انکار کرنے سے خبردار کیا۔","بہت سے لوگ حضرت عیسیٰ علیہ السلام پر ایمان لے آئے، لیکن کچھ سرداروں نے ان کا انکار کیا اور انہیں نقصان پہنچانے کی سازش کی۔ انہوں نے دعویٰ کیا کہ انہوں نے انہیں قتل کر دیا ہے، لیکن اللہ تعالیٰ فرماتا ہے کہ انہوں نے نہ انہیں قتل کیا اور نہ سولی دی، بلکہ معاملہ ان کے لیے مشتبہ کر دیا گیا۔ اس کے بجائے اللہ تعالیٰ نے اپنے رسول کی حفاظت فرمائی اور حضرت عیسیٰ علیہ السلام کو اپنی طرف اٹھا لیا اور اللہ تعالیٰ غالب اور حکمت والا ہے۔ حضرت عیسیٰ علیہ السلام اللہ تعالیٰ کے عظیم رسولوں میں سے ایک ہیں، اس کے بندے اور رسول ہیں، اللہ کے بیٹے نہیں ہیں۔ مسلمان ان سے اور ان کی والدہ حضرت مریم سے محبت کرتے ہیں۔"],"lessonEn":"Worship Allah alone and follow the kind and truthful way of His messengers. Remember that every miracle and blessing happens only by Allah's permission.","lessonUr":"صرف اللہ کی عبادت کرو اور اس کے رسولوں کے مہربان اور سچے راستے پر چلو۔ یاد رکھو کہ ہر معجزہ اور ہر نعمت صرف اللہ کے حکم سے ہوتی ہے۔","refs":["Surah Aal-e-Imran (3:42-49) — Maryam chosen, the glad tidings of Isa, and his miracles by Allah's permission","Surah Maryam (19:16-34) — Maryam, the birth of Isa, and his speaking in the cradle","Surah Al-Ma'idah (5:112-115) — The Hawariyyun ask for a table from heaven","Surah An-Nisa (4:157-158) — Allah raised Isa up to Himself"],"qEn":["Who was the mother of Prophet Isa (Alaihis Salaam)?","What did Prophet Isa (Alaihis Salaam) do as a baby in the cradle?","Who did Prophet Isa (Alaihis Salaam) call people to worship?","What happy news did the angels give Maryam about her son Prophet Isa (Alaihis Salaam)?","How did the angel answer Maryam when she asked how she could have a son?","How did Allah comfort Maryam at the trunk of the palm tree when Prophet Isa (Alaihis Salaam) was born?","What did Allah teach Prophet Isa (Alaihis Salaam), and to whom was he sent?","What miracles did Allah give Prophet Isa (Alaihis Salaam) by His permission?","Why did the Hawariyyun ask Prophet Isa (Alaihis Salaam) for a table of food from heaven, and what happened?","What does Allah say about the claim that the leaders killed Prophet Isa (Alaihis Salaam)?"],"qUr":["حضرت عیسیٰ علیہ السلام کی والدہ کون تھیں؟","حضرت عیسیٰ علیہ السلام نے گہوارے میں بچے ہوتے ہوئے کیا کیا تھا؟","حضرت عیسیٰ علیہ السلام نے لوگوں کو کس کی عبادت کی دعوت دی تھی؟","فرشتوں نے حضرت مریم کو ان کے بیٹے حضرت عیسیٰ علیہ السلام کے بارے میں کیا خوشخبری دی؟","جب حضرت مریم نے پوچھا کہ ان کے ہاں بیٹا کیسے ہو سکتا ہے تو فرشتے نے کیا جواب دیا؟","جب حضرت عیسیٰ علیہ السلام پیدا ہوئے تو کھجور کے تنے کے پاس اللہ تعالیٰ نے حضرت مریم کو کیسے تسلی دی؟","اللہ تعالیٰ نے حضرت عیسیٰ علیہ السلام کو کیا سکھایا، اور انہیں کس کی طرف بھیجا گیا؟","اللہ تعالیٰ نے اپنے حکم سے حضرت عیسیٰ علیہ السلام کو کیا معجزے عطا کیے؟","حواریوں نے حضرت عیسیٰ علیہ السلام سے آسمان سے کھانے کا دسترخوان کیوں مانگا، اور پھر کیا ہوا؟","سرداروں کے اس دعوے کے بارے میں اللہ تعالیٰ کیا فرماتا ہے کہ انہوں نے حضرت عیسیٰ علیہ السلام کو قتل کر دیا؟"],"pointsEn":["Maryam was pure and devoted to Allah, and the angels gave her glad tidings of a son.","Isa was born by Allah's command as a sign and a mercy for people.","As a baby in the cradle, Isa spoke and said he was Allah's servant and prophet.","Allah gave Isa the Injil and clear miracles, all by Allah's permission.","Isa called people to worship Allah alone, his Lord and their Lord.","His close followers, the Hawariyyun, believed in him and helped his cause.","Allah protected Isa and raised him up to Himself."],"pointsUr":["حضرت مریم پاکیزہ تھیں اور اللہ تعالیٰ کی عبادت میں لگی رہتی تھیں اور فرشتوں نے انہیں بیٹے کی خوشخبری دی۔","حضرت عیسیٰ علیہ السلام اللہ تعالیٰ کے حکم سے لوگوں کے لیے ایک نشانی اور رحمت کے طور پر پیدا ہوئے۔","گہوارے میں بچے ہوتے ہوئے حضرت عیسیٰ علیہ السلام نے بات کی اور فرمایا کہ وہ اللہ تعالیٰ کے بندے اور نبی ہیں۔","اللہ تعالیٰ نے حضرت عیسیٰ علیہ السلام کو انجیل اور واضح معجزے عطا فرمائے، یہ سب اللہ تعالیٰ کے حکم سے تھا۔","حضرت عیسیٰ علیہ السلام نے لوگوں کو صرف اللہ تعالیٰ کی عبادت کی دعوت دی، جو ان کا رب بھی ہے اور ان کا رب بھی۔","ان کے قریبی ساتھی حواری ان پر ایمان لے آئے اور ان کے دین کے مددگار بنے۔","اللہ تعالیٰ نے حضرت عیسیٰ علیہ السلام کی حفاظت فرمائی اور انہیں اپنی طرف اٹھا لیا۔"]}];
function libraryOpenProphets() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  libraryStopAudio();
  LibraryState.view = 'prophets';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenProphets = libraryOpenProphets;
function libraryShowProphets() {
  libraryStopListen(false);
  libraryStopAudio();
  LibraryState.view = 'prophets';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowProphets = libraryShowProphets;
function libraryOpenProphetStory(i) {
  libraryStopListen(false);
  LibraryState.prophetStory = Math.min(LIBRARY_PROPHETS.length - 1, Math.max(0, Number(i) || 0));
  LibraryState.view = 'prophet-story';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenProphetStory = libraryOpenProphetStory;

// Short answers for the tappable story questions (Majid 2026-12-25,
// preview v2 approved). Yunus answers are the preview text exactly.
const LIBRARY_PROPHET_ANSWERS = {
adam: [
['Prophet Adam (Alaihis Salaam) was the first human being, created by Allah with great honour.','حضرت آدم علیہ السلام پہلے انسان تھے، جنہیں اللہ تعالیٰ نے بڑی عزت کے ساتھ پیدا فرمایا۔'],
['Iblis was proud and thought he was better than Prophet Adam (Alaihis Salaam), so he refused to obey Allah.','ابلیس مغرور تھا اور سمجھتا تھا کہ وہ حضرت آدم علیہ السلام سے بہتر ہے، اس لیے اس نے اللہ تعالیٰ کی فرمانبرداری سے انکار کر دیا۔'],
['They felt deep sorrow, turned to Allah with sincere repentance and asked Him to forgive them, and Allah accepted their repentance.','انہیں گہرا دکھ ہوا، وہ سچی توبہ کے ساتھ اللہ تعالیٰ کی طرف متوجہ ہوئے اور اس سے معافی مانگی، اور اللہ تعالیٰ نے ان کی توبہ قبول فرما لی۔'],
['Allah told the angels that He would place a khalifah, a caretaker and representative, on the earth.','اللہ تعالیٰ نے فرشتوں کو بتایا تھا کہ وہ زمین میں ایک خلیفہ، یعنی نگہبان اور نمائندہ، مقرر فرمائے گا۔'],
['Allah taught Prophet Adam (Alaihis Salaam) the names of many things, and the angels could not tell those names because they knew only what Allah had taught them.','اللہ تعالیٰ نے حضرت آدم علیہ السلام کو بہت سی چیزوں کے نام سکھائے تھے، اور فرشتے وہ نام نہ بتا سکے کیونکہ وہ صرف اتنا جانتے تھے جتنا اللہ تعالیٰ نے انہیں سکھایا تھا۔'],
['His wife was Hawwa, and Allah placed them in Paradise, a beautiful place full of peace and blessings.','ان کی بیوی حضرت حوا تھیں، اور اللہ تعالیٰ نے انہیں جنت میں رکھا تھا، جو سکون اور نعمتوں سے بھری ہوئی خوبصورت جگہ تھی۔'],
['Allah told them not to go near one tree, although they could eat freely from the other fruits of Paradise.','اللہ تعالیٰ نے انہیں ایک درخت کے قریب جانے سے منع فرمایا تھا، اگرچہ وہ جنت کے دوسرے پھل آزادی سے کھا سکتے تھے۔'],
['Iblis whispered false promises that eating from the tree would make them live forever and become like angels, and he even swore that he was giving sincere advice.','ابلیس نے جھوٹے وعدے کیے کہ درخت سے کھانے سے وہ ہمیشہ زندہ رہیں گے اور فرشتوں جیسے ہو جائیں گے، اور اس نے قسم بھی کھائی کہ وہ سچی خیرخواہی کر رہا ہے۔'],
['Their shame became clear to them, and they began to cover themselves with leaves from Paradise.','ان کی شرم ان پر ظاہر ہو گئی، اور وہ جنت کے پتوں سے اپنے آپ کو ڈھانپنے لگے۔'],
['He taught them to worship Allah alone, to be thankful, to beware of Iblis, and to turn back to Allah whenever they made a mistake.','انہوں نے انہیں سکھایا کہ صرف اللہ تعالیٰ کی عبادت کریں، شکر گزار رہیں، ابلیس سے بچیں، اور جب بھی غلطی ہو جائے تو اللہ تعالیٰ کی طرف لوٹ آئیں۔']],
nuh: [
['He called them to worship Allah alone and to seek His forgiveness.','آپ نے انہیں صرف اللہ کی عبادت کرنے اور اس سے معافی مانگنے کی دعوت دی۔'],
['Allah commanded him to build the ark, the great ship.','اللہ تعالیٰ نے آپ کو کشتی بنانے کا حکم دیا۔'],
['He refused to believe and would not board the ark, so he was among those who drowned.','اس نے ایمان لانے سے انکار کیا اور کشتی میں سوار نہ ہوا، اس لیے وہ ڈوبنے والوں میں شامل ہو گیا۔'],
['The Quran tells us that he stayed among them for a thousand years minus fifty years, calling them again and again with patience.','قرآن ہمیں بتاتا ہے کہ وہ ایک ہزار سال سے پچاس سال کم مدت تک ان کے درمیان رہے اور صبر کے ساتھ بار بار انہیں بلاتے رہے۔'],
['He told them Allah would send rain upon them, bless them with wealth and children, and give them gardens and rivers.','انہوں نے بتایا کہ اللہ تعالیٰ ان پر بارش برسائے گا، انہیں مال اور اولاد کی نعمت دے گا، اور انہیں باغات اور نہریں عطا فرمائے گا۔'],
['They put their fingers in their ears, covered themselves with their clothes, acted proudly, and refused to listen.','انہوں نے اپنے کانوں میں انگلیاں ڈال لیں، اپنے کپڑوں سے خود کو ڈھانپ لیا، تکبر کیا اور سننے سے انکار کر دیا۔'],
['He refused because the believers were honourable in the sight of Allah, even though the leaders thought they were better than them.','انہوں نے انکار کیا کیونکہ مومن اللہ تعالیٰ کی نظر میں عزت والے تھے، اگرچہ سردار خود کو ان سے بہتر سمجھتے تھے۔'],
['Allah commanded him to take his family, except those already decreed against, the believers, and pairs of animals on board.','اللہ تعالیٰ نے انہیں حکم دیا کہ اپنے گھر والوں کو، سوائے ان کے جن کے بارے میں پہلے فیصلہ ہو چکا تھا، مومنوں کو اور جانوروں کے جوڑوں کو کشتی میں سوار کریں۔'],
['When Allah commanded the earth to swallow its water and the sky to stop its rain, the ark rested on Mount Judi.','جب اللہ تعالیٰ نے زمین کو اپنا پانی نگلنے اور آسمان کو بارش روکنے کا حکم دیا تو کشتی کوہِ جودی پر ٹھہر گئی۔'],
['We learn to keep doing what is right with patience and trust in Allah, even when others laugh at us.','ہمیں سبق ملتا ہے کہ جب دوسرے ہمارا مذاق اڑائیں تب بھی صبر اور اللہ تعالیٰ پر بھروسے کے ساتھ درست کام کرتے رہیں۔']],
ibrahim: [
['The idols could not hear, speak or help anyone; worship belongs to Allah alone, who created everything.','بت نہ سن سکتے تھے، نہ بول سکتے تھے اور نہ کسی کی مدد کر سکتے تھے؛ عبادت صرف اللہ کا حق ہے، جس نے ہر چیز پیدا فرمائی۔'],
['Allah commanded the fire to be cool and safe for Prophet Ibrahim (Alaihis Salaam), so it did not harm him.','اللہ تعالیٰ نے آگ کو حضرت ابراہیم علیہ السلام کے لیے ٹھنڈی اور سلامتی والی بنا دیا، اس لیے آگ نے آپ کو کوئی نقصان نہ پہنچایا۔'],
['They raised the foundations of the Kaaba, the House of Allah.','انہوں نے کعبہ، اللہ کے گھر، کی بنیادیں اٹھائیں۔'],
['He said he did not love things that disappear, and he turned his face to Allah, who created the heavens and the earth.','انہوں نے کہا کہ وہ غائب ہو جانے والی چیزوں کو پسند نہیں کرتے، اور انہوں نے اپنا رخ اللہ تعالیٰ کی طرف کر لیا جس نے آسمانوں اور زمین کو پیدا کیا۔'],
['He spoke gently and asked why his father worshipped something that could not hear, see, or benefit him at all.','انہوں نے نرمی سے بات کی اور پوچھا کہ ان کے والد ایسی چیز کی عبادت کیوں کرتے ہیں جو نہ سن سکتی ہے، نہ دیکھ سکتی ہے اور نہ ہی انہیں کوئی فائدہ دے سکتی ہے۔'],
['He left only the biggest idol and told the people to ask it, if it could speak.','انہوں نے صرف سب سے بڑے بت کو چھوڑ دیا اور لوگوں سے کہا کہ اگر وہ بول سکتا ہے تو اسی سے پوچھ لیں۔'],
['He prayed for a righteous child, and Allah gave him the glad tidings of a gentle, forbearing son.','انہوں نے نیک اولاد کی دعا کی، اور اللہ تعالیٰ نے انہیں ایک نرم دل اور بردبار بیٹے کی خوشخبری دی۔'],
['He did not ask because he doubted, but so that his heart would be at peace, and Allah showed him with four birds that came flying back alive when he called them.','انہوں نے شک کی وجہ سے نہیں پوچھا بلکہ اس لیے کہ ان کے دل کو اطمینان ہو جائے، اور اللہ تعالیٰ نے چار پرندوں کے ذریعے انہیں دکھایا جو ان کے بلانے پر زندہ ہو کر اڑتے ہوئے آ گئے۔'],
['He settled them in a dry valley near the Sacred House in Makkah and prayed that people\'s hearts would turn towards them with love and that Allah would provide them with fruits.','انہوں نے انہیں مکہ میں بیت اللہ کے قریب ایک خشک وادی میں بسایا اور دعا کی کہ لوگوں کے دل محبت سے ان کی طرف مائل ہوں اور اللہ تعالیٰ انہیں پھل عطا فرمائے۔'],
['We learn to worship Allah alone and stand for the truth with courage, because when we trust and obey Allah, He protects us and blesses our work.','ہمیں سبق ملتا ہے کہ صرف اللہ تعالیٰ کی عبادت کریں اور ہمت کے ساتھ حق پر قائم رہیں، کیونکہ جب ہم اللہ تعالیٰ پر بھروسا اور اس کی اطاعت کرتے ہیں تو وہ ہماری حفاظت کرتا ہے اور ہمارے کام میں برکت دیتا ہے۔']],
ismail: [
['The special spring of water was Zamzam.','پانی کا وہ خاص چشمہ زمزم تھا۔'],
['He said he would be patient, and told his father to do as Allah had commanded.','آپ نے کہا کہ آپ صبر کریں گے، اور اپنے والد سے کہا کہ جو اللہ نے حکم دیا ہے وہ کر گزریں۔'],
['The Kaaba, the House of Allah in Makkah.','کعبہ، مکہ مکرمہ میں اللہ کا گھر۔'],
['He was left in a dry valley near Makkah, where there was no water, no crops, and no people.','انہیں مکہ کے قریب ایک خشک وادی میں چھوڑا گیا تھا، جہاں نہ پانی تھا، نہ فصلیں تھیں اور نہ ہی لوگ تھے۔'],
['She said this when she understood that Allah had commanded Prophet Ibrahim (Alaihis Salaam) to leave them there, so she trusted Allah completely.','انہوں نے یہ اس وقت کہا جب انہیں سمجھ آ گئی کہ اللہ تعالیٰ نے حضرت ابراہیم علیہ السلام کو انہیں وہاں چھوڑنے کا حکم دیا تھا، اس لیے انہوں نے اللہ تعالیٰ پر مکمل بھروسا کیا۔'],
['She ran between the two hills seven times, searching for water or for anyone who could help her thirsty baby.','وہ دونوں پہاڑیوں کے درمیان سات مرتبہ دوڑیں، پانی یا کسی ایسے شخص کی تلاش میں جو ان کے پیاسے بچے کی مدد کر سکے۔'],
['Birds circled above the valley, passing people found the water, and a tribe settled near them with Hajar\'s permission.','پرندے وادی کے اوپر منڈلانے لگے، گزرنے والے لوگوں کو پانی مل گیا، اور ایک قبیلہ حضرت ہاجرہ کی اجازت سے ان کے قریب آباد ہو گیا۔'],
['He was old enough to walk and work with his father, Prophet Ibrahim (Alaihis Salaam).','وہ اتنے بڑے ہو چکے تھے کہ اپنے والد حضرت ابراہیم علیہ السلام کے ساتھ چل پھر اور کام کر سکتے تھے۔'],
['Allah saved Prophet Ismail (Alaihis Salaam) and ransomed him with a great sacrifice, a ram offered in his place.','اللہ تعالیٰ نے حضرت اسماعیل علیہ السلام کو بچا لیا اور ان کے فدیے میں ایک بڑی قربانی دی، یعنی ان کی جگہ ایک مینڈھا قربان کیا گیا۔'],
['We learn to trust Allah and obey Him with patience, because Allah always helps those who are sincere and patient.','ہمیں سبق ملتا ہے کہ اللہ تعالیٰ پر بھروسا کریں اور صبر کے ساتھ اس کی اطاعت کریں، کیونکہ اللہ تعالیٰ ہمیشہ مخلص اور صبر کرنے والوں کی مدد کرتا ہے۔']],
yusuf: [
['He saw eleven stars, the sun and the moon prostrating before him.','آپ نے گیارہ ستارے، سورج اور چاند اپنے سامنے سجدہ کرتے دیکھے۔'],
['They put him in a well.','انہوں نے آپ کو کنویں میں ڈال دیا تھا۔'],
['He forgave them and treated them with kindness.','آپ نے انہیں معاف کر دیا اور ان کے ساتھ نرمی سے پیش آئے۔'],
['He told him not to tell them because they might plot against him out of jealousy.','انہوں نے کہا کہ وہ انہیں نہ بتائیں کیونکہ وہ حسد کی وجہ سے ان کے خلاف سازش کر سکتے ہیں۔'],
['They showed a shirt with false blood and claimed that a wolf had eaten Prophet Yusuf (Alaihis Salaam).','انہوں نے جھوٹے خون والی قمیض دکھائی اور دعویٰ کیا کہ بھیڑیا حضرت یوسف علیہ السلام کو کھا گیا ہے۔'],
['Travellers lowered a bucket to draw water, Prophet Yusuf (Alaihis Salaam) held on and came up with it, and they took him to Egypt and sold him for a few coins.','مسافروں نے پانی نکالنے کے لیے ڈول نیچے ڈالا، حضرت یوسف علیہ السلام اسے پکڑ کر اوپر آ گئے، اور وہ انہیں مصر لے گئے اور چند سکوں کے بدلے بیچ دیا۔'],
['He ran to the door to escape sin, and Al-Aziz\'s wife tore his shirt from behind, proving that he was truthful.','وہ گناہ سے بچنے کے لیے دروازے کی طرف بھاگے، اور العزیز کی بیوی نے ان کی قمیض پیچھے سے پھاڑ دی، جس سے ثابت ہوا کہ وہ سچے تھے۔'],
['He dreamed of seven fat cows eaten by seven thin cows, and seven green ears of grain and seven dry ones.','اس نے خواب میں سات موٹی گائیں دیکھیں جنہیں سات دبلی گائیں کھا رہی تھیں، اور سات سبز بالیاں اور سات خشک بالیاں دیکھیں۔'],
['He said grain should be stored in its ears and eaten sparingly in the good years, so the stores would last through the hard years except for a little seed.','انہوں نے کہا کہ اچھے سالوں میں غلہ اس کی بالیوں میں محفوظ رکھا جائے اور کم کھایا جائے، تاکہ ذخیرہ مشکل سالوں میں کام آئے اور تھوڑا سا بیج بھی بچ جائے۔'],
['We learn to remain patient and honest, because Allah can turn sadness into happiness.','ہمیں سبق ملتا ہے کہ صبر اور سچائی پر قائم رہیں، کیونکہ اللہ تعالیٰ غم کو خوشی میں بدل سکتا ہے۔']],
musa: [
['She placed him in a basket and put it in the river, trusting Allah.','انہوں نے آپ کو ٹوکری میں رکھ کر اللہ پر بھروسا کرتے ہوئے دریا میں ڈال دیا۔'],
['His staff turned into a snake, and his hand shone bright white.','آپ کا عصا سانپ بن گیا اور آپ کا ہاتھ روشن سفید چمکنے لگا۔'],
['Allah parted the sea, and they crossed safely on dry ground.','اللہ تعالیٰ نے سمندر کو پھاڑ دیا اور وہ خشک زمین پر بحفاظت پار اتر گئے۔'],
['The cruel king Pharaoh treated Bani Israil very badly and had ordered that their newborn baby boys should be killed.','ظالم بادشاہ فرعون بنی اسرائیل کے ساتھ بہت برا سلوک کرتا تھا اور اس نے حکم دیا تھا کہ ان کے نوزائیدہ لڑکوں کو قتل کر دیا جائے۔'],
['Pharaoh\'s wife found him, Allah put love for him in her heart, and she asked Pharaoh to let them keep him.','فرعون کی بیوی نے انہیں پایا، اللہ تعالیٰ نے اس کے دل میں ان کی محبت ڈال دی، اور اس نے فرعون سے کہا کہ انہیں اپنے پاس رکھ لیں۔'],
['Baby Prophet Musa (Alaihis Salaam) refused to feed from any woman in the palace, so his sister offered to show them a family who could care for him, and his mother was brought to feed him.','ننھے حضرت موسیٰ علیہ السلام نے محل میں کسی عورت کا دودھ پینے سے انکار کر دیا، تو ان کی بہن نے کہا کہ وہ انہیں ایک گھر والوں کا پتا بتاتی ہے جو ان کی دیکھ بھال کر سکتے ہیں، اور ان کی والدہ کو انہیں دودھ پلانے کے لیے بلایا گیا۔'],
['He travelled to Madyan, where he helped two women water their animals and then stayed and worked for their father for some years.','وہ مدین گئے، جہاں انہوں نے دو عورتوں کے جانوروں کو پانی پلانے میں مدد کی اور پھر کچھ سال ان کے والد کے پاس رہ کر کام کیا۔'],
['He prayed that Allah would expand his chest, make his task easy, and loosen the knot from his tongue so that people would understand his speech.','انہوں نے دعا کی کہ اللہ تعالیٰ ان کا سینہ کھول دے، ان کا کام آسان کر دے، اور ان کی زبان کی گرہ کھول دے تاکہ لوگ ان کی بات سمجھ سکیں۔'],
['They fell down in prostration and believed, even though Pharaoh threatened them.','وہ سجدے میں گر گئے اور ایمان لے آئے، اگرچہ فرعون نے انہیں دھمکی دی تھی۔'],
['He reminded them that only Allah deserves worship, and the people repented and Allah forgave them.','انہوں نے انہیں یاد دلایا کہ عبادت کے لائق صرف اللہ تعالیٰ ہے، اور لوگوں نے توبہ کی اور اللہ تعالیٰ نے انہیں معاف فرما دیا۔']],
dawud: [
['He defeated Jalut.','آپ نے جالوت کو شکست دی۔'],
['Allah gave him the Zabur.','اللہ تعالیٰ نے آپ کو زبور عطا فرمائی۔'],
['The mountains and the birds glorified Allah along with him.','پہاڑ اور پرندے آپ کے ساتھ اللہ کی تسبیح بیان کرتے تھے۔'],
['Allah chose Talut and gave him knowledge and strength, and He tested his soldiers at a river, so only a small number of patient believers remained.','اللہ تعالیٰ نے طالوت کو چنا اور انہیں علم اور طاقت دی، اور ان کے سپاہیوں کا امتحان ایک دریا پر ہوا، تو صرف تھوڑے سے صبر کرنے والے مومن باقی رہ گئے۔'],
['They prayed that Allah would pour patience upon them, make their feet firm, and help them against the disbelieving people.','انہوں نے دعا کی کہ اللہ تعالیٰ ان پر صبر نازل فرمائے، ان کے قدم ثابت رکھے، اور کافر قوم کے مقابلے میں ان کی مدد فرمائے۔'],
['He ruled with fairness and justice, listening carefully before judging between people, and he never forgot Allah.','انہوں نے انصاف اور عدل کے ساتھ حکومت کی، لوگوں کے درمیان فیصلہ کرنے سے پہلے غور سے سنتے تھے، اور وہ کبھی اللہ تعالیٰ کو نہیں بھولے۔'],
['Allah softened iron for him and taught him to make strong coats of armour, linking the rings carefully, so people could be protected in battle.','اللہ تعالیٰ نے ان کے لیے لوہے کو نرم کر دیا اور انہیں مضبوط زرہیں بنانا سکھایا، کڑیوں کو احتیاط سے جوڑ کر، تاکہ لوگ جنگ میں محفوظ رہ سکیں۔'],
['At once he turned to Allah, asked forgiveness, and bowed in humility, and Allah forgave him.','وہ فوراً اللہ تعالیٰ کی طرف متوجہ ہوئے، معافی مانگی اور عاجزی سے جھک گئے، اور اللہ تعالیٰ نے انہیں معاف فرما دیا۔'],
['He was not proud or jealous, but happy that Allah had blessed his son with wisdom.','انہوں نے نہ تکبر کیا اور نہ حسد، بلکہ وہ خوش ہوئے کہ اللہ تعالیٰ نے ان کے بیٹے کو حکمت کی نعمت دی ہے۔'],
['It teaches us that victory comes from Allah, not from size or strength alone, so we should trust Allah, be brave and fair, and thank Him for every gift.','یہ ہمیں سکھاتی ہے کہ فتح اللہ تعالیٰ کی طرف سے آتی ہے، صرف جسامت یا طاقت سے نہیں، اس لیے ہمیں اللہ تعالیٰ پر بھروسا کرنا چاہیے، بہادر اور منصف ہونا چاہیے، اور ہر نعمت پر اس کا شکر ادا کرنا چاہیے۔']],
sulayman: [
['Prophet Sulayman (Alaihis Salaam) was the son of Prophet Dawud (Alaihis Salaam).','حضرت سلیمان علیہ السلام حضرت داؤد علیہ السلام کے بیٹے تھے۔'],
['She told them to enter their homes so that Sulayman and his army would not crush them without knowing.','اس نے کہا کہ اپنے گھروں میں داخل ہو جاؤ تاکہ سلیمان اور ان کا لشکر بے خبری میں تمہیں کچل نہ دے۔'],
['The hoopoe brought news of the land of Saba.','ہدہد سبا کے ملک کی خبر لایا تھا۔'],
['He prayed that Allah would forgive him and grant him a kingdom such as would not belong to anyone after him, and Allah answered his dua.','انہوں نے دعا کی کہ اللہ تعالیٰ انہیں معاف فرمائے اور ایسی بادشاہت عطا کرے جو ان کے بعد کسی کو نہ ملے، اور اللہ تعالیٰ نے ان کی دعا قبول فرمائی۔'],
['He smiled, thanked Allah for His blessings on him and his parents, and prayed to do righteous deeds.','وہ مسکرائے، اپنے اور اپنے والدین پر اللہ تعالیٰ کی نعمتوں کا شکر ادا کیا، اور نیک اعمال کرنے کی دعا کی۔'],
['They worshipped the sun instead of Allah, and his letter invited them to submit to Allah.','وہ اللہ تعالیٰ کے بجائے سورج کی عبادت کرتے تھے، اور ان کے خط نے انہیں اللہ تعالیٰ کے آگے جھکنے کی دعوت دی۔'],
['He said what Allah had given him was better than their wealth, and he only wanted them to worship Allah alone.','انہوں نے کہا کہ جو کچھ اللہ تعالیٰ نے انہیں دیا ہے وہ ان کے مال سے بہتر ہے، اور وہ صرف یہ چاہتے تھے کہ وہ صرف اللہ تعالیٰ کی عبادت کریں۔'],
['By Allah\'s power, one who had knowledge of the Book brought it in the blink of an eye.','اللہ تعالیٰ کی قدرت سے، جس کے پاس کتاب کا علم تھا وہ اسے پلک جھپکتے میں لے آیا۔'],
['She thought the smooth floor was water and lifted her dress a little, but Prophet Sulayman (Alaihis Salaam) told her it was a palace paved with glass.','انہوں نے ہموار فرش کو پانی سمجھا اور اپنا لباس تھوڑا اٹھایا، لیکن حضرت سلیمان علیہ السلام نے انہیں بتایا کہ یہ شیشے سے بنا ہوا محل ہے۔'],
['The jinn working for him did not know he had passed away and kept working until a small creature of the earth ate through his staff and he fell, showing that only Allah knows the unseen.','ان کے لیے کام کرنے والے جنوں کو ان کی وفات کا علم نہ ہوا اور وہ کام کرتے رہے یہاں تک کہ زمین کے ایک چھوٹے سے کیڑے نے ان کا عصا کھا لیا اور وہ گر گئے، جس سے ظاہر ہوا کہ غیب کا علم صرف اللہ تعالیٰ کو ہے۔']],
yunus: [
['His people would not listen to his call to worship Allah alone. After calling them for a long time, he became upset and left the city before Allah gave him permission to go.','ان کی قوم صرف اللہ کی عبادت کی دعوت نہیں مان رہی تھی۔ لمبے عرصے تک دعوت دینے کے بعد آپ ناراض ہو کر اللہ کی اجازت سے پہلے ہی شہر سے نکل گئے۔'],
['He called out: “La ilaha illa Anta, Subhanaka, inni kuntu minaz-zalimin” — “There is no god but You. Glory be to You. I have surely been among the wrongdoers.”','آپ نے پکارا: لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ — تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ہی ظالموں میں سے تھا۔'],
['This time the people of Nineveh believed in Allah and changed their ways, and Allah blessed them.','اس مرتبہ نینویٰ کے لوگ اللہ پر ایمان لے آئے اور اپنے طریقے بدل لیے، اور اللہ تعالیٰ نے انہیں برکت عطا فرمائی۔'],
['He was sent to the people of a city called Nineveh, to call them to worship Allah alone and leave their wrong ways.','انہیں نینوا نامی شہر کے لوگوں کی طرف بھیجا گیا تھا، تاکہ وہ انہیں صرف اللہ تعالیٰ کی عبادت کرنے اور اپنے غلط طریقے چھوڑنے کی دعوت دیں۔'],
['The people drew lots to make the ship lighter, and the lot fell on Prophet Yunus (Alaihis Salaam) again and again.','لوگوں نے جہاز کو ہلکا کرنے کے لیے قرعہ ڈالا، اور قرعہ بار بار حضرت یونس علیہ السلام کے نام نکلا۔'],
['They were the darkness of the night, the darkness of the deep sea, and the darkness inside the fish.','وہ رات کا اندھیرا، گہرے سمندر کا اندھیرا، اور مچھلی کے اندر کا اندھیرا تھے۔'],
['By Allah\'s command it swallowed him whole without harming him, and later it cast him safely onto the shore.','اللہ تعالیٰ کے حکم سے اس نے انہیں نقصان پہنچائے بغیر پورا نگل لیا، اور بعد میں انہیں بحفاظت ساحل پر ڈال دیا۔'],
['Allah caused a plant with big, wide leaves to grow over him, giving him shade and comfort until his strength returned.','اللہ تعالیٰ نے ان کے اوپر بڑے اور چوڑے پتوں والا ایک پودا اگا دیا، جس نے انہیں سایہ اور آرام دیا یہاں تک کہ ان کی طاقت واپس آ گئی۔'],
['We learn to be patient and never give up too quickly, even when people do not listen.','ہمیں سبق ملتا ہے کہ صبر کریں اور بہت جلد ہار نہ مانیں، چاہے لوگ بات نہ سنیں۔'],
['Allah hears our dua everywhere, even in the darkest and loneliest place, and He forgives those who ask Him sincerely.','اللہ تعالیٰ ہماری دعا ہر جگہ سنتا ہے، چاہے سب سے تاریک اور تنہا جگہ ہی کیوں نہ ہو، اور وہ ان لوگوں کو معاف فرماتا ہے جو اخلاص سے اس سے مانگتے ہیں۔']],
isa: [
['His mother was Maryam (Alaihas Salaam).','آپ کی والدہ حضرت مریم علیہا السلام تھیں۔'],
['He spoke in the cradle and said that he was the servant of Allah.','آپ نے گہوارے میں کلام کیا اور فرمایا کہ آپ اللہ کے بندے ہیں۔'],
['He called people to worship Allah alone.','آپ نے لوگوں کو صرف اللہ کی عبادت کی دعوت دی۔'],
['They told her Allah would give her a son, a word from Him, named Isa, the Messiah, who would be honoured in this world and the next and would be among the righteous.','انہوں نے بتایا کہ اللہ تعالیٰ انہیں ایک بیٹا عطا کرے گا، جو اس کی طرف سے ایک کلمہ ہوگا، جس کا نام عیسیٰ مسیح ہوگا، جو دنیا اور آخرت میں عزت والا ہوگا اور نیک لوگوں میں سے ہوگا۔'],
['The angel told her that Allah creates whatever He wills, and when He decrees a matter He only says \'Be,\' and it is.','فرشتے نے انہیں بتایا کہ اللہ تعالیٰ جو چاہتا ہے پیدا کرتا ہے، اور جب وہ کسی کام کا فیصلہ کرتا ہے تو صرف کہتا ہے ’ہو جا‘ اور وہ ہو جاتا ہے۔'],
['Allah placed a stream beneath her and told her to shake the palm trunk so fresh ripe dates would fall for her to eat.','اللہ تعالیٰ نے ان کے نیچے ایک چشمہ جاری کر دیا اور فرمایا کہ کھجور کے تنے کو ہلائیں تاکہ تازہ پکی کھجوریں گر جائیں اور وہ کھا سکیں۔'],
['Allah taught him the Book and wisdom, the Tawrat and the Injil, and sent him to Bani Israil.','اللہ تعالیٰ نے انہیں کتاب اور حکمت، تورات اور انجیل سکھائی، اور انہیں بنی اسرائیل کی طرف بھیجا۔'],
['He made a bird from clay and breathed into it and it became alive, he healed the blind and the leper, and he brought the dead to life, all by Allah\'s permission.','انہوں نے مٹی سے پرندہ بنایا اور اس میں پھونکا تو وہ زندہ ہو گیا، انہوں نے اندھے اور کوڑھی کو شفا دی، اور مردوں کو زندہ کیا، یہ سب اللہ تعالیٰ کے حکم سے ہوا۔'],
['They asked so that their hearts would rest, and Prophet Isa (Alaihis Salaam) prayed and Allah sent it down as a sign.','انہوں نے اس لیے مانگا تاکہ ان کے دلوں کو اطمینان ہو جائے، اور حضرت عیسیٰ علیہ السلام نے دعا کی اور اللہ تعالیٰ نے اسے ایک نشانی کے طور پر نازل فرما دیا۔'],
['Allah says they did not kill him and did not crucify him, but it was made to appear so to them, and Allah raised Prophet Isa (Alaihis Salaam) up to Himself.','اللہ تعالیٰ فرماتا ہے کہ انہوں نے نہ انہیں قتل کیا اور نہ سولی پر چڑھایا، بلکہ ان کے لیے معاملہ مشتبہ کر دیا گیا، اور اللہ تعالیٰ نے حضرت عیسیٰ علیہ السلام کو اپنی طرف اٹھا لیا۔']]
};
// Urdu story themes and Quran references (Majid 2026-12-26,
// whole folder in Urdu when Urdu is selected).
const LIBRARY_PROPHET_THEME_UR = {"adam":"پہلے انسان","nuh":"عظیم کشتی","ibrahim":"اللہ کے خلیل","ismail":"فرمانبردار بیٹا","yusuf":"خوبصورت خواب","musa":"سمندر کھل گیا","dawud":"بہادر بادشاہ","sulayman":"دانا بادشاہ","yunus":"بڑی مچھلی","isa":"اللہ کے معجزات"};
const LIBRARY_PROPHET_REFS_UR = {"adam":["سورۃ البقرہ (۲:۳۰-۳۷) — حضرت آدم علیہ السلام کی تخلیق، فرشتوں کا سجدہ، ابلیس کا انکار، اور توبہ کی قبولیت","سورۃ الاعراف (۷:۱۹-۲۵) — جنت، ممنوعہ درخت، توبہ، اور زمین پر بھیجا جانا","سورۃ طٰہٰ (۲۰:۱۱۵-۱۲۳) — حضرت آدم علیہ السلام کی لغزش، اللہ تعالیٰ کی مغفرت، اور ہدایت کا وعدہ"],"nuh":["سورۃ ہود (۱۱:۳۶-۴۸) — کشتی کی تعمیر، طوفان، انکار کرنے والا بیٹا، اور ایمان والوں کی نجات","سورۃ نوح (۷۱:۱-۲۸) — حضرت نوح علیہ السلام نے اپنی قوم کو دن رات دعوت دی، انہیں مغفرت طلب کرنے کی ترغیب دی، اور ایمان والوں کے لیے دعا کی","سورۃ القمر (۵۴:۹-۱۴) — قوم نے حضرت نوح علیہ السلام کو جھٹلایا، طوفان آیا، اور کشتی اللہ تعالیٰ کی نگرانی میں چلتی رہی","سورۃ العنکبوت (۲۹:۱۴) — حضرت نوح علیہ السلام اپنی قوم میں ہزار سال سے پچاس سال کم عرصہ رہے"],"ibrahim":["سورۃ الانعام (۶:۷۶-۷۹) — حضرت ابراہیم علیہ السلام نے ستارے، چاند اور سورج پر غور کیا، اور ان کے خالق کی طرف متوجہ ہو گئے","سورۃ الانبیاء (۲۱:۵۱-۷۰) — حضرت ابراہیم علیہ السلام نے بت پرستی کو چیلنج کیا، بتوں کو توڑا، اور آگ ٹھنڈی کر دی گئی","سورۃ الشعراء (۲۶:۶۹-۸۹) — حضرت ابراہیم علیہ السلام نے اللہ تعالیٰ کو اپنا خالق، رہنما، رازق اور شفا دینے والا بیان کیا","سورۃ البقرہ (۲:۱۲۴-۱۲۹، ۲۶۰) — حضرت ابراہیم علیہ السلام کو امام بنایا گیا، پرندوں کو دوبارہ زندہ کیا گیا، اور حضرت اسماعیل علیہ السلام کے ساتھ خانہ کعبہ کی بنیادیں اٹھائی گئیں","سورۃ ابراہیم (۱۴:۳۵-۴۱) — حضرت ابراہیم علیہ السلام نے اپنے اہل خانہ کو بیت اللہ کے قریب آباد کیا اور مکہ مکرمہ کی حفاظت و رزق کے لیے دعا کی"],"ismail":["سورۃ ابراہیم (۱۴:۳۷) — حضرت ابراہیم علیہ السلام نے اپنے اہل خانہ کو بیت اللہ کے قریب ایک وادی میں آباد کیا","سورۃ الصافات (۳۷:۱۰۰-۱۰۷) — بردبار بیٹے کی خوشخبری، خواب، رضاکارانہ فرمانبرداری، اور عظیم قربانی","سورۃ مریم (۱۹:۵۴-۵۵) — حضرت اسماعیل علیہ السلام وعدے کے سچے تھے اور اپنے اہل خانہ کو نماز اور زکاۃ کا حکم دیتے تھے","سورۃ البقرہ (۲:۱۲۷-۱۲۹) — حضرت ابراہیم اور حضرت اسماعیل علیہما السلام خانہ کعبہ کی بنیادیں اٹھاتے ہیں اور اپنی اولاد کے لیے دعا کرتے ہیں"],"yusuf":["سورۃ یوسف (۱۲:۴-۱۸) — حضرت یوسف علیہ السلام خواب میں گیارہ ستارے، سورج اور چاند دیکھتے ہیں، اور ان کے بھائی انہیں کنویں میں ڈال دیتے ہیں","سورۃ یوسف (۱۲:۱۹-۳۵) — قافلہ حضرت یوسف علیہ السلام کو مصر لے جاتا ہے، وہ عزیز کے گھر میں گناہ سے انکار کرتے ہیں، اور انہیں قید میں ڈال دیا جاتا ہے","سورۃ یوسف (۱۲:۳۶-۵۷) — حضرت یوسف علیہ السلام قید میں خوابوں کی تعبیر بتاتے ہیں، بادشاہ کے سات گایوں والے خواب کی تعبیر بیان کرتے ہیں، ان پر سے الزام ختم ہوتا ہے، اور انہیں خزانوں کا نگران بنا دیا جاتا ہے","سورۃ یوسف (۱۲:۵۸-۱۰۱) — بھائی غلہ لینے آتے ہیں، حضرت بنیامین مصر میں رہ جاتے ہیں، حضرت یوسف علیہ السلام اپنے بھائیوں کو معاف کر دیتے ہیں، خاندان دوبارہ مل جاتا ہے، اور خواب پورا ہو جاتا ہے"],"musa":["سورۃ القصص (۲۸:۷-۱۳) — ننھے حضرت موسیٰ علیہ السلام ٹوکری میں، فرعون کے گھر والوں کو ملے","سورۃ القصص (۲۸:۱۴-۲۸) — حضرت موسیٰ علیہ السلام مصر سے نکلے، مدین میں دو خواتین کی مدد کی، اور وہاں کام کیا","سورۃ طٰہٰ (۲۰:۹-۳۶) — وادی طویٰ میں آگ، عصا، روشن ہاتھ، حضرت موسیٰ علیہ السلام کی دعا، اور حضرت ہارون علیہ السلام بطور مددگار","سورۃ الشعراء (۲۶:۶۰-۶۶) — سمندر پھٹ گیا اور حضرت موسیٰ علیہ السلام اور ان کی قوم کو نجات ملی","سورۃ طٰہٰ (۲۰:۸۳-۹۸) — حضرت موسیٰ علیہ السلام کے پہاڑ پر ہونے کے دوران سنہرا بچھڑا، اور ان کی واپسی"],"dawud":["سورۃ البقرہ (۲:۲۴۶-۲۵۱) — طالوت کا لشکر، ایمان والوں کی دعا، اور حضرت داؤد علیہ السلام نے جالوت کو شکست دی","سورۃ سبا (۳۴:۱۰-۱۱) — پہاڑ اور پرندے حضرت داؤد علیہ السلام کے ساتھ اللہ تعالیٰ کی تسبیح کرتے تھے، اور وہ زرہ بناتے تھے","سورۃ الانبیاء (۲۱:۷۸-۷۹) — کھیتی کا مقدمہ، اور اللہ تعالیٰ نے حضرت داؤد علیہ السلام کو سمجھ عطا کی اور پہاڑوں اور پرندوں کو ان کے ساتھ تسبیح کرنے والا بنایا","سورۃ ص (۳۸:۱۷-۲۶) — حضرت داؤد علیہ السلام کی عبادت، دو آدمیوں کا جھگڑا، اور ان کا مغفرت طلب کرنا"],"sulayman":["سورۃ النمل (۲۷:۱۵-۱۹) — حضرت سلیمان علیہ السلام پرندوں اور جانوروں کی بات سمجھتے تھے، اور انہوں نے چیونٹی کی تنبیہ سنی","سورۃ النمل (۲۷:۲۰-۴۴) — ہدہد، سرزمین سبا، تخت، اور ملکہ بلقیس","سورۃ سبا (۳۴:۱۲-۱۴) — ہوا اور جنات حضرت سلیمان علیہ السلام کے لیے کام کرتے تھے، اور عصا کے سہارے ان کی وفات","سورۃ ص (۳۸:۳۵-۴۰) — حضرت سلیمان علیہ السلام کی ایسی بادشاہت کی دعا جو ان کے بعد کسی کو نہ ملے"],"yunus":["سورۃ یونس (۱۰:۹۸) — حضرت یونس علیہ السلام کی قوم ایمان لے آئی اور عذاب ٹال دیا گیا","سورۃ الانبیاء (۲۱:۸۷-۸۸) — اندھیروں میں دعا","سورۃ الصافات (۳۷:۱۳۹-۱۴۸) — کشتی، مچھلی اور پودا"],"isa":["سورۃ آل عمران (۳:۴۲-۴۹) — حضرت مریم علیہا السلام کا انتخاب، حضرت عیسیٰ علیہ السلام کی خوشخبری، اور اللہ تعالیٰ کے حکم سے ان کے معجزات","سورۃ مریم (۱۹:۱۶-۳۴) — حضرت مریم علیہا السلام، حضرت عیسیٰ علیہ السلام کی پیدائش، اور ان کا گہوارے میں کلام کرنا","سورۃ المائدہ (۵:۱۱۲-۱۱۵) — حواری آسمان سے دسترخوان مانگتے ہیں","سورۃ النساء (۴:۱۵۷-۱۵۸) — اللہ تعالیٰ نے حضرت عیسیٰ علیہ السلام کو اپنی طرف اٹھا لیا"]};
function libraryToggleProphetLesson(i) {
  LibraryState.prophetShowLesson[i] = !LibraryState.prophetShowLesson[i];
  renderApp();
}
window.libraryToggleProphetLesson = libraryToggleProphetLesson;
function libraryToggleProphetPoints(i) {
  LibraryState.prophetShowPoints[i] = !LibraryState.prophetShowPoints[i];
  renderApp();
}
window.libraryToggleProphetPoints = libraryToggleProphetPoints;
function libraryToggleProphetQ(i, q) {
  const k = i + '-' + q;
  LibraryState.prophetOpenQ[k] = !LibraryState.prophetOpenQ[k];
  renderApp();
}
window.libraryToggleProphetQ = libraryToggleProphetQ;

// Language toolbar (Majid 2026-12-26): Taleem-ul-Islam, Seerat and
// Stories carry the same two pills as the other folders - Search and
// Select language (English / Urdu) - and no Translation button below.
// English selected shows the whole folder in English, Urdu selected
// shows the whole folder in Urdu (RTL). The choice is remembered per
// folder; until it is picked the pill reads "Select language" and the
// content stays English, like the other folders.
function libraryUrNum(n) {
  return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}
function librarySetFolderLang(folder, v) {
  libraryStopListen(false);
  LibraryState[folder + 'Lang'] = v === 'ur' ? 'ur' : 'en';
  LibraryState[folder + 'LangChosen'] = true;
  try { localStorage.setItem('qs-library-' + folder + '-lang', LibraryState[folder + 'Lang']); } catch (e) {}
  renderApp();
}
window.librarySetFolderLang = librarySetFolderLang;
function libraryFolderToolbar(folder) {
  const ur = LibraryState[folder + 'Lang'] === 'ur';
  const query = LibraryState[folder + 'Query'] || '';
  return '<div class="library-toolbar library-toolbar-2 flex items-center gap-1.5 sm:gap-3 mt-3">'
    + '<input type="text" value="' + libraryEscape(query) + '" data-folder-search="' + folder + '" oninput="libraryFolderSearch(\'' + folder + '\', this.value)" placeholder="' + (ur ? 'تلاش' : 'Search') + '" aria-label="' + (ur ? 'تلاش' : 'Search') + '" ' + (ur ? 'dir="rtl" ' : '') + 'class="library-card-search flex-1 min-w-0 px-1 sm:px-4 py-2 border border-[#E8E6DF] rounded-xl text-[11.5px] sm:text-[15px] bg-white outline-none focus:border-[#0E4D45]">'
    + '<label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">' + (ur ? 'زبان' : 'Language') + '</span>'
    + '<select aria-label="Select language" onchange="librarySetFolderLang(\'' + folder + '\', this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">'
    + '<option value="en" ' + (!ur ? 'selected' : '') + '>' + (ur ? 'انگریزی' : 'English') + '</option>'
    + '<option value="ur" ' + (ur ? 'selected' : '') + '>' + (ur ? 'اردو' : 'Urdu') + '</option>'
    + '</select></label>'
    + '<label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">' + (ur ? 'آواز' : 'Voice') + '</span>'
    + '<select aria-label="Select voice" onchange="librarySetListenVoice(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">'
    + (ur ? [[4,'پرسکون استاد'],[5,'کہانی گو'],[6,'نرم آواز'],[7,'دلنشین آواز']] : [[4,'Calm Teacher'],[5,'British Storyteller'],[6,'Soft Relaxed'],[7,'Warm Clear']]).map(([v,n]) => '<option value="' + v + '" ' + (LibraryState.listenVoice === v ? 'selected' : '') + '>' + n + '</option>').join('')
    + '</select></label></div>';
}
function librarySetListenVoice(v) {
  const wasFolder = __libraryListen.state === 'playing' ? __libraryListen.folder : null;
  libraryStopListen(false);
  LibraryState.listenVoice = [4,5,6,7].includes(Number(v)) ? Number(v) : 4; LibraryState.listenVoiceChosen = true;
  try { localStorage.setItem('qs-library-listen-voice', String(LibraryState.listenVoice)); } catch (e) {}
  if (wasFolder) { libraryStartListen(wasFolder); return; }
  renderApp();
}
window.librarySetListenVoice = librarySetListenVoice;
function librarySetAudioSpeed(v) {
  LibraryState.audioSpeed = [0.75,1,1.25,1.5].includes(Number(v)) ? Number(v) : 1;
  try { localStorage.setItem('qs-library-audio-speed', String(LibraryState.audioSpeed)); } catch (e) {}
  if (__libraryListen.audio) __libraryListen.audio.playbackRate = LibraryState.audioSpeed;
  if (typeof libraryAudio !== 'undefined' && libraryAudio) libraryAudio.playbackRate = LibraryState.audioSpeed;
  if (__libraryListen.state !== 'idle' && !__libraryListen.audio && __libraryListen.folder) {
    const f = __libraryListen.folder; libraryStopListen(false); libraryStartListen(f); return;
  }
  renderApp();
}
window.librarySetAudioSpeed = librarySetAudioSpeed;
// Speed tap-cycle (Majid 2026-12-26): tap 1x and the speed rises
// 1x -> 1.25x -> 1.5x -> 0.75x -> 1x, no dropdown.
function libraryCycleAudioSpeed() {
  const order = [1, 1.25, 1.5, 0.75];
  const i = order.indexOf(LibraryState.audioSpeed);
  librarySetAudioSpeed(order[(i + 1) % order.length]);
}
window.libraryCycleAudioSpeed = libraryCycleAudioSpeed;
function libraryRecordedAudioUrl(folder) {
  let id = '', dir = folder;
  if (folder === 'prophet') { dir = 'stories'; id = (LIBRARY_PROPHETS[LibraryState.prophetStory] || LIBRARY_PROPHETS[0]).key; }
  else if (folder === 'seerat') id = LibraryState.seeratGrade + '-' + LibraryState.seeratTopic;
  else id = LibraryState.taleemGroup + '-' + LibraryState.taleemTopic;
  const urAudio = LibraryState[folder + 'Lang'] === 'ur';
  return 'https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/audio/' + dir + '/v' + LibraryState.listenVoice + '/' + id + (urAudio ? '-ur' : '') + '.mp3';
}
window.libraryRecordedAudioUrl = libraryRecordedAudioUrl;
let __libraryHoldAt = 0;
function librarySeekIcon(dir, size) {
  const d = 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z';
  const flip = dir > 0 ? ' transform="translate(24 0) scale(-1 1)"' : '';
  return '<svg width="' + (size || 26) + '" height="' + (size || 26) + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"' + flip + '/><text x="12" y="15.6" text-anchor="middle" font-size="6.8" font-weight="800" fill="currentColor">10</text></svg>';
}
window.librarySeekIcon = librarySeekIcon;
function librarySeekListen(sec) {
  if (Date.now() - __libraryHoldAt < 500) return;
  if (__libraryListen.audio) { try { __libraryListen.audio.currentTime = Math.max(0, __libraryListen.audio.currentTime + sec); } catch (e) {} }
}
window.librarySeekListen = librarySeekListen;
function librarySeekQuran(sec) {
  if (Date.now() - __libraryHoldAt < 500) return;
  if (typeof libraryAudio !== 'undefined' && libraryAudio) {
    try {
      let target = Math.max(0, libraryAudio.currentTime + sec);
      const b = LibraryState._kurdiBounds;
      if (b && b.audio === libraryAudio) target = Math.max(b.start, Math.min(b.end, target));
      libraryAudio.currentTime = target;
    } catch (e) {}
  }
}
window.librarySeekQuran = librarySeekQuran;
let __libraryHoldTimer = null;
let __libraryHoldActive = false;
function libraryHoldSpeedStart(which) {
  __libraryHoldActive = false;
  clearTimeout(__libraryHoldTimer);
  __libraryHoldTimer = setTimeout(function () {
    __libraryHoldActive = true;
    __libraryHoldAt = Date.now();
    if (which === 'quran') { if (typeof libraryAudio !== 'undefined' && libraryAudio) libraryAudio.playbackRate = 2; }
    else if (__libraryListen.audio) __libraryListen.audio.playbackRate = 2;
    if (typeof showToastNotification === 'function') showToastNotification('2x', 'success');
  }, 400);
}
window.libraryHoldSpeedStart = libraryHoldSpeedStart;
function libraryHoldSpeedEnd(which) {
  if (__libraryHoldTimer) { clearTimeout(__libraryHoldTimer); __libraryHoldTimer = null; }
  // A completed hold suppresses the click that follows release, so
  // holding for 2x never also seeks 10 seconds. A short tap seeks.
  if (__libraryHoldActive) __libraryHoldAt = Date.now();
  __libraryHoldActive = false;
  if (which === 'quran') { if (typeof libraryAudio !== 'undefined' && libraryAudio) libraryAudio.playbackRate = LibraryState.audioSpeed; }
  else if (__libraryListen.audio) __libraryListen.audio.playbackRate = LibraryState.audioSpeed;
}
window.libraryHoldSpeedEnd = libraryHoldSpeedEnd;
function libraryFolderSearch(folder, value) {
  LibraryState[folder + 'Query'] = value;
  const detailToList = { 'prophet-story': 'prophets', 'taleem-topic': 'taleem-group', 'seerat-topic': 'seerat-grade' };
  if (detailToList[LibraryState.view] && String(value || '').trim()) {
    LibraryState.view = detailToList[LibraryState.view];
    renderApp();
    const input = document.querySelector('[data-folder-search="' + folder + '"]');
    if (input) {
      input.focus();
      try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
    }
    return;
  }
  let shown = 0;
  document.querySelectorAll('[data-folder-card="' + folder + '"]').forEach(card => {
    const ok = libraryCardMatches(value, card.dataset.num, [card.dataset.search]);
    card.style.display = ok ? '' : 'none';
    if (ok) shown++;
  });
  const searching = !!String(value || '').trim();
  document.querySelectorAll('[data-folder-groups="' + folder + '"]').forEach(el => {
    el.style.display = searching ? 'none' : '';
  });
  document.querySelectorAll('[data-folder-results="' + folder + '"]').forEach(el => {
    el.style.display = searching ? '' : 'none';
  });
  const empty = document.getElementById('library-' + folder + '-empty');
  if (empty) empty.style.display = searching && !shown ? '' : 'none';
  if (typeof libraryPanelSync === 'function') libraryPanelSync();
  if (typeof libraryEditorAfterPage === 'function' && document.getElementById('library-pen-canvas')
      && libraryEditorKey() !== libraryEditorCurrentKey) libraryEditorAfterPage();
}
window.libraryFolderSearch = libraryFolderSearch;
// Listen (Majid 2026-12-26): the device voice reads the open topic
// in the selected language - English text with an English voice,
// Urdu text with an Urdu voice. Play / Pause / Stop; changing topic,
// language or going back stops it.
let __libraryListen = { folder: null, state: 'idle' }; // idle | playing | paused
function librarySpeedHtml() {
  return '<button type="button" aria-label="Speed ' + LibraryState.audioSpeed + 'x. Tap to change speed" title="Tap to change speed" onclick="libraryCycleAudioSpeed()" class="qs-speed-cycle">' + LibraryState.audioSpeed + 'x</button>';
}
function libraryListenHtml(folder, ur) {
  const stopBtn = '<button type="button" aria-label="' + (ur ? 'بند کریں' : 'Stop') + '" title="' + (ur ? 'بند کریں' : 'Stop') + '" onclick="libraryStopListen(true)" class="qs-player-stop"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>';
  const seek = (sec, label) => '<button type="button" aria-label="' + label + '" title="' + label + '" onclick="librarySeekListen(' + sec + ')" onpointerdown="libraryHoldSpeedStart(\'listen\')" onpointerup="libraryHoldSpeedEnd(\'listen\')" onpointerleave="libraryHoldSpeedEnd(\'listen\')" onpointercancel="libraryHoldSpeedEnd(\'listen\')" class="qs-player-seek">' + librarySeekIcon(sec, 34) + '</button>';
  const playBtn = (onclick, label, icon) => '<button type="button" aria-label="' + label + '" title="' + label + '" onclick="' + onclick + '" class="qs-player-play">' + icon + '</button>';
  const pauseIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.2"/><rect x="14" y="4" width="5" height="16" rx="1.2"/></svg>';
  const playIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="margin-left:3px"><path d="M7 4.5v15l13-7.5z"/></svg>';
  if (__libraryListen.folder === folder && __libraryListen.state === 'playing') {
    return '<div class="qs-player-row">' + seek(-10, '-10s') + playBtn('libraryPauseListen()', 'Pause', pauseIcon) + seek(10, '+10s') + stopBtn + librarySpeedHtml() + '</div>';
  }
  if (__libraryListen.folder === folder && __libraryListen.state === 'error') {
    return '<div class="qs-player-row" style="gap:8px"><span style="font-size:13px;font-weight:600;color:#8A1F16">' + (ur ? 'آواز لوڈ نہیں ہو سکی' : 'Audio could not load') + '</span>'
      + '<button type="button" onclick="libraryStartListen(\'' + folder + '\')" style="min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#0E4D45;color:#fff;font-weight:700;cursor:pointer">' + (ur ? 'دوبارہ کوشش کریں' : 'Retry') + '</button></div>';
  }
  if (__libraryListen.folder === folder && __libraryListen.state === 'paused') {
    return '<div class="qs-player-row">' + seek(-10, '-10s') + playBtn('libraryResumeListen()', 'Resume', playIcon) + seek(10, '+10s') + stopBtn + librarySpeedHtml() + '</div>';
  }
  // Small Listen (Majid 2026-12-26): same small text option as
  // Lesson / Main Points, one row Listen | Lesson | Main Points
  // (Taleem: Listen | Main Points). No speed in the idle row:
  // speed appears with the player after tapping Listen.
  return '<button type="button" onclick="libraryStartListen(\'' + folder + '\')" class="qs-listen-small"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9.4 9.4 0 0 1 0 13"/></svg><span>' + (ur ? 'سنیں' : 'Listen') + '</span></button>';
}
function libraryListenText(folder) {
  const ur = LibraryState[folder + 'Lang'] === 'ur';
  if (folder === 'prophet') {
    const p = LIBRARY_PROPHETS[LibraryState.prophetStory] || LIBRARY_PROPHETS[0];
    return { ur, title: ur ? 'حضرت ' + p.ar + ' علیہ السلام' : 'Prophet ' + p.name, parts: (ur ? p.ur : p.en) || [] };
  }
  if (folder === 'seerat') {
    const topics = librarySeeratTopics(LibraryState.seeratGrade);
    const t = topics.find(x => x.n === LibraryState.seeratTopic) || topics[0] || {};
    return { ur, title: ur ? (t.arabic || t.title || '') : (t.title || ''), parts: (ur ? t.ur : t.en) || [] };
  }
  const topics = libraryTaleemTopics(LibraryState.taleemGroup);
  const t = topics.find(x => x.n === LibraryState.taleemTopic) || topics[0] || {};
  const qa = (ur ? t.qa_ur : t.qa_en) || [];
  return {
    ur,
    title: ur ? (t.title_ur || t.title || '') : (t.title || ''),
    parts: qa.map(item => (ur ? 'سوال: ' : 'Question: ') + item.q + ' ' + (ur ? 'جواب: ' : 'Answer: ') + item.a)
  };
}
function libraryStartListen(folder) {
  if (true) {
    libraryStopListen(false);
    const audio = new Audio(libraryRecordedAudioUrl(folder));
    audio.playbackRate = LibraryState.audioSpeed;
    __libraryListen = { folder, state: 'playing', audio };
    const fail = () => {
      if (__libraryListen.audio !== audio) return;
      __libraryListen = { folder, state: 'error' };
      renderApp();
    };
    audio.onended = function () { if (__libraryListen.audio === audio) { __libraryListen = { folder: null, state: 'idle' }; renderApp(); } };
    audio.onerror = fail;
    const played = audio.play();
    if (played && played.catch) played.catch(err => {
      // AbortError is our own pause/stop interrupting play().
      if (err && err.name === 'AbortError') return;
      fail();
    });
    renderApp();
    return;
  }
  const synth = window.speechSynthesis;
  const ur = LibraryState[folder + 'Lang'] === 'ur';
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
    if (typeof showToastNotification === 'function') showToastNotification(ur ? 'اس ڈیوائس پر آواز دستیاب نہیں ہے' : 'Voice is not available on this device', 'error');
    return;
  }
  const voices = synth.getVoices ? synth.getVoices() : [];
  const want = ur ? 'ur' : 'en';
  const voice = voices.find(v => String(v.lang || '').toLowerCase().startsWith(want))
    || (!ur ? voices.find(v => String(v.lang || '').toLowerCase().startsWith('en')) : null);
  if (ur && voices.length && !voice) {
    if (typeof showToastNotification === 'function') showToastNotification('اس ڈیوائس پر اردو آواز دستیاب نہیں ہے', 'error');
    return;
  }
  libraryStopListen(false);
  const data = libraryListenText(folder);
  const chunks = [];
  [data.title].concat(data.parts).forEach(part => {
    String(part || '').split(/(?<=[.!?؟۔])\s+/).forEach(sentence => {
      let rest = sentence.trim();
      while (rest.length > 220) {
        let cut = rest.lastIndexOf(' ', 220);
        if (cut < 80) cut = 220;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) chunks.push(rest);
    });
  });
  if (!chunks.length) return;
  __libraryListen = { folder, state: 'playing' };
  chunks.forEach((chunk, idx) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = ur ? 'ur-PK' : 'en-US';
    if (voice) u.voice = voice;
    u.rate = (ur ? 0.92 : 0.96) * LibraryState.audioSpeed;
    if (idx === chunks.length - 1) {
      u.onend = function () {
        if (__libraryListen.folder === folder && __libraryListen.state !== 'idle') {
          __libraryListen = { folder: null, state: 'idle' };
          renderApp();
        }
      };
    }
    synth.speak(u);
  });
  renderApp();
}
window.libraryStartListen = libraryStartListen;
function libraryPauseListen() {
  if (__libraryListen.audio) __libraryListen.audio.pause();
  else if (window.speechSynthesis) window.speechSynthesis.pause();
  __libraryListen.state = 'paused';
  renderApp();
}
window.libraryPauseListen = libraryPauseListen;
function libraryResumeListen() {
  if (__libraryListen.audio) {
    const audio = __libraryListen.audio;
    audio.playbackRate = LibraryState.audioSpeed;
    const played = audio.play();
    if (played && played.catch) played.catch(err => {
      if (err && err.name === 'AbortError') return;
      if (__libraryListen.audio === audio) { __libraryListen = { folder: __libraryListen.folder, state: 'error' }; renderApp(); }
    });
  }
  else if (window.speechSynthesis) window.speechSynthesis.resume();
  __libraryListen.state = 'playing';
  renderApp();
}
window.libraryResumeListen = libraryResumeListen;
function libraryStopListen(rerender) {
  if (__libraryListen.audio) { try { __libraryListen.audio.pause(); } catch (e) {} __libraryListen.audio.onended = null; __libraryListen.audio.onerror = null; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  const wasActive = __libraryListen.state !== 'idle';
  __libraryListen = { folder: null, state: 'idle' };
  if (rerender && wasActive) renderApp();
}
window.libraryStopListen = libraryStopListen;
function libraryFolderEmpty(folder) {
  const ur = LibraryState[folder + 'Lang'] === 'ur';
  const searching = !!String(LibraryState[folder + 'Query'] || '').trim();
  return '<div id="library-' + folder + '-empty" style="' + (searching ? '' : 'display:none') + '" class="text-center text-sm text-[#7A8684] py-10">' + (ur ? 'کوئی نتیجہ نہیں ملا' : 'No results found') + '</div>';
}

// Taleem-ul-Islam (Majid 2026-12-25, preview approved): only the topics
// not already in the Library, no pictures, our Kalimas/Hadith theme,
// every topic on its own card, Translation + Main Points buttons only.
// Content (115 topics, English Q&A from his own book, Urdu translation,
// main points) is lazy-loaded from taleem-data.js.
const LIBRARY_TALEEM_GROUPS = [
  { key: 'aqaid', name: 'Aqaid', ar: 'عقائد', nameUr: 'عقائد', count: 35 },
  { key: 'wudu', name: 'Wudu & Purity', ar: 'طہارت', nameUr: 'وضو اور طہارت', count: 21 },
  { key: 'salah', name: 'Salah Masail', ar: 'مسائلِ نماز', nameUr: 'مسائلِ نماز', count: 39 },
  { key: 'roza', name: "Roza & I'tikaf", ar: 'روزہ و اعتکاف', nameUr: 'روزہ و اعتکاف', count: 15 },
  { key: 'zakat', name: 'Zakat & Sadaqah', ar: 'زکوٰۃ و صدقہ', nameUr: 'زکوٰۃ و صدقہ', count: 5 }
];
let LIBRARY_TALEEM = [];
let __taleemDataState = 'idle';
function libraryTaleemReady() { return __taleemDataState === 'ready'; }
function loadTaleemDataOnce() {
  if (__taleemDataState === 'loading' || __taleemDataState === 'ready') return;
  __taleemDataState = 'loading';
  const sc = document.createElement('script');
  sc.src = 'taleem-data.js?v=8dd7293a2b';
  const timer = setTimeout(function () {
    if (__taleemDataState === 'loading') { __taleemDataState = 'error'; if (typeof renderApp === 'function') renderApp(); }
  }, 25000);
  sc.onload = function () {
    clearTimeout(timer);
    LIBRARY_TALEEM = window.__TALEEM_DATA__ || [];
    __taleemDataState = LIBRARY_TALEEM.length ? 'ready' : 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  sc.onerror = function () {
    clearTimeout(timer);
    __taleemDataState = 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  document.head.appendChild(sc);
}
function libraryRetryTaleemData() {
  __taleemDataState = 'idle';
  loadTaleemDataOnce();
  if (typeof renderApp === 'function') renderApp();
}
window.libraryRetryTaleemData = libraryRetryTaleemData;
window.loadTaleemDataOnce = loadTaleemDataOnce;
function libraryTaleemGroupMeta(key) {
  return LIBRARY_TALEEM_GROUPS.find(g => g.key === key) || LIBRARY_TALEEM_GROUPS[0];
}
function libraryTaleemTopics(key) {
  return LIBRARY_TALEEM.filter(t => t.group === key).sort((a, b) => a.n - b.n);
}
function libraryOpenTaleem() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  libraryStopAudio();
  LibraryState.view = 'taleem';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenTaleem = libraryOpenTaleem;
function libraryShowTaleem() {
  libraryStopListen(false);
  libraryStopAudio();
  LibraryState.view = 'taleem';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowTaleem = libraryShowTaleem;
function libraryOpenTaleemGroup(key) {
  libraryStopListen(false);
  LibraryState.taleemGroup = libraryTaleemGroupMeta(key).key;
  LibraryState.view = 'taleem-group';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenTaleemGroup = libraryOpenTaleemGroup;
function libraryShowTaleemGroup() {
  libraryStopListen(false);
  LibraryState.view = 'taleem-group';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowTaleemGroup = libraryShowTaleemGroup;
function libraryOpenTaleemTopic(n) {
  libraryStopListen(false);
  const topics = libraryTaleemTopics(LibraryState.taleemGroup);
  const max = topics.length || libraryTaleemGroupMeta(LibraryState.taleemGroup).count;
  LibraryState.taleemTopic = Math.min(max, Math.max(1, Math.round(Number(n) || 1)));
  LibraryState.view = 'taleem-topic';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenTaleemTopic = libraryOpenTaleemTopic;
function libraryToggleTaleemPoints() {
  const k = LibraryState.taleemGroup + '-' + LibraryState.taleemTopic;
  LibraryState.taleemShowPoints[k] = !LibraryState.taleemShowPoints[k];
  renderApp();
}
window.libraryToggleTaleemPoints = libraryToggleTaleemPoints;

// Seerat-un-Nabi (Majid 2026-12-26, preview approved): one folder,
// Grade-I (15 stories) and Grade-II (20 topics), Hadith/Stories card
// pattern, Translation + Lesson + Main Points + tappable questions.
// Symbolic scenes only; never a picture or face of the Prophet ﷺ.
// Content is lazy-loaded from seerat-data.js.
const LIBRARY_SEERAT_GRADES = [
  { key: 'grade1', name: 'Grade-I', ar: 'گریڈ I', count: 15, unit: 'STORIES' },
  { key: 'grade2', name: 'Grade-II', ar: 'گریڈ II', count: 20, unit: 'TOPICS' }
];
let LIBRARY_SEERAT = [];
let __seeratDataState = 'idle';
function librarySeeratReady() { return __seeratDataState === 'ready'; }
function loadSeeratDataOnce() {
  if (__seeratDataState === 'loading' || __seeratDataState === 'ready') return;
  __seeratDataState = 'loading';
  const sc = document.createElement('script');
  sc.src = 'seerat-data.js?v=9d630e572d';
  const timer = setTimeout(function () {
    if (__seeratDataState === 'loading') { __seeratDataState = 'error'; if (typeof renderApp === 'function') renderApp(); }
  }, 25000);
  sc.onload = function () {
    clearTimeout(timer);
    LIBRARY_SEERAT = window.__SEERAT_DATA__ || [];
    __seeratDataState = LIBRARY_SEERAT.length ? 'ready' : 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  sc.onerror = function () {
    clearTimeout(timer);
    __seeratDataState = 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  document.head.appendChild(sc);
}
function libraryRetrySeeratData() {
  __seeratDataState = 'idle';
  loadSeeratDataOnce();
  if (typeof renderApp === 'function') renderApp();
}
window.libraryRetrySeeratData = libraryRetrySeeratData;
window.loadSeeratDataOnce = loadSeeratDataOnce;
function librarySeeratGradeMeta(key) {
  return LIBRARY_SEERAT_GRADES.find(g => g.key === key) || LIBRARY_SEERAT_GRADES[0];
}
function librarySeeratTopics(key) {
  return LIBRARY_SEERAT.filter(t => t.grade === key).sort((a, b) => a.n - b.n);
}
function libraryOpenSeerat() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  libraryStopAudio();
  LibraryState.view = 'seerat';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenSeerat = libraryOpenSeerat;
function libraryShowSeerat() {
  libraryStopListen(false);
  libraryStopAudio();
  LibraryState.view = 'seerat';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowSeerat = libraryShowSeerat;
function libraryOpenSeeratGrade(key) {
  libraryStopListen(false);
  LibraryState.seeratGrade = librarySeeratGradeMeta(key).key;
  LibraryState.view = 'seerat-grade';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenSeeratGrade = libraryOpenSeeratGrade;
function libraryShowSeeratGrade() {
  libraryStopListen(false);
  LibraryState.view = 'seerat-grade';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowSeeratGrade = libraryShowSeeratGrade;
function libraryOpenSeeratTopic(n) {
  libraryStopListen(false);
  const topics = librarySeeratTopics(LibraryState.seeratGrade);
  const max = topics.length || librarySeeratGradeMeta(LibraryState.seeratGrade).count;
  LibraryState.seeratTopic = Math.min(max, Math.max(1, Math.round(Number(n) || 1)));
  LibraryState.view = 'seerat-topic';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenSeeratTopic = libraryOpenSeeratTopic;
function libraryToggleSeeratLesson() {
  const k = LibraryState.seeratGrade + '-' + LibraryState.seeratTopic;
  LibraryState.seeratShowLesson[k] = !LibraryState.seeratShowLesson[k];
  renderApp();
}
window.libraryToggleSeeratLesson = libraryToggleSeeratLesson;
function libraryToggleSeeratPoints() {
  const k = LibraryState.seeratGrade + '-' + LibraryState.seeratTopic;
  LibraryState.seeratShowPoints[k] = !LibraryState.seeratShowPoints[k];
  renderApp();
}
window.libraryToggleSeeratPoints = libraryToggleSeeratPoints;
function libraryToggleSeeratQ(j) {
  const k = LibraryState.seeratGrade + '-' + LibraryState.seeratTopic + '-' + j;
  LibraryState.seeratOpenQ[k] = !LibraryState.seeratOpenQ[k];
  renderApp();
}
window.libraryToggleSeeratQ = libraryToggleSeeratQ;
function librarySeeratScene(scene) {
  const map = { kaaba: 'ibrahim', dome: 'sulayman', mosque: 'sulayman', camel: 'ismail', palm: 'isa', cave: 'yusuf', moon: 'yusuf', star: 'yusuf', sheep: 'dawud', heart: 'adam', book: 'adam', sun: 'ibrahim' };
  return libraryProphetScene(map[scene] || 'adam');
}
function libraryMushafPage(n) {
  const target = Math.min(libraryReaderTotal(), Math.max(1, Number(n) || 1));
  const area = document.getElementById('mushaf-page-area');
  const el = document.getElementById('mushaf-page-' + target);
  if (area && el && (LibraryState.view === 'mushaf' || LibraryState.view === 'qaida' || LibraryState.view === 'qaida2' || LibraryState.view === 'ahsanul')) {
    const far = Math.abs(target - libraryReaderPage()) > 2;
    libraryMushafSetCurrentPage(target, true);
    area.scrollTo({ top: Math.max(0, el.offsetTop - 12), behavior: far ? 'auto' : 'smooth' });
    return;
  }
  if (typeof libraryEditorBeforePage === 'function') libraryEditorBeforePage();
  libraryStopAudio();
  libraryReaderSetPageState(target);
  try { localStorage.setItem(libraryReaderStorageKey(), String(target)); } catch (e) {}
  renderApp();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
}
window.libraryMushafPage = libraryMushafPage;

// Scroll Mushaf (Majid 2026-12-17): pages stacked vertically like a PDF
// reader, half of one page and half of the next visible while scrolling.
let __mushafScrollRaf = false, __mushafEditorTimer = null, __mushafPagesHtml = null, __qaidaPagesHtml = null, __qaida2PagesHtml = null, __ahsanulPagesHtml = null;
// Fast page loading (Majid 2026-12-17): the small w512 image (~150 KB)
// shows first, then the sharp w720 (~420 KB) swaps in behind it for the
// page being read and its neighbours, so pages appear quickly without
// losing sharpness. Neighbours preload ahead of scrolling.
// Page cache removed (Majid 2026-12-17): caching cross-origin page
// images in a service worker stalled loads for minutes on his phone.
// Since 2026-12-21 sw.js is the installable-app worker: network
// first for same-origin files only, cross-origin pages are never
// intercepted or cached, and old Mushaf page caches are deleted on
// activate. It is registered from index.html on load; this helper
// only clears any leftover Mushaf page cache on this device.
let __mushafSwTried = false;
function libraryMushafRegisterSw() {
  if (__mushafSwTried) return;
  __mushafSwTried = true;
  try {
    if ('caches' in window) caches.keys().then(names => names
      .filter(n => n.indexOf('qs-mushaf-pages-') === 0)
      .forEach(n => caches.delete(n))).catch(() => {});
  } catch (e) {}
}
function libraryMushafLoadImg(img, priority) {
  if (!img || img.dataset.loading) return;
  img.dataset.loading = '1';
  try { img.fetchPriority = priority || 'auto'; } catch (e) {}
  img.src = img.getAttribute('data-src');
  libraryMushafImgWatch(img);
}
// A hung server never fires onerror, so the page would spin forever.
// Watch every attempt (first source and fallback alike): on timeout
// move to the fallback, and if that hangs too, show Retry.
function libraryMushafImgWatch(img) {
  clearTimeout(img.__qsWatch);
  img.__qsWatch = setTimeout(() => {
    if (img.complete && img.naturalWidth) return;
    if (!img.isConnected) return;
    libraryMushafImgError(img);
  }, 15000);
}
window.libraryMushafImgWatch = libraryMushafImgWatch;
function libraryMushafImgRetry(btn) {
  const holder = btn && btn.closest ? btn.closest('[data-page]') : null;
  const img = holder ? holder.querySelector('img[data-src]') : null;
  if (!img) return;
  delete img.dataset.fbTried;
  delete img.dataset.loading;
  delete img.dataset.hiDone;
  delete img.dataset.hiLoading;
  img.style.display = '';
  const page = Number(holder.getAttribute('data-page')) || '';
  if (img.previousElementSibling) {
    img.previousElementSibling.style.display = '';
    img.previousElementSibling.textContent = 'Loading page ' + page + '\u2026';
  }
  libraryMushafLoadImg(img, 'high');
}
window.libraryMushafImgRetry = libraryMushafImgRetry;
function libraryMushafUpgrade(img) {
  if (!img || img.dataset.hiDone || img.dataset.hiLoading) return;
  if (!img.complete || !img.naturalWidth) return;
  const hi = img.getAttribute('data-hi');
  if (!hi) return;
  img.dataset.hiLoading = '1';
  const pre = new Image();
  pre.decoding = 'async';
  try { pre.fetchPriority = 'low'; } catch (e) {}
  const hiTimer = setTimeout(() => { delete img.dataset.hiLoading; }, 20000);
  pre.onload = () => { clearTimeout(hiTimer); img.dataset.hiDone = '1'; img.src = pre.src; };
  pre.onerror = () => {
    const fb = img.getAttribute('data-hi-fallback');
    if (fb && pre.src !== fb) { pre.src = fb; return; }
    clearTimeout(hiTimer);
    delete img.dataset.hiLoading;
  };
  pre.src = hi;
}
window.libraryMushafUpgrade = libraryMushafUpgrade;
function libraryMushafImgLoaded(img) {
  clearTimeout(img.__qsWatch);
  if (img.previousElementSibling) img.previousElementSibling.style.display = 'none';
  const holder = img.parentElement;
  const page = holder ? Number(holder.getAttribute('data-page')) : 0;
  if (page && page === libraryReaderPage()) libraryMushafUpgrade(img);
}
window.libraryMushafImgLoaded = libraryMushafImgLoaded;
// Cloudflare R2 first (fast, cached); if R2 ever fails, fall back
// to the direct archive.org server URL once.
function libraryMushafImgError(img) {
  const fb = img.getAttribute('data-fallback');
  if (fb && !img.dataset.fbTried) {
    img.dataset.fbTried = '1';
    img.src = fb;
    libraryMushafImgWatch(img);
    return;
  }
  clearTimeout(img.__qsWatch);
  if (img.previousElementSibling) {
    img.previousElementSibling.style.display = '';
    img.previousElementSibling.innerHTML = '<span>Page could not load.</span>'
      + '<button type="button" onclick="libraryMushafImgRetry(this)" style="min-height:40px;margin-left:10px;padding:0 16px;border-radius:999px;border:0;background:#0E4D45;color:#fff;font-weight:700;cursor:pointer">Retry</button>';
  }
  img.style.display = 'none';
}
window.libraryMushafImgError = libraryMushafImgError;
function libraryMushafPreloadAround(page) {
  libraryMushafRegisterSw();
  // Only the current page and its immediate neighbours load at once;
  // loading five pages plus sharp upgrades together starved the page
  // being read on a slow connection (Majid 2026-12-17).
  for (let d = -1; d <= 1; d++) {
    const el = document.getElementById('mushaf-page-' + (page + d));
    const img = el ? el.querySelector('img[data-src]') : null;
    if (!img) continue;
    libraryMushafLoadImg(img, d === 0 ? 'high' : 'low');
    if (d === 0) libraryMushafUpgrade(img);
  }
  libraryMushafWarmAhead(page);
}
// Warm the next pages in the background, one at a time while idle, so
// scrolling does not wait on the network. Stops and restarts whenever
// the current page moves, and never competes with the page being read.
let __mushafWarmToken = 0;
function libraryMushafWarmAhead(page) {
  const token = ++__mushafWarmToken;
  const queue = [];
  for (let d = 2; d <= 5; d++) queue.push(page + d);
  for (let d = -2; d >= -3; d--) queue.push(page + d);
  const step = () => {
    if (token !== __mushafWarmToken || (LibraryState.view !== 'mushaf' && LibraryState.view !== 'qaida' && LibraryState.view !== 'qaida2' && LibraryState.view !== 'ahsanul')) return;
    const n = queue.shift();
    if (!n) return;
    if (n < 1 || n > libraryReaderTotal()) { step(); return; }
    const el = document.getElementById('mushaf-page-' + n);
    const img = el ? el.querySelector('img[data-src]') : null;
    if (!img || img.dataset.loading) { step(); return; }
    libraryMushafLoadImg(img, 'low');
    const wait = () => { if (token === __mushafWarmToken) setTimeout(step, 350); };
    if (img.complete && img.naturalWidth) wait();
    else {
      img.addEventListener('load', wait, { once: true });
      img.addEventListener('error', wait, { once: true });
      setTimeout(wait, 8000);
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(step, { timeout: 2500 });
  else setTimeout(step, 900);
}
function libraryMushafSetCurrentPage(n, immediateEditor) {
  const target = Math.min(libraryReaderTotal(), Math.max(1, Number(n) || 1));
  const changed = target !== libraryReaderPage();
  if (changed && typeof libraryEditorBeforePage === 'function') libraryEditorBeforePage();
  libraryReaderSetPageState(target);
  if (changed) { try { localStorage.setItem(libraryReaderStorageKey(), String(target)); } catch (e) {} }
  const el = document.getElementById('mushaf-page-' + target);
  const head = document.getElementById('mushaf-header-text');
  if (head && el) head.innerHTML = el.getAttribute('data-header') || head.innerHTML;
  libraryMushafPanApply();
  const input = document.getElementById('mushaf-page-input');
  // Sync the side box on scroll even while it keeps focus after a go-to;
  // only leave it alone while Majid is actively typing a page number.
  if (input && !input.dataset.editing) input.value = target;
  if (changed) {
    libraryMushafPreloadAround(target);
    clearTimeout(__mushafEditorTimer);
    if (immediateEditor) { if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage(); }
    else __mushafEditorTimer = setTimeout(() => { if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage(); }, 250);
  }
}
window.libraryMushafSetCurrentPage = libraryMushafSetCurrentPage;
// Top horizontal strip (Majid 2026-12-22, corrected): this strip does
// NOT change the page. It moves the page itself left or right on the
// screen - drag the grey pill left and the page goes full left (room
// on the right for the Lesson window), drag it right and the page
// goes full right, middle is centre. Page number, header and scroll
// position never change from this strip. The position is remembered
// on this device.
let __mushafPanRatio = (() => {
  try {
    const v = Number(localStorage.getItem('qs-library-page-pan'));
    if (isFinite(v)) return Math.min(1, Math.max(-1, v));
  } catch (e) {}
  return 0;
})();
let __mushafPanPx = null, __mushafPanDrag = false;
function libraryMushafPanRatio() { return __mushafPanRatio; }
window.libraryMushafPanRatio = libraryMushafPanRatio;
function libraryMushafPanApply() {
  const track = document.getElementById('mushaf-top-scroll');
  const thumb = document.getElementById('mushaf-top-scroll-thumb');
  const area = document.getElementById('mushaf-page-area');
  if (track && thumb) {
    const half = thumb.offsetWidth / 2, w = track.clientWidth;
    thumb.style.left = (half + Math.max(0, w - 2 * half) * ((__mushafPanRatio + 1) / 2)) + 'px';
    track.setAttribute('aria-valuenow', String(Math.round(__mushafPanRatio * 100)));
  }
  if (!area) return;
  const el = document.getElementById('mushaf-page-' + libraryReaderPage()) || area.firstElementChild;
  if (!el) return;
  const spare = area.clientWidth - el.offsetWidth;
  const layoutLeft = spare > 0 ? spare / 2 : 0;
  const tx = Math.round((spare / 2 - layoutLeft) + __mushafPanRatio * Math.abs(spare) / 2);
  area.style.setProperty('--mushaf-pan', tx + 'px');
  // The Juz strip above moves left/right with the page (Majid
  // 2026-12-22): same width as the page, aligned over it.
  const head = document.getElementById('mushaf-header-text');
  if (head) {
    head.style.transform = 'none';
    head.style.width = el.offsetWidth + 'px';
    head.style.margin = '0 auto';
    head.style.paddingLeft = '8px';
    head.style.paddingRight = '8px';
    const hr = head.getBoundingClientRect();
    const ar = area.getBoundingClientRect();
    head.style.transform = 'translateX(' + Math.round(ar.left + layoutLeft + tx - hr.left) + 'px)';
  }
  // Editor marks are a screen-space bitmap: shift them by the same
  // amount so ink already on the page travels with the page.
  if (__mushafPanPx !== null && tx !== __mushafPanPx) {
    const c = document.getElementById('library-pen-canvas');
    if (c && c.width && c.height) {
      const keep = document.createElement('canvas');
      keep.width = c.width; keep.height = c.height;
      keep.getContext('2d').drawImage(c, 0, 0);
      const ctx = libraryEditorCtx(c);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.drawImage(keep, tx - __mushafPanPx, 0, innerWidth, innerHeight);
      if (typeof libraryEditorSave === 'function') libraryEditorSave();
    }
  }
  __mushafPanPx = tx;
}
window.libraryMushafPanApply = libraryMushafPanApply;
function libraryMushafPanSet(ratio) {
  __mushafPanRatio = Math.min(1, Math.max(-1, ratio));
  if (Math.abs(__mushafPanRatio) < 0.04) __mushafPanRatio = 0;
  try { localStorage.setItem('qs-library-page-pan', String(__mushafPanRatio)); } catch (e) {}
  libraryMushafPanApply();
}
window.libraryMushafPanSet = libraryMushafPanSet;
function libraryMushafPanTo(clientX) {
  const track = document.getElementById('mushaf-top-scroll');
  const thumb = document.getElementById('mushaf-top-scroll-thumb');
  if (!track || !thumb) return;
  const r = track.getBoundingClientRect(), half = thumb.offsetWidth / 2;
  const pos = Math.min(1, Math.max(0, (clientX - r.left - half) / Math.max(1, r.width - 2 * half)));
  libraryMushafPanSet(pos * 2 - 1);
}
function libraryMushafPanStart(e) {
  __mushafPanDrag = true;
  const track = document.getElementById('mushaf-top-scroll');
  const thumb = document.getElementById('mushaf-top-scroll-thumb');
  if (thumb) thumb.classList.add('drag');
  try { if (track && e.pointerId !== undefined) track.setPointerCapture(e.pointerId); } catch (err) {}
  libraryMushafPanTo(e.clientX);
  e.preventDefault();
}
window.libraryMushafPanStart = libraryMushafPanStart;
function libraryMushafPanMove(e) {
  if (__mushafPanDrag) libraryMushafPanTo(e.clientX);
}
window.libraryMushafPanMove = libraryMushafPanMove;
function libraryMushafPanEnd() {
  __mushafPanDrag = false;
  const thumb = document.getElementById('mushaf-top-scroll-thumb');
  if (thumb) thumb.classList.remove('drag');
}
window.libraryMushafPanEnd = libraryMushafPanEnd;
function libraryMushafPanKey(e) {
  if (e.key === 'ArrowRight') { libraryMushafPanSet(__mushafPanRatio + 0.1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { libraryMushafPanSet(__mushafPanRatio - 0.1); e.preventDefault(); }
  else if (e.key === 'Home') { libraryMushafPanSet(-1); e.preventDefault(); }
  else if (e.key === 'End') { libraryMushafPanSet(1); e.preventDefault(); }
}
window.libraryMushafPanKey = libraryMushafPanKey;
window.addEventListener('resize', () => libraryMushafPanApply());
function libraryMushafScrolled() {
  if (__mushafScrollRaf) return;
  __mushafScrollRaf = true;
  requestAnimationFrame(() => {
    __mushafScrollRaf = false;
    const area = document.getElementById('mushaf-page-area');
    if (!area || (LibraryState.view !== 'mushaf' && LibraryState.view !== 'qaida' && LibraryState.view !== 'qaida2' && LibraryState.view !== 'ahsanul')) return;
    // Current page = the page most visible in the viewport, so the side
    // box and header match what is actually on screen while scrolling.
    const viewTop = area.scrollTop, viewBottom = viewTop + area.clientHeight;
    const kids = area.children;
    let lo = 0, hi = kids.length - 1, start = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (kids[mid].offsetTop + kids[mid].offsetHeight <= viewTop) { start = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    let current = libraryReaderPage() || 1, best = -1;
    for (let i = start; i < kids.length; i++) {
      const child = kids[i];
      if (child.offsetTop >= viewBottom) break;
      const visible = Math.min(child.offsetTop + child.offsetHeight, viewBottom) - Math.max(child.offsetTop, viewTop);
      if (visible > best) { best = visible; current = Number(child.getAttribute('data-page')) || current; }
    }
    libraryMushafSetCurrentPage(current, false);
  });
}
window.libraryMushafScrolled = libraryMushafScrolled;
function libraryMushafZoom(delta) {
  const oldZ = libraryReaderZoom() || 1;
  const z = Math.min(1.8, Math.max(0.6, Math.round((oldZ + delta) * 10) / 10));
  libraryReaderSetZoom(z);
  const area = document.getElementById('mushaf-page-area');
  if (!area) return;
  area.style.setProperty('--mushaf-w', (820 * z) + 'px');
  area.style.setProperty('--mushaf-zoom', z);
  libraryMushafPanApply();
  const el = document.getElementById('mushaf-page-' + libraryReaderPage());
  if (el) area.scrollTop = Math.max(0, el.offsetTop - 12);
  if (z !== oldZ && typeof libraryEditorZoomRescale === 'function') {
    libraryEditorZoomRescale(z / oldZ, el ? el.getBoundingClientRect().top : innerHeight / 2);
  }
}
window.libraryMushafZoom = libraryMushafZoom;
// Microsoft Fluent UI System Icons (MIT licence), 24px regular paths.
const LIBRARY_FLUENT_ICONS = {
  pen: "<path d=\"M14.7508 16.5003C16.0594 16.5003 16.569 17.0828 16.9561 18.3746L17.024 18.6118C17.2065 19.2691 17.3156 19.466 17.5366 19.5571C17.7957 19.6639 17.9685 19.6487 18.24 19.5091L18.387 19.4268C18.4398 19.395 18.4974 19.3584 18.5626 19.3154L19.2258 18.864C19.8417 18.4589 20.3951 18.1911 21.0689 18.0227C21.4708 17.9222 21.878 18.1666 21.9784 18.5684C22.0789 18.9702 21.8346 19.3774 21.4327 19.4779C21.0257 19.5797 20.6745 19.7337 20.2874 19.9673L19.9888 20.1581L19.5098 20.4861C19.28 20.6424 19.1066 20.7502 18.9259 20.8431C18.283 21.1736 17.656 21.2287 16.965 20.9439C16.2202 20.637 15.9199 20.164 15.6387 19.2223L15.4829 18.6805C15.3016 18.0911 15.178 18.0003 14.7508 18.0003C14.4415 18.0003 14.1212 18.1551 13.6825 18.5233L13.4977 18.6842L12.5768 19.5595C11.1687 20.8831 9.96823 21.5258 8.24947 21.5258C6.56318 21.5258 5.10478 21.2718 3.88052 20.757L6.82811 19.9527C7.27538 20.0014 7.74909 20.0258 8.24947 20.0258C9.43222 20.0258 10.2812 19.6109 11.3357 18.6632L11.5939 18.4245L12.1257 17.9134C12.3624 17.6866 12.5397 17.5241 12.7182 17.3742C13.4018 16.8006 14.0232 16.5003 14.7508 16.5003ZM19.0312 2.96997C20.4286 4.36743 20.4286 6.63317 19.0312 8.03063L18.743 8.31934C19.8944 9.72069 19.8528 11.2058 18.7819 12.2799L16.7807 14.2811C16.4875 14.5737 16.0127 14.5733 15.72 14.2802C15.4274 13.987 15.4278 13.5121 15.721 13.2195L17.7197 11.2207C18.2047 10.7343 18.2608 10.1304 17.6799 9.38239L9.06283 17.999C8.78596 18.2758 8.44162 18.4757 8.06386 18.5787L2.94817 19.9739C2.38829 20.1266 1.87456 19.6128 2.02726 19.053L3.42244 13.9373C3.52547 13.5595 3.7253 13.2152 4.00217 12.9383L13.9705 2.96997C15.368 1.57251 17.6337 1.57251 19.0312 2.96997ZM15.0312 4.03063L5.06283 13.999C4.97054 14.0913 4.90393 14.206 4.86959 14.332L3.81974 18.1814L7.66918 17.1315C7.7951 17.0972 7.90988 17.0306 8.00217 16.9383L17.9705 6.96997C18.7822 6.1583 18.7822 4.84231 17.9705 4.03063C17.1588 3.21896 15.8428 3.21896 15.0312 4.03063Z\" fill=\"currentColor\"/>",
  highlighter: "<path d=\"M20.2586 2.00391C20.6383 2.00425 20.9518 2.28669 21.0011 2.65281L21.0079 2.75458L21.0038 7.25229C21.0009 8.40861 20.1271 9.36025 19.0029 9.48624L19.0025 11.746C19.0025 12.9369 18.0773 13.9117 16.9065 13.9908L16.7525 13.996L16.501 13.9959L16.5018 16.7876C16.5018 17.6026 16.0617 18.3489 15.3601 18.7458L15.2058 18.8254L8.57108 21.9317C8.10485 22.1499 7.57412 21.8446 7.5096 21.3531L7.50307 21.2524L7.503 13.9959L7.25 13.996C6.05914 13.996 5.08436 13.0708 5.00519 11.9001L5 11.746L5.00044 9.48671C3.92882 9.36846 3.08392 8.49764 3.00589 7.4144L3 7.25039V2.75391C3 2.33969 3.33579 2.00391 3.75 2.00391C4.1297 2.00391 4.44349 2.28606 4.49315 2.65214L4.5 2.75391V7.25039C4.5 7.63009 4.78215 7.94388 5.14823 7.99355L5.25 8.00039L18.7513 8.00039C19.1316 7.99977 19.4461 7.71712 19.4967 7.35138L19.5038 7.24972L19.5079 2.75323C19.5083 2.33902 19.8444 2.00353 20.2586 2.00391ZM15.001 13.9959H9.003L9.00307 20.0731L14.5698 17.4669C14.8004 17.3589 14.9582 17.1427 14.994 16.8953L15.0018 16.7876L15.001 13.9959ZM17.502 9.49991H6.5V11.746C6.5 12.1257 6.78215 12.4395 7.14823 12.4892L7.25 12.496H16.7525C17.1322 12.496 17.446 12.2139 17.4956 11.8478L17.5025 11.746L17.502 9.49991Z\" fill=\"currentColor\"/>",
  eyeOff: "<path d=\"M2.21967 2.21967C1.9534 2.48594 1.9292 2.9026 2.14705 3.19621L2.21967 3.28033L6.25424 7.3149C4.33225 8.66437 2.89577 10.6799 2.29888 13.0644C2.1983 13.4662 2.4425 13.8735 2.84431 13.9741C3.24613 14.0746 3.6534 13.8305 3.75399 13.4286C4.28346 11.3135 5.59112 9.53947 7.33416 8.39452L9.14379 10.2043C8.43628 10.9258 8 11.9143 8 13.0046C8 15.2138 9.79086 17.0046 12 17.0046C13.0904 17.0046 14.0788 16.5683 14.8004 15.8608L20.7197 21.7803C21.0126 22.0732 21.4874 22.0732 21.7803 21.7803C22.0466 21.5141 22.0708 21.0974 21.8529 20.8038L21.7803 20.7197L15.6668 14.6055L15.668 14.604L14.4679 13.4061L11.598 10.5368L11.6 10.536L8.71877 7.65782L8.72 7.656L7.58672 6.52549L3.28033 2.21967C2.98744 1.92678 2.51256 1.92678 2.21967 2.21967ZM10.2041 11.2655L13.7392 14.8006C13.2892 15.2364 12.6759 15.5046 12 15.5046C10.6193 15.5046 9.5 14.3853 9.5 13.0046C9.5 12.3287 9.76824 11.7154 10.2041 11.2655ZM12 5.5C10.9997 5.5 10.0291 5.64807 9.11109 5.925L10.3481 7.16119C10.8839 7.05532 11.4364 7 12 7C15.9231 7 19.3099 9.68026 20.2471 13.4332C20.3475 13.835 20.7546 14.0794 21.1565 13.9791C21.5584 13.8787 21.8028 13.4716 21.7024 13.0697C20.5994 8.65272 16.6155 5.5 12 5.5ZM12.1947 9.00928L15.996 12.81C15.8942 10.7531 14.2472 9.10764 12.1947 9.00928Z\" fill=\"currentColor\"/>",
  eye: "<path d=\"M11.9999 9.00462C14.209 9.00462 15.9999 10.7955 15.9999 13.0046C15.9999 15.2138 14.209 17.0046 11.9999 17.0046C9.79073 17.0046 7.99987 15.2138 7.99987 13.0046C7.99987 10.7955 9.79073 9.00462 11.9999 9.00462ZM11.9999 10.5046C10.6192 10.5046 9.49987 11.6239 9.49987 13.0046C9.49987 14.3853 10.6192 15.5046 11.9999 15.5046C13.3806 15.5046 14.4999 14.3853 14.4999 13.0046C14.4999 11.6239 13.3806 10.5046 11.9999 10.5046ZM11.9999 5.5C16.6134 5.5 20.596 8.65001 21.701 13.0644C21.8016 13.4662 21.5574 13.8735 21.1556 13.9741C20.7537 14.0746 20.3465 13.8305 20.2459 13.4286C19.307 9.67796 15.9212 7 11.9999 7C8.07681 7 4.68997 9.68026 3.75273 13.4332C3.65237 13.835 3.24523 14.0794 2.84336 13.9791C2.44149 13.8787 2.19707 13.4716 2.29743 13.0697C3.40052 8.65272 7.38436 5.5 11.9999 5.5Z\" fill=\"currentColor\"/>",
  emoji: "<path d=\"M12 1.99805C17.5237 1.99805 22.0015 6.47589 22.0015 11.9996C22.0015 17.5233 17.5237 22.0011 12 22.0011C6.47626 22.0011 1.99841 17.5233 1.99841 11.9996C1.99841 6.47589 6.47626 1.99805 12 1.99805ZM12 3.49805C7.30469 3.49805 3.49841 7.30432 3.49841 11.9996C3.49841 16.6949 7.30469 20.5011 12 20.5011C16.6952 20.5011 20.5015 16.6949 20.5015 11.9996C20.5015 7.30432 16.6952 3.49805 12 3.49805ZM8.4617 14.7829C9.31084 15.8606 10.6019 16.5012 11.9999 16.5012C13.3962 16.5012 14.6856 15.8624 15.5349 14.7871C15.7916 14.462 16.2633 14.4066 16.5883 14.6634C16.9134 14.9201 16.9688 15.3917 16.712 15.7168C15.5813 17.1485 13.8601 18.0012 11.9999 18.0012C10.1373 18.0012 8.41408 17.1462 7.28348 15.7112C7.02713 15.3859 7.08307 14.9143 7.40843 14.658C7.73379 14.4016 8.20535 14.4576 8.4617 14.7829ZM9.00041 8.75024C9.69037 8.75024 10.2497 9.30956 10.2497 9.99953C10.2497 10.6895 9.69037 11.2488 9.00041 11.2488C8.31045 11.2488 7.75112 10.6895 7.75112 9.99953C7.75112 9.30956 8.31045 8.75024 9.00041 8.75024ZM15.0004 8.75024C15.6904 8.75024 16.2497 9.30956 16.2497 9.99953C16.2497 10.6895 15.6904 11.2488 15.0004 11.2488C14.3104 11.2488 13.7511 10.6895 13.7511 9.99953C13.7511 9.30956 14.3104 8.75024 15.0004 8.75024Z\" fill=\"currentColor\"/>",
  eraser: "<path d=\"M15.8697 2.66878L20.8382 7.6373C21.7169 8.51598 21.7169 9.9406 20.8382 10.8193L12.1564 19.4998L18.2543 19.5C18.634 19.5 18.9478 19.7821 18.9975 20.1482L19.0043 20.25C19.0043 20.6297 18.7222 20.9435 18.3561 20.9931L18.2543 21L9.84431 21.0012C9.2281 21.0348 8.6007 20.8163 8.12998 20.3456L3.16145 15.377C2.28277 14.4984 2.28277 13.0737 3.16145 12.1951L12.6877 2.66878C13.5664 1.7901 14.991 1.7901 15.8697 2.66878ZM5.70844 11.7678L4.22211 13.2557C3.92922 13.5486 3.92922 14.0235 4.22211 14.3164L9.19064 19.2849C9.33708 19.4314 9.52903 19.5046 9.72097 19.5046L9.74985 19.5L9.78834 19.5016C9.95725 19.4864 10.122 19.4142 10.2513 19.2849L11.7374 17.7978L5.70844 11.7678ZM13.7484 3.72944L6.76944 10.7068L12.7984 16.7368L19.7776 9.75862C20.0705 9.46573 20.0705 8.99085 19.7776 8.69796L14.8091 3.72944C14.5162 3.43654 14.0413 3.43654 13.7484 3.72944Z\" fill=\"currentColor\"/>",
  pointer: "<path d=\"M5.5 3.48325C5.5 2.23498 6.93571 1.53286 7.92098 2.29927L21.4353 12.8116C22.5626 13.6885 21.9425 15.4956 20.5143 15.4956H13.6619C13.1574 15.4956 12.6806 15.7264 12.3676 16.1222L8.17661 21.4224C7.2945 22.538 5.5 21.9142 5.5 20.492L5.5 3.48325ZM20.5143 13.9956L7 3.48325L7 20.492L11.191 15.1918C11.7884 14.4363 12.6987 13.9956 13.6619 13.9956H20.5143Z\" fill=\"currentColor\"/>",
  text: "<path d=\"M5 4.75C5 4.33579 5.33579 4 5.75 4H18.25C18.6642 4 19 4.33579 19 4.75V6.75C19 7.16421 18.6642 7.5 18.25 7.5C17.8358 7.5 17.5 7.16421 17.5 6.75V5.5H12.75L12.75 18.5H14.25C14.6642 18.5 15 18.8358 15 19.25C15 19.6642 14.6642 20 14.25 20H9.75C9.33579 20 9 19.6642 9 19.25C9 18.8358 9.33579 18.5 9.75 18.5H11.25L11.25 5.5H6.5V6.75C6.5 7.16421 6.16421 7.5 5.75 7.5C5.33579 7.5 5 7.16421 5 6.75V4.75Z\" fill=\"currentColor\"/>",
  shapes: "<path d=\"M8.75 3.5C5.85051 3.5 3.5 5.85051 3.5 8.75C3.5 11.3949 5.45578 13.5829 8 13.9468V15.4588C4.62504 15.0857 2 12.2244 2 8.75C2 5.02208 5.02208 2 8.75 2C12.2244 2 15.0857 4.62504 15.4588 8H13.9468C13.5829 5.45578 11.3949 3.5 8.75 3.5ZM12.25 9C10.4551 9 9 10.4551 9 12.25V18.75C9 20.5449 10.4551 22 12.25 22H18.75C20.5449 22 22 20.5449 22 18.75V12.25C22 10.4551 20.5449 9 18.75 9H12.25ZM10.5 12.25C10.5 11.2835 11.2835 10.5 12.25 10.5H18.75C19.7165 10.5 20.5 11.2835 20.5 12.25V18.75C20.5 19.7165 19.7165 20.5 18.75 20.5H12.25C11.2835 20.5 10.5 19.7165 10.5 18.75V12.25Z\" fill=\"currentColor\"/>",
  spotlight: "<path d=\"M17.4998 2C17.4998 1.58579 17.164 1.25 16.7498 1.25C16.3356 1.25 15.9998 1.58579 15.9998 2V3C15.9998 3.41421 16.3356 3.75 16.7498 3.75C17.164 3.75 17.4998 3.41421 17.4998 3V2ZM21.5301 2.46967C21.2372 2.17678 20.7623 2.17678 20.4694 2.46967L18.4694 4.46967C18.1765 4.76256 18.1765 5.23744 18.4694 5.53033C18.7623 5.82322 19.2372 5.82322 19.5301 5.53033L21.5301 3.53033C21.823 3.23744 21.823 2.76256 21.5301 2.46967ZM8.0301 17.0303L9.5301 15.5303C9.823 15.2374 9.823 14.7626 9.5301 14.4697C9.23721 14.1768 8.76234 14.1768 8.46944 14.4697L6.96944 15.9697C6.67655 16.2626 6.67655 16.7374 6.96944 17.0303C7.26234 17.3232 7.73721 17.3232 8.0301 17.0303ZM8.24977 6V10.6893L3.0301 15.909C2.15142 16.7877 2.15142 18.2123 3.0301 19.091L4.90878 20.9697C5.78746 21.8484 7.21208 21.8483 8.09076 20.9697L13.3104 15.75H17.9998C18.1987 15.75 18.3895 15.671 18.5301 15.5303L20.4694 13.591C21.3481 12.7123 21.3481 11.2877 20.4694 10.409L13.5908 3.53033C12.7121 2.65165 11.2875 2.65165 10.4088 3.53033L8.46944 5.46967C8.32879 5.61032 8.24977 5.80109 8.24977 6ZM11.4694 4.59099C11.7623 4.2981 12.2372 4.2981 12.5301 4.59099L19.4088 11.4697C19.7017 11.7626 19.7017 12.2374 19.4088 12.5303L17.9998 13.9393L10.0604 6L11.4694 4.59099ZM9.74977 7.81066L16.1891 14.25H13.3104L9.74977 10.6893V7.81066ZM8.99977 12.0607L11.9391 15L7.0301 19.909C6.73721 20.2019 6.26234 20.2019 5.96944 19.909L4.09076 18.0303C3.79787 17.7374 3.79787 17.2626 4.09076 16.9697L8.99977 12.0607ZM20.9998 8H21.9998C22.414 8 22.7498 7.66421 22.7498 7.25C22.7498 6.83579 22.414 6.5 21.9998 6.5H20.9998C20.5856 6.5 20.2498 6.83579 20.2498 7.25C20.2498 7.66421 20.5856 8 20.9998 8Z\" fill=\"currentColor\"/>",
  undo: "<path d=\"M4.75 2C5.1297 2 5.44349 2.28215 5.49315 2.64823L5.5 2.75V8.44L10.0743 3.88014C12.5163 1.43819 16.4385 1.37863 18.9526 3.70146L19.1385 3.88014C21.6415 6.38313 21.6415 10.4413 19.1385 12.9443L10.2933 21.7835C10.0003 22.0762 9.52558 22.0759 9.23269 21.783C8.93979 21.4901 8.94013 21.0151 9.23315 20.7223L18.0778 11.8836C19.995 9.96641 19.995 6.85801 18.0778 4.9408C16.2187 3.08169 13.2395 3.02535 11.3118 4.77248L11.1342 4.94156L6.562 9.5L12.25 9.50018C12.6297 9.50018 12.9435 9.78234 12.9932 10.1484L13 10.2502C13 10.6299 12.7178 10.9437 12.3518 10.9933L12.25 11.0002H4.75C4.3703 11.0002 4.05651 10.718 4.00685 10.352L4 10.2502V2.75C4 2.33579 4.33579 2 4.75 2Z\" fill=\"currentColor\"/>",
  redo: "<path d=\"M19.2501 2C18.8704 2 18.5566 2.28215 18.507 2.64823L18.5001 2.75V8.44L13.9258 3.88014C11.4838 1.43819 7.56165 1.37863 5.0475 3.70146L4.86162 3.88014C2.35863 6.38313 2.35863 10.4413 4.86162 12.9443L13.7068 21.7835C13.9998 22.0762 14.4745 22.0759 14.7674 21.783C15.0603 21.4901 15.06 21.0151 14.767 20.7223L5.92228 11.8836C4.00507 9.96641 4.00507 6.85801 5.92228 4.9408C7.78139 3.08169 10.7606 3.02535 12.6883 4.77248L12.8659 4.94156L17.4381 9.5L11.7501 9.50018C11.3704 9.50018 11.0566 9.78234 11.007 10.1484L11.0001 10.2502C11.0001 10.6299 11.2823 10.9437 11.6483 10.9933L11.7501 11.0002H19.2501C19.6298 11.0002 19.9436 10.718 19.9933 10.352L20.0001 10.2502V2.75C20.0001 2.33579 19.6643 2 19.2501 2Z\" fill=\"currentColor\"/>",
  clear: "<path d=\"M10 5H14C14 3.89543 13.1046 3 12 3C10.8954 3 10 3.89543 10 5ZM8.5 5C8.5 3.067 10.067 1.5 12 1.5C13.933 1.5 15.5 3.067 15.5 5H21.25C21.6642 5 22 5.33579 22 5.75C22 6.16421 21.6642 6.5 21.25 6.5H19.9309L18.7589 18.6112C18.5729 20.5334 16.9575 22 15.0263 22H8.97369C7.04254 22 5.42715 20.5334 5.24113 18.6112L4.06908 6.5H2.75C2.33579 6.5 2 6.16421 2 5.75C2 5.33579 2.33579 5 2.75 5H8.5ZM10.5 9.75C10.5 9.33579 10.1642 9 9.75 9C9.33579 9 9 9.33579 9 9.75V17.25C9 17.6642 9.33579 18 9.75 18C10.1642 18 10.5 17.6642 10.5 17.25V9.75ZM14.25 9C14.6642 9 15 9.33579 15 9.75V17.25C15 17.6642 14.6642 18 14.25 18C13.8358 18 13.5 17.6642 13.5 17.25V9.75C13.5 9.33579 13.8358 9 14.25 9ZM6.73416 18.4667C6.84577 19.62 7.815 20.5 8.97369 20.5H15.0263C16.185 20.5 17.1542 19.62 17.2658 18.4667L18.4239 6.5H5.57608L6.73416 18.4667Z\" fill=\"currentColor\"/>",
  more: '<path d="M7.75 12C7.75 12.9665 6.9665 13.75 6 13.75C5.0335 13.75 4.25 12.9665 4.25 12C4.25 11.0335 5.0335 10.25 6 10.25C6.9665 10.25 7.75 11.0335 7.75 12ZM13.75 12C13.75 12.9665 12.9665 13.75 12 13.75C11.0335 13.75 10.25 12.9665 10.25 12C10.25 11.0335 11.0335 10.25 12 10.25C12.9665 10.25 13.75 11.0335 13.75 12ZM18 13.75C18.9665 13.75 19.75 12.9665 19.75 12C19.75 11.0335 18.9665 10.25 18 10.25C17.0335 10.25 16.25 11.0335 16.25 12C16.25 12.9665 17.0335 13.75 18 13.75Z" fill="currentColor"/>',
  close: "<path d=\"M4.39705 4.55379L4.46967 4.46967C4.73594 4.2034 5.1526 4.1792 5.44621 4.39705L5.53033 4.46967L12 10.939L18.4697 4.46967C18.7626 4.17678 19.2374 4.17678 19.5303 4.46967C19.8232 4.76256 19.8232 5.23744 19.5303 5.53033L13.061 12L19.5303 18.4697C19.7966 18.7359 19.8208 19.1526 19.6029 19.4462L19.5303 19.5303C19.2641 19.7966 18.8474 19.8208 18.5538 19.6029L18.4697 19.5303L12 13.061L5.53033 19.5303C5.23744 19.8232 4.76256 19.8232 4.46967 19.5303C4.17678 19.2374 4.17678 18.7626 4.46967 18.4697L10.939 12L4.46967 5.53033C4.2034 5.26406 4.1792 4.8474 4.39705 4.55379L4.46967 4.46967L4.39705 4.55379Z\" fill=\"currentColor\"/>",
};
function libraryFluentIcon(name, size) {
  const px = size || 20;
  return '<svg width="' + px + '" height="' + px + '" style="width:calc(' + px + 'px/var(--bz,1));height:calc(' + px + 'px/var(--bz,1));flex:none" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + (LIBRARY_FLUENT_ICONS[name] || '') + '</svg>';
}
// Eye hide/show (Majid 2026-12-17, preview v1): eye button in the side
// bar above zoom. One click blurs the whole visible page - half of one
// page and half of the next both blur, since every page is blurred -
// and the eye-off icon turns green. Click again to show the page.
// Header, side bar and pen button are never blurred.
const LIBRARY_EYE_OPEN = LIBRARY_FLUENT_ICONS.eye;
const LIBRARY_EYE_OFF = LIBRARY_FLUENT_ICONS.eyeOff;
function libraryMushafBlurSync() {
  const area = document.getElementById('mushaf-page-area');
  if (area) area.dataset.blurred = libraryReaderBlurred() ? '1' : '';
  const btn = document.getElementById('mushaf-eye-btn');
  if (!btn) return;
  const hidden = !!libraryReaderBlurred();
  const svg = btn.querySelector('svg');
  if (svg) svg.innerHTML = hidden ? LIBRARY_EYE_OFF : LIBRARY_EYE_OPEN;
  btn.style.background = hidden ? '#0E4D45' : 'transparent';
  btn.style.color = hidden ? '#fff' : '#55625C';
  btn.title = hidden ? 'Show page' : 'Hide page';
  btn.setAttribute('aria-label', btn.title);
  btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
}
function libraryMushafToggleBlur() {
  libraryReaderToggleBlur();
  libraryMushafBlurSync();
}
window.libraryMushafToggleBlur = libraryMushafToggleBlur;
// Hold chevron to keep scrolling (Majid 2026-12-17): a tap turns one
// page, pressing and holding (mouse or finger) scrolls continuously.
let __mushafHold = null;
function libraryMushafHoldStart(dir, e) {
  if (e) e.preventDefault();
  libraryMushafHoldStop(false);
  const state = { dir: dir, held: false, timer: null, raf: null };
  __mushafHold = state;
  state.timer = setTimeout(() => {
    state.held = true;
    const started = performance.now();
    const step = () => {
      if (__mushafHold !== state) return;
      const area = document.getElementById('mushaf-page-area');
      // Starts brisk and speeds up the longer it is held (Majid
      // 2026-12-17: hold scroll was too slow).
      const speed = Math.min(44, 16 + (performance.now() - started) / 45);
      if (area) area.scrollTop += dir * speed;
      state.raf = requestAnimationFrame(step);
    };
    step();
  }, 200);
}
window.libraryMushafHoldStart = libraryMushafHoldStart;
function libraryMushafHoldStop(tap) {
  const state = __mushafHold; if (!state) return;
  __mushafHold = null;
  clearTimeout(state.timer);
  if (state.raf) cancelAnimationFrame(state.raf);
  if (tap && !state.held) libraryMushafPage(libraryReaderPage() + state.dir);
}
window.libraryMushafHoldStop = libraryMushafHoldStop;
function libraryMushafScrollInit() {
  const area = document.getElementById('mushaf-page-area');
  if (!area || (LibraryState.view !== 'mushaf' && LibraryState.view !== 'qaida' && LibraryState.view !== 'qaida2' && LibraryState.view !== 'ahsanul') || area.dataset.mushafInit) return;
  area.dataset.mushafInit = '1';
  area.style.setProperty('--mushaf-w', (820 * (libraryReaderZoom() || 1)) + 'px');
  area.style.setProperty('--mushaf-zoom', libraryReaderZoom() || 1);
  libraryMushafPanApply();
  libraryMushafPreloadAround(libraryReaderPage());
  libraryMushafBlurSync();
  const imgs = area.querySelectorAll('img[data-src]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const img = en.target;
        const r = en.boundingClientRect, root = en.rootBounds;
        const onScreen = root && r.bottom > root.top && r.top < root.bottom;
        libraryMushafLoadImg(img, onScreen ? 'high' : 'low');
        io.unobserve(img);
      });
    }, { root: area, rootMargin: '900px 0px' });
    imgs.forEach(img => io.observe(img));
  }
  const el = document.getElementById('mushaf-page-' + libraryReaderPage());
  if (el) area.scrollTop = Math.max(0, el.offsetTop - 12);
  libraryMushafSetCurrentPage(libraryReaderPage(), false);
  if (typeof libraryEditorPlaceCanvas === 'function') libraryEditorPlaceCanvas();
  if (typeof libraryEditorPlaceBar === 'function') libraryEditorPlaceBar();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
}
window.libraryMushafScrollInit = libraryMushafScrollInit;
function libraryMushafSize(delta) {
  LibraryState.mushafSize = Math.min(52, Math.max(20, LibraryState.mushafSize + delta));
  renderApp();
}
window.libraryMushafSize = libraryMushafSize;
function libraryPlayPage() {
  if (!LibraryState.mushafData || !LibraryState.data) {
    loadMushafData();
    loadQuranData();
    if (typeof showToastNotification === 'function') showToastNotification('Loading page audio. Tap Play again in a moment.', 'error');
    LibraryState.playing = false;
    renderApp();
    return;
  }
  const page = LibraryState.mushafData[LibraryState.mushafPage - 1];
  if (!page) { LibraryState.playing = false; renderApp(); return; }
  const seen = [];
  page.forEach(line => (line.k || []).forEach(key => {
    if (!seen.includes(key)) seen.push(key);
  }));
  let idx = 0;
  if (LibraryState.playingKey && seen.includes(LibraryState.playingKey)) {
    idx = seen.indexOf(LibraryState.playingKey);
  }
  const next = () => {
    if (idx >= seen.length) { LibraryState.playing = false; LibraryState.playingKey = null; renderApp(); return; }
    const [s, a] = seen[idx].split(':').map(Number);
    LibraryState.playingKey = seen[idx];
    const globalNumber = LibraryState.data.surahs[s - 1].ayahs[a - 1][3];
    libraryPlayAyah(globalNumber, 1, () => { idx++; next(); });
  };
  next();
}
window.libraryPlayPage = libraryPlayPage;
function libraryMushafWordWrap(html, meta) {
  const key = 'mushaf:' + meta[0] + ':' + meta[1] + ':' + meta[2];
  const marked = LibraryState.wordMarks[key];
  return '<span data-library-word="' + key + '" onpointerdown="libraryWordPointerDown(\'' + key + '\', event)" onpointerenter="libraryWordPointerEnter(\'' + key + '\', event)" onpointerup="libraryWordPointerUp(\'' + key + '\', event)" title="Drag to highlight words" class="cursor-pointer rounded px-0.5 select-none">' + html + '</span>';
}
function libraryMushafLineHtml(line) {
  if (LibraryState.font === 'C') {
    const words = line.x.split(' ');
    return words.map((word, i) => {
      const meta = line.w[i];
      if (!meta) return libraryEscape(word);
      let html = libraryEscape(word);
      if (LibraryState.tajweed) {
        const ayah = LibraryState.data.surahs[meta[0] - 1].ayahs[meta[1] - 1];
        const tjTokens = (ayah[5] || '').split(' ');
        const tj = tjTokens[meta[2] - 1] || '';
        const m = tj.match(/\[([a-z])(?::\d+)?\[/);
        const color = m ? LIBRARY_TAJWEED_COLORS[m[1]] : null;
        if (color) html = '<span style="color:' + color + '">' + html + '</span>';
      }
      return libraryMushafWordWrap(html, meta);
    }).join(' ');
  }
  // App font / Tajweed: map each layout word to the Uthmani or Tajweed token
  // at the same position in its ayah. The layout word list includes the ayah
  // end marker as the last word of each ayah.
  return line.w.map(([s, a, pos]) => {
    const ayah = LibraryState.data.surahs[s - 1].ayahs[a - 1];
    const source = (LibraryState.tajweed && ayah[5]) ? ayah[5] : ayah[0];
    const tokens = source.split(' ');
    if (pos > tokens.length) return '۝' + a.toLocaleString('ar-EG');
    const token = tokens[pos - 1];
    const html = LibraryState.tajweed ? libraryTajweedHtml(token) : libraryEscape(token);
    return libraryMushafWordWrap(html, [s, a, pos]);
  }).join(' ');
}


function libraryRangeBounds(surah) {
  if (!LibraryState.rangeFrom && !LibraryState.rangeTo) return null;
  const total = surah ? surah.ayahs.length : 0;
  const from = Math.max(1, LibraryState.rangeFrom || 1);
  const to = Math.min(total || LibraryState.rangeTo || from, LibraryState.rangeTo || total || from);
  return { from: from, to: Math.max(from, to) };
}
function libraryPlayFrom(startIdx) {
  const _surah0 = LibraryState.data && LibraryState.data.surahs[LibraryState.surah - 1];
  const _range = libraryRangeBounds(_surah0);
  // Tapping an ayah outside the From-To range starts recitation
  // there and clears the range (audit 30) — the old early return
  // left the player stuck playing the old range. From-To still
  // plays only the selected ayahs until the user taps outside it.
  if (_range && (startIdx + 1 < _range.from || startIdx + 1 > _range.to)) {
    LibraryState.rangeFrom = null;
    LibraryState.rangeTo = null;
  }
  if (!LibraryState.playing) {
    // Audio is off: tapping only highlights the ayah, it does not start recitation.
    LibraryState.playingKey = LibraryState.surah + ':' + (startIdx + 1);
    renderApp();
    return;
  }
  const surah = LibraryState.data.surahs[LibraryState.surah - 1];
  let idx = startIdx;
  const next = () => {
    const endIdx = LibraryState.rangeTo ? LibraryState.rangeTo - 1 : surah.ayahs.length - 1;
    if (idx > endIdx) { LibraryState.playing = false; LibraryState.playingKey = null; renderApp(); return; }
    LibraryState.playingKey = LibraryState.surah + ':' + (idx + 1);
    const card = document.getElementById('library-ayah-' + idx);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    libraryPlayAyah(surah.ayahs[idx][3], LibraryState.repeat, () => { idx++; next(); });
  };
  next();
}
window.libraryPlayFrom = libraryPlayFrom;
function libraryPlayPageFrom(key) {
  if (!LibraryState.mushafData || !LibraryState.data) { loadMushafData(); loadQuranData(); return; }
  if (!LibraryState.playing) {
    LibraryState.playingKey = key;
    renderApp();
    return;
  }
  const page = LibraryState.mushafData[LibraryState.mushafPage - 1];
  const seen = [];
  page.forEach(line => (line.k || []).forEach(k => { if (!seen.includes(k)) seen.push(k); }));
  let idx = Math.max(0, seen.indexOf(key));
  const next = () => {
    if (idx >= seen.length) { LibraryState.playing = false; LibraryState.playingKey = null; renderApp(); return; }
    const [s, a] = seen[idx].split(':').map(Number);
    LibraryState.playingKey = seen[idx];
    libraryPlayAyah(LibraryState.data.surahs[s - 1].ayahs[a - 1][3], 1, () => { idx++; next(); });
  };
  next();
}
window.libraryPlayPageFrom = libraryPlayPageFrom;


function libraryJumpToAyah(value) {
  const n = Number(value);
  const surah = LibraryState.data.surahs[LibraryState.surah - 1];
  if (!n || n < 1 || n > surah.ayahs.length) return;
  LibraryState.playingKey = LibraryState.surah + ':' + n;
  renderApp();
  const card = document.getElementById('library-ayah-' + (n - 1));
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
window.libraryJumpToAyah = libraryJumpToAyah;
function libraryTogglePlayerSettings() {
  LibraryState.playerSettingsOpen = !LibraryState.playerSettingsOpen;
  if (LibraryState.playerSettingsOpen) LibraryState.rangeOpen = false;
  renderApp();
}
window.libraryTogglePlayerSettings = libraryTogglePlayerSettings;
function libraryShareLink() {
  const base = location.origin + location.pathname;
  if (LIBRARY_NOBLE_ENABLED && LibraryState.view === 'surah') return base + '?share=quran&surah=' + LibraryState.surah;
  if (LibraryState.view === 'mushaf') return base + '?share=mushaf&page=' + LibraryState.mushafPage;
  if (LibraryState.view === 'qaida') return base + '?share=qaida&page=' + LibraryState.qaidaPage;
  if (LibraryState.view === 'qaida2') return base + '?share=qaida2&page=' + LibraryState.qaida2Page;
  if (LibraryState.view === 'ahsanul') return base + '?share=ahsanul&page=' + LibraryState.ahsanulPage;
  if (LibraryState.view === 'prophets') return base + '?share=prophets';
  if (LibraryState.view === 'prophet-story') return base + '?share=prophets&story=' + (LibraryState.prophetStory + 1);
  if (LibraryState.view === 'taleem') return base + '?share=taleem';
  if (LibraryState.view === 'taleem-group') return base + '?share=taleem&group=' + LibraryState.taleemGroup;
  if (LibraryState.view === 'taleem-topic') return base + '?share=taleem&group=' + LibraryState.taleemGroup + '&topic=' + LibraryState.taleemTopic;
  if (LibraryState.view === 'seerat') return base + '?share=seerat';
  if (LibraryState.view === 'seerat-grade') return base + '?share=seerat&grade=' + LibraryState.seeratGrade;
  if (LibraryState.view === 'seerat-topic') return base + '?share=seerat&grade=' + LibraryState.seeratGrade + '&topic=' + LibraryState.seeratTopic;
  return base + '?share=library';
}
function libraryShare() {
  const link = libraryShareLink();
  if (navigator.share) {
    navigator.share({ title: 'Quranic Skills Library', url: link }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(link).then(() => {
      if (typeof showToast === 'function') showToast('Share link copied. Send it to your student.', 'success');
    }).catch(() => window.prompt('Copy this share link:', link));
  } else {
    window.prompt('Copy this share link:', link);
  }
}
window.libraryShare = libraryShare;

let libraryPenOn = false, libraryPenColor = '#D32F2F', libraryPenErase = false, libraryPenDrawing = false, libraryPenWidth = 2.5;
let libraryEditorTool = 'pen', libraryEditorShape = 'circle', libraryEditorPanel = null, libraryEditorOpacity = 1;
let libraryEmojiSel = '\u2B50', libraryEmojiBase = '\u2B50', libraryEmojiSkinOk = false, libraryEmojiSize = 30;
let libraryEmojiView = 'small', libraryEmojiCat = -1, libraryEmojiQuery = '', libraryEmojiSkin = '';
let libraryEmojiData = null, libraryEmojiLoading = false, libraryEmojiPlaced = null, libraryEmojiEffectTimer = null;
const LIBRARY_HIGHLIGHT_COLORS = ['#FFE000', '#50DC78', '#FFB3D9', '#8ECBFF', '#FFC078', '#D0BFFF'];
let libraryHighlightColor = '#FFE000';
let libraryHighlightOpacity = 0.42, libraryHighlightWeight = 30;
const LIBRARY_EDITOR_COLORS = ['#111111', '#D32F2F', '#E67E22', '#F1C40F', '#2E7D32', '#16A085', '#1565C0', '#6C3483', '#C2185B', '#795548', '#7F8C8D', '#FFFFFF', '#00BCD4', '#8BC34A', '#FF5722', '#3F51B5', '#FFC107'];
let libraryUndoStack = [], libraryRedoStack = [];
// Laser writing (Majid 2026-12-23, preview v1 approved): a temporary
// glowing stroke for pointing at the page during class. It lives on
// its own canvas above the saved marks, is never saved, never enters
// undo history, and fades away by itself a few seconds after the
// stroke ends. Colours are the Zoom whiteboard set, exact shades and
// order from his screenshot with his correction: red, blue, black / green, purple, grey.
const LIBRARY_LASER_COLORS = [['Red', '#F00008'], ['Blue', '#1E00E0'], ['Black', '#161616'], ['Green', '#00913F'], ['Purple', '#7B00C9'], ['Grey', '#5A5A5A']];
const LIBRARY_LASER_HALO = { '#F00008': 'rgba(255,45,60,1)', '#1E00E0': 'rgba(70,50,255,1)', '#161616': 'rgba(60,60,60,1)', '#00913F': 'rgba(0,190,90,1)', '#7B00C9': 'rgba(160,60,255,1)', '#5A5A5A': 'rgba(120,120,120,1)' };
let libraryLaserColor = '#F00008';
let libraryLaserStrokes = [], libraryLaserDrawing = null, libraryLaserRaf = null;
// Magnifier (Majid 2026-12-24, preview v1 approved; outer-circle
// preview v3 approved 2026-12-25): a round lens that sits clear of
// the finger/arrow point, zooming the actual Library page and
// editor marks underneath. A small circle marks the exact place
// being touched, outside the lens; inside the lens there is no dot
// and no mouse arrow, only the zoomed place at its centre. It saves
// nothing and never enters undo history. Zoom levels are
// 1.5x / 2x / 3x / 4x, default 2x.
let libraryMagnifierZoom = 2, libraryMagnifierPoint = null, libraryMagnifierTouch = false;
let libraryMagnifierCloneKey = null, libraryMagnifierRefreshTimer = null, libraryMagnifierBuilding = false;
let libraryMagnifierListenersOn = false;
let libraryMagnifierPointerId = null, libraryMagnifierRaf = null;
let libraryMagnifierMetrics = null, libraryMagnifierChromeCache = null;

let libraryEditorCurrentKey = null;
let libraryEditorLoadPending = null;
// Which page/surah the in-memory undo/redo stacks belong to, and whether
// they still need writing to storage. Undo history is kept per page/surah
// so closing the editor (X) and reopening it does not lose undo
// (Majid 2026-12-17: marks, close, reopen, undo must still erase).
let libraryEditorStacksKey = null, libraryEditorHistoryDirty = false;
// Marks belong to one signed-in user (audit 29): the storage key
// carries the owner, so on a shared device the next user opens their
// own marks, never the previous user's. Sign-out also clears them.
function libraryEditorOwnerId() {
  try {
    const auth = (typeof getAuth === 'function') ? getAuth() : null;
    if (auth && auth.currentUser && auth.currentUser.uid) return String(auth.currentUser.uid);
  } catch (e) {}
  if (typeof AppState !== 'undefined') {
    const t = (typeof getCurrentTeacher === 'function') ? getCurrentTeacher() : null;
    if (t && t.id) return String(t.id);
    if (AppState.currentStudent && AppState.currentStudent.id) return String(AppState.currentStudent.id);
    if (AppState.authRole === 'admin' && AppState.adminProfile && AppState.adminProfile.id) return String(AppState.adminProfile.id);
  }
  // No identified signed-in person: marks stay in memory only and are
  // never written to a shared bucket another person could open.
  return '';
}
// The layout the ink was drawn on (audit 28): language, translation,
// reading mode, font and width bucket are part of the key, so changing
// any of them opens that layout's own marks instead of sliding the
// old ink onto a different ayah. Switching back brings the marks back.
function libraryEditorLayoutSig() {
  const v = LibraryState.view;
  let sig = '';
  if (v === 'surah' || v === 'juz' || v === 'list') {
    sig = [LibraryState.nobleMode, LibraryState.nobleTranslation, LibraryState.lang,
      LibraryState.font, LibraryState.tajweed ? 'tj' : ''].join('-');
  } else if (v === 'prophet-story' || v === 'prophets') sig = LibraryState.prophetLang;
  else if (v === 'taleem-topic' || v === 'taleem-group' || v === 'taleem') sig = LibraryState.taleemLang;
  else if (v === 'seerat-topic' || v === 'seerat-grade' || v === 'seerat') sig = LibraryState.seeratLang;
  else if (v === 'wudu') sig = LibraryState.wuduTab + '-' + LibraryState.lang;
  else if (v === 'salah') sig = LibraryState.salahTab + '-' + LibraryState.lang;
  else if (v !== 'mushaf' && v !== 'qaida' && v !== 'qaida2' && v !== 'ahsanul') sig = LibraryState.lang;
  // Group 5 (24): opening a Translation / Tafsir (or any expandable
  // section) pushes every later ayah/card down, so the open-section
  // set is part of the layout identity. Marks drawn with a section
  // open belong to that layout and come back when it is reopened;
  // they never slide onto another ayah. No open section keeps the
  // exact old key, so existing marks are not orphaned. Tafsir also
  // carries its load state: the loading line and the loaded text
  // have different heights.
  const openKeys = (map, prefix) => Object.keys(map || {}).filter(k => map[k])
    .sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)))
    .map(k => prefix + k).join('.');
  let open = '';
  if (v === 'surah' || v === 'juz' || v === 'list') {
    const tfState = i => {
      const key = (LibraryState.lang === 'ur' ? 'ur:' : 'en:') + LibraryState.surah;
      if (LibraryState.tafsirLoading[key + ':' + (Number(i) + 1)]) return 'l';
      if (LibraryState.tafsirCache[key] && LibraryState.tafsirCache[key][LibraryState.surah + ':' + (Number(i) + 1)]) return 't';
      if (LibraryState.tafsirError[key]) return 'e';
      return 'n';
    };
    open = [openKeys(LibraryState.openTranslation, 'tr'),
      Object.keys(LibraryState.openTafsir || {}).filter(k => LibraryState.openTafsir[k])
        .sort((a, b) => Number(a) - Number(b)).map(k => 'tf' + k + tfState(k)).join('.')]
      .filter(Boolean).join('.');
    if (LibraryState.tab && LibraryState.tab !== 'all') open += (open ? '.' : '') + 'tab' + LibraryState.tab;
    if (String(LibraryState.query || '').trim()) {
      let h = 5381; const q = String(LibraryState.query);
      for (let i = 0; i < q.length; i++) h = ((h << 5) + h + q.charCodeAt(i)) >>> 0;
      open += (open ? '.' : '') + 'q' + h.toString(36);
    }
  } else if (v === 'duas') open = [openKeys(LibraryState.duaShowTr, 'tr'), openKeys(LibraryState.duaShowWhen, 'wh'), openKeys(LibraryState.duaShowPic, 'pic')].filter(Boolean).join('.');
  else if (v === 'kalimas') open = [openKeys(LibraryState.kalimaShowTr, 'tr'), openKeys(LibraryState.kalimaShowPurpose, 'pu')].filter(Boolean).join('.');
  else if (v === 'hadith') open = [openKeys(LibraryState.hadithShowTr, 'tr'), openKeys(LibraryState.hadithShowExplain, 'ex')].filter(Boolean).join('.');
  else if (v === 'wudu') open = [openKeys(LibraryState.wuduShowHow, 'how'), openKeys(LibraryState.wuduShowPic, 'pic')].filter(Boolean).join('.');
  else if (v === 'salah') open = [openKeys(LibraryState.salahShowHow, 'how'), openKeys(LibraryState.salahShowPic, 'pic'), openKeys(LibraryState.salahShowTr, 'tr')].filter(Boolean).join('.');
  else if (v === 'prophets' || v === 'prophet-story') open = [openKeys(LibraryState.prophetShowLesson, 'le'), openKeys(LibraryState.prophetShowPoints, 'po'), openKeys(LibraryState.prophetOpenQ, 'q')].filter(Boolean).join('.');
  else if (v === 'taleem' || v === 'taleem-group' || v === 'taleem-topic') open = openKeys(LibraryState.taleemShowPoints, 'po');
  else if (v === 'seerat' || v === 'seerat-grade' || v === 'seerat-topic') open = [openKeys(LibraryState.seeratShowLesson, 'le'), openKeys(LibraryState.seeratShowPoints, 'po'), openKeys(LibraryState.seeratOpenQ, 'q')].filter(Boolean).join('.');
  if (open) sig += (sig ? '-' : '') + 'o' + open;
  const w = Math.round(Math.min(innerWidth, 900) / 40) * 40;
  return (sig ? sig + '-' : '') + 'w' + w;
}
function libraryEditorZoomValue() {
  const v = LibraryState.view;
  if (v === 'mushaf' || v === 'qaida' || v === 'qaida2' || v === 'ahsanul') return libraryReaderZoom() || 1;
  return (LibraryState.panelZoom && LibraryState.panelZoom[v]) || 1;
}
function libraryEditorLegacyKey() {
  if (LibraryState.view === 'mushaf') return 'qs-editor-mushaf-' + LibraryState.mushafPage;
  if (LibraryState.view === 'qaida') return 'qs-editor-qaida-' + LibraryState.qaidaPage;
  if (LibraryState.view === 'qaida2') return 'qs-editor-qaida2-' + LibraryState.qaida2Page;
  if (LibraryState.view === 'ahsanul') return 'qs-editor-ahsanul-' + LibraryState.ahsanulPage;
  if (LibraryState.view === 'prophet-story') return 'qs-editor-prophet-' + (LIBRARY_PROPHETS[LibraryState.prophetStory] || {}).key;
  if (LibraryState.view === 'taleem-topic') return 'qs-editor-taleem-' + LibraryState.taleemGroup + '-' + LibraryState.taleemTopic;
  if (LibraryState.view === 'seerat-topic') return 'qs-editor-seerat-' + LibraryState.seeratGrade + '-' + LibraryState.seeratTopic;
  if (LibraryState.view === 'surah' && LibraryState.surah) return 'qs-editor-surah-' + LibraryState.surah;
  if (LibraryState.view === 'juz' && LibraryState.juz) return 'qs-editor-juz-' + LibraryState.juz;
  return 'qs-editor-' + LibraryState.view;
}
function libraryEditorKey() {
  const legacy = libraryEditorLegacyKey();
  const owner = libraryEditorOwnerId().replace(/[^A-Za-z0-9-]/g, '') || 'guest';
  return 'qs-editor-u-' + owner + '-' + legacy.slice('qs-editor-'.length) + '-' + libraryEditorLayoutSig();
}
// Pre-partition marks have no owner (audit 29): they are quarantined
// under their own key, never silently claimed by whoever opens the
// page first, so one person's ink can never become another's.
function libraryEditorClaimLegacy(key) {
  try {
    const legacy = libraryEditorLegacyKey();
    const saved = localStorage.getItem(legacy);
    if (saved) {
      const q = 'qs-editor-quarantine-' + legacy.slice('qs-editor-'.length);
      if (!localStorage.getItem(q)) localStorage.setItem(q, saved);
      localStorage.removeItem(legacy);
    }
    const hist = localStorage.getItem(legacy + '-history');
    if (hist) {
      const qh = 'qs-editor-quarantine-' + legacy.slice('qs-editor-'.length) + '-history';
      if (!localStorage.getItem(qh)) localStorage.setItem(qh, hist);
      localStorage.removeItem(legacy + '-history');
    }
  } catch (e) {}
}
function libraryEditorHistoryKey(key) { return key + '-history'; }
function libraryEditorSaveHistory() {
  const key = libraryEditorCurrentKey || libraryEditorKey();
  if (libraryEditorStacksKey && libraryEditorStacksKey !== key) return;
  // Trimmed to a size budget so history can never crowd the marks
  // themselves out of storage; newest steps are kept.
  let undo = libraryUndoStack.slice(-15), redo = libraryRedoStack.slice(-15);
  const size = () => undo.reduce((n, s) => n + s.length, 0) + redo.reduce((n, s) => n + s.length, 0);
  while (size() > 1200000 && undo.length > 1) undo.shift();
  while (size() > 1200000 && redo.length) redo.shift();
  try {
    if (!undo.length && !redo.length) localStorage.removeItem(libraryEditorHistoryKey(key));
    else localStorage.setItem(libraryEditorHistoryKey(key), JSON.stringify({ undo: undo, redo: redo }));
    libraryEditorHistoryDirty = false;
  } catch (e) {
    // Storage full: drop other pages' histories (never their marks) and
    // retry with only the newest steps. If even that fails, the stacks
    // stay in memory, so reopening the editor on this page still undoes.
    try {
      const mine = libraryEditorHistoryKey(key), drop = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k !== mine && k.indexOf('qs-editor-') === 0 && /-history$/.test(k)) drop.push(k);
      }
      drop.forEach(k => localStorage.removeItem(k));
      while (undo.length > 3) undo.shift();
      localStorage.setItem(mine, JSON.stringify({ undo: undo, redo: [] }));
      libraryEditorHistoryDirty = false;
    } catch (e2) { libraryEditorHistoryDirty = true; }
  }
}
function libraryEditorLoadHistory(key) {
  libraryUndoStack = []; libraryRedoStack = [];
  libraryEditorStacksKey = key;
  libraryEditorHistoryDirty = false;
  try {
    const h = JSON.parse(localStorage.getItem(libraryEditorHistoryKey(key)) || 'null');
    if (h) {
      const clean = a => Array.isArray(a) ? a.filter(s => typeof s === 'string' && (s.indexOf('data:image/') === 0 || s.charAt(0) === '{')).slice(-30) : [];
      libraryUndoStack = clean(h.undo); libraryRedoStack = clean(h.redo);
    }
  } catch (e) { /* no usable history: start fresh */ }
}
// Crisp canvas, old pen feel (Majid 2026-12-30):
// the annotation canvas backing store now matches the screen
// resolution (devicePixelRatio, capped at 3) instead of CSS pixels,
// so handwriting no longer upscales and spreads like wet ink. All
// drawing still uses CSS-pixel coordinates through the transform.
// Saved marks are exported at up to 2x (shrunk further if a page is
// heavy) so localStorage stays manageable, and old 1x saved marks
// are drawn stretched over the same CSS area, so they keep their
// exact place and size.
let libraryEditorScale = 1;
function libraryEditorCanvasScale() {
  const dpr = window.devicePixelRatio || 1;
  return Math.max(1, Math.min(3, dpr, 3400 / Math.max(1, innerWidth), 3400 / Math.max(1, innerHeight)));
}
function libraryEditorCtx(c) {
  const ctx = c.getContext('2d');
  const sc = libraryEditorScale || 1;
  ctx.setTransform(sc, 0, 0, sc, 0, 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  return ctx;
}
function libraryEditorSizeCanvas(c) {
  const sc = libraryEditorCanvasScale();
  libraryEditorScale = sc;
  c.width = Math.round(innerWidth * sc); c.height = Math.round(innerHeight * sc);
  c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
  return libraryEditorCtx(c);
}
function libraryEditorExport(c) {
  let e = Math.min(libraryEditorScale || 1, 2);
  const render = () => {
    if (e >= (libraryEditorScale || 1)) return c.toDataURL('image/png');
    const out = document.createElement('canvas');
    out.width = Math.round(innerWidth * e); out.height = Math.round(innerHeight * e);
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
    octx.drawImage(c, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  };
  let url = render();
  while (url.length > 1000000 && e > 1) { e = Math.max(1, e * 0.75); url = render(); }
  return url;
}
// Pen draws segment by segment at constant width with round
// cap/join, exactly as before, following the finger point for
// point. Only the hi-DPI canvas above removes the blur; no
// velocity thinning or taper, which bent the stroke away from
// where the hand actually moved.
// Content-anchored full-document mark store (audit 27): ink lives in
// 512px tiles addressed by document coordinates, not in one
// viewport-sized bitmap. Scrolling commits the visible canvas into
// its tiles and renders the tiles now in view, so ink scrolled off
// screen is kept, saved, and comes back exactly on its ayah - it is
// never clipped away and then saved as erased.
const LIBRARY_EDITOR_TILE = 512;
let libraryEditorTiles = {};
let libraryEditorTileScale = 1;
let libraryEditorStoreKey = null;
let libraryEditorOffset = { x: 0, y: 0 };
let libraryEditorGen = 0;
let libraryEditorClearGen = {};
// Group 5: a stamp whose image is still loading is pending work.
// Undoing that stamp, clearing the page, or signing out cancels it,
// so the late image load can never paint it back.
let libraryEditorStampGen = 0;
let libraryEditorPendingStamps = [];
function libraryEditorCancelPendingStamps(match) {
  libraryEditorPendingStamps = libraryEditorPendingStamps.filter(t => {
    if (match(t)) { t.cancelled = true; return false; }
    return true;
  });
}
let libraryEditorSaveDeferred = false;
function libraryEditorTileKey(tx, ty) { return tx + ',' + ty; }
function libraryEditorNewTile() {
  const c = document.createElement('canvas');
  c.width = Math.round(LIBRARY_EDITOR_TILE * libraryEditorTileScale);
  c.height = Math.round(LIBRARY_EDITOR_TILE * libraryEditorTileScale);
  return c;
}
function libraryEditorTileHasInk(tile) {
  try {
    const probe = document.createElement('canvas');
    probe.width = 128; probe.height = 128;
    const pctx = probe.getContext('2d');
    pctx.drawImage(tile, 0, 0, 128, 128);
    const data = pctx.getImageData(0, 0, 128, 128).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
    return false;
  } catch (e) { return true; }
}
function libraryEditorOffsetRead() {
  const area = document.getElementById('mushaf-page-area');
  return {
    x: (window.scrollX || 0) + (area ? area.scrollLeft : 0),
    y: (window.scrollY || 0) + (area ? area.scrollTop : 0)
  };
}
// Write the visible canvas into the tiles it covers. The visible
// region is authoritative (eraser included); tiles outside it are
// untouched, so saving can never drop offscreen ink.
function libraryEditorCommitVisible(viewW, viewH) {
  const c = document.getElementById('library-pen-canvas');
  if (!c || !libraryEditorStoreKey) return;
  if (libraryEditorLoadPending === libraryEditorStoreKey) return;
  const off = libraryEditorOffset, sc = libraryEditorScale || 1, ts = libraryEditorTileScale;
  // On resize the caller commits with the OLD viewport size before
  // the bitmap is resized. Clamp to the bitmap that actually exists:
  // committing a region larger than the canvas would clear tiles
  // the bitmap no longer holds and erase off-screen marks.
  const vw = Math.max(0, Math.min(viewW || innerWidth, c.width / sc));
  const vh = Math.max(0, Math.min(viewH || innerHeight, c.height / sc));
  const x0 = off.x, y0 = off.y, x1 = off.x + vw, y1 = off.y + vh;
  const tx0 = Math.floor(x0 / LIBRARY_EDITOR_TILE), tx1 = Math.floor((x1 - 1) / LIBRARY_EDITOR_TILE);
  const ty0 = Math.floor(y0 / LIBRARY_EDITOR_TILE), ty1 = Math.floor((y1 - 1) / LIBRARY_EDITOR_TILE);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const ix = Math.max(x0, tx * LIBRARY_EDITOR_TILE), iy = Math.max(y0, ty * LIBRARY_EDITOR_TILE);
      const iw = Math.min(x1, (tx + 1) * LIBRARY_EDITOR_TILE) - ix;
      const ih = Math.min(y1, (ty + 1) * LIBRARY_EDITOR_TILE) - iy;
      if (iw <= 0 || ih <= 0) continue;
      const k = libraryEditorTileKey(tx, ty);
      let tile = libraryEditorTiles[k];
      if (!tile) { tile = libraryEditorNewTile(); libraryEditorTiles[k] = tile; }
      const tctx = tile.getContext('2d');
      tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1;
      tctx.clearRect((ix - tx * LIBRARY_EDITOR_TILE) * ts, (iy - ty * LIBRARY_EDITOR_TILE) * ts, iw * ts, ih * ts);
      tctx.drawImage(c, (ix - off.x) * sc, (iy - off.y) * sc, iw * sc, ih * sc,
        (ix - tx * LIBRARY_EDITOR_TILE) * ts, (iy - ty * LIBRARY_EDITOR_TILE) * ts, iw * ts, ih * ts);
      if (!libraryEditorTileHasInk(tile)) delete libraryEditorTiles[k];
    }
  }
}
function libraryEditorRenderVisible() {
  const c = document.getElementById('library-pen-canvas');
  if (!c) return;
  const ctx = libraryEditorCtx(c);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const off = libraryEditorOffset, ts = libraryEditorTileScale;
  Object.keys(libraryEditorTiles).forEach(k => {
    const parts = k.split(','), tx = Number(parts[0]), ty = Number(parts[1]);
    const dx = tx * LIBRARY_EDITOR_TILE - off.x, dy = ty * LIBRARY_EDITOR_TILE - off.y;
    if (dx + LIBRARY_EDITOR_TILE < 0 || dy + LIBRARY_EDITOR_TILE < 0 || dx > innerWidth || dy > innerHeight) return;
    ctx.drawImage(libraryEditorTiles[k], 0, 0, LIBRARY_EDITOR_TILE * ts, LIBRARY_EDITOR_TILE * ts,
      dx, dy, LIBRARY_EDITOR_TILE, LIBRARY_EDITOR_TILE);
  });
}
function libraryEditorSerialize(zoomOverride) {
  const tiles = {};
  Object.keys(libraryEditorTiles).forEach(k => {
    const tile = libraryEditorTiles[k];
    if (libraryEditorTileHasInk(tile)) tiles[k] = tile.toDataURL('image/png');
  });
  if (!Object.keys(tiles).length) return '';
  return JSON.stringify({ v: 2, ts: libraryEditorTileScale, w: innerWidth, zoom: zoomOverride || libraryEditorZoomValue(), tiles: tiles });
}
// Decode a stored mark set into tiles. Async image loads are guarded
// by generation + key (audit 30): a load finishing after undo, clear
// or a page change can never repaint the wrong page.
function libraryEditorDecodeStore(raw, gen, key, done, force) {
  const finish = tiles => { if (force || (gen === libraryEditorGen && libraryEditorStoreKey === key)) done(tiles); };
  if (!raw) { finish({}); return; }
  if (raw.indexOf('data:image/') === 0) {
    // Legacy viewport bitmap: anchored where it is opened, exactly as
    // it used to appear, then converted to tiles on the next save.
    const img = new Image();
    img.onload = () => {
      const tiles = {};
      const off = libraryEditorOffset;
      const x1 = off.x + innerWidth, y1 = off.y + innerHeight;
      for (let ty = Math.floor(off.y / LIBRARY_EDITOR_TILE); ty <= Math.floor((y1 - 1) / LIBRARY_EDITOR_TILE); ty++) {
        for (let tx = Math.floor(off.x / LIBRARY_EDITOR_TILE); tx <= Math.floor((x1 - 1) / LIBRARY_EDITOR_TILE); tx++) {
          const ix = Math.max(off.x, tx * LIBRARY_EDITOR_TILE), iy = Math.max(off.y, ty * LIBRARY_EDITOR_TILE);
          const iw = Math.min(x1, (tx + 1) * LIBRARY_EDITOR_TILE) - ix;
          const ih = Math.min(y1, (ty + 1) * LIBRARY_EDITOR_TILE) - iy;
          if (iw <= 0 || ih <= 0) continue;
          const tile = libraryEditorNewTile();
          tile.getContext('2d').drawImage(img,
            (ix - off.x) / innerWidth * img.width, (iy - off.y) / innerHeight * img.height,
            iw / innerWidth * img.width, ih / innerHeight * img.height,
            (ix - tx * LIBRARY_EDITOR_TILE) * libraryEditorTileScale,
            (iy - ty * LIBRARY_EDITOR_TILE) * libraryEditorTileScale,
            iw * libraryEditorTileScale, ih * libraryEditorTileScale);
          if (libraryEditorTileHasInk(tile)) tiles[libraryEditorTileKey(tx, ty)] = tile;
        }
      }
      finish(tiles);
    };
    img.onerror = () => finish({});
    img.src = raw;
    return;
  }
  let parsed = null;
  try { parsed = JSON.parse(raw); } catch (e) {}
  if (!parsed || !parsed.tiles) { finish({}); return; }
  if (parsed.ts) libraryEditorTileScale = Math.max(1, Math.min(2, Number(parsed.ts) || 1));
  const keys = Object.keys(parsed.tiles);
  const tiles = {};
  if (!keys.length) { finish(tiles); return; }
  let left = keys.length;
  keys.forEach(k => {
    const img = new Image();
    const settle = () => { if (--left === 0) finish(tiles); };
    img.onload = () => {
      const tile = libraryEditorNewTile();
      tile.getContext('2d').drawImage(img, 0, 0, tile.width, tile.height);
      tiles[k] = tile;
      settle();
    };
    img.onerror = settle;
    img.src = parsed.tiles[k];
  });
  // Zoom changed while the editor was closed: rescale the ink around
  // the viewport centre so it stays on its content (anchor scaling).
  if (parsed.zoom && Math.abs(parsed.zoom - libraryEditorZoomValue()) > 0.001) {
    const ratio = libraryEditorZoomValue() / parsed.zoom;
    const anchor = { x: libraryEditorOffset.x + innerWidth / 2, y: libraryEditorOffset.y + innerHeight / 2 };
    const inner = done;
    done = tiles2 => inner(libraryEditorTransformTiles(tiles2, ratio, anchor, anchor));
  }
}
function libraryEditorTransformTiles(tiles, ratio, anchorOld, anchorNew) {
  if (!ratio || Math.abs(ratio - 1) < 0.001) return tiles;
  const out = {}, ts = libraryEditorTileScale, T = LIBRARY_EDITOR_TILE;
  Object.keys(tiles).forEach(k => {
    const parts = k.split(','), tx = Number(parts[0]), ty = Number(parts[1]);
    const nx = anchorNew.x + (tx * T - anchorOld.x) * ratio;
    const ny = anchorNew.y + (ty * T - anchorOld.y) * ratio;
    const nw = T * ratio, nh = T * ratio;
    for (let oy = Math.floor(ny / T); oy <= Math.floor((ny + nh - 1) / T); oy++) {
      for (let ox = Math.floor(nx / T); ox <= Math.floor((nx + nw - 1) / T); ox++) {
        const ix = Math.max(nx, ox * T), iy = Math.max(ny, oy * T);
        const iw = Math.min(nx + nw, (ox + 1) * T) - ix;
        const ih = Math.min(ny + nh, (oy + 1) * T) - iy;
        if (iw <= 0 || ih <= 0) continue;
        const ok = libraryEditorTileKey(ox, oy);
        if (!out[ok]) out[ok] = libraryEditorNewTile();
        out[ok].getContext('2d').drawImage(tiles[k],
          (ix - nx) / ratio * ts, (iy - ny) / ratio * ts, iw / ratio * ts, ih / ratio * ts,
          (ix - ox * T) * ts, (iy - oy * T) * ts, iw * ts, ih * ts);
      }
    }
  });
  Object.keys(out).forEach(k => { if (!libraryEditorTileHasInk(out[k])) delete out[k]; });
  return out;
}
// Zoom anchor scaling: content scales by ratio around the anchor
// point that stays at the same place on screen, and the ink scales
// with it instead of drifting onto neighbouring text.
function libraryEditorZoomRescale(ratio, anchorViewportY) {
  if (!libraryEditorStoreKey || !ratio || Math.abs(ratio - 1) < 0.001) return;
  if (!document.getElementById('library-pen-canvas')) return;
  libraryEditorCommitVisible();
  const oldOff = libraryEditorOffset;
  const newOff = libraryEditorOffsetRead();
  const anchorOld = { x: oldOff.x + innerWidth / 2, y: oldOff.y + (anchorViewportY || innerHeight / 2) };
  const anchorNew = { x: newOff.x + innerWidth / 2, y: newOff.y + (anchorViewportY || innerHeight / 2) };
  libraryEditorTiles = libraryEditorTransformTiles(libraryEditorTiles, ratio, anchorOld, anchorNew);
  libraryEditorOffset = newOff;
  __libraryEditorAnchor = libraryEditorAnchorRead();
  libraryEditorRenderVisible();
  libraryEditorSave();
}
window.libraryEditorZoomRescale = libraryEditorZoomRescale;
function libraryEditorSave(opts) {
  const c = document.getElementById('library-pen-canvas'); if (!c) return;
  const key = libraryEditorCurrentKey || libraryEditorKey();
  if (libraryEditorLoadPending === key) { libraryEditorSaveDeferred = true; return; }
  if (libraryEditorStoreKey === key && !(opts && opts.skipCommit)) libraryEditorCommitVisible();
  if (!libraryEditorOwnerId()) return; // guest ink is never persisted
  try {
    const raw = libraryEditorStoreKey === key ? libraryEditorSerialize() : null;
    if (raw === '') localStorage.removeItem(key);
    else if (raw) localStorage.setItem(key, raw);
  } catch (e) {
    // Storage full: drop other pages' undo histories (never marks)
    // and retry once; if it still fails, say so instead of silently
    // losing the ink on the next open.
    try {
      const drop = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('qs-editor-') === 0 && /-history$/.test(k)) drop.push(k);
      }
      drop.forEach(k => localStorage.removeItem(k));
      const raw = libraryEditorSerialize();
      if (raw) localStorage.setItem(key, raw); else localStorage.removeItem(key);
    } catch (e2) {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Marks could not be saved on this device. Storage is full.', 'error');
      }
    }
  }
  if (libraryEditorHistoryDirty) libraryEditorSaveHistory();
}
let __libraryEditorAnchor = null;
let __libraryEditorAnchorRaf = null;
let __libraryEditorAnchorSaveTimer = null;
let __libraryEditorResizeTimer = null;
// Set when the old layout's visible canvas has already been
// committed into its tiles at the old size (resize): the layout
// load that follows must persist those tiles without committing
// the now-resized/blank canvas over them again.
let __libraryEditorOldCommitted = null;
function libraryEditorAnchorRead() {
  const area = document.getElementById('mushaf-page-area');
  return {
    docX: window.scrollX || 0, docY: window.scrollY || 0,
    areaX: area ? area.scrollLeft : 0, areaY: area ? area.scrollTop : 0,
    w: innerWidth, h: innerHeight,
    vv: (window.visualViewport && window.visualViewport.scale) || 1
  };
}
function libraryEditorAnchorSync() {
  const now = libraryEditorAnchorRead();
  const prev = __libraryEditorAnchor;
  __libraryEditorAnchor = now;
  if (!prev) return;
  if (!document.getElementById('library-pen-canvas')) return;
  // Group 5: a resize must never erase marks. Commit the visible
  // canvas into its tiles at the OLD viewport size first, then
  // resize the bitmap and re-render from the stored tiles at the
  // new size (the old code committed with the new size against the
  // old bitmap and cleared the difference out of the tiles).
  if (now.w !== prev.w || now.h !== prev.h) {
    libraryEditorCommitVisible(prev.w, prev.h);
    const c = document.getElementById('library-pen-canvas');
    if (c) libraryEditorSizeCanvas(c);
    if (libraryEditorStoreKey && libraryEditorKey() !== libraryEditorStoreKey
        && Math.round(Math.min(now.w, 900) / 40) !== Math.round(Math.min(prev.w, 900) / 40)) {
      // New width bucket = its own layout/marks. Persist the old
      // layout from the tiles just committed (no second commit at
      // the new size), then load the new layout debounced.
      __libraryEditorOldCommitted = libraryEditorStoreKey;
      if (libraryEditorLoadPending !== libraryEditorStoreKey) libraryEditorSave({ skipCommit: true });
      clearTimeout(__libraryEditorResizeTimer);
      __libraryEditorResizeTimer = setTimeout(() => {
        if (document.getElementById('library-pen-canvas')) libraryEditorLoad();
      }, 300);
      return;
    }
    const newOffR = libraryEditorOffsetRead();
    const dxR = libraryEditorOffset.x - newOffR.x;
    const dyR = libraryEditorOffset.y - newOffR.y;
    libraryEditorOffset = newOffR;
    libraryEditorRenderVisible();
    if (libraryEmojiPlaced && (dxR || dyR)) {
      libraryEmojiPlaced.x += dxR;
      libraryEmojiPlaced.y += dyR;
      const el = document.getElementById('library-editor-emoji-placed');
      if (el) { el.style.left = libraryEmojiPlaced.x + 'px'; el.style.top = libraryEmojiPlaced.y + 'px'; }
    }
    if (typeof libraryEditorTextState !== 'undefined' && libraryEditorTextState && (dxR || dyR)) {
      libraryEditorTextState.x += dxR;
      libraryEditorTextState.y += dyR;
      const wrap = document.getElementById('library-editor-textbox');
      if (wrap) { wrap.style.left = libraryEditorTextState.x + 'px'; wrap.style.top = libraryEditorTextState.y + 'px'; }
    }
    clearTimeout(__libraryEditorAnchorSaveTimer);
    __libraryEditorAnchorSaveTimer = setTimeout(() => libraryEditorSave(), 600);
    return;
  }
  // Width bucket changed (rotate / resize): that layout has its own
  // marks; save this layout's and load the new one, debounced so a
  // window drag does not thrash storage.
  if (libraryEditorStoreKey && libraryEditorKey() !== libraryEditorStoreKey
      && Math.round(Math.min(now.w, 900) / 40) !== Math.round(Math.min(prev.w, 900) / 40)) {
    clearTimeout(__libraryEditorResizeTimer);
    __libraryEditorResizeTimer = setTimeout(() => {
      if (document.getElementById('library-pen-canvas')) libraryEditorLoad();
    }, 300);
    return;
  }
  if (libraryEditorStoreKey && libraryEditorKey() !== libraryEditorStoreKey) {
    // Layout changed (open section / width bucket) and its marks
    // have not loaded yet: the canvas does not hold the old
    // layout any more, so committing it would erase old marks.
    clearTimeout(__libraryEditorResizeTimer);
    __libraryEditorResizeTimer = setTimeout(() => {
      if (document.getElementById('library-pen-canvas')) libraryEditorLoad();
    }, 60);
    return;
  }
  const newOff = libraryEditorOffsetRead();
  const dx = libraryEditorOffset.x - newOff.x;
  const dy = libraryEditorOffset.y - newOff.y;
  if (!dx && !dy) return;
  // Commit at the old offset, render at the new one: offscreen ink
  // stays in its tiles, on-screen ink stays on its content.
  libraryEditorCommitVisible();
  libraryEditorOffset = newOff;
  libraryEditorRenderVisible();
  if (libraryEmojiPlaced) {
    libraryEmojiPlaced.x += dx;
    libraryEmojiPlaced.y += dy;
    const el = document.getElementById('library-editor-emoji-placed');
    if (el) { el.style.left = libraryEmojiPlaced.x + 'px'; el.style.top = libraryEmojiPlaced.y + 'px'; }
  }
  if (typeof libraryEditorTextState !== 'undefined' && libraryEditorTextState) {
    libraryEditorTextState.x += dx;
    libraryEditorTextState.y += dy;
    const wrap = document.getElementById('library-editor-textbox');
    if (wrap) { wrap.style.left = libraryEditorTextState.x + 'px'; wrap.style.top = libraryEditorTextState.y + 'px'; }
  }
  clearTimeout(__libraryEditorAnchorSaveTimer);
  const saveKey = libraryEditorStoreKey;
  __libraryEditorAnchorSaveTimer = setTimeout(() => {
    if (libraryEditorStoreKey === saveKey && libraryEditorKey() === saveKey) libraryEditorSave();
  }, 600);
}
function libraryEditorAnchorQueue() {
  if (__libraryEditorAnchorRaf) return;
  __libraryEditorAnchorRaf = requestAnimationFrame(() => {
    __libraryEditorAnchorRaf = null;
    libraryEditorAnchorSync();
  });
}
if (typeof window !== 'undefined' && !window.__libraryEditorAnchorOn) {
  window.__libraryEditorAnchorOn = true;
  __libraryEditorAnchor = libraryEditorAnchorRead();
  document.addEventListener('scroll', libraryEditorAnchorQueue, true);
  window.addEventListener('resize', libraryEditorAnchorQueue);
  window.addEventListener('orientationchange', () => setTimeout(libraryEditorAnchorQueue, 60));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', libraryEditorAnchorQueue);
    window.visualViewport.addEventListener('scroll', libraryEditorAnchorQueue);
  }
}
function libraryLaserCanvas() { return document.getElementById('library-laser-canvas') || libraryEditorLaserEl; }
function libraryLaserClear() {
  libraryLaserStrokes = []; libraryLaserDrawing = null;
  if (libraryLaserRaf) { cancelAnimationFrame(libraryLaserRaf); libraryLaserRaf = null; }
  const lc = libraryLaserCanvas();
  if (lc) lc.getContext('2d').clearRect(0, 0, lc.width, lc.height);
}
function libraryLaserLoop() {
  libraryLaserRaf = null;
  const lc = libraryLaserCanvas(); if (!lc) { libraryLaserStrokes = []; return; }
  const ctx = lc.getContext('2d'), now = Date.now();
  ctx.setTransform(libraryEditorScale || 1, 0, 0, libraryEditorScale || 1, 0, 0);
  libraryLaserStrokes = libraryLaserStrokes.filter(st => st === libraryLaserDrawing || now - st.born < 3000);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  libraryLaserStrokes.forEach(st => {
    const age = st === libraryLaserDrawing ? 0 : now - st.born;
    const alpha = age < 1600 ? 1 : Math.max(0, 1 - (age - 1600) / 1400);
    if (alpha <= 0 || !st.pts.length) return;
    // Zoom style (approved preview 2026-12-30): thin saturated core,
    // soft diffuse halo from two shadow passes, round ends, small
    // glowing head dot. Same values as the approved preview.
    const halo = LIBRARY_LASER_HALO[st.color] || st.color;
    const traceLaser = () => {
      ctx.beginPath();
      let pen = false;
      st.pts.forEach(pt => {
        if (!pt) { pen = false; return; }
        if (!pen) { ctx.moveTo(pt[0], pt[1]); pen = true; } else ctx.lineTo(pt[0], pt[1]);
      });
    };
    ctx.strokeStyle = st.color; ctx.fillStyle = st.color;
    ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = halo;
    if (st.pts.filter(Boolean).length > 1) {
      ctx.globalAlpha = alpha * 0.50; ctx.shadowBlur = 17; traceLaser(); ctx.stroke();
      ctx.globalAlpha = alpha * 0.55; ctx.shadowBlur = 9; traceLaser(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = alpha; traceLaser(); ctx.stroke();
    }
    const head = st.pts[st.pts.length - 1];
    if (head) {
      ctx.shadowColor = halo; ctx.shadowBlur = 13; ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath(); ctx.arc(head[0], head[1], 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(head[0], head[1], 2.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  });
  if (libraryLaserStrokes.length) libraryLaserRaf = requestAnimationFrame(libraryLaserLoop);
}
function libraryLaserKick() { if (!libraryLaserRaf) libraryLaserRaf = requestAnimationFrame(libraryLaserLoop); }
function libraryMagnifierActive() { return libraryPenOn && libraryEditorTool === 'magnifier'; }
function libraryMagnifierEls() {
  return {
    lens: document.getElementById('library-editor-magnifier'),
    inner: document.getElementById('library-editor-magnifier-inner'),
    badge: document.getElementById('library-editor-magnifier-badge'),
    dot: document.getElementById('library-editor-magnifier-dot'),
    fly: document.getElementById('library-editor-magnifier-flyout')
  };
}
function libraryMagnifierEnsure() {
  let els = libraryMagnifierEls();
  if (!els.lens) {
    const lens = document.createElement('div');
    lens.id = 'library-editor-magnifier';
    lens.setAttribute('aria-hidden', 'true');
    lens.style.cssText = 'position:fixed;left:0;top:0;will-change:transform;z-index:202;border-radius:50%;border:calc(3px/var(--bz,1)) solid #0E4D45;background:#F9F8F5;overflow:hidden;pointer-events:none;box-shadow:0 calc(14px/var(--bz,1)) calc(38px/var(--bz,1)) rgba(14,77,69,.28),inset 0 0 0 calc(2px/var(--bz,1)) #fff;display:none;box-sizing:border-box';
    lens.innerHTML = '<div id="library-editor-magnifier-inner" style="position:absolute;left:0;top:0;transform-origin:0 0;background:#F9F8F5;pointer-events:none"></div>'
      + '<div style="position:absolute;inset:0;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.34),rgba(255,255,255,0) 46%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.65),inset 0 calc(-14px/var(--bz,1)) calc(28px/var(--bz,1)) rgba(14,77,69,.10)"></div>'
      + '<div id="library-editor-magnifier-badge" style="position:absolute;left:50%;bottom:calc(12px/var(--bz,1));transform:translateX(-50%);background:#0E4D45;color:#fff;font-size:calc(12px/var(--bz,1));font-weight:700;border-radius:999px;padding:calc(3px/var(--bz,1)) calc(10px/var(--bz,1));letter-spacing:.3px;line-height:1.35">2\u00D7</div>';
    document.body.appendChild(lens);
    // Small outer circle on the exact finger/arrow place, outside
    // the lens (preview v3). No fake arrow is drawn: the editor
    // canvas cursor is 'none' while the Magnifier is active, so the
    // real PC arrow does not show inside the lens either.
    const dot = document.createElement('div');
    dot.id = 'library-editor-magnifier-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.cssText = 'position:fixed;left:0;top:0;will-change:transform;z-index:202;width:calc(46px/var(--bz,1));height:calc(46px/var(--bz,1));border-radius:50%;border:calc(3px/var(--bz,1)) solid #0E4D45;background:radial-gradient(circle,#0E4D45 0 calc(4px/var(--bz,1)),transparent calc(4.5px/var(--bz,1)));box-shadow:0 calc(2px/var(--bz,1)) calc(10px/var(--bz,1)) rgba(14,77,69,.18);pointer-events:none;display:none;box-sizing:border-box';
    document.body.appendChild(dot);
    els = libraryMagnifierEls();
  }
  if (!els.fly) {
    const fly = document.createElement('div');
    fly.id = 'library-editor-magnifier-flyout';
    fly.style.cssText = 'position:fixed;left:calc(56px/var(--bz,1));top:52%;z-index:203;background:#fff;border:1px solid #E3E1DA;border-radius:calc(16px/var(--bz,1));padding:calc(10px/var(--bz,1));box-shadow:0 8px 28px rgba(0,0,0,.16);display:none;box-sizing:border-box';
    document.body.appendChild(fly);
    els = libraryMagnifierEls();
  }
  const size = innerWidth <= 480 ? 176 : 230;
  const bzNow = libraryPenFabZoom();
  const sizeKey = size + '|' + bzNow;
  if (els.lens.dataset.magSizeKey !== sizeKey) {
    els.lens.dataset.magSizeKey = sizeKey;
    els.lens.style.width = 'calc(' + size + 'px/var(--bz,1))';
    els.lens.style.height = 'calc(' + size + 'px/var(--bz,1))';
    libraryMagnifierMetrics = null;
  }
  [els.lens, els.dot, els.fly].forEach(el => {
    if (el && el.dataset.magBz !== String(bzNow)) { el.dataset.magBz = String(bzNow); libraryBarsZoomVar(el); }
  });
  if (!libraryMagnifierListenersOn) {
    libraryMagnifierListenersOn = true;
    document.addEventListener('pointerdown', e => {
      if (!libraryMagnifierActive()) return;
      if (libraryMagnifierOverChrome(e.clientX, e.clientY)) return;
      libraryMagnifierPointerId = e.pointerId;
      libraryMagnifierSetPoint(e.clientX, e.clientY, e.pointerType !== 'mouse');
    });
    document.addEventListener('pointermove', e => {
      if (!libraryMagnifierActive()) return;
      if (e.pointerType !== 'mouse' && libraryMagnifierPointerId !== null && e.pointerId !== libraryMagnifierPointerId) return;
      const pts = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      const pt = pts && pts.length ? pts[pts.length - 1] : e;
      if (libraryMagnifierOverChrome(pt.clientX, pt.clientY)) return;
      libraryMagnifierSetPoint(pt.clientX, pt.clientY, e.pointerType !== 'mouse');
    });
    ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, e => {
      if (e.pointerId === libraryMagnifierPointerId) libraryMagnifierPointerId = null;
    }));
    document.addEventListener('scroll', e => {
      if (!libraryMagnifierActive() || libraryMagnifierBuilding) return;
      if (e.target && e.target.closest && e.target.closest('#library-editor-magnifier')) return;
      libraryMagnifierScheduleRefresh();
    }, true);
    window.addEventListener('resize', () => { if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh(); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh(); });
  }
  return els;
}
function libraryMagnifierOverChrome(x, y) {
  // Cached editor-chrome rects: reading eleven getBoundingClientRect
  // values on every touch move forced a reflow of the whole cloned
  // page each time, which is what made the lens lag behind the
  // finger on mobile. The cache refreshes twice a second and on
  // every sync/refresh, so chrome that moves is picked up at once
  // for any practical purpose.
  const now = Date.now();
  if (!libraryMagnifierChromeCache || now - libraryMagnifierChromeCache.at > 500) {
    const rects = [];
    const ids = ['mushaf-side-bar', 'library-side-panel', 'library-pen-fab', 'library-lesson-btn', 'library-pen-bar', 'library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout', 'library-editor-laser-flyout', 'library-editor-magnifier-flyout', 'library-editor-textbox'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(el).display !== 'none') rects.push(r);
    });
    const pill = document.querySelector('.library-player');
    if (pill) { const r = pill.getBoundingClientRect(); if (r.width && r.height) rects.push(r); }
    libraryMagnifierChromeCache = { at: now, rects: rects };
  }
  return libraryMagnifierChromeCache.rects.some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
}
function libraryMagnifierHide() {
  const els = libraryMagnifierEls();
  if (els.lens) els.lens.style.display = 'none';
  if (els.dot) els.dot.style.display = 'none';
}
function libraryMagnifierCloneLayer(src) {
  if (!src) return null;
  const rect = src.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const clone = src.cloneNode(true);
  const orig = [src].concat(Array.from(src.querySelectorAll('*')));
  const copy = [clone].concat(Array.from(clone.querySelectorAll('*')));
  const pairs = [];
  const removeSel = 'script,style,iframe,video,#library-pen-bar,#library-editor-pen-flyout,#library-editor-shape-flyout,#library-editor-emoji-flyout,#library-editor-laser-flyout,#library-editor-magnifier-flyout,#library-editor-magnifier,#library-editor-magnifier-arrow,#library-editor-magnifier-dot,#library-pen-fab,#library-lesson-btn,#library-editor-spotlight,#library-editor-textbox,.library-player,[data-editor-drag]';
  orig.forEach((o, i) => {
    const c = copy[i]; if (!c) return;
    pairs.push([o, c]);
    if (o !== src && o.matches && o.matches(removeSel)) c.dataset.magRemove = '1';
    Array.from(c.attributes || []).forEach(a => {
      // The clone must not carry duplicate ids, but layout rules are
      // written against ids (the Mushaf/Qaida page pan transform,
      // the Library content padding, the blurred page). Dropping the
      // id silently dropped those rules in the clone, so the lens
      // zoomed a different word than the one under the arrow
      // (Majid 2026-12-24). Keep the id as data-mag-id instead;
      // libraryMagnifierIdCss re-issues the id rules against it.
      if (a.name === 'id') { c.setAttribute('data-mag-id', a.value); c.removeAttribute('id'); }
      else if (a.name.indexOf('on') === 0) c.removeAttribute(a.name);
    });
    c.removeAttribute('tabindex');
    if (c.tagName === 'A') c.removeAttribute('href');
    if (o.tagName === 'CANVAS') {
      try { c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); } catch (e) {}
    }
    if (o.tagName === 'IMG') {
      c.removeAttribute('srcset'); c.removeAttribute('data-src'); c.removeAttribute('data-fallback');
      c.removeAttribute('data-hi'); c.removeAttribute('data-hi-fallback'); c.loading = 'eager';
      if (o.currentSrc) c.src = o.currentSrc; else c.removeAttribute('src');
    }
    if ('value' in o && 'value' in c) { try { c.value = o.value; } catch (e) {} }
    if ('checked' in o && 'checked' in c) c.checked = o.checked;
  });
  clone.querySelectorAll('[data-mag-remove]').forEach(el => el.remove());
  clone.setAttribute('aria-hidden', 'true');
  clone.style.position = 'absolute';
  clone.style.left = rect.left + 'px';
  clone.style.top = rect.top + 'px';
  clone.style.right = 'auto';
  clone.style.bottom = 'auto';
  clone.style.width = rect.width + 'px';
  clone.style.height = rect.height + 'px';
  clone.style.margin = '0';
  clone.style.transform = 'none';
  clone.style.pointerEvents = 'none';
  clone.style.boxSizing = 'border-box';
  return { clone: clone, pairs: pairs };
}
function libraryMagnifierIdCss() {
  // Re-issue every stylesheet rule written against an id, rewritten
  // to the clone's data-mag-id, so the clone lays out exactly like
  // the page on screen. The attribute selector is repeated so it
  // keeps winning over the class rules the id rule used to beat.
  const rewrite = sel => sel.replace(/#(-?[_A-Za-z][_A-Za-z0-9-]*)/g, (m, id) => {
    const a = '[data-mag-id="' + id.replace(/"/g, '\\"') + '"]';
    return a + a + a + a;
  });
  const walk = rules => {
    let css = '';
    Array.from(rules || []).forEach(rule => {
      if (rule.selectorText && rule.selectorText.indexOf('#') >= 0 && rule.style) {
        css += rewrite(rule.selectorText) + '{' + rule.style.cssText + '}';
      } else if (rule.cssRules) {
        const inner = walk(rule.cssRules);
        if (!inner) return;
        if (rule.conditionText !== undefined) css += '@' + (rule.type === 12 ? 'supports' : 'media') + ' ' + rule.conditionText + '{' + inner + '}';
        else if (rule.name) css += '@layer ' + rule.name + '{' + inner + '}';
        else css += inner;
      }
    });
    return css;
  };
  let css = '';
  Array.from(document.styleSheets || []).forEach(sheet => {
    try { css += walk(sheet.cssRules); } catch (e) { /* cross-origin sheet: no layout rules to copy */ }
  });
  return css;
}
function libraryMagnifierKey() {
  const st = typeof LibraryState !== 'undefined' ? LibraryState : {};
  // The reader's own scroll position is part of the key: scrolling
  // within one Qaida/Mushaf page (page number unchanged) must still
  // rebuild the lens clone at the new place, not keep the old one.
  // The page pan, reader zoom and panel zoom move or resize the
  // page without changing the page number, so they are in the key
  // too: after any of them the lens must zoom the word that is
  // actually under the arrow, not where it used to be.
  const area = document.getElementById('mushaf-page-area');
  return [st.view, st.mushafPage, st.qaidaPage, st.qaida2Page, st.ahsanulPage, st.surah, st.juz, st.lang, st.font,
    st.mushafZoom, st.qaidaZoom, st.qaida2Zoom, st.ahsanulZoom, JSON.stringify(st.panelZoom || {}), JSON.stringify(st.panelBlurred || {}),
    typeof libraryMushafPanRatio === 'function' ? libraryMushafPanRatio() : 0,
    innerWidth, innerHeight,
    Math.round(window.scrollX || 0), Math.round(window.scrollY || 0),
    area ? Math.round(area.scrollTop) : 0, area ? Math.round(area.scrollLeft) : 0,
    libraryUndoStack.length, libraryRedoStack.length, libraryLaserStrokes.length].join('|');
}
function libraryMagnifierBuild() {
  const els = libraryMagnifierEnsure();
  if (!els.inner || libraryMagnifierBuilding) return;
  libraryMagnifierBuilding = true;
  try {
    const main = document.querySelector('body > main');
    const sources = [document.querySelector('body > header'), main, document.getElementById('library-side-panel')];
    const pen = document.getElementById('library-pen-canvas');
    if (pen && !(main && main.contains(pen))) sources.push(pen);
    const laser = libraryLaserCanvas();
    if (laser && !(main && main.contains(laser))) sources.push(laser);
    const placed = document.getElementById('library-editor-emoji-placed');
    if (placed && !(main && main.contains(placed))) sources.push(placed);
    const layers = sources.map(libraryMagnifierCloneLayer).filter(Boolean);
    els.inner.innerHTML = '';
    els.inner.style.width = innerWidth + 'px';
    els.inner.style.height = innerHeight + 'px';
    const idCss = libraryMagnifierIdCss();
    if (idCss) {
      const idStyle = document.createElement('style');
      idStyle.textContent = idCss;
      els.inner.appendChild(idStyle);
    }
    layers.forEach(l => els.inner.appendChild(l.clone));
    // Scroll positions only stick once the clone is in the document
    // AND laid out: the lens is display:none until it is placed, and
    // setting scrollTop inside a display:none subtree is silently
    // dropped - that left the clone at scroll 0, so on Qaida page
    // 5-6 the lens zoomed page 1 (Majid 2026-12-24). Show the lens
    // (Place runs in the same task, before any paint), force layout,
    // then restore: the Mushaf/Qaida page area and any inner
    // scroller must show the same place the reader is looking at.
    els.lens.style.display = 'block';
    void els.inner.offsetHeight;
    const restoreScroll = () => layers.forEach(l => l.pairs.forEach(pair => {
      const o = pair[0], c = pair[1];
      if (!c.isConnected || !o.isConnected) return;
      if (o.scrollTop && c.scrollTop !== o.scrollTop) c.scrollTop = o.scrollTop;
      if (o.scrollLeft && c.scrollLeft !== o.scrollLeft) c.scrollLeft = o.scrollLeft;
    }));
    restoreScroll();
    // Clone page images can still be loading and grow the clone's
    // scroll height after this task; re-apply once on the next frame
    // so a clamped scroll position settles on the reader's page.
    requestAnimationFrame(() => { if (libraryMagnifierActive()) restoreScroll(); });
    libraryMagnifierCloneKey = libraryMagnifierKey();
  } finally {
    libraryMagnifierBuilding = false;
  }
}
function libraryMagnifierScheduleRefresh() {
  libraryMagnifierChromeCache = null;
  if (libraryMagnifierRefreshTimer) clearTimeout(libraryMagnifierRefreshTimer);
  libraryMagnifierRefreshTimer = setTimeout(() => {
    libraryMagnifierRefreshTimer = null;
    if (!libraryMagnifierActive()) return;
    if (libraryMagnifierCloneKey !== libraryMagnifierKey()) libraryMagnifierBuild();
    libraryMagnifierPlace();
  }, 140);
}
function libraryMagnifierPlace() {
  if (!libraryMagnifierActive()) { libraryMagnifierHide(); return; }
  // If the page moved since the clone was built (pan, reader zoom,
  // panel zoom, scroll), rebuild first so the word under the arrow
  // is the word at the centre of the lens.
  if (!libraryMagnifierBuilding && libraryMagnifierCloneKey !== libraryMagnifierKey()) libraryMagnifierBuild();
  const els = libraryMagnifierEnsure();
  if (!libraryMagnifierPoint) {
    libraryMagnifierPoint = { x: innerWidth * 0.55, y: innerHeight * 0.45 };
    libraryMagnifierTouch = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  }
  const pt = libraryMagnifierPoint;
  els.lens.style.display = 'block';
  // Lens metrics are measured once per size/zoom, not on every move:
  // offsetWidth after a style write reflows the cloned page and the
  // lens falls behind the finger on the phone.
  if (!libraryMagnifierMetrics) {
    libraryMagnifierMetrics = {
      lensR: els.lens.offsetWidth / 2,
      // The clone sits inside the lens border, so its origin is one
      // border width in from the lens edge: without subtracting it
      // the zoomed word sat a border width off the lens centre.
      lensBorder: (els.lens.offsetWidth - els.lens.clientWidth) / 2
    };
  }
  const lensR = libraryMagnifierMetrics.lensR;
  const lensBorder = libraryMagnifierMetrics.lensBorder;
  const bz = libraryPenFabZoom();
  // Preview v3 (Majid 2026-12-25): the small outer circle sits on
  // the exact finger/arrow place and the lens stays clear of it,
  // above the point (below it near the top edge), so the circle
  // never falls inside the lens. The touched place is still zoomed
  // at the exact centre of the lens, with no dot or arrow drawn
  // over it inside. No horizontal clamp, as in the preview.
  const cx = pt.x;
  const gap = 31 / bz; // outer circle radius 23 + clear space 8
  let cy = pt.y - lensR - gap;
  if (cy - lensR < 8) cy = pt.y + lensR + gap;
  els.lens.style.transform = 'translate3d(' + (cx - lensR) + 'px,' + (cy - lensR) + 'px,0)';
  els.inner.style.transform = 'translate(' + (lensR - lensBorder - pt.x * libraryMagnifierZoom) + 'px,' + (lensR - lensBorder - pt.y * libraryMagnifierZoom) + 'px) scale(' + libraryMagnifierZoom + ')';
  if (els.badge) els.badge.textContent = libraryMagnifierZoom + '\u00D7';
  const overChrome = libraryMagnifierOverChrome(pt.x, pt.y);
  els.dot.style.transform = 'translate3d(' + (pt.x - 23 / bz) + 'px,' + (pt.y - 23 / bz) + 'px,0)';
  els.dot.style.display = overChrome ? 'none' : 'block';
}
function libraryMagnifierSetPoint(x, y, touch) {
  libraryMagnifierPoint = { x: x, y: y };
  libraryMagnifierTouch = !!touch;
  // One placement per frame with the latest finger position: touch
  // moves can arrive faster than the phone can paint, and queueing
  // a placement for each one left the lens zooming an old place.
  if (!libraryMagnifierRaf) {
    libraryMagnifierRaf = requestAnimationFrame(() => {
      libraryMagnifierRaf = null;
      libraryMagnifierPlace();
    });
  }
}
function libraryMagnifierSync() {
  libraryMagnifierChromeCache = null;
  if (!libraryMagnifierActive()) { libraryMagnifierHide(); return; }
  libraryMagnifierEnsure();
  if (libraryMagnifierCloneKey !== libraryMagnifierKey()) libraryMagnifierBuild();
  libraryMagnifierPlace();
}
function libraryMagnifierSet(z) {
  libraryMagnifierZoom = [1.5, 2, 3, 4].includes(Number(z)) ? Number(z) : 2;
  // Selecting a zoom closes the zoom popup (Majid 2026-12-24); the
  // Magnifier tool and lens stay on at the chosen zoom.
  libraryEditorPanel = null;
  libraryEditorRender();
  libraryMagnifierPlace();
}
window.libraryMagnifierSet = libraryMagnifierSet;
function libraryEditorLoad() {
  const c = document.getElementById('library-pen-canvas'); if (!c) return;
  const key = libraryEditorKey();
  libraryEditorClaimLegacy(key);
  if (libraryEditorCurrentKey && libraryEditorCurrentKey !== key) {
    libraryEmojiCommit();
    if (__libraryEditorOldCommitted === libraryEditorCurrentKey) {
      __libraryEditorOldCommitted = null;
      libraryEditorSave({ skipCommit: true });
    } else libraryEditorSave();
  }
  libraryEditorCurrentKey = key;
  libraryEditorStoreKey = key;
  const gen = ++libraryEditorGen;
  libraryEditorTileScale = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  libraryEditorTiles = {};
  libraryEditorOffset = libraryEditorOffsetRead();
  __libraryEditorAnchor = libraryEditorAnchorRead();
  libraryLaserClear();
  libraryMagnifierCloneKey = null;
  const ctx = libraryEditorCtx(c);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (libraryEditorStacksKey !== key) libraryEditorLoadHistory(key);
  let saved = null;
  try { saved = libraryEditorOwnerId() ? localStorage.getItem(key) : null; } catch (e) {}
  if (saved) {
    libraryEditorLoadPending = key;
    libraryEditorDecodeStore(saved, gen, key, tiles => {
      libraryEditorTiles = tiles;
      libraryEditorLoadPending = null;
      libraryEditorOffset = libraryEditorOffsetRead();
      libraryEditorRenderVisible();
      if (libraryEditorSaveDeferred) { libraryEditorSaveDeferred = false; libraryEditorSave(); }
      if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh();
    });
  } else {
    libraryEditorLoadPending = null;
  }
  c.style.display = '';
  c.style.pointerEvents = libraryPenOn ? (libraryEditorTool === 'pointer' ? 'none' : '') : 'none';
  libraryEditorApplyCursor(c);
}
function libraryEditorBeforePage() { libraryEmojiCommit(); if (document.getElementById('library-pen-canvas')) libraryEditorSave(); }
function libraryEditorAfterPage() {
  libraryMagnifierCloneKey = null;
  if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh();
  let saved = null;
  try { saved = libraryEditorOwnerId() ? localStorage.getItem(libraryEditorKey()) : null; } catch (e) {}
  if (!document.getElementById('library-pen-canvas') && !libraryEditorCanvasEl) {
    if (!saved && !libraryPenOn) { libraryEditorCurrentKey = libraryEditorKey(); return; }
    libraryTogglePen(); libraryTogglePen();
  }
  if (typeof libraryEditorPlaceCanvas === 'function') libraryEditorPlaceCanvas();
  libraryEditorLoad();
}
function libraryEditorSnapshot() {
  const c = document.getElementById('library-pen-canvas'); if (!c) return;
  if (!libraryEditorStacksKey) libraryEditorStacksKey = libraryEditorCurrentKey || libraryEditorKey();
  let snap;
  if (libraryEditorLoadPending && libraryEditorLoadPending === libraryEditorStoreKey) {
    try { snap = localStorage.getItem(libraryEditorStoreKey) || ''; } catch (e) { snap = ''; }
  } else {
    libraryEditorCommitVisible();
    snap = libraryEditorSerialize();
  }
  libraryUndoStack.push(snap);
  if (libraryUndoStack.length > 30) libraryUndoStack.shift();
  libraryRedoStack = [];
  libraryEditorHistoryDirty = true; libraryEditorSaveHistory();
}
function libraryEditorRestore(raw) {
  const c = document.getElementById('library-pen-canvas'); if (!c) return;
  const key = libraryEditorCurrentKey || libraryEditorKey();
  libraryEditorStoreKey = key;
  const gen = ++libraryEditorGen;
  libraryEditorLoadPending = key;
  libraryEditorDecodeStore(raw || '', gen, key, tiles => {
    libraryEditorTiles = tiles;
    libraryEditorLoadPending = null;
    libraryEditorOffset = libraryEditorOffsetRead();
    libraryEditorRenderVisible();
    libraryEditorSave();
    if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh();
  });
}
function libraryEditorUndo() {
  libraryEmojiCommit();
  const c = document.getElementById('library-pen-canvas'); if (!c || !libraryUndoStack.length) return;
  // Undoing the step a still-loading stamp created cancels that
  // stamp; its late image load must not paint it back.
  libraryEditorCancelPendingStamps(t => t.undoDepth === libraryUndoStack.length);
  libraryEditorCommitVisible();
  libraryRedoStack.push(libraryEditorSerialize());
  if (libraryRedoStack.length > 30) libraryRedoStack.shift();
  libraryEditorRestore(libraryUndoStack.pop());
  libraryEditorHistoryDirty = true; libraryEditorSaveHistory();
}
window.libraryEditorUndo = libraryEditorUndo;
function libraryEditorRedo() {
  libraryEmojiCommit();
  const c = document.getElementById('library-pen-canvas'); if (!c || !libraryRedoStack.length) return;
  libraryEditorCommitVisible();
  libraryUndoStack.push(libraryEditorSerialize());
  if (libraryUndoStack.length > 30) libraryUndoStack.shift();
  libraryEditorRestore(libraryRedoStack.pop());
  libraryEditorHistoryDirty = true; libraryEditorSaveHistory();
}
window.libraryEditorRedo = libraryEditorRedo;
function libraryEditorIcon(path, size) {
  const px = size || 17;
  return '<svg width="' + px + '" height="' + px + '" style="width:calc(' + px + 'px/var(--bz,1));height:calc(' + px + 'px/var(--bz,1))" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" d="' + path + '"/></svg>';
}
function libraryEditorShapeIcon(icon) {
  // Most shapes are a single path; a few (smiley, exclamation,
  // question) need filled dots, so they carry full SVG inner markup.
  if (icon.charAt(0) !== '<') return libraryEditorIcon(icon, 20);
  return '<svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">' + icon + '</svg>';
}
function libraryEditorBarPos() {
  try { const p = JSON.parse(localStorage.getItem('qs-editor-bar-pos') || 'null'); if (p && (p.side === 'left' || p.side === 'right')) return p; } catch (e) {}
  return { side: 'left', top: null };
}
function libraryEditorMovedPos() {
  try { const p = JSON.parse(localStorage.getItem('qs-editor-bar-moved') || 'null'); if (p && typeof p.x === 'number' && typeof p.y === 'number') return p; } catch (e) {}
  return null;
}
let libraryEditorBarEl = null;
let libraryEditorCanvasEl = null, libraryEditorSpotEl = null, libraryEditorLaserEl = null;
function libraryVisualRect() {
  // Mobile pinch zoom does not change devicePixelRatio or the layout
  // viewport; it only scales and pans the visual viewport. Fixed chrome
  // must counter-scale by visualViewport.scale and sit inside the visual
  // rect, or it grows and drifts on the phone (Majid 2026-12-17).
  const vv = window.visualViewport;
  if (!vv) return { x: 0, y: 0, w: innerWidth, h: innerHeight, scale: 1 };
  return { x: vv.offsetLeft || 0, y: vv.offsetTop || 0, w: vv.width || innerWidth, h: vv.height || innerHeight, scale: vv.scale || 1 };
}
function libraryEditorFloatCss(x, y) {
  // x/y are unzoomed screen coordinates; the bar keeps one physical size
  // and place whatever the zoom, like the pen button and side bar.
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  const cx = Math.max(4, Math.min(innerWidth * pz - 44, x));
  const cy = Math.max(4, Math.min(innerHeight * pz - 60, y));
  return 'position:fixed;left:' + (v.x + cx / z) + 'px;top:' + (v.y + cy / z) + 'px;right:auto;transform:none;z-index:203;max-height:' + Math.max(80, v.h - 24 / z) + 'px;overflow-y:auto;background:rgba(255,255,255,.97);border:1px solid #E8E6DF;border-radius:calc(12px/var(--bz,1));box-shadow:0 6px 20px rgba(14,77,69,.14);display:' + (libraryPenOn ? 'flex' : 'none') + ';flex-direction:column;align-items:center;gap:calc(1px/var(--bz,1));padding:calc(4px/var(--bz,1)) calc(3px/var(--bz,1));touch-action:none';
}
function libraryBarsZoomVar(el) { if (el) el.style.setProperty('--bz', libraryPenFabZoom()); }
function libraryEmojiPickerOverlay(f, v, z) {
  // The bulk picker is wider than the space beside the toolbar on a
  // phone, so on narrow screens it overlays from the left edge like a
  // normal popup; the back arrow returns to the small panel.
  if (!f || f.id !== 'library-editor-emoji-flyout' || libraryEditorPanel !== 'emoji' || libraryEmojiView !== 'picker' || innerWidth >= 700) return false;
  f.style.left = (v.x + 8 / z) + 'px'; f.style.right = 'auto'; f.style.bottom = 'auto';
  f.style.top = (v.y + 8 / z) + 'px';
  return true;
}
function libraryEditorPlaceFlyouts() {
  const bar = libraryEditorBarEl || document.getElementById('library-pen-bar');
  if (!bar) return;
  const flyouts = ['library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout', 'library-editor-laser-flyout', 'library-editor-magnifier-flyout'].map(id => document.getElementById(id)).filter(Boolean);
  const v = libraryVisualRect(), z = libraryPenFabZoom(), pz = libraryPageZoom();
  const offR = innerWidth - (v.x + v.w), offB = innerHeight - (v.y + v.h);
  if (bar.dataset.mode === 'slot') {
    flyouts.forEach(f => {
      libraryBarsZoomVar(f);
      if (libraryEmojiPickerOverlay(f, v, z)) return;
      f.style.left = 'auto';
      f.style.right = 'calc(' + offR + 'px + clamp(calc(44px/var(--bz,1)),calc(12vw/var(--bz,1)),calc(60px/var(--bz,1))) + 8px/var(--bz,1))';
      f.style.top = 'auto';
      f.style.bottom = 'calc(' + offB + 'px + 24px/var(--bz,1) + env(safe-area-inset-bottom))';
    });
    return;
  }
  if (bar.dataset.mode === 'float') {
    const r = bar.getBoundingClientRect();
    flyouts.forEach(f => {
      libraryBarsZoomVar(f);
      if (libraryEmojiPickerOverlay(f, v, z)) return;
      f.style.bottom = 'auto';
      f.style.top = (v.y + Math.max(8, Math.min(innerHeight * pz - 380, r.top * z)) / z) + 'px';
      if (r.left * z > innerWidth * pz / 2) { f.style.left = 'auto'; f.style.right = (offR + (innerWidth * pz - r.left * z + 8) / z) + 'px'; }
      else { f.style.right = 'auto'; f.style.left = (v.x + (r.right * z + 8) / z) + 'px'; }
    });
  }
}
function libraryEditorPlaceBar() {
  if (typeof AppState !== 'undefined' && AppState.activeNav !== 'library' && !(typeof LibraryState !== 'undefined' && LibraryState.shareMode)) {
    const bar0 = libraryEditorBarEl || document.getElementById('library-pen-bar');
    if (bar0) bar0.style.display = 'none';
    const c0 = document.getElementById('library-pen-canvas') || libraryEditorCanvasEl;
    if (c0) c0.style.display = 'none';
    const spot0 = document.getElementById('library-editor-spotlight') || libraryEditorSpotEl;
    if (spot0) spot0.style.display = 'none';
    const laser0 = libraryLaserCanvas();
    if (laser0) laser0.style.display = 'none';
    libraryMagnifierHide();
    return;
  }
  // Every navigation/render path that re-homes the bar must also
  // re-home the canvas, or a canvas created in another view stays at
  // body level above the whole Mushaf (Majid 2026-12-17).
  if (typeof libraryEditorPlaceCanvas === 'function') libraryEditorPlaceCanvas();
  const bar = libraryEditorBarEl || document.getElementById('library-pen-bar');
  if (!bar) return;
  libraryEditorBarEl = bar;
  const slot = document.getElementById('mushaf-editor-slot');
  const divider = document.getElementById('mushaf-editor-divider');
  const moved = libraryEditorMovedPos();
  if (slot && !moved) {
    // Default home: inside the Mushaf side bar, in the empty space above
    // the page box and zoom controls (Majid 2026-12-17, preview v4).
    // The drag handle stays visible so the bar can be pulled out and
    // moved anywhere; double-tap on the handle returns it here.
    if (bar.parentNode !== slot) slot.insertBefore(bar, slot.firstChild);
    bar.dataset.mode = 'slot';
    bar.style.cssText = 'position:static;max-height:none;overflow:visible;background:transparent;border:none;box-shadow:none;display:' + (libraryPenOn ? 'flex' : 'none') + ';flex-direction:column;align-items:center;gap:calc(1px/var(--bz,1));padding:0;touch-action:none';
    libraryBarsZoomVar(bar);
    if (divider) divider.style.display = libraryPenOn ? 'block' : 'none';
    libraryEditorPlaceFlyouts();
    return;
  }
  if (bar.parentNode !== document.body) document.body.appendChild(bar);
  if (divider) divider.style.display = 'none';
  if (moved) {
    bar.dataset.mode = 'float';
    bar.style.cssText = libraryEditorFloatCss(moved.x, moved.y);
    libraryBarsZoomVar(bar);
    libraryEditorPlaceFlyouts();
    return;
  }
  if (bar.dataset.mode !== 'default') {
    bar.dataset.mode = 'default';
    bar.style.cssText = 'position:fixed;left:calc(10px/var(--bz,1));top:50%;transform:translateY(-50%);z-index:203;max-height:calc(100dvh - 24px/var(--bz,1));overflow-y:auto;background:rgba(255,255,255,.97);border:1px solid #E8E6DF;border-radius:calc(12px/var(--bz,1));box-shadow:0 6px 20px rgba(14,77,69,.14);display:' + (libraryPenOn ? 'flex' : 'none') + ';flex-direction:column;align-items:center;gap:calc(1px/var(--bz,1));padding:calc(4px/var(--bz,1)) calc(3px/var(--bz,1));touch-action:none';
    ['library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout', 'library-editor-laser-flyout', 'library-editor-magnifier-flyout'].forEach(id => {
      const f = document.getElementById(id); if (!f) return;
      f.style.right = 'auto'; f.style.bottom = 'auto';
    });
    const penFly = document.getElementById('library-editor-pen-flyout');
    if (penFly) penFly.style.top = '12%';
    const shapeFly = document.getElementById('library-editor-shape-flyout');
    if (shapeFly) shapeFly.style.top = '24%';
    const emojiFly = document.getElementById('library-editor-emoji-flyout');
    if (emojiFly) emojiFly.style.top = '10%';
    const laserFly0 = document.getElementById('library-editor-laser-flyout');
    if (laserFly0) laserFly0.style.top = '42%';
    const magFly0 = document.getElementById('library-editor-magnifier-flyout');
    if (magFly0) magFly0.style.top = '52%';
  }
  libraryBarsZoomVar(bar);
  libraryEditorApplyPos();
}
window.libraryEditorPlaceBar = libraryEditorPlaceBar;
function libraryEditorApplyPos() {
  const bar = libraryEditorBarEl || document.getElementById('library-pen-bar'); if (!bar) return;
  if (bar.dataset.mode === 'slot') return;
  const moved = libraryEditorMovedPos();
  if (moved) {
    bar.dataset.mode = 'float';
    bar.style.cssText = libraryEditorFloatCss(moved.x, moved.y);
    libraryBarsZoomVar(bar);
    libraryEditorPlaceFlyouts();
    return;
  }
  libraryBarsZoomVar(bar);
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  const offR = innerWidth - (v.x + v.w);
  const p = libraryEditorBarPos();
  bar.style.left = p.side === 'left' ? (v.x + 10 / z) + 'px' : 'auto';
  bar.style.right = p.side === 'right' ? (offR + 10 / z) + 'px' : 'auto';
  bar.style.maxHeight = Math.max(80, v.h - 24 / z) + 'px';
  if (p.top != null) { bar.style.top = (v.y + Math.max(8, Math.min(innerHeight * pz - 80, p.top)) / z) + 'px'; bar.style.transform = 'none'; }
  else { bar.style.top = (v.y + v.h / 2) + 'px'; bar.style.transform = 'translateY(-50%)'; }
  ['library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout', 'library-editor-laser-flyout', 'library-editor-magnifier-flyout'].forEach((id, i) => {
    const f = document.getElementById(id); if (!f) return;
    libraryBarsZoomVar(f);
    if (libraryEmojiPickerOverlay(f, v, z)) return;
    f.style.left = p.side === 'left' ? (v.x + 54 / z) + 'px' : 'auto';
    f.style.right = p.side === 'right' ? (offR + 54 / z) + 'px' : 'auto';
    f.style.bottom = 'auto';
    f.style.top = (v.y + v.h * [0.12, 0.24, 0.10, 0.42, 0.52][i]) + 'px';
  });
}
function libraryEditorResetBarPos() {
  try { localStorage.removeItem('qs-editor-bar-moved'); localStorage.removeItem('qs-editor-bar-pos'); } catch (e) {}
  libraryEditorPlaceBar();
}
window.libraryEditorResetBarPos = libraryEditorResetBarPos;
let libraryEditorBarDrag = null, libraryEditorHandleTapAt = 0;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('[data-editor-drag]'); if (!h) return;
  const bar = document.getElementById('library-pen-bar'); if (!bar) return;
  const r = bar.getBoundingClientRect();
  const z = libraryPenFabZoom();
  libraryEditorBarDrag = { dx: e.clientX * z - r.left * z, dy: e.clientY * z - r.top * z, sx: e.clientX, sy: e.clientY, left: r.left * z, top: r.top * z, w: r.width * z, moved: false };
  e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!libraryEditorBarDrag) return;
  const bar = document.getElementById('library-pen-bar'); if (!bar) return;
  const d = libraryEditorBarDrag;
  if (!d.moved) {
    if (Math.abs(e.clientX - d.sx) + Math.abs(e.clientY - d.sy) <= 6 / libraryPenFabZoom()) return;
    d.moved = true;
    // Pull the bar out of the side bar slot and float it where it was.
    if (bar.parentNode !== document.body) document.body.appendChild(bar);
    bar.dataset.mode = 'float';
    const divider = document.getElementById('mushaf-editor-divider');
    if (divider) divider.style.display = 'none';
    bar.style.cssText = libraryEditorFloatCss(d.left, d.top);
    libraryBarsZoomVar(bar);
  }
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  bar.style.left = (v.x + Math.max(4, Math.min(innerWidth * pz - d.w - 4, e.clientX * z - d.dx)) / z) + 'px';
  bar.style.top = (v.y + Math.max(4, Math.min(innerHeight * pz - 60, e.clientY * z - d.dy)) / z) + 'px';
  libraryEditorPlaceFlyouts();
});
function libraryEditorBarDragEnd(e, cancelled) {
  if (!libraryEditorBarDrag) return;
  const d = libraryEditorBarDrag;
  libraryEditorBarDrag = null;
  const bar = document.getElementById('library-pen-bar');
  if (d.moved && bar) {
    const r = bar.getBoundingClientRect();
    const z = libraryPenFabZoom();
    try { localStorage.setItem('qs-editor-bar-moved', JSON.stringify({ x: r.left * z, y: r.top * z })); } catch (err) {}
    libraryEditorHandleTapAt = 0;
    libraryEditorPlaceFlyouts();
    return;
  }
  if (cancelled) return;
  const now = Date.now();
  if (now - libraryEditorHandleTapAt < 350) {
    libraryEditorHandleTapAt = 0;
    libraryEditorResetBarPos();
  } else {
    libraryEditorHandleTapAt = now;
  }
}
document.addEventListener('pointerup', e => libraryEditorBarDragEnd(e, false));
document.addEventListener('pointercancel', e => libraryEditorBarDragEnd(e, true));
document.addEventListener('dblclick', e => {
  if (e.target.closest && e.target.closest('[data-editor-drag]')) libraryEditorResetBarPos();
});
let libraryPenFabDrag = null, libraryPenFabSuppressUntil = 0;
// The pen button must keep one size and place whatever the browser zoom
// (Majid 2026-12-17). Page zoom scales every CSS pixel, so the button is
// counter-scaled by the zoom factor and its position is kept in unzoomed
// coordinates. Zoom is measured against the devicePixelRatio first seen
// on this device (stored), so it also holds after a reload while zoomed.
function libraryPageZoom() {
  const dpr = window.devicePixelRatio || 1;
  // outerWidth is the OS window width and does not shrink with page zoom,
  // innerWidth does, so their ratio estimates the zoom level itself. It
  // seeds the baseline correctly even if the first load happens while
  // zoomed, and a ratio near 1 (back at 100%) heals a wrong baseline.
  const ratio = (window.outerWidth && innerWidth) ? window.outerWidth / innerWidth : 1;
  let base = null;
  try {
    base = Number(localStorage.getItem('qs-pen-fab-dpr-base')) || null;
    if (!base) {
      base = dpr / (ratio > 1.08 ? ratio : 1);
      localStorage.setItem('qs-pen-fab-dpr-base', String(base));
    } else if (ratio >= 0.98 && ratio <= 1.03 && Math.abs(dpr / base - 1) > 0.02) {
      base = dpr;
      localStorage.setItem('qs-pen-fab-dpr-base', String(base));
    }
  } catch (e) { base = base || dpr; }
  return Math.max(0.2, Math.min(5, dpr / base));
}
function libraryPenFabZoom() {
  // Total counter-scale: PC page zoom (devicePixelRatio) times mobile
  // pinch zoom (visualViewport.scale). Either alone left the other
  // device growing.
  return Math.max(0.2, Math.min(8, libraryPageZoom() * libraryVisualRect().scale));
}
function libraryPenFabPos() {
  try {
    const p = JSON.parse(localStorage.getItem('qs-editor-fab-pos-v2') || 'null');
    if (p && typeof p.x === 'number' && typeof p.y === 'number') return p;
  } catch (e) {}
  return null;
}
function libraryPenFabQuranBar() { return !!document.querySelector('.qs-player-bar'); }
function libraryPenFabStyle() {
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  const scale = 'transform:scale(' + (1 / z) + ')';
  const p = libraryPenFabPos();
  // Quran reader (Majid 2026-12-26): pen sits clear above the player
  // bar and Lesson button, never tucked under the pill.
  const quran = libraryPenFabQuranBar();
  if (p) {
    const x = Math.max(4, Math.min(innerWidth * pz - 52, p.x));
    const maxY = quran ? innerHeight * pz - 250 : innerHeight * pz - 52;
    const y = Math.max(4, Math.min(maxY, p.y));
    return 'left:' + (v.x + x / z) + 'px;top:' + (v.y + y / z) + 'px;bottom:auto;transform-origin:top left;' + scale;
  }
  return 'left:' + (v.x + 16 / z) + 'px;bottom:' + (innerHeight - (v.y + v.h) + (quran ? 202 : 104) / z) + 'px;transform-origin:bottom left;' + scale;
}
function libraryPenFabSync() {
  const b = document.getElementById('library-pen-fab');
  if (!b || libraryPenFabDrag) return;
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  const p = libraryPenFabPos();
  b.style.transform = 'scale(' + (1 / z) + ')';
  const quran = libraryPenFabQuranBar();
  if (p) {
    b.style.left = (v.x + Math.max(4, Math.min(innerWidth * pz - 52, p.x)) / z) + 'px';
    b.style.top = (v.y + Math.max(4, Math.min(quran ? innerHeight * pz - 250 : innerHeight * pz - 52, p.y)) / z) + 'px';
    b.style.bottom = 'auto';
    b.style.transformOrigin = 'top left';
  } else {
    b.style.left = (v.x + 16 / z) + 'px';
    b.style.top = 'auto';
    b.style.bottom = (innerHeight - (v.y + v.h) + (quran ? 202 : 104) / z) + 'px';
    b.style.transformOrigin = 'bottom left';
  }
}
window.addEventListener('resize', libraryPenFabSync);
if (window.visualViewport) { window.visualViewport.addEventListener('resize', libraryPenFabSync); window.visualViewport.addEventListener('scroll', libraryPenFabSync); }
// Side bar and editor toolbar keep one physical size under browser zoom
// too (Majid 2026-12-17): every size in them is divided by --bz, and this
// sync refreshes --bz and re-places the floating editor bar on zoom.
function librarySideBarTransform() {
  // Pinch zoom pans the visual viewport inside the layout viewport, so
  // the in-flow side bar would sit off-screen at the layout right edge.
  // Shift it to the visual right/bottom edge; its sizes are already
  // counter-scaled by --bz, so it stays one physical size and place.
  const v = libraryVisualRect();
  const dx = (v.x + v.w) - innerWidth, dy = (v.y + v.h) - innerHeight;
  return (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) ? 'translate(' + dx + 'px,' + dy + 'px)' : '';
}
function libraryBarsZoomSync() {
  const side = document.getElementById('mushaf-side-bar');
  libraryBarsZoomVar(side);
  if (side) side.style.transform = librarySideBarTransform();
  // Zoom/resize changes the side bar's layout width and place; the
  // canvas clip and bitmap must follow at once, or the right side
  // of the page stays clipped by the old measurements and pen /
  // highlighter strokes there do nothing (Majid 2026-12-18). In
  // slot mode placeBar is not called below, so this cannot rely on
  // it re-homing the canvas.
  if (typeof libraryEditorPlaceCanvas === 'function') libraryEditorPlaceCanvas();
  libraryPenFabSync();
  const bar = libraryEditorBarEl || document.getElementById('library-pen-bar');
  if (!bar) return;
  libraryBarsZoomVar(bar);
  if (libraryEditorBarDrag) return;
  if (bar.dataset.mode && bar.dataset.mode !== 'slot') libraryEditorPlaceBar();
  else libraryEditorPlaceFlyouts();
}
window.addEventListener('resize', libraryBarsZoomSync);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', libraryBarsZoomSync);
  window.visualViewport.addEventListener('scroll', libraryBarsZoomSync);
}
function libraryPenFabDown(e) {
  const b = e.currentTarget, r = b.getBoundingClientRect();
  const z = libraryPenFabZoom();
  libraryPenFabDrag = { dx: e.clientX * z - r.left * z, dy: e.clientY * z - r.top * z, sx: e.clientX, sy: e.clientY, x: r.left * z, y: r.top * z, moved: false, el: b };
}
window.libraryPenFabDown = libraryPenFabDown;
document.addEventListener('pointermove', e => {
  if (!libraryPenFabDrag) return;
  if (Math.abs(e.clientX - libraryPenFabDrag.sx) + Math.abs(e.clientY - libraryPenFabDrag.sy) > 6) libraryPenFabDrag.moved = true;
  if (!libraryPenFabDrag.moved) return;
  const b = libraryPenFabDrag.el;
  const z = libraryPenFabZoom(), pz = libraryPageZoom(), v = libraryVisualRect();
  libraryPenFabDrag.x = Math.max(4, Math.min(innerWidth * pz - 52, e.clientX * z - libraryPenFabDrag.dx));
  libraryPenFabDrag.y = Math.max(4, Math.min(innerHeight * pz - 52, e.clientY * z - libraryPenFabDrag.dy));
  b.style.left = (v.x + libraryPenFabDrag.x / z) + 'px';
  b.style.top = (v.y + libraryPenFabDrag.y / z) + 'px';
  b.style.bottom = 'auto';
  b.style.transformOrigin = 'top left';
  b.style.transform = 'scale(' + (1 / z) + ')';
});
document.addEventListener('pointerup', () => {
  if (!libraryPenFabDrag) return;
  if (libraryPenFabDrag.moved) {
    try { localStorage.setItem('qs-editor-fab-pos-v2', JSON.stringify({ x: libraryPenFabDrag.x, y: libraryPenFabDrag.y })); } catch (e) {}
    libraryPenFabSuppressUntil = Date.now() + 350;
  }
  libraryPenFabDrag = null;
});
function libraryPenFabClick() {
  if (Date.now() < libraryPenFabSuppressUntil) return;
  libraryTogglePen();
}
window.libraryPenFabClick = libraryPenFabClick;
function libraryEditorOverChrome(x, y) {
  // True when the point is over editor chrome (side bar, header, pen
  // button, floating toolbar or flyouts). Touch pointers are captured
  // by the canvas, so move events keep targeting the canvas even over
  // the toolbar; the stroke must break there by coordinates, not by
  // event target (Majid 2026-12-17).
  const ids = ['mushaf-side-bar', 'library-side-panel', 'library-pen-fab', 'library-lesson-btn', 'library-pen-bar', 'library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout', 'library-editor-laser-flyout', 'library-editor-magnifier-flyout', 'library-editor-textbox'];
  const pill = document.querySelector('.library-player');
  if (pill) { const r = pill.getBoundingClientRect(); if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true; }
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el || el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
  }
  const side = document.getElementById('mushaf-side-bar');
  if (side && typeof LibraryState !== 'undefined' && (LibraryState.view === 'mushaf' || LibraryState.view === 'qaida' || LibraryState.view === 'qaida2' || LibraryState.view === 'ahsanul')) {
    const head = side.parentElement && side.parentElement.parentElement && side.parentElement.parentElement.firstElementChild;
    if (head) { const r = head.getBoundingClientRect(); if (y >= r.top && y <= r.bottom) return true; }
  }
  return false;
}
function libraryEditorPlaceCanvas() {
  const c = document.getElementById('library-pen-canvas') || libraryEditorCanvasEl; if (!c) return;
  libraryEditorCanvasEl = c;
  // Keep the bitmap matched to the current viewport. The canvas is
  // created once at the size the window had then; after a browser
  // zoom or window resize the old bitmap/clip left a dead strip on
  // the right side of the Mushaf where pen and highlighter strokes
  // never landed (Majid 2026-12-18). Marks are preserved across the
  // resize, drawn back at the same coordinates.
  const wantScale = libraryEditorCanvasScale();
  if (c.width !== Math.round(innerWidth * wantScale) || c.height !== Math.round(innerHeight * wantScale)) {
    const keep = document.createElement('canvas');
    keep.width = c.width; keep.height = c.height;
    keep.getContext('2d').drawImage(c, 0, 0);
    const oldCssW = c.width / (libraryEditorScale || 1), oldCssH = c.height / (libraryEditorScale || 1);
    // Commit at the old size into the tiles before the bitmap is
    // replaced, then re-render from tiles: marks in the newly
    // exposed strip come back, and nothing is cleared by a commit
    // against a bitmap that no longer holds it.
    if (libraryEditorStoreKey) {
      libraryEditorCommitVisible(oldCssW, oldCssH);
      if (libraryEditorKey() !== libraryEditorStoreKey) __libraryEditorOldCommitted = libraryEditorStoreKey;
    }
    const ctx = libraryEditorSizeCanvas(c);
    if (libraryEditorStoreKey && libraryEditorKey() === libraryEditorStoreKey
        && libraryEditorLoadPending !== libraryEditorStoreKey) {
      libraryEditorRenderVisible();
    } else if (keep.width && keep.height) ctx.drawImage(keep, 0, 0, oldCssW, oldCssH);
  } else {
    libraryEditorScale = wantScale;
    c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    libraryEditorCtx(c);
  }
  const spot = document.getElementById('library-editor-spotlight') || libraryEditorSpotEl;
  if (spot) libraryEditorSpotEl = spot;
  const laserC = libraryLaserCanvas();
  if (laserC) {
    libraryEditorLaserEl = laserC;
    if (laserC.width !== Math.round(innerWidth * libraryEditorScale) || laserC.height !== Math.round(innerHeight * libraryEditorScale)) { laserC.width = Math.round(innerWidth * libraryEditorScale); laserC.height = Math.round(innerHeight * libraryEditorScale); laserC.style.width = innerWidth + 'px'; laserC.style.height = innerHeight + 'px'; libraryLaserKick(); }
    laserC.style.display = '';
  }
  const side = document.getElementById('mushaf-side-bar');
  const root = (side && typeof LibraryState !== 'undefined' && (LibraryState.view === 'mushaf' || LibraryState.view === 'qaida' || LibraryState.view === 'qaida2' || LibraryState.view === 'ahsanul') && side.parentElement) ? side.parentElement.parentElement : null;
  if (root) {
    // Canvas lives inside the Mushaf stacking context, below the side bar:
    // marks show on the page, but the toolbar/side bar stay on top, receive
    // every click, and can never be drawn over. It is also clipped off
    // the header and side bar, so it cannot paint or take touches there
    // even while a stroke is captured by the canvas.
    if (c.parentNode !== root) root.appendChild(c);
    c.style.position = 'absolute'; c.style.inset = '0'; c.style.zIndex = '40';
    const head = root.firstElementChild;
    // Clip from the actual rectangles, not assumed widths: the side
    // bar counter-scales with zoom and shifts with pinch pan, so a
    // width measured earlier clips a strip of page on the right.
    const rootR = root.getBoundingClientRect();
    const headH = head ? Math.max(0, head.getBoundingClientRect().bottom - rootR.top) : 0;
    const sideInset = Math.max(0, rootR.right - side.getBoundingClientRect().left);
    c.style.clipPath = 'inset(' + headH + 'px ' + sideInset + 'px 0 0)';
    if (spot) { if (spot.parentNode !== root) root.appendChild(spot); spot.style.position = 'absolute'; spot.style.inset = '0'; spot.style.zIndex = '39'; spot.style.clipPath = c.style.clipPath; }
    if (laserC) { if (laserC.parentNode !== root) root.appendChild(laserC); laserC.style.position = 'absolute'; laserC.style.inset = '0'; laserC.style.zIndex = '41'; laserC.style.clipPath = c.style.clipPath; }
    side.style.position = 'relative'; side.style.zIndex = '60'; side.style.pointerEvents = 'auto';
    if (head) { head.style.position = 'relative'; head.style.zIndex = '60'; head.style.background = '#fff'; head.style.pointerEvents = 'auto'; }
    const fab = document.getElementById('library-pen-fab');
    if (fab) { fab.style.zIndex = '70'; fab.style.pointerEvents = 'auto'; }
  } else {
    if (c.parentNode !== document.body) document.body.appendChild(c);
    c.style.position = 'fixed'; c.style.inset = '0'; c.style.zIndex = '200';
    const panel = document.getElementById('library-side-panel');
    const panelInset = panel ? Math.max(0, innerWidth - panel.getBoundingClientRect().left) : 0;
    c.style.clipPath = panelInset ? 'inset(0 ' + panelInset + 'px 0 0)' : '';
    if (spot) { if (spot.parentNode !== document.body) document.body.appendChild(spot); spot.style.position = 'fixed'; spot.style.inset = '0'; spot.style.zIndex = '199'; spot.style.clipPath = c.style.clipPath; }
    if (laserC) { if (laserC.parentNode !== document.body) document.body.appendChild(laserC); laserC.style.position = 'fixed'; laserC.style.inset = '0'; laserC.style.zIndex = '201'; laserC.style.clipPath = c.style.clipPath; }
  }
}
function libraryEditorCursorCss() {
  // Small pen cursor for pen, highlighter and laser (Majid
  // 2026-12-20, laser added 2026-12-24): Signature-based, tip at
  // the hotspot with the selected colour on the tip. Shapes get
  // the plus (crosshair) cursor so the shape corner is exact
  // (Majid 2026-12-24). Pointer keeps the normal cursor (canvas
  // pointer-events are off) and text keeps the I-beam.
  const svgCursor = (svg, x, y) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + x + ' ' + y + ', crosshair';
  if (libraryEditorTool === 'shape') return 'crosshair';
  if (libraryEditorTool === 'pen' || libraryEditorTool === 'highlighter' || libraryEditorTool === 'laser') {
    const raw = libraryEditorTool === 'highlighter' ? libraryHighlightColor : libraryEditorTool === 'laser' ? libraryLaserColor : libraryPenColor;
    const col = /^#[0-9a-fA-F]{3,8}$/.test(raw || '') ? raw : '#E11D48';
    return svgCursor('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="#222">' + LIBRARY_FLUENT_ICONS.pen + '</g><circle cx="3.4" cy="17.6" r="2.1" fill="' + col + '" stroke="#fff" stroke-width="1"/></svg>', 3, 18);
  }
  if (libraryEditorTool === 'eraser') {
    return svgCursor('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="#222">' + LIBRARY_FLUENT_ICONS.eraser + '</g></svg>', 4, 20);
  }
  if (libraryEditorTool === 'text') return 'text';
  if (libraryEditorTool === 'emoji') return 'pointer';
  if (libraryEditorTool === 'spotlight' || libraryEditorTool === 'magnifier') return 'none';
  return 'crosshair';
}
function libraryEditorApplyCursor(c) { if (c) c.style.cursor = libraryEditorCursorCss(); }
function libraryEditorRender() {
  const bar = libraryEditorBarEl || document.getElementById('library-pen-bar'); if (!bar) return;
  libraryEditorBarEl = bar;
  libraryMagnifierEnsure();
  const toolBtn = (tool, label, inner) => '<button type="button" onclick="libraryEditorSetTool(\'' + tool + '\')" title="' + label + '" aria-label="' + label + '" aria-pressed="' + (libraryEditorTool === tool ? 'true' : 'false') + '" style="width:calc(32px/var(--bz,1));height:calc(32px/var(--bz,1));border:none;border-radius:calc(8px/var(--bz,1));display:flex;align-items:center;justify-content:center;cursor:pointer;background:' + (libraryEditorTool === tool ? '#0E4D45' : 'transparent') + ';color:' + (libraryEditorTool === tool ? '#fff' : '#55625C') + '">' + inner + '</button>';
  bar.innerHTML = '<div data-editor-drag="1" title="Drag to move. Double-tap to reset" style="width:calc(32px/var(--bz,1));height:calc(26px/var(--bz,1));margin-bottom:calc(3px/var(--bz,1));display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;color:#9AA5A0"><svg width="18" height="12" style="width:calc(18px/var(--bz,1));height:calc(12px/var(--bz,1))" viewBox="0 0 16 10" fill="currentColor"><circle cx="4" cy="2.5" r="1.4"/><circle cx="8" cy="2.5" r="1.4"/><circle cx="12" cy="2.5" r="1.4"/><circle cx="4" cy="7.5" r="1.4"/><circle cx="8" cy="7.5" r="1.4"/><circle cx="12" cy="7.5" r="1.4"/></svg></div>'
    + toolBtn('pen', 'Pen', libraryFluentIcon('pen'))
    + toolBtn('highlighter', 'Highlighter', libraryFluentIcon('highlighter'))
    + toolBtn('eraser', 'Eraser', libraryFluentIcon('eraser'))
    + toolBtn('pointer', 'Pointer', libraryFluentIcon('pointer'))
    + toolBtn('text', 'Text', libraryFluentIcon('text'))
    + toolBtn('shape', 'Shapes', libraryFluentIcon('shapes'))
    + toolBtn('emoji', 'Emojis', libraryFluentIcon('emoji'))
    + toolBtn('spotlight', 'Spotlight', libraryFluentIcon('spotlight'))
    + toolBtn('laser', 'Laser', '<svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c3.5-6 6-6 8.5-1.5C13.5 20 16 20 18 16"/><circle cx="20.6" cy="13.4" r="1.5" fill="currentColor" stroke="none"/><path d="M20.6 8.6v1.6M17.2 10.2l1.1 1.1M23.2 10.2l-1.1 1.1" stroke-width="1.5"/></svg>')
    + toolBtn('magnifier', 'Magnifier', '<svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21"/><path d="M10.5 7.8v5.4M7.8 10.5h5.4" stroke-width="1.6"/></svg>')
    + '<div style="width:calc(22px/var(--bz,1));border-top:1px solid #ECE9E2;margin:calc(4px/var(--bz,1)) 0"></div>'
    + '<button type="button" onclick="libraryEditorUndo()" title="Undo" style="width:calc(32px/var(--bz,1));height:calc(32px/var(--bz,1));border:none;border-radius:calc(8px/var(--bz,1));background:transparent;color:#55625C;cursor:pointer;display:flex;align-items:center;justify-content:center">' + libraryEditorIcon('M9 7L5 11l4 4M5 11h9a5 5 0 015 5v1', 20) + '</button>'
    + '<button type="button" onclick="libraryEditorRedo()" title="Redo" style="width:calc(32px/var(--bz,1));height:calc(32px/var(--bz,1));border:none;border-radius:calc(8px/var(--bz,1));background:transparent;color:#55625C;cursor:pointer;display:flex;align-items:center;justify-content:center">' + libraryEditorIcon('M15 7l4 4-4 4M19 11h-9a5 5 0 00-5 5v1', 20) + '</button>'
    + '<button type="button" onclick="libraryPenClear()" title="Clear all" style="width:calc(32px/var(--bz,1));height:calc(32px/var(--bz,1));border:none;border-radius:calc(8px/var(--bz,1));background:transparent;color:#55625C;cursor:pointer;display:flex;align-items:center;justify-content:center">' + libraryFluentIcon('clear') + '</button>'
    + '<button type="button" onclick="libraryTogglePen()" title="Close" style="width:calc(32px/var(--bz,1));height:calc(32px/var(--bz,1));border:none;border-radius:calc(8px/var(--bz,1));background:transparent;color:#55625C;cursor:pointer;display:flex;align-items:center;justify-content:center">' + libraryFluentIcon('close') + '</button>';
  const penFly = document.getElementById('library-editor-pen-flyout');
  if (penFly) {
    penFly.style.display = (libraryPenOn && (libraryEditorPanel === 'pen' || libraryEditorPanel === 'highlighter')) ? 'block' : 'none';
    const lightCols = ['#FFFFFF', '#F1C40F', '#FFC107', '#8BC34A', '#00BCD4'];
    if (libraryEditorPanel === 'highlighter') {
      // Special highlight colours in front, then every pen colour and
      // the colour wheel, with opacity and weight below (Majid
      // 2026-12-18, preview v2). No heading or instruction text.
      const hlSwatch = c => '<button type="button" onclick="libraryHighlightSet(\'' + c + '\')" title="' + c + '" style="width:calc(30px/var(--bz,1));height:calc(30px/var(--bz,1));border:1px solid rgba(0,0,0,.12);border-radius:calc(3px/var(--bz,1));background:' + c + ';cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;color:' + (lightCols.includes(c) || LIBRARY_HIGHLIGHT_COLORS.includes(c) ? '#222' : '#fff') + '">' + (libraryHighlightColor === c ? '<svg width="16" height="16" style="width:calc(16px/var(--bz,1));height:calc(16px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>' : '') + '</button>';
      penFly.innerHTML = '<div style="display:grid;grid-template-columns:repeat(6,calc(30px/var(--bz,1)));gap:calc(6px/var(--bz,1))">'
        + LIBRARY_HIGHLIGHT_COLORS.map(hlSwatch).join('')
        + '</div><div style="height:1px;background:#E5E5E5;margin:calc(10px/var(--bz,1)) 0"></div>'
        + '<div style="display:grid;grid-template-columns:repeat(6,calc(30px/var(--bz,1)));gap:calc(6px/var(--bz,1))">'
        + LIBRARY_EDITOR_COLORS.map(hlSwatch).join('')
        + '<label title="Any colour" style="width:calc(30px/var(--bz,1));height:calc(30px/var(--bz,1));border-radius:calc(3px/var(--bz,1));background:conic-gradient(red,orange,yellow,green,blue,purple,red);border:1px solid rgba(0,0,0,.12);cursor:pointer;display:block;overflow:hidden"><input type="color" value="' + (/^#[0-9a-fA-F]{6}$/.test(libraryHighlightColor) ? libraryHighlightColor : '#FFE000') + '" oninput="libraryHighlightSet(this.value, true)" onchange="libraryHighlightSet(this.value, true)" style="opacity:0;width:100%;height:100%;cursor:pointer;padding:0;border:none"></label>'
        + '</div><div style="font-size:calc(14px/var(--bz,1));color:#222;margin:calc(14px/var(--bz,1)) 0 calc(6px/var(--bz,1))">Opacity</div><div style="display:flex;align-items:center;gap:calc(10px/var(--bz,1))"><input type="range" min="10" max="100" value="' + Math.round(libraryHighlightOpacity * 100) + '" oninput="libraryHighlightSetOpacity(this.value)" title="Opacity" style="flex:1;accent-color:#555;height:calc(4px/var(--bz,1));cursor:pointer;min-width:0"><span id="library-highlight-opacity-val" style="font-size:calc(13px/var(--bz,1));color:#222;min-width:calc(38px/var(--bz,1));text-align:right">' + Math.round(libraryHighlightOpacity * 100) + '%</span></div>'
        + '<div style="font-size:calc(14px/var(--bz,1));color:#222;margin:calc(14px/var(--bz,1)) 0 calc(6px/var(--bz,1))">Line thickness</div><div style="display:flex;align-items:center;gap:calc(10px/var(--bz,1))"><input type="range" min="8" max="48" step="1" value="' + libraryHighlightWeight + '" oninput="libraryHighlightSetWeight(this.value)" title="Line thickness" style="flex:1;accent-color:#555;height:calc(4px/var(--bz,1));cursor:pointer;min-width:0"><span id="library-highlight-weight-val" style="font-size:calc(13px/var(--bz,1));color:#222;min-width:calc(38px/var(--bz,1));text-align:right">' + libraryHighlightWeight + ' pt</span></div>'
        + '<div style="min-height:calc(34px/var(--bz,1));display:flex;align-items:center;justify-content:center;margin-top:calc(8px/var(--bz,1))"><div id="library-highlight-band" style="width:100%;height:calc(' + libraryHighlightWeight + 'px/var(--bz,1));background:' + libraryHighlightColor + ';opacity:' + libraryHighlightOpacity + ';border-radius:calc(4px/var(--bz,1))"></div></div>';
    } else penFly.innerHTML = '<div style="font-size:calc(14px/var(--bz,1));color:#222;margin-bottom:calc(10px/var(--bz,1))">Pen colour</div><div style="display:grid;grid-template-columns:repeat(6,calc(30px/var(--bz,1)));gap:calc(6px/var(--bz,1))">'
      + LIBRARY_EDITOR_COLORS.map(c => '<button type="button" onclick="libraryPenSet(\'' + c + '\')" title="' + c + '" style="width:calc(30px/var(--bz,1));height:calc(30px/var(--bz,1));border:1px solid rgba(0,0,0,.12);border-radius:calc(3px/var(--bz,1));background:' + c + ';cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;color:' + (lightCols.includes(c) ? '#222' : '#fff') + '">' + (libraryPenColor === c ? '<svg width="16" height="16" style="width:calc(16px/var(--bz,1));height:calc(16px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>' : '') + '</button>').join('')
      + '<label title="Any colour" style="width:calc(30px/var(--bz,1));height:calc(30px/var(--bz,1));border-radius:calc(3px/var(--bz,1));background:conic-gradient(red,orange,yellow,green,blue,purple,red);border:1px solid rgba(0,0,0,.12);cursor:pointer;display:block;overflow:hidden"><input type="color" value="' + libraryPenColor + '" oninput="libraryPenSet(this.value, true)" onchange="libraryPenSet(this.value, true)" style="opacity:0;width:100%;height:100%;cursor:pointer;padding:0;border:none"></label>'
      + '</div><div style="font-size:calc(14px/var(--bz,1));color:#222;margin:calc(14px/var(--bz,1)) 0 calc(6px/var(--bz,1))">Opacity</div><div style="display:flex;align-items:center;gap:calc(10px/var(--bz,1))"><input type="range" min="10" max="100" value="' + Math.round(libraryEditorOpacity * 100) + '" oninput="libraryEditorSetOpacity(this.value)" title="Opacity" style="flex:1;accent-color:#555;height:calc(4px/var(--bz,1));cursor:pointer"><span id="library-editor-opacity-val" style="font-size:calc(13px/var(--bz,1));color:#222;min-width:calc(38px/var(--bz,1));text-align:right">' + Math.round(libraryEditorOpacity * 100) + '%</span></div>'
      + '<div style="font-size:calc(14px/var(--bz,1));color:#222;margin:calc(16px/var(--bz,1)) 0 calc(6px/var(--bz,1))">Line thickness</div><div style="display:flex;align-items:center;gap:calc(10px/var(--bz,1))"><span style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1));display:flex;align-items:center;justify-content:center;flex:none"><span id="library-editor-weight-dot" style="display:block;width:calc(' + Math.min(20, libraryPenWidth) + 'px/var(--bz,1));height:calc(' + Math.min(20, libraryPenWidth) + 'px/var(--bz,1));border-radius:50%;background:' + libraryPenColor + '"></span></span><input type="range" min="1" max="16" step="0.5" value="' + libraryPenWidth + '" oninput="libraryEditorSetWeight(this.value)" title="Line thickness" style="flex:1;accent-color:#555;height:calc(4px/var(--bz,1));cursor:pointer"><span id="library-editor-weight-val" style="font-size:calc(13px/var(--bz,1));color:#222;min-width:calc(38px/var(--bz,1));text-align:right">' + libraryPenWidth + ' pt</span></div>';
  }
  const shapeFly = document.getElementById('library-editor-shape-flyout');
  if (shapeFly) {
    shapeFly.style.display = (libraryPenOn && libraryEditorPanel === 'shape') ? 'block' : 'none';
    // All nine arrow shapes together first, then the remaining
    // shapes (Majid 2026-12-20, arrow preview v3 approved).
    const shapes = [['arrow', 'Arrow', 'M5 19L19 5M10 5h9v9'],
      ['arrow-right', 'Arrow \u2192', 'M4 12h15M14 6l6 6-6 6'],
      ['block', 'Block arrow', 'M4 9h11V5l6 7-6 7v-4H4z'],
      ['double-arrow', 'Double arrow', 'M3 12h18M7 6l-4 6 4 6M17 6l4 6-4 6'],
      ['curved-arrow', 'Curved arrow', 'M4 20a9 9 0 0113-11M13 4l5 5-7 1'],
      ['curved-left', 'Curved left', 'M20 20a9 9 0 00-13-11M11 4l-5 5 7 1'],
      ['top-left', 'Top to left', 'M16.5 3.5C10 3.5 6 7.5 6 14.5M2.8 11L6 16.2 9.2 11'],
      ['top-right', 'Top to right', 'M7.5 3.5C14 3.5 18 7.5 18 14.5M14.8 11L18 16.2 21.2 11'],
      ['double-curved', 'Double curved', 'M4.5 18C7 7.5 17 7.5 19.5 18M1.8 12.6L4.5 19 9.2 15.2M22.2 12.6L19.5 19 14.8 15.2'],
      ['circle', 'Circle', 'M12 4a8 8 0 108 8 8 8 0 00-8-8z'], ['square', 'Square', 'M5 5h14v14H5z'], ['triangle', 'Triangle', 'M12 5l8 14H4z'], ['diamond', 'Diamond', 'M12 4l8 8-8 8-8-8z'], ['rounded', 'Rounded', 'M5 6h14a0 0 0 010 0v12H5zM5 6a3 3 0 013-3h8a3 3 0 013 3v12a3 3 0 01-3 3H8a3 3 0 01-3-3z'], ['rect', 'Rectangle', 'M4 8h16v8H4z'],
      ['star', 'Star', 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z'],
      ['tick', 'Tick', 'M4 12.5l5 5L20 6.5'],
      ['cross', 'Cross', 'M6 6l12 12M18 6L6 18'],
      ['line', 'Line', 'M4 18L20 6'],
      ['bracket', 'Bracket {', 'M15 4h-3a3 3 0 00-3 3v2a3 3 0 01-3 3 3 3 0 013 3v2a3 3 0 003 3h3'],
      ['bracket-right', 'Bracket }', 'M9 4h3a3 3 0 013 3v2a3 3 0 003 3 3 3 0 00-3 3v2a3 3 0 01-3 3H9'],
      ['smiley', 'Smiley', '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/><path d="M8 14a5 5 0 008 0"/>'],
      ['thumbs', 'Thumbs up', 'M7 21V10M7 10l4-7c1.6 0 2.5 1.2 2.3 2.8L12.7 9H19a2 2 0 012 2.4l-1.2 7A2 2 0 0117.8 20H7M4 10h3v11H4z'],
      ['exclaim', 'Exclaim', '<path d="M12 4v11"/><circle cx="12" cy="19" r=".8" fill="currentColor"/>'],
      ['question', 'Question', '<path d="M9 9a3 3 0 116 0c0 2-3 2.5-3 5"/><circle cx="12" cy="19" r=".8" fill="currentColor"/>'],
      ['cloud', 'Cloud', 'M7 18a4 4 0 01-.6-7.95A5.5 5.5 0 0117 8.6 4.2 4.2 0 0117.5 18z'],
      ['oval', 'Oval', '<ellipse cx="12" cy="12" rx="9" ry="6"/>'],
      ['heart', 'Heart', 'M12 20s-7-4.6-9.3-9A5.2 5.2 0 0112 6.4 5.2 5.2 0 0121.3 11C19 15.4 12 20 12 20z'],
      ['underline', 'Underline', 'M5 5v7a7 7 0 0014 0V5M4 21h16'],
      ['crescent', 'Crescent', 'M20 14.5A8.5 8.5 0 1110.5 4a7 7 0 009.5 10.5z'],
      ['pentagon', 'Pentagon', 'M12 3l9 6.5-3.4 10.5H6.4L3 9.5z'],
      ['hexagon', 'Hexagon', 'M8 3h8l5 9-5 9H8l-5-9z'],
      ['speech', 'Speech', 'M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1h-8l-5 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z'],
      ['circle-tick', 'Circle tick', '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9"/>'],
      ['circle-cross', 'Circle cross', '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'],
      ['flag', 'Flag', 'M5 21V4M5 5h12l-2.5 3.5L17 12H5'],
      ['book', 'Book', 'M12 6c-2-1.6-4.5-2-8-2v14c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V4c-3.5 0-6 .4-8 2zM12 6v14'],
      ['sun', 'Sun', '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/>'],
      ['wave', 'Wave', 'M2 12c3-6 6-6 10 0s7 6 10 0'],
      ['dashed-circle', 'Dashed circle', '<circle cx="12" cy="12" r="9" stroke-dasharray="3.5 3"/>']];
    shapeFly.style.width = 'calc(232px/var(--bz,1))';
    shapeFly.style.maxWidth = 'calc(100vw - 60px/var(--bz,1))';
    shapeFly.style.background = '#fff';
    shapeFly.style.border = '1px solid #DDD';
    shapeFly.style.borderRadius = 'calc(12px/var(--bz,1))';
    shapeFly.style.padding = 'calc(10px/var(--bz,1))';
    shapeFly.style.boxShadow = '0 6px 24px rgba(0,0,0,.18)';
    shapeFly.style.boxSizing = 'border-box';
    const shapeCell = sh => {
      const on = libraryEditorShape === sh[0];
      return '<button type="button" onclick="libraryEditorSetShape(\'' + sh[0] + '\')" title="' + sh[1] + '" aria-label="' + sh[1] + '" style="border:none;border-radius:calc(8px/var(--bz,1));background:' + (on ? '#0E4D45' : 'transparent') + ';color:' + (on ? '#fff' : '#33524C') + ';cursor:pointer;display:flex;align-items:center;justify-content:center;height:calc(32px/var(--bz,1));padding:0;font-family:inherit">'
        + libraryEditorShapeIcon(sh[2]) + '</button>';
    };
    const shapeGrid = list => '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:calc(4px/var(--bz,1))">'
      + list.map(shapeCell).join('') + '</div>';
    shapeFly.innerHTML = '<div style="max-height:calc(320px/var(--bz,1));overflow-y:auto">'
      + shapeGrid(shapes.slice(0, 9))
      + '<div style="height:1px;background:#E8E6DF;margin:calc(7px/var(--bz,1)) calc(2px/var(--bz,1))"></div>'
      + shapeGrid(shapes.slice(9))
      + '</div>';
  }
  const laserFly = document.getElementById('library-editor-laser-flyout');
  if (laserFly) {
    laserFly.style.display = (libraryPenOn && libraryEditorPanel === 'laser') ? 'block' : 'none';
    // Zoom whiteboard colour panel, preview v1 exact: white rounded
    // card, 3 x 2 swatches, selected colour carries a white tick and
    // blue ring. No heading or extra text.
    const small = innerWidth <= 480;
    const sw = small ? 40 : 44, gap = small ? 10 : 12;
    laserFly.style.background = '#fff';
    laserFly.style.border = '1px solid #E3E1DA';
    laserFly.style.borderRadius = 'calc(' + (small ? 18 : 20) + 'px/var(--bz,1))';
    laserFly.style.padding = 'calc(' + (small ? 13 : 16) + 'px/var(--bz,1))';
    laserFly.style.boxShadow = '0 8px 28px rgba(0,0,0,.16)';
    laserFly.style.boxSizing = 'border-box';
    laserFly.innerHTML = '<div style="display:grid;grid-template-columns:repeat(3,calc(' + sw + 'px/var(--bz,1)));gap:calc(' + gap + 'px/var(--bz,1))">'
      + LIBRARY_LASER_COLORS.map(cc => {
          const on = libraryLaserColor === cc[1];
          return '<button type="button" onclick="libraryLaserSet(\'' + cc[1] + '\')" title="' + cc[0] + '" aria-label="' + cc[0] + '" style="width:calc(' + sw + 'px/var(--bz,1));height:calc(' + sw + 'px/var(--bz,1));border:none;border-radius:calc(9px/var(--bz,1));background:' + cc[1] + ';cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;color:#fff;'
            + (on ? 'box-shadow:0 0 0 calc(3px/var(--bz,1)) #fff,0 0 0 calc(5.5px/var(--bz,1)) #4B96F1' : '') + '">'
            + (on ? '<svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>' : '')
            + '</button>';
        }).join('')
      + '</div>';
  }
  const magFly = document.getElementById('library-editor-magnifier-flyout');
  if (magFly) {
    magFly.style.display = (libraryPenOn && libraryEditorPanel === 'magnifier') ? 'flex' : 'none';
    // Preview v1 exact: white rounded card, 1.5x / 2x / 3x / 4x
    // buttons in a column, selected zoom solid teal. No heading.
    const small = innerWidth <= 480;
    magFly.style.flexDirection = 'column';
    magFly.style.gap = 'calc(6px/var(--bz,1))';
    magFly.style.background = '#fff';
    magFly.style.border = '1px solid #E3E1DA';
    magFly.style.borderRadius = 'calc(' + (small ? 14 : 16) + 'px/var(--bz,1))';
    magFly.style.padding = 'calc(' + (small ? 8 : 10) + 'px/var(--bz,1))';
    magFly.style.boxShadow = '0 8px 28px rgba(0,0,0,.16)';
    magFly.style.boxSizing = 'border-box';
    magFly.innerHTML = [1.5, 2, 3, 4].map(z => {
      const on = libraryMagnifierZoom === z;
      return '<button type="button" onclick="libraryMagnifierSet(' + z + ')" title="Zoom ' + z + 'x" aria-label="Zoom ' + z + 'x" data-zoom="' + z + '" style="width:calc(' + (small ? 46 : 52) + 'px/var(--bz,1));height:calc(' + (small ? 36 : 40) + 'px/var(--bz,1));border:1px solid ' + (on ? '#0E4D45' : '#E8E6DF') + ';border-radius:calc(10px/var(--bz,1));background:' + (on ? '#0E4D45' : '#fff') + ';color:' + (on ? '#fff' : '#33524C') + ';font-family:inherit;font-size:calc(' + (small ? 14 : 15) + 'px/var(--bz,1));font-weight:700;cursor:pointer;padding:0">' + z + '\u00D7</button>';
    }).join('');
  }
  libraryEditorRenderEmoji();
  const c = document.getElementById('library-pen-canvas');
  if (c) { c.style.pointerEvents = (libraryPenOn && libraryEditorTool !== 'pointer') ? '' : 'none'; libraryEditorApplyCursor(c); }
  const spot = document.getElementById('library-editor-spotlight');
  if (spot) spot.style.display = (libraryPenOn && libraryEditorTool === 'spotlight') ? 'block' : 'none';
  libraryEditorPlaceCanvas();
  libraryEditorPlaceBar();
  libraryMagnifierSync();
}
function libraryEditorSetTool(t) { if (t !== 'text') libraryEditorCommitText();
  if (t !== 'emoji') libraryEmojiCommit();
  // Magnifier is a toggle (Majid 2026-12-24): clicking it again while
  // it is open turns it off and unselects it, back to Pointer, so the
  // lens and zoom panel both close. Other panel tools keep toggling
  // only their panel on a repeat click.
  if ((t === 'pen' || t === 'highlighter' || t === 'shape' || t === 'emoji' || t === 'laser') && libraryEditorTool === t) {
    libraryEditorPanel = libraryEditorPanel === t ? null : t;
    if (t === 'emoji' && libraryEditorPanel === 'emoji') libraryEmojiView = 'small';
  } else if (t !== 'pointer' && libraryEditorTool === t) {
    libraryEditorTool = 'pointer';
    libraryEditorPanel = null;
  } else {
    libraryEditorTool = t;
    libraryEditorPanel = (t === 'pen' || t === 'highlighter' || t === 'shape' || t === 'emoji' || t === 'laser' || t === 'magnifier') ? t : null;
    if (t === 'emoji') libraryEmojiView = 'small';
  }
  libraryPenErase = libraryEditorTool === 'eraser';
  if (libraryEditorTool === 'magnifier') libraryMagnifierCloneKey = null;
  libraryEditorRender();
}
window.libraryEditorSetTool = libraryEditorSetTool;
function libraryEditorSetWeight(v) { libraryPenWidth = Math.max(1, Math.min(16, Number(v) || 1)); const d = document.getElementById('library-editor-weight-dot'); if (d) { const px = 'calc(' + Math.min(20, libraryPenWidth) + 'px/var(--bz,1))'; d.style.width = px; d.style.height = px; } const el = document.getElementById('library-editor-weight-val'); if (el) el.textContent = libraryPenWidth + ' pt'; }
window.libraryEditorSetWeight = libraryEditorSetWeight;
function libraryEditorSetShape(s) { libraryEditorShape = s; libraryEditorPanel = null; libraryEditorRender(); }
window.libraryEditorSetShape = libraryEditorSetShape;
function libraryLaserSet(v) { libraryLaserColor = v; libraryEditorApplyCursor(document.getElementById('library-pen-canvas')); libraryEditorRender(); }
window.libraryLaserSet = libraryLaserSet;
// Emojis tool: Google Noto animated emoji (CC BY 4.0). Idle icons are
// still; the real animation plays only on hover/press and on click.
// Reactions and effects are temporary and save nothing. Stamps land
// on the page at once, stay draggable/resizable, then commit into the
// same canvas marks as pen and shapes.
const LIBRARY_EMOJI_NOTO_BASE = 'https://fonts.gstatic.com/s/e/notoemoji/latest/';
const LIBRARY_EMOJI_REACTIONS = [
  ['1f44f', 'Clap'], ['1f44d', 'Thumbs up'], ['2764_fe0f', 'Heart'], ['1f602', 'Laugh'],
  ['1f62e', 'Surprised'], ['1f389', 'Party'], ['1f44b', 'Wave'], ['1f680', 'Rocket'],
  ['1f388', 'Balloon'], ['1f525', 'Fire'], ['2728', 'Sparkles']
];
const LIBRARY_EMOJI_STAMPS = [
  ['correct', 'Correct'], ['wrong', 'Wrong'], ['2b50', 'Star'], ['2764_fe0f', 'Heart'],
  ['1f44d', 'Thumbs up'], ['1f44e', 'Thumbs down'], ['1f525', 'Fire'], ['1f4af', '100'],
  ['2753', 'Question'], ['2757', 'Exclamation'], ['1f44f', 'Clap']
];
const LIBRARY_EMOJI_EFFECTS = [
  ['1f388', 'Balloon'], ['1f680', 'Rocket'], ['1f389', 'Party'],
  ['2764_fe0f', 'Heart'], ['1f38a', 'Confetti'], ['1f31f', 'Star']
];
const LIBRARY_EMOJI_CORRECT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#2E9E4F"/><path d="M31 52 L45 66 L71 36" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LIBRARY_EMOJI_WRONG_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#D93A2B"/><path d="M35 35 L65 65 M65 35 L35 65" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>';
const LIBRARY_EMOJI_IMG_CACHE = {};
const LIBRARY_EMOJI_DATA_CACHE = {};
let libraryEmojiMode = 'react';
let libraryEmojiLottiePromise = null;
let libraryEmojiBurst = null;
let libraryEmojiPopAnim = null;
function libraryEmojiEsc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function libraryEmojiCp(value) {
  if (/^[0-9a-f]+(_[0-9a-f]+)*$/i.test(String(value))) return String(value).toLowerCase();
  return Array.from(String(value)).map(c => c.codePointAt(0).toString(16)).join('_');
}
function libraryEmojiChar(cp) { return String.fromCodePoint.apply(null, String(cp).split('_').map(h => parseInt(h, 16))); }
function libraryEmojiImgUrl(value, size) {
  if (value === 'correct' || value === 'wrong') {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(value === 'correct' ? LIBRARY_EMOJI_CORRECT_SVG : LIBRARY_EMOJI_WRONG_SVG);
  }
  return LIBRARY_EMOJI_NOTO_BASE + libraryEmojiCp(value) + '/' + (size || 512) + '.png';
}
function libraryEmojiGlyph(value, px, title) {
  if (value === 'correct') return '<span style="width:calc(' + px + 'px/var(--bz,1));height:calc(' + px + 'px/var(--bz,1));display:block;pointer-events:none">' + LIBRARY_EMOJI_CORRECT_SVG + '</span>';
  if (value === 'wrong') return '<span style="width:calc(' + px + 'px/var(--bz,1));height:calc(' + px + 'px/var(--bz,1));display:block;pointer-events:none">' + LIBRARY_EMOJI_WRONG_SVG + '</span>';
  return '<img src="' + libraryEmojiImgUrl(value, px > 40 ? 512 : 128) + '" alt="" loading="lazy" draggable="false" style="width:calc(' + px + 'px/var(--bz,1));height:calc(' + px + 'px/var(--bz,1));display:block;pointer-events:none">';
}
function libraryEmojiEnsureStyles() {
  if (document.getElementById('library-emoji-styles')) return;
  const st = document.createElement('style');
  st.id = 'library-emoji-styles';
  st.textContent = [
    '.lib-emoji-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:calc(2px/var(--bz,1))}',
    '.lib-emoji-picker-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:calc(2px/var(--bz,1));width:100%;box-sizing:border-box}',
    '.lib-emoji-picker-grid .lib-ebtn>img{width:100%!important;height:auto!important;max-width:calc(34px/var(--bz,1))}',
    '.lib-ebtn{position:relative;aspect-ratio:1;width:100%;min-width:0;box-sizing:border-box;border:0;background:transparent;border-radius:50%;cursor:pointer;padding:calc(3px/var(--bz,1));display:flex;align-items:center;justify-content:center;transition:transform .15s ease,background .15s ease,box-shadow .15s ease}',
    '.lib-ebtn:hover{background:#F1F4F2}',
    '.lib-emoji-grid .lib-ebtn{background:#F7F9F8;border:1px solid #ECEFED;border-radius:calc(14px/var(--bz,1))}',
    '.lib-emoji-grid .lib-ebtn:hover{background:#EFF5F2;border-color:#D8E4DE}',
    '.lib-emoji-more{aspect-ratio:1;width:100%;border:1px solid #ECEFED;border-radius:calc(14px/var(--bz,1));background:#F7F9F8;color:#5F6F6A;cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box}',
    '.lib-emoji-more:hover{background:#EFF5F2;color:#0E4D45}',
    '.lib-emoji-more svg{width:calc(22px/var(--bz,1));height:calc(22px/var(--bz,1));display:block;pointer-events:none}',
    '.lib-ebtn:active{transform:scale(.94)}',
    '.lib-ebtn .lib-emoji-anim{position:absolute;inset:calc(1px/var(--bz,1));pointer-events:none;display:block;visibility:hidden}',
    '.lib-ebtn.lib-pop{transform:scale(1.55);background:#fff;z-index:6;box-shadow:0 10px 24px rgba(14,77,69,.24)}',
    '.lib-ebtn .lib-emoji-anim svg{width:100%!important;height:100%!important;display:block}',
    '.lib-ebtn.lib-pop.lib-ready .lib-emoji-anim{visibility:visible}',
    '.lib-ebtn.lib-pop.lib-ready>img,.lib-ebtn.lib-pop.lib-ready>span:not(.lib-emoji-anim){visibility:hidden}',
    '.lib-emoji-cats{display:flex;flex-wrap:nowrap;gap:0;width:100%;border-bottom:1px solid #E8E6DF;overflow:visible}',
    '.lib-emoji-chip{position:relative;flex:1 1 0;width:auto;min-width:0;border:0;background:transparent;border-radius:0;height:calc(44px/var(--bz,1));min-height:calc(44px/var(--bz,1));margin:0;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#5F6F6A;transition:color .15s ease;box-sizing:border-box}',
    '.lib-emoji-chip:hover{color:#0E4D45}',
    '.lib-emoji-chip::after{content:"";position:absolute;left:18%;right:18%;bottom:-1px;height:calc(3px/var(--bz,1));border-radius:99px;background:transparent}',
    '.lib-emoji-chip.on::after{background:#0E4D45}',
    
    '.lib-emoji-chip.on{color:#0E4D45}',
    '.lib-emoji-chip img{width:100%;height:100%;display:block;pointer-events:none}',
    '.lib-emoji-chip svg{width:calc(21px/var(--bz,1));height:calc(21px/var(--bz,1));max-width:100%;display:block;pointer-events:none}',
    '.lib-emoji-mode{display:flex;background:#F1F4F2;border-radius:calc(11px/var(--bz,1));padding:calc(3px/var(--bz,1))}',
    '.lib-emoji-mode button{border:0;background:transparent;border-radius:calc(8px/var(--bz,1));width:calc(44px/var(--bz,1));height:calc(32px/var(--bz,1));padding:0;color:#6B7A76;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s ease,color .15s ease}',
    '.lib-emoji-mode button svg{width:calc(19px/var(--bz,1));height:calc(19px/var(--bz,1));display:block;pointer-events:none}',
    '.lib-emoji-mode button.on{background:#0E4D45;color:#fff}',
    '@keyframes libReactionLife{0%,88%{opacity:1}100%{opacity:0}}',
    '@keyframes libStampIn{0%{transform:translate(-50%,-50%) scale(.2);opacity:0}60%{transform:translate(-50%,-50%) scale(1.25);opacity:1}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}',
    '@keyframes libRainFall{0%{transform:translate3d(0,-10%,0) rotate(0deg);opacity:0}8%{opacity:1}85%{opacity:1}100%{transform:translate3d(var(--sway,20px),118vh,0) rotate(var(--rot,40deg));opacity:0}}',
    '@keyframes libFloatUp{0%{transform:translateY(0) rotate(-4deg);opacity:0}10%{opacity:1}100%{transform:translateY(-92dvh) rotate(5deg);opacity:0}}',
    '@keyframes libBurstRing{0%{transform:translate(-50%,-50%) scale(1);opacity:.7}100%{transform:translate(-50%,-50%) scale(16);opacity:0}}',
    '@media (max-width:420px){.lib-emoji-chip{height:calc(40px/var(--bz,1));min-height:calc(40px/var(--bz,1))}.lib-emoji-chip svg{width:calc(18px/var(--bz,1));height:calc(18px/var(--bz,1))}}',
    '@media (prefers-reduced-motion:reduce){.lib-ebtn{transition:none}}'
  ].join('');
  document.head.appendChild(st);
}
function libraryEmojiLoadLottie() {
  if (window.lottie) return Promise.resolve(window.lottie);
  if (!libraryEmojiLottiePromise) {
    libraryEmojiLottiePromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'lottie.min.js?v=276cc4f1fa';
      s.onload = () => resolve(window.lottie);
      s.onerror = () => { libraryEmojiLottiePromise = null; reject(new Error('lottie load failed')); };
      document.head.appendChild(s);
    });
  }
  return libraryEmojiLottiePromise;
}
function libraryEmojiLoadData(cp) {
  if (!LIBRARY_EMOJI_DATA_CACHE[cp]) {
    LIBRARY_EMOJI_DATA_CACHE[cp] = fetch(LIBRARY_EMOJI_NOTO_BASE + cp + '/lottie.json')
      .then(r => { if (!r.ok) throw new Error('emoji animation ' + r.status); return r.json(); })
      .catch(e => { delete LIBRARY_EMOJI_DATA_CACHE[cp]; throw e; });
  }
  return LIBRARY_EMOJI_DATA_CACHE[cp];
}
function libraryEmojiMount(holder, cp) {
  return Promise.all([libraryEmojiLoadLottie(), libraryEmojiLoadData(cp)]).then(([lottie, data]) => {
    if (!holder.isConnected) return null;
    const anim = lottie.loadAnimation({
      container: holder, renderer: 'svg', loop: true, autoplay: true,
      animationData: JSON.parse(JSON.stringify(data))
    });
    anim.addEventListener('DOMLoaded', () => { try { anim.play(); } catch (e) {} });
    try { anim.play(); } catch (e) {}
    return anim;
  });
}
let libraryEmojiPreloaded = false;
function libraryEmojiPreload() {
  if (libraryEmojiPreloaded) return;
  libraryEmojiPreloaded = true;
  libraryEmojiLoadLottie().catch(() => { libraryEmojiPreloaded = false; });
  const cps = {};
  LIBRARY_EMOJI_REACTIONS.concat(LIBRARY_EMOJI_EFFECTS, LIBRARY_EMOJI_STAMPS).forEach(e => {
    if (e[0] !== 'correct' && e[0] !== 'wrong') cps[e[0]] = true;
  });
  Object.keys(cps).forEach(cp => libraryEmojiLoadData(cp).catch(() => {}));
}
let libraryEmojiPopTimer = null, libraryEmojiHoldTimer = null;
function libraryEmojiPopHide() {
  if (libraryEmojiPopAnim) { try { libraryEmojiPopAnim.destroy(); } catch (e) {} libraryEmojiPopAnim = null; }
  const el = document.getElementById('library-emoji-pop');
  if (el) el.remove();
  document.querySelectorAll('.lib-ebtn.lib-pop').forEach(b => b.classList.remove('lib-pop', 'lib-ready'));
}
window.libraryEmojiPopHide = libraryEmojiPopHide;
function libraryEmojiPop(btn) {
  if (!btn || !btn.dataset || !btn.dataset.cp) return;
  libraryEmojiEnsureStyles();
  libraryEmojiPopHide();
  btn.classList.add('lib-pop');
  const holder = btn.querySelector('.lib-emoji-anim');
  if (holder) {
    holder.innerHTML = '';
    libraryEmojiMount(holder, btn.dataset.cp).then(a => {
      if (!a) return;
      if (!btn.classList.contains('lib-pop')) { a.destroy(); return; }
      libraryEmojiPopAnim = a;
      const markReady = () => { if (btn.classList.contains('lib-pop') && holder.querySelector('svg')) btn.classList.add('lib-ready'); };
      a.addEventListener('DOMLoaded', markReady);
      requestAnimationFrame(markReady);
    }).catch(() => {});
  }
  const r = btn.getBoundingClientRect();
  const el = document.createElement('div');
  el.id = 'library-emoji-pop';
  el.textContent = btn.dataset.popName || 'Emoji';
  el.style.cssText = 'position:fixed;z-index:220;background:#0E4D45;color:#fff;border-radius:999px;box-shadow:0 10px 24px rgba(14,77,69,.25);padding:4px 10px;text-align:center;pointer-events:none;font-size:11.5px;font-weight:700;white-space:nowrap;opacity:0;transform:translate(-50%,6px);transition:opacity .16s ease,transform .2s ease';
  document.body.appendChild(el);
  let x = Math.max(el.offsetWidth / 2 + 6, Math.min(r.left + r.width / 2, innerWidth - el.offsetWidth / 2 - 6));
  let y = r.top - el.offsetHeight - 34;
  if (y < 6) y = r.bottom + 30;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,0)'; });
}
window.libraryEmojiPop = libraryEmojiPop;
function libraryEmojiHold(btn, ev) {
  if (ev && ev.pointerType === 'mouse') return;
  clearTimeout(libraryEmojiHoldTimer);
  libraryEmojiHoldTimer = setTimeout(() => libraryEmojiPop(btn), 180);
}
window.libraryEmojiHold = libraryEmojiHold;
function libraryEmojiHoldEnd() {
  clearTimeout(libraryEmojiHoldTimer);
  clearTimeout(libraryEmojiPopTimer);
  libraryEmojiPopTimer = setTimeout(libraryEmojiPopHide, 650);
}
window.libraryEmojiHoldEnd = libraryEmojiHoldEnd;
function libraryEmojiPopAttrs(cp, name) {
  return ' data-cp="' + cp + '" data-pop-name="' + libraryEmojiEsc(name) + '"'
    + ' onmouseenter="libraryEmojiPop(this)" onmouseleave="libraryEmojiPopHide()" onfocus="libraryEmojiPop(this)" onblur="libraryEmojiPopHide()"'
    + ' onpointerdown="libraryEmojiHold(this,event)" onpointerup="libraryEmojiHoldEnd()" onpointercancel="libraryEmojiHoldEnd()" oncontextmenu="event.preventDefault()"';
}
let libraryEmojiStampN = 0;
function libraryEmojiSelect(value) {
  libraryEmojiBase = value;
  libraryEmojiSel = value;
  libraryEmojiImage(value);
  libraryEmojiPopHide();
  libraryEditorPanel = null;
  libraryEditorRender();
  const n = libraryEmojiStampN++;
  const x = Math.max(40, Math.min(innerWidth / 2 + (n % 5 - 2) * 56, innerWidth - 40));
  const y = Math.max(40, Math.min(innerHeight / 2 + (Math.floor(n / 5) % 3 - 1) * 56, innerHeight - 40));
  libraryEmojiPlace(x, y);
}
window.libraryEmojiSelect = libraryEmojiSelect;
function libraryEmojiPickReaction(i) {
  const item = LIBRARY_EMOJI_REACTIONS[i];
  if (item) libraryEmojiFloatReaction(item[0], item[1]);
}
window.libraryEmojiPickReaction = libraryEmojiPickReaction;
function libraryEmojiPickStamp(i) {
  const item = LIBRARY_EMOJI_STAMPS[i];
  if (item) libraryEmojiSelect(item[0]);
}
window.libraryEmojiPickStamp = libraryEmojiPickStamp;
function libraryEmojiPickItem(i) {
  if (!libraryEmojiData || !libraryEmojiData.items[i]) return;
  const it = libraryEmojiData.items[i];
  if (libraryEmojiMode === 'stamp') libraryEmojiSelect(it[3]);
  else libraryEmojiFloatReaction(it[3], it[1]);
}
window.libraryEmojiPickItem = libraryEmojiPickItem;
// Audit 36: Back closes the editor panel one step — the emoji
// bulk picker returns to the small panel first, then the panel
// itself closes. Returns true when a step was taken.
function libraryEditorClosePanelForBack() {
  if (!libraryPenOn || !libraryEditorPanel) return false;
  if (libraryEditorPanel === 'emoji' && libraryEmojiView === 'picker') {
    libraryEmojiView = 'small';
    libraryEditorRender();
    return true;
  }
  libraryEditorPanel = null;
  libraryEditorRender();
  return true;
}
window.libraryEditorClosePanelForBack = libraryEditorClosePanelForBack;
function libraryEmojiSetMode(m) { libraryEmojiMode = m; libraryEditorRender(); }
window.libraryEmojiSetMode = libraryEmojiSetMode;
function libraryEmojiSetView(v, mode) {
  if (mode) libraryEmojiMode = mode;
  libraryEmojiView = v;
  if (v === 'picker') { libraryEmojiQuery = ''; libraryEmojiCat = -1; libraryEmojiLoadPicker(); }
  libraryEditorRender();
}
window.libraryEmojiSetView = libraryEmojiSetView;
function libraryEmojiSetCat(i) { libraryEmojiCat = i; libraryEmojiQuery = ''; libraryEditorRender(); }
window.libraryEmojiSetCat = libraryEmojiSetCat;
function libraryEmojiSetSize(v) {
  libraryEmojiSize = Math.max(16, Math.min(64, Number(v) || 30));
  document.querySelectorAll('.library-emoji-size-val').forEach(el => { el.textContent = libraryEmojiSize + ' pt'; });
  if (libraryEmojiPlaced) {
    libraryEmojiPlaced.size = libraryEmojiSize;
    const el = document.getElementById('library-editor-emoji-placed');
    const img = el && el.querySelector('img');
    if (img) { img.style.height = libraryEmojiSize + 'px'; img.style.width = libraryEmojiSize + 'px'; }
  }
}
window.libraryEmojiSetSize = libraryEmojiSetSize;
function libraryEmojiLoadPicker() {
  if (libraryEmojiData || libraryEmojiLoading) return;
  libraryEmojiLoading = true;
  fetch('emoji-data.json?v=fcf0077dd9')
    .then(r => { if (!r.ok) throw new Error('emoji data ' + r.status); return r.json(); })
    .then(d => { libraryEmojiData = d; libraryEmojiLoading = false; if (libraryEditorPanel === 'emoji') libraryEditorRender(); })
    .catch(() => { libraryEmojiLoading = false; if (libraryEditorPanel === 'emoji') libraryEditorRender(); });
}
window.libraryEmojiLoadPicker = libraryEmojiLoadPicker;
function libraryEmojiSearch(v) {
  libraryEmojiQuery = String(v || '');
  const grid = document.getElementById('library-emoji-grid');
  if (grid) grid.innerHTML = libraryEmojiGridHtml();
  document.querySelectorAll('.lib-emoji-chip').forEach(ch => {
    ch.classList.toggle('on', !libraryEmojiQuery && Number(ch.dataset.cat) === libraryEmojiCat);
  });
}
window.libraryEmojiSearch = libraryEmojiSearch;
function libraryEmojiBtn(onclick, cp, name) {
  return '<button type="button" class="lib-ebtn" onclick="' + onclick + '"' + libraryEmojiPopAttrs(cp, name)
    + ' title="' + libraryEmojiEsc(name) + '" aria-label="' + libraryEmojiEsc(name) + '">'
    + libraryEmojiGlyph(cp, 34, name) + '<span class="lib-emoji-anim"></span></button>';
}
function libraryEmojiGridHtml() {
  if (!libraryEmojiData) {
    return '<div style="padding:calc(18px/var(--bz,1));text-align:center;font-size:calc(13px/var(--bz,1));color:#5C6B66">'
      + (libraryEmojiLoading ? 'Loading...' : 'Emojis could not load. <button type="button" onclick="libraryEmojiLoadPicker();libraryEditorRender()" style="border:1px solid #0E4D45;background:#fff;color:#0E4D45;border-radius:calc(8px/var(--bz,1));padding:calc(5px/var(--bz,1)) calc(10px/var(--bz,1));cursor:pointer;font-family:inherit">Try again</button>')
      + '</div>';
  }
  const q = libraryEmojiQuery.trim().toLowerCase();
  const words = q ? q.split(/\s+/) : [];
  let btns = '', n = 0;
  for (let i = 0; i < libraryEmojiData.items.length; i++) {
    const it = libraryEmojiData.items[i];
    if (q) {
      const name = it[1].toLowerCase();
      if (!words.every(w => name.indexOf(w) !== -1)) continue;
    } else if (libraryEmojiCat >= 0 && it[2] !== libraryEmojiCat) continue;
    btns += libraryEmojiBtn('libraryEmojiPickItem(' + i + ')', it[3], it[1]);
    n++;
  }
  if (!n) return '<div style="padding:calc(18px/var(--bz,1));text-align:center;font-size:calc(13px/var(--bz,1));color:#5C6B66">No emoji found</div>';
  return '<div class="lib-emoji-picker-grid">' + btns + '</div>';
}
function libraryEditorRenderEmoji() {
  const fly = document.getElementById('library-editor-emoji-flyout');
  if (!fly) return;
  libraryEmojiEnsureStyles();
  const open = libraryPenOn && libraryEditorPanel === 'emoji';
  if (open) libraryEmojiPreload();
  if (!open) libraryEmojiPopHide();
  fly.style.display = open ? 'block' : 'none';
  if (!open) return;
  fly.style.background = '#fff';
  fly.style.border = '1px solid #E8E6DF';
  fly.style.borderRadius = 'calc(20px/var(--bz,1))';
  fly.style.boxShadow = '0 18px 48px rgba(14,77,69,.18),0 3px 10px rgba(14,77,69,.10)';
  fly.style.color = '#1C2B28';
  fly.style.boxSizing = 'border-box';
  if (libraryEmojiView === 'picker') {
    fly.style.width = 'min(calc(344px/var(--bz,1)),calc(100vw - 82px/var(--bz,1)))';
    fly.style.maxWidth = 'calc(100vw - 16px/var(--bz,1))';
    fly.style.height = 'min(calc(600px/var(--bz,1)),calc(100dvh - 24px/var(--bz,1)))';
    fly.style.maxHeight = 'calc(100dvh - 24px/var(--bz,1))';
    fly.style.overflow = 'hidden';
    fly.style.padding = 'calc(14px/var(--bz,1))';
    const cats = libraryEmojiData ? libraryEmojiData.cats : [];
    const catIconPaths = {
      'Smileys': '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2"/><circle cx="9" cy="10" r=".4" fill="currentColor"/><circle cx="15" cy="10" r=".4" fill="currentColor"/>',
      'Gestures': '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5v-1a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v6m0-3a1.5 1.5 0 0 1 3 0v4.5c0 4-2.5 7-6.5 7S7 18 5.6 14.8L4 11.4c-.4-1 .8-1.9 1.7-1.3L8 11.5"/>',
      'Hearts': '<path d="M12 20.5s-7.5-4.6-9.3-9.2C1.3 7.7 3.5 4.5 7 4.5c2 0 3.8 1.1 5 2.8 1.2-1.7 3-2.8 5-2.8 3.5 0 5.7 3.2 4.3 6.8C19.5 15.9 12 20.5 12 20.5z"/>',
      'People': '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><path d="M15.5 5.4a3.2 3.2 0 0 1 0 5.9M17.8 15.3c1.5.7 2.4 2 2.8 4.2"/>',
      'Animals & Nature': '<circle cx="6.5" cy="10" r="1.8"/><circle cx="10.2" cy="6.8" r="1.9"/><circle cx="14.6" cy="6.8" r="1.9"/><circle cx="18" cy="10.2" r="1.8"/><path d="M12.3 11.5c2.9 0 5.2 2.2 5.2 4.7 0 1.7-1.3 2.8-3 2.8-1 0-1.4-.3-2.2-.3s-1.2.3-2.2.3c-1.7 0-3-1.1-3-2.8 0-2.5 2.3-4.7 5.2-4.7z"/>',
      'Food & Drink': '<path d="M7 3.5v7M4.8 3.5v3.2a2.2 2.2 0 0 0 4.4 0V3.5M7 10.5V20.5M17.5 3.5c-1.6 1.8-2.3 4.2-2.3 6.5 0 2 .8 3 2.3 3v7.5M17.5 3.5V13"/>',
      'Travel & Places': '<path d="M21 3L10.2 13.8M21 3l-6.8 18-3.4-7.2L3.6 10.4 21 3z"/>',
      'Celebration & Activities': '<path d="M5 21l3.2-9.5L17.7 20 5 21z"/><path d="M8.2 11.5L20 3.8M14.5 4.5l.8 2M18.5 8l2 .5M11 7.5l-.5-2.2M16 11l2.2.2"/>',
      'Objects': '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.2-1.3 2.2H9.7c-.2-1-.6-1.6-1.3-2.2A6 6 0 0 1 12 3z"/>',
      'Symbols': '<path d="M9.5 4L7.5 20M16.5 4l-2 16M4.5 9h16M3.8 15h16"/>',
      'Flags': '<path d="M5.5 21V4"/><path d="M5.5 4.8c3.5-1.8 6.5 1.4 10.5 0v7c-4 1.4-7-1.8-10.5 0"/>'
    };
    const catLineIcon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (catIconPaths[name] || catIconPaths['Symbols']) + '</svg>';
    const gridIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="2.2"/><circle cx="12" cy="5" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="12" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/></svg>';
    const chip = (label, i, iconHtml) => '<button type="button" class="lib-emoji-chip' + (!libraryEmojiQuery && libraryEmojiCat === i ? ' on' : '') + '" data-cat="' + i + '" onclick="libraryEmojiSetCat(' + i + ')" title="' + libraryEmojiEsc(label) + '" aria-label="' + libraryEmojiEsc(label) + '">' + iconHtml + '</button>';
    const catChip = (c, i) => chip(c[0], i, catLineIcon(c[0]));
    const reactIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.3 7.7 3.5 4.5 7 4.5c2 0 3.8 1.1 5 2.8 1.2-1.7 3-2.8 5-2.8 3.5 0 5.7 3.2 4.3 6.8C19.5 15.9 12 20.5 12 20.5z"/></svg>';
    const stampIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3"/><path d="M8.5 6h7l1 5.5a3.5 3.5 0 0 1-3.4 4.3h-2.2a3.5 3.5 0 0 1-3.4-4.3L8.5 6z"/><path d="M4 20.5h16"/></svg>';
    fly.innerHTML = '<div style="display:flex;flex-direction:column;height:100%;min-height:0">'
      + '<div class="lib-emoji-cats" style="margin:0 0 calc(10px/var(--bz,1))">'
      + chip('All', -1, gridIcon) + cats.map(catChip).join('')
      + '</div>'
      + '<div style="display:flex;align-items:center;gap:calc(8px/var(--bz,1))">'
      + '<button type="button" onclick="libraryEmojiSetView(\'small\')" title="Back" aria-label="Back" style="width:calc(38px/var(--bz,1));height:calc(38px/var(--bz,1));flex:none;border:0;border-radius:calc(11px/var(--bz,1));background:#F1F4F2;color:#0E4D45;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))"><path d="M15 5l-7 7 7 7"/></svg></button>'
      + '<input type="search" value="' + libraryEmojiEsc(libraryEmojiQuery) + '" oninput="libraryEmojiSearch(this.value)" placeholder="Search" aria-label="Search emoji" style="flex:1;min-width:0;height:calc(38px/var(--bz,1));border:1px solid #E8E6DF;border-radius:calc(11px/var(--bz,1));padding:0 calc(12px/var(--bz,1));font-size:calc(14.5px/var(--bz,1));font-family:inherit;color:#1C2B28;outline:none;background:#FBFBF9;box-sizing:border-box">'
      + '<div class="lib-emoji-mode" role="group" aria-label="Mode">'
      + '<button type="button" class="' + (libraryEmojiMode === 'react' ? 'on' : '') + '" onclick="libraryEmojiSetMode(\'react\')" title="React" aria-label="React">' + reactIcon + '</button>'
      + '<button type="button" class="' + (libraryEmojiMode === 'stamp' ? 'on' : '') + '" onclick="libraryEmojiSetMode(\'stamp\')" title="Stamp" aria-label="Stamp">' + stampIcon + '</button>'
      + '</div></div>'
      + '<div style="overflow-y:auto;overflow-x:hidden;min-height:0;flex:1;margin:0;padding:calc(6px/var(--bz,1)) calc(8px/var(--bz,1)) calc(6px/var(--bz,1)) calc(2px/var(--bz,1));scrollbar-gutter:stable;box-sizing:border-box"><div id="library-emoji-grid">' + libraryEmojiGridHtml() + '</div></div>'
      + '</div>';
    return;
  }
  fly.style.width = 'min(calc(304px/var(--bz,1)),calc(100vw - 82px/var(--bz,1)))';
  fly.style.maxWidth = 'calc(100vw - 82px/var(--bz,1))';
  fly.style.height = '';
  fly.style.maxHeight = 'calc(100dvh - 24px/var(--bz,1))';
  fly.style.overflowY = 'auto';
  fly.style.padding = 'calc(14px/var(--bz,1)) calc(14px/var(--bz,1)) calc(8px/var(--bz,1))';
  const heading = (t, first) => '<h2 style="margin:' + (first ? '0' : 'calc(14px/var(--bz,1))') + ' 0 calc(8px/var(--bz,1));font-size:calc(13px/var(--bz,1));font-weight:700;color:#0E4D45;letter-spacing:.02em;white-space:nowrap;line-height:1.2">' + t + '</h2>';
  const stampBtn = (item, i) => {
    const inner = item[0] === 'correct' || item[0] === 'wrong'
      ? libraryEmojiGlyph(item[0], 34, item[1])
      : libraryEmojiGlyph(item[0], 34, item[1]) + '<span class="lib-emoji-anim"></span>';
    const attrs = item[0] === 'correct' || item[0] === 'wrong' ? '' : libraryEmojiPopAttrs(item[0], item[1]);
    return '<button type="button" class="lib-ebtn" onclick="libraryEmojiPickStamp(' + i + ')"' + attrs
      + ' title="' + item[1] + '" aria-label="' + item[1] + '">' + inner + '</button>';
  };
  const moreBtn = mode => '<button type="button" class="lib-emoji-more" onclick="libraryEmojiSetView(\'picker\',\'' + mode + '\')" title="More" aria-label="More"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg></button>';
  fly.innerHTML = heading('Reactions', true)
    + '<div class="lib-emoji-grid">' + LIBRARY_EMOJI_REACTIONS.map((e, i) => libraryEmojiBtn('libraryEmojiPickReaction(' + i + ')', e[0], e[1])).join('') + moreBtn('react') + '</div>'
    + heading('Stamps')
    + '<div class="lib-emoji-grid">' + LIBRARY_EMOJI_STAMPS.map(stampBtn).join('')
    + moreBtn('stamp')
    + '</div>'
    + heading('Effects')
    + '<div class="lib-emoji-grid">' + LIBRARY_EMOJI_EFFECTS.map((e, i) => libraryEmojiBtn('libraryEmojiPlayEffect(' + i + ')', e[0], e[1])).join('') + '</div>'
    + '<div style="display:flex;align-items:center;gap:calc(10px/var(--bz,1));margin-top:calc(14px/var(--bz,1));padding-top:calc(12px/var(--bz,1));border-top:1px solid #E8E6DF">'
    + '<span style="font-size:calc(14px/var(--bz,1));font-weight:600">Size</span>'
    + '<input type="range" min="16" max="64" step="1" value="' + libraryEmojiSize + '" oninput="libraryEmojiSetSize(this.value)" title="Size" aria-label="Emoji size" style="flex:1;min-width:0;accent-color:#0E4D45;cursor:pointer">'
    + '<span class="library-emoji-size-val" style="font-size:calc(13.5px/var(--bz,1));color:#6B7A76;min-width:calc(42px/var(--bz,1));text-align:right">' + libraryEmojiSize + ' pt</span>'
    + '</div>'
    + '<p style="margin:calc(8px/var(--bz,1)) 0 calc(2px/var(--bz,1));text-align:center;font-size:calc(10.5px/var(--bz,1));color:#9AA8A3"><a href="https://googlefonts.github.io/noto-emoji-animation/" target="_blank" rel="noopener" style="color:#9AA8A3;text-decoration:none">Google Noto Emoji</a> \u00b7 CC BY 4.0</p>';
}
function libraryEmojiImage(value) {
  const key = String(value);
  const cached = LIBRARY_EMOJI_IMG_CACHE[key];
  if (cached && cached.complete && !cached.naturalWidth) delete LIBRARY_EMOJI_IMG_CACHE[key];
  if (!LIBRARY_EMOJI_IMG_CACHE[key]) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = libraryEmojiImgUrl(value, 512);
    LIBRARY_EMOJI_IMG_CACHE[key] = img;
  }
  return LIBRARY_EMOJI_IMG_CACHE[key];
}
function libraryEmojiPlace(x, y) {
  libraryEmojiCommit();
  const st = { x: x, y: y, size: libraryEmojiSize, emoji: libraryEmojiSel };
  libraryEmojiPlaced = st;
  const el = document.createElement('div');
  el.id = 'library-editor-emoji-placed';
  el.title = 'Drag to move';
  libraryEmojiImage(st.emoji);
  const fallbackChar = st.emoji === 'correct' ? '\u2713' : st.emoji === 'wrong' ? '\u2717' : libraryEmojiChar(libraryEmojiCp(st.emoji));
  const fallbackColor = st.emoji === 'correct' ? '#2E9E4F' : st.emoji === 'wrong' ? '#D93A2B' : '#1C2B28';
  el.innerHTML = '<img src="' + libraryEmojiImgUrl(st.emoji, 512) + '" alt="" crossorigin="anonymous" draggable="false" style="height:' + st.size + 'px;width:' + st.size + 'px;display:block;pointer-events:none">';
  const placedImg = el.querySelector('img');
  placedImg.onerror = () => {
    if (placedImg.dataset.fallback !== '128' && st.emoji !== 'correct' && st.emoji !== 'wrong') {
      placedImg.dataset.fallback = '128';
      placedImg.removeAttribute('crossorigin');
      placedImg.src = libraryEmojiImgUrl(st.emoji, 128);
      return;
    }
    const span = document.createElement('span');
    span.textContent = fallbackChar;
    span.style.cssText = 'display:flex;align-items:center;justify-content:center;height:' + st.size + 'px;width:' + st.size + 'px;font-size:' + Math.round(st.size * 0.82) + 'px;line-height:1;color:' + fallbackColor + ';pointer-events:none';
    placedImg.replaceWith(span);
  };
  setTimeout(() => {
    if (placedImg.isConnected && (!placedImg.complete || !placedImg.naturalWidth)) placedImg.onerror();
  }, 2500);
  el.style.cssText = 'animation:libStampIn .35s cubic-bezier(.2,1.7,.4,1);position:fixed;z-index:201;left:' + x + 'px;top:' + y + 'px;transform:translate(-50%,-50%);line-height:1;padding:4px;border:1.5px dashed #0E4D45;border-radius:8px;background:rgba(255,255,255,.35);cursor:move;touch-action:none;user-select:none;-webkit-user-select:none';
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX - st.x, sy = e.clientY - st.y;
    const mv = ev => {
      if (libraryEditorOverChrome(ev.clientX, ev.clientY)) return;
      st.x = Math.max(8, Math.min(ev.clientX - sx, innerWidth - 8));
      st.y = Math.max(8, Math.min(ev.clientY - sy, innerHeight - 8));
      el.style.left = st.x + 'px'; el.style.top = st.y + 'px';
    };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
    document.addEventListener('pointermove', mv);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  document.body.appendChild(el);
}
function libraryEmojiCommit() {
  const st = libraryEmojiPlaced;
  if (!st) return;
  libraryEmojiPlaced = null;
  const el = document.getElementById('library-editor-emoji-placed');
  if (el) el.remove();
  const c = document.getElementById('library-pen-canvas');
  if (!c) return;
  libraryEditorSnapshot();
  const key = libraryEditorCurrentKey || libraryEditorKey();
  const clearGen = libraryEditorClearGen[key] || 0;
  const stampToken = { key, undoDepth: libraryUndoStack.length, cancelled: false };
  const stampGen = libraryEditorStampGen;
  const stampOwner = libraryEditorOwnerId();
  libraryEditorPendingStamps.push(stampToken);
  const stampAlive = () => !stampToken.cancelled && stampGen === libraryEditorStampGen
    && stampOwner === libraryEditorOwnerId()
    && (libraryEditorClearGen[key] || 0) === clearGen;
  const docX = st.x + libraryEditorOffset.x, docY = st.y + libraryEditorOffset.y;
  const stZoom = libraryEditorZoomValue();
  const draw = img => {
    libraryEditorPendingStamps = libraryEditorPendingStamps.filter(t => t !== stampToken);
    if (!stampAlive()) return; // undone, cleared or signed out since placement
    if (libraryEditorStoreKey === key && document.getElementById('library-pen-canvas')) {
      // Same page still open: draw at the current viewport place.
      const ctx = libraryEditorCtx(document.getElementById('library-pen-canvas'));
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      if (img) ctx.drawImage(img, docX - libraryEditorOffset.x - st.size / 2, docY - libraryEditorOffset.y - st.size / 2, st.size, st.size);
      else {
        ctx.save();
        ctx.font = Math.round(st.size * 0.82) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = st.emoji === 'correct' ? '#2E9E4F' : st.emoji === 'wrong' ? '#D93A2B' : '#1C2B28';
        ctx.fillText(st.emoji === 'correct' ? '\u2713' : st.emoji === 'wrong' ? '\u2717' : libraryEmojiChar(libraryEmojiCp(st.emoji)),
          docX - libraryEditorOffset.x, docY - libraryEditorOffset.y);
        ctx.restore();
      }
      libraryEditorSave();
      return;
    }
    // Page changed while the stamp image loaded: write it into that
    // page's stored tiles at its document place, never onto the
    // page now on screen.
    if (!libraryEditorOwnerId()) return;
    let raw = null;
    try { raw = localStorage.getItem(key); } catch (e) {}
    const keepScale = libraryEditorTileScale;
    libraryEditorDecodeStore(raw || '', 0, key, tiles => {
      if (!stampAlive()) { libraryEditorTileScale = keepScale; return; }
      const ts = libraryEditorTileScale, T = LIBRARY_EDITOR_TILE;
      const x0 = docX - st.size / 2, y0 = docY - st.size / 2;
      for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + st.size - 1) / T); ty++) {
        for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + st.size - 1) / T); tx++) {
          const ix = Math.max(x0, tx * T), iy = Math.max(y0, ty * T);
          const iw = Math.min(x0 + st.size, (tx + 1) * T) - ix;
          const ih = Math.min(y0 + st.size, (ty + 1) * T) - iy;
          if (iw <= 0 || ih <= 0) continue;
          const k = libraryEditorTileKey(tx, ty);
          if (!tiles[k]) tiles[k] = libraryEditorNewTile();
          const tctx = tiles[k].getContext('2d');
          if (img) {
            tctx.drawImage(img, (ix - x0) / st.size * img.width, (iy - y0) / st.size * img.height,
              iw / st.size * img.width, ih / st.size * img.height,
              (ix - tx * T) * ts, (iy - ty * T) * ts, iw * ts, ih * ts);
          } else {
            tctx.save();
            tctx.scale(ts, ts);
            tctx.font = Math.round(st.size * 0.82) + 'px sans-serif';
            tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
            tctx.fillStyle = st.emoji === 'correct' ? '#2E9E4F' : st.emoji === 'wrong' ? '#D93A2B' : '#1C2B28';
            tctx.fillText(st.emoji === 'correct' ? '\u2713' : st.emoji === 'wrong' ? '\u2717' : libraryEmojiChar(libraryEmojiCp(st.emoji)),
              docX - tx * T, docY - ty * T);
            tctx.restore();
          }
        }
      }
      const keepTiles = libraryEditorTiles;
      libraryEditorTiles = tiles;
      try {
        const out = libraryEditorSerialize(stZoom);
        if (out) localStorage.setItem(key, out);
      } catch (e) {}
      libraryEditorTiles = keepTiles;
      libraryEditorTileScale = keepScale;
    }, true);
  };
  let img = libraryEmojiImage(st.emoji);
  if (img.complete && img.naturalWidth) draw(img);
  else {
    const retryOnce = () => {
      const retry = new Image();
      retry.crossOrigin = 'anonymous';
      retry.onload = () => { LIBRARY_EMOJI_IMG_CACHE[String(st.emoji)] = retry; draw(retry); };
      retry.onerror = () => draw(null);
      retry.src = libraryEmojiImgUrl(st.emoji, 128);
    };
    if (img.complete) retryOnce();
    else if (img.addEventListener) {
      // Listeners, not onload assignment: two stamps of the same
      // emoji loading together must both land, not overwrite
      // each other's handler on the shared cached image.
      img.addEventListener('load', () => draw(img), { once: true });
      img.addEventListener('error', retryOnce, { once: true });
    } else { img.onload = () => draw(img); img.onerror = retryOnce; }
  }
}
window.libraryEmojiCommit = libraryEmojiCommit;
function libraryEmojiDiscard() {
  libraryEmojiPlaced = null;
  const el = document.getElementById('library-editor-emoji-placed');
  if (el) el.remove();
}
function libraryEmojiFloatReaction(cp, name) {
  if (!libraryPenOn) return;
  libraryEmojiEnsureStyles();
  libraryEmojiPopHide();
  libraryEditorPanel = null;
  libraryEditorRender();
  if (libraryEmojiBurst) libraryEmojiBurst.kill();
  document.querySelectorAll('.library-emoji-reaction').forEach(n => n.remove());
  const px = Math.round(Math.min(80, Math.max(72, innerWidth * 0.22)));
  const el = document.createElement('div');
  el.className = 'library-emoji-reaction';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', name + ' reaction');
  el.innerHTML = '<img src="' + libraryEmojiImgUrl(cp, 512) + '" alt="" draggable="false" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">';
  el.style.cssText = 'position:fixed;left:50%;top:46%;z-index:205;width:' + px + 'px;height:' + px + 'px;pointer-events:none;filter:drop-shadow(0 14px 28px rgba(14,77,69,.25));transform:translate(-50%,-50%);transition:transform .6s ease;animation:libReactionLife 5s linear forwards';
  document.body.appendChild(el);
  let anim = null, dead = false;
  libraryEmojiMount(el, cp).then(a => {
    if (!a) return;
    if (dead) { a.destroy(); return; }
    anim = a;
    const showAnim = () => {
      if (dead) return;
      try { a.play(); } catch (e) {}
      const img = el.querySelector('img');
      if (img && el.querySelector('svg')) img.style.visibility = 'hidden';
    };
    a.addEventListener('DOMLoaded', showAnim);
    requestAnimationFrame(showAnim);
  }).catch(() => {});
  const expiresAt = Date.now() + 5000;
  const fadeT = setTimeout(() => {
    el.style.transform = 'translate(-50%,-58%) scale(1.06)';
  }, 4400);
  const killT = setTimeout(() => kill(), 5000);
  // Redundant expiry: even if a timer is throttled or dropped, the
  // interval and the CSS life animation both end the reaction.
  const watchT = setInterval(() => { if (Date.now() >= expiresAt) kill(); }, 250);
  el.addEventListener('animationend', e => { if (e.animationName === 'libReactionLife') kill(); });
  function kill() {
    if (dead) return;
    dead = true;
    clearTimeout(fadeT); clearTimeout(killT); clearInterval(watchT);
    if (anim) { try { anim.destroy(); } catch (e) {} }
    el.remove();
    if (libraryEmojiBurst && libraryEmojiBurst.el === el) libraryEmojiBurst = null;
  }
  libraryEmojiBurst = { el: el, kill: kill };
}
window.libraryEmojiFloatReaction = libraryEmojiFloatReaction;
function libraryEmojiPlayEffect(i) {
  if (!libraryPenOn) return;
  const fx = LIBRARY_EMOJI_EFFECTS[i];
  if (!fx) return;
  libraryEmojiEnsureStyles();
  libraryEmojiPopHide();
  libraryEditorPanel = null;
  libraryEditorRender();
  const old = document.getElementById('library-editor-effect');
  if (old) old.remove();
  if (libraryEmojiEffectTimer) clearTimeout(libraryEmojiEffectTimer);
  const wrap = document.createElement('div');
  wrap.id = 'library-editor-effect';
  const sidePanel = document.getElementById('library-side-panel') || document.getElementById('mushaf-side-bar');
  const sideInset = sidePanel ? Math.max(0, innerWidth - sidePanel.getBoundingClientRect().left) : 0;
  wrap.style.cssText = 'position:fixed;inset:0;right:' + sideInset + 'px;z-index:202;pointer-events:none;overflow:hidden';
  document.body.appendChild(wrap);
  const ring = document.createElement('div');
  ring.style.cssText = 'position:absolute;left:50%;top:42%;width:14px;height:14px;border-radius:50%;border:3px solid rgba(14,77,69,.35);pointer-events:none;animation:libBurstRing 1.1s ease-out forwards';
  wrap.appendChild(ring);
  for (let n = 0; n < 20; n++) {
    const img = document.createElement('img');
    img.src = libraryEmojiImgUrl(fx[0], 128);
    img.alt = ''; img.draggable = false;
    const size = 22 + Math.random() * 34;
    img.style.cssText = 'position:absolute;top:-12%;left:' + (2 + Math.random() * 92) + '%;width:' + size + 'px;height:' + size + 'px;pointer-events:none;will-change:transform,opacity;--sway:' + ((Math.random() * 90) - 45) + 'px;--rot:' + ((Math.random() * 140) - 70) + 'deg;animation:libRainFall ' + (2.4 + Math.random() * 1.6) + 's linear ' + (n * 0.11 + Math.random() * 0.16) + 's forwards;opacity:0';
    wrap.appendChild(img);
  }
  for (let n = 0; n < 7; n++) {
    setTimeout(() => {
      if (!wrap.isConnected) return;
      const el = document.createElement('div');
      const s = 54 + Math.random() * 44;
      el.style.cssText = 'position:absolute;bottom:-90px;left:' + (4 + Math.random() * 84) + '%;width:' + s + 'px;height:' + s + 'px;pointer-events:none;animation:libFloatUp 2.9s ease-in forwards';
      el.innerHTML = '<img src="' + libraryEmojiImgUrl(fx[0], 512) + '" alt="" draggable="false" style="position:absolute;inset:0;width:100%;height:100%">';
      wrap.appendChild(el);
      let anim = null;
      libraryEmojiMount(el, fx[0]).then(a => {
        if (!a) return;
        anim = a;
        const img = el.querySelector('img');
        if (img) img.style.visibility = 'hidden';
      }).catch(() => {});
      setTimeout(() => { if (anim) { try { anim.destroy(); } catch (e) {} } el.remove(); }, 3000);
    }, n * 160);
  }
  libraryEmojiEffectTimer = setTimeout(() => { wrap.remove(); libraryEmojiEffectTimer = null; }, 4600);
}
window.libraryEmojiPlayEffect = libraryEmojiPlayEffect;

function libraryEditorDrawShape(ctx, x0, y0, x1, y1) {
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = libraryEditorOpacity;
  ctx.strokeStyle = libraryPenColor; ctx.lineWidth = Math.max(2, libraryPenWidth);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const w = x1 - x0, h = y1 - y0;
  const lx = Math.min(x0, x1), ty = Math.min(y0, y1), aw = Math.abs(w), ah = Math.abs(h);
  const cx = lx + aw / 2, cy = ty + ah / 2;
  // Brackets, thumbs up, cloud, heart and crescent keep their exact
  // icon outline, scaled
  // into the dragged box; the stroke width is corrected for the scale
  // so it still matches the pen thickness on screen.
  const strokeIcon = d => {
    ctx.save(); ctx.translate(lx, ty); ctx.scale(Math.max(aw, 1) / 24, Math.max(ah, 1) / 24);
    ctx.lineWidth = Math.max(2, libraryPenWidth) / Math.max((aw + ah) / 48, 0.05);
    ctx.stroke(new Path2D(d)); ctx.restore(); ctx.beginPath();
  };
  const fillDot = (dx, dy, r) => { ctx.fillStyle = libraryPenColor; ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); };
  ctx.beginPath();
  if (libraryEditorShape === 'circle') ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
  else if (libraryEditorShape === 'square') { const s = Math.max(Math.abs(w), Math.abs(h)); ctx.rect(x0, y0, Math.sign(w || 1) * s, Math.sign(h || 1) * s); }
  else if (libraryEditorShape === 'triangle') { ctx.moveTo((x0 + x1) / 2, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); }
  else if (libraryEditorShape === 'diamond') { ctx.moveTo((x0 + x1) / 2, y0); ctx.lineTo(x1, (y0 + y1) / 2); ctx.lineTo((x0 + x1) / 2, y1); ctx.lineTo(x0, (y0 + y1) / 2); ctx.closePath(); }
  else if (libraryEditorShape === 'rounded') ctx.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(w), Math.abs(h), 14);
  else if (libraryEditorShape === 'rect') ctx.rect(x0, y0, w, h);
  else if (libraryEditorShape === 'arrow') {
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    const a = Math.atan2(y1 - y0, x1 - x0);
    ctx.moveTo(x1, y1); ctx.lineTo(x1 - 16 * Math.cos(a - 0.45), y1 - 16 * Math.sin(a - 0.45));
    ctx.moveTo(x1, y1); ctx.lineTo(x1 - 16 * Math.cos(a + 0.45), y1 - 16 * Math.sin(a + 0.45));
  } else if (libraryEditorShape === 'block') {
    const dir = w >= 0 ? 1 : -1, head = Math.min(Math.abs(w) * 0.4, 40);
    ctx.moveTo(x0, y0 + h * 0.3); ctx.lineTo(x1 - dir * head, y0 + h * 0.3); ctx.lineTo(x1 - dir * head, y0);
    ctx.lineTo(x1, (y0 + y1) / 2); ctx.lineTo(x1 - dir * head, y1); ctx.lineTo(x1 - dir * head, y0 + h * 0.7);
    ctx.lineTo(x0, y0 + h * 0.7); ctx.closePath();
  } else if (libraryEditorShape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1;
      const px = cx + Math.cos(a) * aw / 2 * r, py = cy + Math.sin(a) * ah / 2 * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  } else if (libraryEditorShape === 'tick') {
    ctx.moveTo(lx + aw * 0.06, ty + ah * 0.55); ctx.lineTo(lx + aw * 0.38, ty + ah * 0.88); ctx.lineTo(lx + aw * 0.96, ty + ah * 0.12);
  } else if (libraryEditorShape === 'cross') {
    ctx.moveTo(lx + aw * 0.1, ty + ah * 0.1); ctx.lineTo(lx + aw * 0.9, ty + ah * 0.9);
    ctx.moveTo(lx + aw * 0.9, ty + ah * 0.1); ctx.lineTo(lx + aw * 0.1, ty + ah * 0.9);
  } else if (libraryEditorShape === 'line') {
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  } else if (libraryEditorShape === 'arrow-right') {
    const dir = w >= 0 ? 1 : -1, head = Math.min(30, Math.max(12, ah * 0.5));
    ctx.moveTo(x0, cy); ctx.lineTo(x1, cy);
    ctx.moveTo(x1, cy); ctx.lineTo(x1 - dir * head, cy - head * 0.75);
    ctx.moveTo(x1, cy); ctx.lineTo(x1 - dir * head, cy + head * 0.75);
  } else if (libraryEditorShape === 'bracket') {
    strokeIcon('M15 4h-3a3 3 0 00-3 3v2a3 3 0 01-3 3 3 3 0 013 3v2a3 3 0 003 3h3');
  } else if (libraryEditorShape === 'bracket-right') {
    strokeIcon('M9 4h3a3 3 0 013 3v2a3 3 0 003 3 3 3 0 00-3 3v2a3 3 0 01-3 3H9');
  } else if (libraryEditorShape === 'smiley') {
    ctx.ellipse(cx, cy, aw / 2, ah / 2, 0, 0, Math.PI * 2); ctx.stroke();
    fillDot(cx - aw * 0.17, cy - ah * 0.12, Math.max(2, Math.min(aw, ah) * 0.045));
    fillDot(cx + aw * 0.17, cy - ah * 0.12, Math.max(2, Math.min(aw, ah) * 0.045));
    ctx.ellipse(cx, cy + ah * 0.04, aw * 0.27, ah * 0.24, 0, Math.PI * 0.15, Math.PI * 0.85);
  } else if (libraryEditorShape === 'thumbs') {
    strokeIcon('M7 21V10M7 10l4-7c1.6 0 2.5 1.2 2.3 2.8L12.7 9H19a2 2 0 012 2.4l-1.2 7A2 2 0 0117.8 20H7M4 10h3v11H4z');
  } else if (libraryEditorShape === 'exclaim') {
    ctx.moveTo(cx, ty + ah * 0.04); ctx.lineTo(cx, ty + ah * 0.66); ctx.stroke();
    fillDot(cx, ty + ah * 0.88, Math.max(2.5, Math.min(aw, ah) * 0.07));
  } else if (libraryEditorShape === 'question') {
    ctx.moveTo(lx + aw * 0.22, ty + ah * 0.3);
    ctx.bezierCurveTo(lx + aw * 0.22, ty + ah * 0.02, lx + aw * 0.8, ty + ah * 0.02, lx + aw * 0.8, ty + ah * 0.27);
    ctx.bezierCurveTo(lx + aw * 0.8, ty + ah * 0.48, cx, ty + ah * 0.46, cx, ty + ah * 0.64);
    ctx.stroke();
    fillDot(cx, ty + ah * 0.88, Math.max(2.5, Math.min(aw, ah) * 0.07));
  } else if (libraryEditorShape === 'cloud') {
    strokeIcon('M7 18a4 4 0 01-.6-7.95A5.5 5.5 0 0117 8.6 4.2 4.2 0 0117.5 18z');
  } else if (libraryEditorShape === 'oval') {
    ctx.ellipse(cx, cy, aw / 2, Math.min(ah / 2, aw * 0.34), 0, 0, Math.PI * 2);
  } else if (libraryEditorShape === 'heart') {
    strokeIcon('M12 20s-7-4.6-9.3-9A5.2 5.2 0 0112 6.4 5.2 5.2 0 0121.3 11C19 15.4 12 20 12 20z');
  } else if (libraryEditorShape === 'underline') {
    // Drag across a word or line; the mark is the line underneath it,
    // along the bottom of the dragged box.
    ctx.moveTo(lx, ty + ah); ctx.lineTo(lx + aw, ty + ah);
  } else if (libraryEditorShape === 'crescent') {
    strokeIcon('M20 14.5A8.5 8.5 0 1110.5 4a7 7 0 009.5 10.5z');
  } else if (libraryEditorShape === 'pentagon' || libraryEditorShape === 'hexagon') {
    const n = libraryEditorShape === 'pentagon' ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n;
      const px = cx + Math.cos(a) * aw / 2, py = cy + Math.sin(a) * ah / 2;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  } else if (libraryEditorShape === 'double-arrow') {
    const head = Math.min(30, Math.max(12, ah * 0.5));
    ctx.moveTo(lx, cy); ctx.lineTo(lx + aw, cy);
    ctx.moveTo(lx, cy); ctx.lineTo(lx + head, cy - head * 0.75);
    ctx.moveTo(lx, cy); ctx.lineTo(lx + head, cy + head * 0.75);
    ctx.moveTo(lx + aw, cy); ctx.lineTo(lx + aw - head, cy - head * 0.75);
    ctx.moveTo(lx + aw, cy); ctx.lineTo(lx + aw - head, cy + head * 0.75);
  } else if (libraryEditorShape === 'curved-arrow') {
    ctx.moveTo(lx + aw * 0.08, ty + ah * 0.92);
    ctx.quadraticCurveTo(lx + aw * 0.1, ty + ah * 0.15, lx + aw * 0.78, ty + ah * 0.2);
    const head = Math.min(34, Math.max(14, Math.min(aw, ah) * 0.32));
    ctx.moveTo(lx + aw * 0.78, ty + ah * 0.2); ctx.lineTo(lx + aw * 0.78 - head * 0.9, ty + ah * 0.2 - head * 0.55);
    ctx.moveTo(lx + aw * 0.78, ty + ah * 0.2); ctx.lineTo(lx + aw * 0.78 - head * 0.25, ty + ah * 0.2 + head * 0.85);
  } else if (libraryEditorShape === 'double-curved') {
    // Double curved follows the drag itself (Majid 2026-12-20): the
    // start point carries one arrowhead and the end point the other,
    // whichever way he drags - from below, from the top, or from the
    // sides. The arc bows to the left of the drag direction, and
    // both arrowheads follow the arc tangent at their tip, pointing
    // outward to the start and end points.
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.max(Math.hypot(dx, dy), 1);
    const nx = dy / len, ny = -dx / len;
    const bow = len * 0.6;
    const controlX = (x0 + x1) / 2 + nx * bow;
    const controlY = (y0 + y1) / 2 + ny * bow;
    const head = Math.min(34, Math.max(9, len * 0.24));
    const arrowHead = (tx, ty) => {
      const angle = Math.atan2(ty - controlY, tx - controlX);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - head * Math.cos(angle - 0.5), ty - head * Math.sin(angle - 0.5));
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - head * Math.cos(angle + 0.5), ty - head * Math.sin(angle + 0.5));
    };
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(controlX, controlY, x1, y1);
    arrowHead(x0, y0);
    arrowHead(x1, y1);
  } else if (libraryEditorShape === 'curved-left' || libraryEditorShape === 'top-left'
      || libraryEditorShape === 'top-right') {
    // New arrows (Majid 2026-12-20): geometry comes from the dragged
    // box, like the existing curved arrow, so the named direction
    // holds whichever way the drag goes and at any size. Arrowheads
    // follow the curve tangent at the tip.
    const head = Math.min(34, Math.max(11, Math.min(aw, ah) * 0.34), Math.max(11, aw * 0.42));
    const arrowHead = (tx, ty, angle) => {
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - head * Math.cos(angle - 0.5), ty - head * Math.sin(angle - 0.5));
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - head * Math.cos(angle + 0.5), ty - head * Math.sin(angle + 0.5));
    };
    if (libraryEditorShape === 'curved-left') {
      // Mirror of Curved arrow: starts bottom right, head points left.
      const ex = lx + aw * 0.22, ey = ty + ah * 0.2;
      ctx.moveTo(lx + aw * 0.92, ty + ah * 0.92);
      ctx.quadraticCurveTo(lx + aw * 0.9, ty + ah * 0.15, ex, ey);
      arrowHead(ex, ey, Math.atan2(ey - (ty + ah * 0.15), ex - (lx + aw * 0.9)));
    } else {
      // Top to left / Top to right: starts along the top side, curves
      // down to the left or right, head pointing down at the end.
      const dir = libraryEditorShape === 'top-right' ? 1 : -1;
      const sx = cx - dir * aw * 0.32, ex = cx + dir * aw * 0.32, ey = ty + ah * 0.82;
      ctx.moveTo(sx, ty + ah * 0.08);
      ctx.bezierCurveTo(cx - dir * aw * 0.05, ty + ah * 0.08, ex, ty + ah * 0.35, ex, ey);
      arrowHead(ex, ey, Math.PI / 2);
    }
  } else if (libraryEditorShape === 'speech') {
    strokeIcon('M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1h-8l-5 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z');
  } else if (libraryEditorShape === 'circle-tick') {
    ctx.ellipse(cx, cy, aw / 2, ah / 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.moveTo(lx + aw * 0.3, cy + ah * 0.02); ctx.lineTo(lx + aw * 0.45, cy + ah * 0.18); ctx.lineTo(lx + aw * 0.72, cy - ah * 0.2);
  } else if (libraryEditorShape === 'circle-cross') {
    ctx.ellipse(cx, cy, aw / 2, ah / 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.moveTo(lx + aw * 0.34, ty + ah * 0.34); ctx.lineTo(lx + aw * 0.66, ty + ah * 0.66);
    ctx.moveTo(lx + aw * 0.66, ty + ah * 0.34); ctx.lineTo(lx + aw * 0.34, ty + ah * 0.66);
  } else if (libraryEditorShape === 'flag') {
    ctx.moveTo(lx + aw * 0.18, ty + ah * 0.95); ctx.lineTo(lx + aw * 0.18, ty + ah * 0.05);
    ctx.lineTo(lx + aw * 0.9, ty + ah * 0.05); ctx.lineTo(lx + aw * 0.72, ty + ah * 0.28);
    ctx.lineTo(lx + aw * 0.9, ty + ah * 0.5); ctx.lineTo(lx + aw * 0.18, ty + ah * 0.5);
  } else if (libraryEditorShape === 'book') {
    strokeIcon('M12 6c-2-1.6-4.5-2-8-2v14c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V4c-3.5 0-6 .4-8 2zM12 6v14');
  } else if (libraryEditorShape === 'sun') {
    ctx.ellipse(cx, cy, aw * 0.2, ah * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.moveTo(cx + Math.cos(a) * aw * 0.3, cy + Math.sin(a) * ah * 0.3);
      ctx.lineTo(cx + Math.cos(a) * aw * 0.48, cy + Math.sin(a) * ah * 0.48);
    }
  } else if (libraryEditorShape === 'wave') {
    ctx.moveTo(lx, cy);
    ctx.bezierCurveTo(lx + aw * 0.18, ty, lx + aw * 0.32, ty, cx, cy);
    ctx.bezierCurveTo(lx + aw * 0.68, ty + ah, lx + aw * 0.82, ty + ah, lx + aw, cy);
  } else if (libraryEditorShape === 'dashed-circle') {
    ctx.setLineDash([Math.max(5, aw * 0.09), Math.max(4, aw * 0.07)]);
    ctx.ellipse(cx, cy, aw / 2, ah / 2, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

let libraryEditorTextState = null, libraryEditorTextVvHandler = null;
// Direction of the first strong character decides the annotation
// direction: Urdu/Arabic text is typed and stamped right-to-left,
// never reversed by the canvas default LTR direction.
function libraryEditorTextIsRtl(text) {
  const m = String(text || '').match(/[A-Za-z\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/);
  return !!m && m[0].charCodeAt(0) > 0x590;
}
function libraryEditorFocusText() {
  const wrap = document.getElementById('library-editor-textbox'); if (!wrap) return;
  const ta = wrap.querySelector('textarea'); if (!ta) return;
  ta.focus({ preventScroll: true });
  try { const n = ta.value.length; ta.setSelectionRange(n, n); } catch (e) {}
}
// Zoom-style text (Majid 2026-12-17): click the page, type straight
// away, click elsewhere and the text stays. On his PC the click opened
// the box but typing went nowhere, so focus is defended: the opening
// pointerdown is prevented, focus is re-asserted after the click, and
// any key pressed while the box is open is routed into it.
document.addEventListener('keydown', e => {
  if (!libraryEditorTextState) return;
  const wrap = document.getElementById('library-editor-textbox'); if (!wrap) return;
  const ta = wrap.querySelector('textarea'); if (!ta) return;
  if (e.key === 'Escape') { e.preventDefault(); libraryEditorCloseText(); return; }
  if (document.activeElement === ta) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') {
    e.preventDefault();
    libraryEditorFocusText();
    const ins = e.key === 'Enter' ? '\n' : (e.key === 'Backspace' ? '' : e.key);
    if (e.key === 'Backspace') {
      const a = ta.selectionStart, b = ta.selectionEnd;
      if (a === b && a > 0) ta.setRangeText('', a - 1, b, 'end');
      else ta.setRangeText('', a, b, 'end');
    } else {
      ta.setRangeText(ins, ta.selectionStart, ta.selectionEnd, 'end');
    }
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
}, true);
function libraryEditorCloseText() {
  const el = document.getElementById('library-editor-textbox'); if (el) el.remove();
  libraryEditorTextState = null;
  if (libraryEditorTextVvHandler && window.visualViewport) { window.visualViewport.removeEventListener('resize', libraryEditorTextVvHandler); window.visualViewport.removeEventListener('scroll', libraryEditorTextVvHandler); }
  libraryEditorTextVvHandler = null;
}
// The colour bar is wider than the text box, so on a phone it ran
// off the right edge and Delete could not be tapped at all: the text
// could never be placed (Majid 2026-12-17). Keep the whole bar inside
// the visible screen by shifting only the bar, never the text box.
function libraryEditorPlaceTextBar() {
  const wrap = document.getElementById('library-editor-textbox'); if (!wrap || !libraryEditorTextState) return;
  const bar = wrap.firstElementChild; if (!bar) return;
  const v = libraryVisualRect();
  bar.style.left = '0px';
  let r = bar.getBoundingClientRect();
  if (r.right > v.x + v.w - 8) bar.style.left = (-(r.right - (v.x + v.w - 8))) + 'px';
  r = bar.getBoundingClientRect();
  if (r.left < v.x + 8) bar.style.left = ((parseFloat(bar.style.left) || 0) + (v.x + 8 - r.left)) + 'px';
  // Bar above the box, unless that leaves the top of the screen.
  r = bar.getBoundingClientRect();
  if (r.top < v.y + 4) { bar.style.bottom = 'auto'; bar.style.top = 'calc(100% + 6px)'; }
  else { bar.style.top = 'auto'; bar.style.bottom = 'calc(100% + 6px)'; }
}
// When the phone keyboard opens it covers the lower screen; lift the
// box (and its colour bar) above it instead of hiding them.
function libraryEditorKeepTextVisible() {
  const wrap = document.getElementById('library-editor-textbox'); const st = libraryEditorTextState;
  if (!wrap || !st) return;
  const v = libraryVisualRect();
  const maxY = v.y + v.h - 110;
  if (st.y > maxY) { st.y = Math.max(v.y + 48, maxY); wrap.style.top = st.y + 'px'; }
  libraryEditorPlaceTextBar();
}
function libraryEditorOpenText(x, y) {
  libraryEditorCommitText();
  const st = { x: Math.max(8, Math.min(x, innerWidth - 210)), y: Math.max(48, Math.min(y, innerHeight - 90)), color: libraryPenColor, size: 20, w: 190, h: 42 };
  libraryEditorTextState = st;
  const wrap = document.createElement('div'); wrap.id = 'library-editor-textbox';
  wrap.style.cssText = 'position:fixed;z-index:1000;left:' + st.x + 'px;top:' + st.y + 'px';
  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;bottom:calc(100% + 6px);display:flex;gap:6px;align-items:center;background:#fff;border:1px solid #ddd;border-radius:10px;padding:6px 8px;box-shadow:0 4px 14px rgba(0,0,0,.15);white-space:nowrap';
  ['#D32F2F','#0E4D45','#2563EB','#111111'].forEach(col => {
    const d = document.createElement('button'); d.type = 'button'; d.title = col;
    d.style.cssText = 'width:20px;height:20px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #ccc;background:' + col + ';cursor:pointer;padding:0';
    d.addEventListener('pointerdown', e => e.preventDefault()); d.onclick = () => { st.color = col; libraryPenColor = col; ta.style.color = col; libraryEditorFocusText(); };
    bar.appendChild(d);
  });
  const mk = (label, fn, bg, fg) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'border:0;border-radius:7px;padding:5px 9px;font-size:12px;font-weight:700;cursor:pointer;background:' + bg + ';color:' + fg; b.addEventListener('pointerdown', e => e.preventDefault()); b.onclick = fn; bar.appendChild(b); return b; };
  mk('A−', () => { st.size = Math.max(12, st.size - 2); ta.style.fontSize = st.size + 'px'; libraryEditorFocusText(); }, '#F3F4F6', '#111');
  mk('A+', () => { st.size = Math.min(44, st.size + 2); ta.style.fontSize = st.size + 'px'; libraryEditorFocusText(); }, '#F3F4F6', '#111');
  mk('Delete', () => libraryEditorCloseText(), '#fee2e2', '#b91c1c');
  // No Done button (Majid 2026-12-17): clicking outside the box, or
  // starting another text box, places the text on the page.
  const box = document.createElement('div');
  box.style.cssText = 'position:relative;width:190px;min-height:42px;box-sizing:border-box;background:rgba(255,255,255,.96);border:1.5px dashed #2563EB;border-radius:6px;padding:7px 9px';
  const handle = document.createElement('div'); handle.textContent = '⠿'; handle.title = 'Drag';
  handle.style.cssText = 'position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:#2563EB;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;cursor:move;touch-action:none;user-select:none';
  const ta = document.createElement('textarea'); ta.rows = 1; ta.placeholder = 'Type here'; ta.setAttribute('aria-label', 'Type here');
  ta.dir = 'auto';
  ta.style.cssText = 'width:100%;border:0;outline:0;resize:none;background:transparent;font:bold ' + st.size + 'px Georgia,serif;color:' + st.color + ';padding:0;margin:0;overflow:hidden';
  ta.addEventListener('input', () => {
    const rtl = libraryEditorTextIsRtl(ta.value);
    ta.dir = rtl ? 'rtl' : 'ltr';
    ta.style.textAlign = rtl ? 'right' : 'left';
    ta.style.fontFamily = rtl ? "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq',serif" : 'Georgia,serif';
    ta.style.lineHeight = rtl ? '2' : '';
    ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, st.h - 14) + 'px';
  });
  wrap.addEventListener('pointerdown', e => { if (e.target === box || e.target === ta) libraryEditorFocusText(); });
  ta.addEventListener('blur', e => {
    if (e.relatedTarget && wrap.contains(e.relatedTarget)) return;
    setTimeout(() => { if (libraryEditorTextState === st && document.activeElement !== ta) libraryEditorCommitText(); }, 120);
  });
  handle.addEventListener('pointerdown', e => {
    e.preventDefault(); const sx = e.clientX - st.x, sy = e.clientY - st.y;
    const mv = ev => { st.x = Math.max(0, Math.min(ev.clientX - sx, innerWidth - st.w - 8)); st.y = Math.max(44, Math.min(ev.clientY - sy, innerHeight - st.h - 8)); wrap.style.left = st.x + 'px'; wrap.style.top = st.y + 'px'; libraryEditorPlaceTextBar(); };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); libraryEditorFocusText(); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  });
  const grip = document.createElement('div'); grip.title = 'Drag to resize'; grip.setAttribute('aria-label', 'Resize text box');
  grip.style.cssText = 'position:absolute;right:-10px;bottom:-10px;width:22px;height:22px;border-radius:50%;background:#2563EB;color:#fff;display:flex;align-items:center;justify-content:center;cursor:nwse-resize;touch-action:none;user-select:none;box-shadow:0 2px 8px rgba(0,0,0,.25)';
  grip.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15L4 20M4 15v5h5M15 9l5-5M20 9V4h-5"/></svg>';
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sy = e.clientY, sw = box.getBoundingClientRect().width, sh = box.getBoundingClientRect().height, ss = st.size;
    const mv = ev => {
      st.w = Math.max(110, Math.min(sw + ev.clientX - sx, innerWidth - st.x - 8));
      st.h = Math.max(42, Math.min(sh + ev.clientY - sy, innerHeight - st.y - 8));
      box.style.width = st.w + 'px'; box.style.minHeight = st.h + 'px';
      // Height drag also scales the writing; width drag re-wraps it.
      st.size = Math.max(12, Math.min(60, Math.round(ss * st.h / sh)));
      ta.style.fontSize = st.size + 'px';
      ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, st.h - 14) + 'px';
      libraryEditorPlaceTextBar();
    };
    const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); libraryEditorFocusText(); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  box.appendChild(handle); box.appendChild(ta); box.appendChild(grip);
  wrap.appendChild(bar); wrap.appendChild(box);
  document.body.appendChild(wrap);
  libraryEditorPlaceTextBar();
  if (window.visualViewport) {
    libraryEditorTextVvHandler = () => libraryEditorKeepTextVisible();
    window.visualViewport.addEventListener('resize', libraryEditorTextVvHandler);
    window.visualViewport.addEventListener('scroll', libraryEditorTextVvHandler);
  }
  libraryEditorFocusText();
  requestAnimationFrame(libraryEditorFocusText);
  [0, 50, 150].forEach(ms => setTimeout(() => { if (ta.isConnected && libraryEditorTextState === st) libraryEditorFocusText(); }, ms));
}
function libraryEditorCommitText() {
  const st = libraryEditorTextState; const wrap = document.getElementById('library-editor-textbox');
  if (!st || !wrap) return;
  const ta = wrap.querySelector('textarea'); const t = (ta.value || '').trim();
  if (!t) { libraryEditorCloseText(); return; }
  const c = document.getElementById('library-pen-canvas'); if (!c) { libraryEditorCloseText(); return; }
  const ctx = libraryEditorCtx(c);
  libraryEditorSnapshot();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = libraryEditorOpacity;
  ctx.fillStyle = st.color; ctx.textBaseline = 'top';
  const boxW = (wrap.lastElementChild ? wrap.lastElementChild.getBoundingClientRect().width : 190) - 18;
  let row = 0;
  t.split('\n').forEach(part => {
    // RTL lines anchor at the right edge with canvas direction
    // 'rtl', so Urdu words keep their reading order exactly as
    // typed instead of coming out reversed.
    const rtl = libraryEditorTextIsRtl(part);
    ctx.font = 'bold ' + st.size + 'px ' + (rtl ? "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq',serif" : 'Georgia,serif');
    try { ctx.direction = rtl ? 'rtl' : 'ltr'; } catch (e) {}
    ctx.textAlign = rtl ? 'right' : 'left';
    const lineH = rtl ? Math.round(st.size * 1.9) : st.size + 4;
    const drawLine = line => {
      if (line) ctx.fillText(line, rtl ? st.x + 9 + boxW : st.x + 9, st.y + 7 + row * lineH);
      row++;
    };
    let line = '';
    part.split(/\s+/).filter(Boolean).forEach(word => {
      const test = line ? line + ' ' + word : word;
      if (line && ctx.measureText(test).width > boxW) { drawLine(line); line = word; }
      else line = test;
    });
    drawLine(line);
  });
  try { ctx.direction = 'ltr'; } catch (e) {}
  ctx.textAlign = 'left';
  libraryEditorCloseText();
  libraryEditorSave();
}
function libraryTogglePen() {
  libraryPenOn = !libraryPenOn;
  if (!libraryPenOn) { libraryPenDrawing = false; libraryLaserClear(); libraryMagnifierHide(); libraryEditorCommitText(); libraryEmojiCommit(); const fxEl = document.getElementById('library-editor-effect'); if (fxEl) fxEl.remove(); }
  libraryEditorPanel = null;
  if (libraryPenOn && libraryEditorTool === 'magnifier') libraryMagnifierCloneKey = null;
  let c = document.getElementById('library-pen-canvas');
  let bar = libraryEditorBarEl || document.getElementById('library-pen-bar');
  if (libraryPenOn && !c) {
    c = document.createElement('canvas');
    c.id = 'library-pen-canvas';
    c.style.cssText = 'position:fixed;inset:0;z-index:200;touch-action:none';
    libraryEditorApplyCursor(c);
    libraryEditorCanvasEl = c;
    document.body.appendChild(c);
    const ctx = libraryEditorSizeCanvas(c);
    let last = null, start = null, hlPoints = null, hlBefore = null;
    let shapeBefore = null, shapePoint = null, activePointerId = null;
    // Shape preview redraws from an offscreen copy of the canvas taken
    // at pointerdown, synchronously on every move. The old preview
    // reloaded a full-screen data URL image on each move: decoding
    // lagged behind the mouse, loads finished out of order, and a
    // load landing after pointerup cleared the canvas and threw on
    // the nulled start point, so the shape vanished (Majid
    // 2026-12-24: sometimes it drew, sometimes it did not).
    const drawShapePreview = () => {
      if (!start || !shapeBefore || !shapePoint) return;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.drawImage(shapeBefore, 0, 0, innerWidth, innerHeight);
      libraryEditorDrawShape(ctx, start[0], start[1], shapePoint[0], shapePoint[1]);
    };
    c.addEventListener('pointerdown', e => {
      if (!libraryPenOn) { libraryPenDrawing = false; last = null; start = null; return; }
      if (libraryEditorLoadPending) return;
      if (libraryEditorOverChrome(e.clientX, e.clientY)) { libraryPenDrawing = false; last = null; start = null; return; }
      try { c.releasePointerCapture(e.pointerId); } catch (err) {}
      if (libraryEditorPanel && libraryEditorTool !== 'magnifier') { libraryEditorPanel = null; libraryEditorRender(); }
      if (libraryEditorTool === 'pointer' || libraryEditorTool === 'spotlight') return;
      if (libraryEditorTool === 'text') {
        e.preventDefault();
        libraryEditorOpenText(e.clientX, e.clientY);
        const sx = e.clientX, sy = e.clientY;
        const mv = ev => {
          const wrap = document.getElementById('library-editor-textbox'); if (!wrap) return;
          const box = wrap.lastElementChild;
          const w = Math.max(190, Math.min(innerWidth - 24, ev.clientX - sx + 190));
          if (Math.abs(ev.clientX - sx) > 8) { box.style.width = w + 'px'; if (libraryEditorTextState) libraryEditorTextState.w = w; }
        };
        const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); libraryEditorFocusText(); };
        document.addEventListener('pointermove', mv);
        document.addEventListener('pointerup', up);
        return;
      }
      if (libraryEditorTool === 'emoji') {
        e.preventDefault();
        libraryEmojiPlace(e.clientX, e.clientY);
        return;
      }
      if (libraryEditorTool === 'laser') {
        e.preventDefault();
        libraryLaserDrawing = { color: libraryLaserColor, born: Date.now(), pts: [[e.clientX, e.clientY]] };
        libraryLaserStrokes.push(libraryLaserDrawing);
        libraryLaserKick();
        return;
      }
      if (libraryEditorTool === 'magnifier') {
        e.preventDefault();
        libraryMagnifierSetPoint(e.clientX, e.clientY, e.pointerType !== 'mouse');
        return;
      }
      libraryEditorSnapshot();
      libraryPenDrawing = true; last = [e.clientX, e.clientY]; start = [e.clientX, e.clientY];
      activePointerId = e.pointerId;
      // Capture so moves and the release keep reaching the canvas
      // even over the toolbar or outside the window edge; without
      // it a fast drag could lose its final point.
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      if (libraryEditorTool === 'shape') {
        shapeBefore = document.createElement('canvas'); shapeBefore.width = c.width; shapeBefore.height = c.height;
        shapeBefore.getContext('2d').drawImage(c, 0, 0);
        shapePoint = [e.clientX, e.clientY];
      } else if (libraryEditorTool === 'highlighter') {
        hlPoints = [[e.clientX, e.clientY]];
        hlBefore = document.createElement('canvas'); hlBefore.width = c.width; hlBefore.height = c.height;
        hlBefore.getContext('2d').drawImage(c, 0, 0);
      }
    });
    document.addEventListener('pointermove', e => { if (libraryPenDrawing && e.target !== c && e.pointerId === activePointerId) last = null; });
    c.addEventListener('pointermove', e => {
      if (libraryLaserDrawing) {
        if (!libraryPenOn) return;
        // Every coalesced point, like the pen: fast turns are
        // followed exactly instead of being cut across.
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
        (evs && evs.length ? evs : [e]).forEach(ev => {
          if (libraryEditorOverChrome(ev.clientX, ev.clientY)) {
            if (libraryLaserDrawing.pts[libraryLaserDrawing.pts.length - 1]) libraryLaserDrawing.pts.push(null);
            return;
          }
          libraryLaserDrawing.pts.push([ev.clientX, ev.clientY]);
        });
        libraryLaserKick();
        return;
      }
      if (!libraryPenOn || !libraryPenDrawing) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      if (libraryEditorOverChrome(e.clientX, e.clientY)) { last = null; return; }
      if (libraryEditorTool === 'shape') {
        // Latest coalesced point, drawn now: the preview tracks the
        // mouse/finger with no decode lag and no out-of-order loads.
        const pts = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
        const pt = pts && pts.length ? pts[pts.length - 1] : e;
        shapePoint = [pt.clientX, pt.clientY];
        last = shapePoint;
        drawShapePreview();
        return;
      }
      if (!last) { last = [e.clientX, e.clientY]; return; }
      if (libraryEditorTool === 'highlighter') {
        if (!hlPoints) hlPoints = [start];
        hlPoints.push([e.clientX, e.clientY]);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        if (hlBefore) ctx.drawImage(hlBefore, 0, 0, innerWidth, innerHeight);
        ctx.globalAlpha = libraryHighlightOpacity; ctx.strokeStyle = libraryHighlightColor;
        ctx.lineWidth = libraryHighlightWidth(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(hlPoints[0][0], hlPoints[0][1]);
        hlPoints.forEach(pt => ctx.lineTo(pt[0], pt[1]));
        ctx.stroke(); ctx.globalAlpha = 1;
        last = [e.clientX, e.clientY];
        return;
      }
      ctx.globalCompositeOperation = libraryEditorTool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.globalAlpha = libraryEditorTool === 'pen' ? libraryEditorOpacity : (libraryEditorTool === 'highlighter' ? libraryHighlightOpacity : 1);
      ctx.strokeStyle = libraryEditorTool === 'highlighter' ? libraryHighlightColor : libraryPenColor;
      ctx.lineWidth = libraryEditorTool === 'eraser' ? 26 : (libraryEditorTool === 'highlighter' ? libraryHighlightWidth() : libraryPenWidth);
      // Every coalesced point, segment by segment: fast turns are
      // followed exactly instead of being cut across.
      const evs = (libraryEditorTool === 'pen' && e.getCoalescedEvents) ? e.getCoalescedEvents() : null;
      (evs && evs.length ? evs : [e]).forEach(ev => {
        ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(ev.clientX, ev.clientY); ctx.stroke();
        last = [ev.clientX, ev.clientY];
      });
    });
    // End the stroke on document, not only on the canvas: a stroke
    // released over the right side bar never reaches the canvas, so
    // it stayed "drawing" and unsaved (Majid 2026-12-18).
    ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, e => {
      if (libraryLaserDrawing) { libraryLaserDrawing.born = Date.now(); libraryLaserDrawing = null; libraryLaserKick(); }
      if (!libraryPenDrawing) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      // Finish the shape at the exact release point before saving,
      // so a fast hold-drag-release never saves a stale preview.
      // Released over the toolbar, the last on-page point stands.
      if (libraryEditorTool === 'shape') {
        if (ev === 'pointerup' && !libraryEditorOverChrome(e.clientX, e.clientY)) shapePoint = [e.clientX, e.clientY];
        drawShapePreview();
      }
      libraryEditorSave();
      libraryPenDrawing = false; last = null; start = null; hlPoints = null; hlBefore = null;
      shapeBefore = null; shapePoint = null; activePointerId = null;
    }));
    c.addEventListener('wheel', e => { const a = document.getElementById('mushaf-page-area'); if (a) { a.scrollTop += e.deltaY; a.scrollLeft += e.deltaX; } else { window.scrollBy(e.deltaX, e.deltaY); } }, { passive: true });
    document.addEventListener('pointerdown', e => {
      if (!libraryPenOn || !libraryEditorPanel || libraryEditorTool === 'magnifier') return;
      if (e.target.closest && e.target.closest('#library-pen-bar, #library-editor-pen-flyout, #library-editor-shape-flyout, #library-editor-emoji-flyout, #library-editor-laser-flyout, #library-editor-magnifier-flyout, #library-editor-emoji-placed, button[title="Pen"]')) return;
      libraryEditorPanel = null;
      libraryEditorRender();
    }, true);
    const spot = document.createElement('div');
    spot.id = 'library-editor-spotlight';
    spot.style.cssText = 'position:fixed;inset:0;z-index:199;pointer-events:none;display:none;background:radial-gradient(circle 110px at 50% 50%, transparent 0 100px, rgba(0,0,0,.55) 115px)';
    libraryEditorSpotEl = spot;
    document.body.appendChild(spot);
    document.addEventListener('pointermove', e => {
      if (!libraryPenOn || libraryEditorTool !== 'spotlight') return;
      spot.style.background = 'radial-gradient(circle 110px at ' + e.clientX + 'px ' + e.clientY + 'px, transparent 0 100px, rgba(0,0,0,.55) 115px)';
    });
    bar = document.createElement('div');
    bar.id = 'library-pen-bar';
    libraryEditorBarEl = bar;
    bar.style.cssText = 'position:fixed;left:calc(10px/var(--bz,1));top:50%;transform:translateY(-50%);z-index:203;max-height:calc(100dvh - 24px/var(--bz,1));overflow-y:auto;background:rgba(255,255,255,.97);border:1px solid #E8E6DF;border-radius:calc(12px/var(--bz,1));box-shadow:0 6px 20px rgba(14,77,69,.14);display:flex;flex-direction:column;align-items:center;gap:calc(1px/var(--bz,1));padding:calc(4px/var(--bz,1)) calc(3px/var(--bz,1));touch-action:none';
    document.body.appendChild(bar);
    const penFly = document.createElement('div');
    penFly.id = 'library-editor-pen-flyout';
    penFly.style.cssText = 'position:fixed;left:calc(54px/var(--bz,1));top:12%;z-index:203;background:#fff;border:1px solid #DDD;border-radius:calc(12px/var(--bz,1));padding:calc(12px/var(--bz,1));box-shadow:0 6px 24px rgba(0,0,0,.18);max-width:calc(100vw - 76px/var(--bz,1))';
    document.body.appendChild(penFly);
    const shapeFly = document.createElement('div');
    shapeFly.id = 'library-editor-shape-flyout';
    shapeFly.style.cssText = 'position:fixed;left:calc(54px/var(--bz,1));top:24%;z-index:203;background:#fff;border:1px solid #DDD;border-radius:calc(12px/var(--bz,1));padding:calc(10px/var(--bz,1));box-shadow:0 6px 24px rgba(0,0,0,.18);display:none;width:calc(232px/var(--bz,1));max-width:calc(100vw - 60px/var(--bz,1));max-height:calc(100dvh - 24px/var(--bz,1));overflow-y:auto;box-sizing:border-box';
    document.body.appendChild(shapeFly);
    const laserC = document.createElement('canvas');
    laserC.id = 'library-laser-canvas';
    laserC.style.cssText = 'position:fixed;inset:0;z-index:201;pointer-events:none';
    laserC.width = Math.round(innerWidth * libraryEditorScale); laserC.height = Math.round(innerHeight * libraryEditorScale);
    laserC.style.width = innerWidth + 'px'; laserC.style.height = innerHeight + 'px';
    libraryEditorLaserEl = laserC;
    document.body.appendChild(laserC);
    const laserFly = document.createElement('div');
    laserFly.id = 'library-editor-laser-flyout';
    laserFly.style.cssText = 'position:fixed;left:calc(56px/var(--bz,1));top:42%;z-index:203;background:#fff;border:1px solid #E3E1DA;border-radius:calc(20px/var(--bz,1));padding:calc(16px/var(--bz,1));box-shadow:0 8px 28px rgba(0,0,0,.16);display:none;box-sizing:border-box';
    document.body.appendChild(laserFly);
    const emojiFly = document.createElement('div');
    emojiFly.id = 'library-editor-emoji-flyout';
    emojiFly.style.cssText = 'position:fixed;left:calc(54px/var(--bz,1));top:10%;z-index:203;background:#fff;border:1px solid #DDD;border-radius:calc(12px/var(--bz,1));padding:calc(12px/var(--bz,1)) calc(10px/var(--bz,1)) calc(10px/var(--bz,1));box-shadow:0 6px 24px rgba(0,0,0,.18);display:none;width:calc(264px/var(--bz,1));max-width:calc(100vw - 60px/var(--bz,1));max-height:calc(100dvh - 24px/var(--bz,1));overflow-y:auto;box-sizing:border-box;color:#173F39';
    document.body.appendChild(emojiFly);
  }
  if (libraryPenOn) libraryEditorLoad();
  else libraryEditorSave();
  if (c) { c.style.display = ''; c.style.pointerEvents = libraryPenOn ? (libraryEditorTool === 'pointer' ? 'none' : '') : 'none'; libraryEditorApplyCursor(c); }
  if (bar) bar.style.display = libraryPenOn ? 'flex' : 'none';
  libraryEditorRender();
}
window.libraryTogglePen = libraryTogglePen;
function libraryPenSet(v, keepOpen) { libraryPenColor = v; libraryEditorApplyCursor(document.getElementById('library-pen-canvas')); if (!keepOpen) { libraryEditorPanel = null; libraryEditorRender(); } }
window.libraryPenSet = libraryPenSet;
function libraryHighlightSet(v, keepOpen) {
  libraryHighlightColor = v;
  libraryEditorApplyCursor(document.getElementById('library-pen-canvas'));
  // The panel stays open so opacity and weight can be set in the same
  // opening; the first stroke on the page closes it and draws. While
  // the colour wheel is open there is no re-render, which would close
  // the native picker, so only the preview band is updated.
  if (keepOpen) { const b = document.getElementById('library-highlight-band'); if (b) b.style.background = v; }
  else libraryEditorRender();
}
window.libraryHighlightSet = libraryHighlightSet;
function libraryHighlightSetOpacity(v) { libraryHighlightOpacity = Math.max(0.1, Math.min(1, Number(v) / 100)); const el = document.getElementById('library-highlight-opacity-val'); if (el) el.textContent = Math.round(libraryHighlightOpacity * 100) + '%'; const b = document.getElementById('library-highlight-band'); if (b) b.style.opacity = libraryHighlightOpacity; }
window.libraryHighlightSetOpacity = libraryHighlightSetOpacity;
function libraryHighlightSetWeight(v) { libraryHighlightWeight = Math.max(8, Math.min(48, Number(v) || 30)); const el = document.getElementById('library-highlight-weight-val'); if (el) el.textContent = libraryHighlightWeight + ' pt'; const b = document.getElementById('library-highlight-band'); if (b) b.style.height = 'calc(' + libraryHighlightWeight + 'px/var(--bz,1))'; }
window.libraryHighlightSetWeight = libraryHighlightSetWeight;
// Highlighter width is one full printed line at the default 30 pt
// (Majid 2026-12-17), taken from the page on screen so it follows
// zoom; the weight slider makes it thinner or thicker than that line.
// The colour is translucent so the text underneath stays readable.
function libraryHighlightWidth() {
  const page = document.getElementById('mushaf-page-' + libraryReaderPage());
  const w = page ? page.getBoundingClientRect().width : Math.min(innerWidth, 820);
  const fullLine = Math.max(30, Math.min(64, w * 0.1));
  return fullLine * libraryHighlightWeight / 30;
}
function libraryEditorClosePanel() { libraryEditorPanel = null; libraryEditorRender(); }
function libraryEditorSetOpacity(v) { libraryEditorOpacity = Math.max(0.1, Math.min(1, Number(v) / 100)); const el = document.getElementById('library-editor-opacity-val'); if (el) el.textContent = Math.round(libraryEditorOpacity * 100) + '%'; }
window.libraryEditorSetOpacity = libraryEditorSetOpacity;
window.libraryEditorClosePanel = libraryEditorClosePanel;
function libraryPenSize(d) { libraryPenWidth = Math.max(1, Math.min(16, libraryPenWidth + d)); }
window.libraryPenSize = libraryPenSize;
function libraryPenClear() {
  libraryLaserClear(); libraryMagnifierCloneKey = null;
  if (libraryMagnifierActive()) libraryMagnifierScheduleRefresh();
  libraryEmojiDiscard();
  libraryEditorSnapshot();
  const key = libraryEditorCurrentKey || libraryEditorKey();
  libraryEditorCancelPendingStamps(t => t.key === key);
  libraryEditorGen++;
  libraryEditorClearGen[key] = (libraryEditorClearGen[key] || 0) + 1;
  libraryEditorLoadPending = null;
  libraryEditorTiles = {};
  const c = document.getElementById('library-pen-canvas');
  if (c) { const ctx = libraryEditorCtx(c); ctx.clearRect(0, 0, innerWidth, innerHeight); }
  try { localStorage.removeItem(key); } catch (e) {}
}
window.libraryPenClear = libraryPenClear;
function libraryPenButton(mushaf) {
  return '<button type="button"' + (mushaf ? ' id="library-pen-fab"' : '') + ' onclick="' + (mushaf ? 'libraryPenFabClick()' : 'libraryTogglePen()') + '"' + (mushaf ? ' onpointerdown="libraryPenFabDown(event)"' : '') + ' title="Pen" aria-label="Pen" class="' + (mushaf ? 'rounded-full cursor-pointer flex items-center justify-center' : 'library-share-btn w-10 h-10 rounded-full border cursor-pointer flex items-center justify-center') + '"' + (mushaf ? ' style="position:fixed;' + libraryPenFabStyle() + ';width:48px;height:48px;border:none;background:#0E4D45;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:202;touch-action:none"' : '')  + '>' + libraryFluentIcon('pen', 24) + '</button>';
}
// Right side panel for every library view except the Mushaf/Qaida reader
// (which has its own side bar) and the Library home folders page, where
// the right strip is not needed (Majid 2026-12-19): the editor tools live
// in its slot, exactly like the Mushaf side bar (Majid 2026-12-19: editor
// and side panel in Kalimas, Duas, all Library). On the home page only the
// movable pen button remains, and the editor toolbar floats when opened.
// The pen button itself is NOT fixed in the panel: it is the same movable
// button as the Mushaf one, resting at the left-bottom and draggable
// anywhere, its place remembered (Majid 2026-12-19). The Noble Quran
// surah view uses the same movable pen outside the player pill
// (Majid 2026-12-26).
// Below the editor slot the panel carries the same controls as the Mushaf
// side bar (Majid 2026-12-19: page chevrons, eye and zoom in Duas,
// Kalimas, Hadith and the rest): a number box with the plain total under
// it, chevrons that tap to the previous/next card or ayah and scroll
// while held, an eye that blurs the cards, and zoom in/out for the cards.
// The panel, pen and editor keep their fixed size under zoom.
function libraryPanelLabel() {
  const labels = { duas: 'dua', kalimas: 'kalima', hadith: 'hadith', wudu: 'step', salah: 'step', list: 'surah', surah: 'ayah', juz: 'surah', prophets: 'story', 'prophet-story': 'story' };
  return labels[LibraryState.view] || 'card';
}
function libraryPanelItems() {
  const main = document.getElementById('main-dynamic-content');
  if (!main) return [];
  const selectors = {
    list: '#library-surah-grid > button',
    surah: '[id^="library-ayah-"]',
    juz: 'button[onclick^="libraryOpenSurah"]',
    prophets: '.qs-prop-card',
    'prophet-story': '.qs-prop-scard',
    taleem: '.qs-taleem-group',
    'taleem-group': '.qs-taleem-topic',
    'taleem-topic': '.qs-taleem-scard',
    seerat: '.qs-seerat-grade',
    'seerat-grade': '.qs-seerat-topic',
    'seerat-topic': '.qs-seerat-scard'
  };
  const sel = selectors[LibraryState.view] || '[data-library-card]';
  const items = Array.from(main.querySelectorAll(sel)).filter(el => el.getClientRects().length && getComputedStyle(el).display !== 'none');
  items.forEach(el => { el.dataset.libraryPanelItem = '1'; });
  return items;
}
function libraryPanelCurrent(items) {
  if (!items.length) return 0;
  if (items[0].hasAttribute('data-full-ayah')) {
    // Inline ayahs share lines, so the current one is the last ayah
    // whose start has reached the reading line near the top.
    let current = 1;
    for (let i = 0; i < items.length; i++) {
      const rects = items[i].getClientRects();
      for (const r of rects) {
        if (r.top <= 40 && r.bottom >= 40) return i + 1;
      }
      if (items[i].getBoundingClientRect().top <= 40) current = i + 1;
    }
    return current;
  }
  const idx = items.findIndex(el => el.getBoundingClientRect().bottom > 120);
  return (idx === -1 ? items.length - 1 : idx) + 1;
}
// Library cards (Kalimas, Duas, Hadith, Wudu, Salah) keep one fixed PC
// layout, like a Mushaf page (Majid 2026-12-19): the card is always laid
// out 768px wide, so a line holds the same words on phone and PC. On a
// narrow screen the whole card is scaled down to fit, and the panel zoom
// only scales that fixed layout up or down; it never re-wraps the text.
const LIBRARY_CARD_DESIGN_WIDTH = 768;
// The copied card image is always exactly 1024px wide (Majid 2026-12-19),
// on phone and PC and at any zoom; only its height varies with the card.
const LIBRARY_CARD_IMAGE_WIDTH = 1024;
const LIBRARY_CARD_VIEWS = ['duas', 'kalimas', 'hadith', 'wudu', 'salah', 'prophet-story', 'taleem-topic', 'seerat-topic'];
function libraryPanelZoomValue() { return LibraryState.panelZoom[LibraryState.view] || 1; }
function libraryPanelBlurred() { return !!LibraryState.panelBlurred[LibraryState.view]; }
function libraryPanelSyncPosition(items) {
  const input = document.getElementById('library-panel-input');
  const total = document.getElementById('library-panel-total');
  if (!input || !total) return;
  const list = items || libraryPanelItems();
  if (LibraryState.view === 'prophet-story') {
    if (input.dataset.editing !== '1') input.value = LibraryState.prophetStory + 1;
    input.max = LIBRARY_PROPHETS.length;
    total.textContent = LIBRARY_PROPHETS.length;
    return;
  }
  if (LibraryState.view === 'taleem-topic') {
    if (input.dataset.editing !== '1') input.value = LibraryState.taleemTopic;
    input.max = libraryTaleemGroupMeta(LibraryState.taleemGroup).count;
    total.textContent = libraryTaleemGroupMeta(LibraryState.taleemGroup).count;
    return;
  }
  if (LibraryState.view === 'taleem') {
    if (input.dataset.editing !== '1') input.value = list.length ? libraryPanelCurrent(list) : 0;
    input.max = list.length;
    total.textContent = 115;
    return;
  }
  if (LibraryState.view === 'seerat-topic') {
    if (input.dataset.editing !== '1') input.value = LibraryState.seeratTopic;
    input.max = librarySeeratGradeMeta(LibraryState.seeratGrade).count;
    total.textContent = librarySeeratGradeMeta(LibraryState.seeratGrade).count;
    return;
  }
  if (LibraryState.view === 'seerat') {
    if (input.dataset.editing !== '1') input.value = list.length ? libraryPanelCurrent(list) : 0;
    input.max = list.length;
    total.textContent = 35;
    return;
  }
  if (input.dataset.editing !== '1') input.value = (input.dataset.goValue && Date.now() - Number(input.dataset.goAt || 0) < 2000) ? input.dataset.goValue : (list.length ? libraryPanelCurrent(list) : 0);
  input.max = list.length;
  total.textContent = list.length;
}
function libraryPanelSync() {
  if (!document.getElementById('library-side-panel')) return;
  const items = libraryPanelItems();
  const zoom = libraryPanelZoomValue();
  const blurred = libraryPanelBlurred();
  const fullPage = LibraryState.view === 'surah'
    ? document.querySelector('.library-mushaf-frame') : null;
  if (fullPage) {
    // Zoom and eye-blur the whole flowing page once. Applying zoom to
    // every inline ayah span would break the justified mushaf flow.
    fullPage.style.zoom = zoom === 1 ? '' : zoom;
    fullPage.style.transition = 'filter .25s ease';
    fullPage.style.filter = blurred ? 'blur(14px)' : '';
  }
  items.forEach(el => {
    if (fullPage) return;
    if (el.hasAttribute('data-library-card')) {
      // The fit-to-screen scale is in styles.css (container units), so
      // resizing or rotating keeps the same fixed layout; this variable
      // is only the reader's zoom on top of that fit.
      el.style.setProperty('--qs-card-zoom', String(zoom));
      if (window.CSS && CSS.supports && CSS.supports('zoom', 'calc(100cqw / 768px)')) {
        el.style.zoom = '';
      } else {
        const parent = el.parentElement;
        const avail = parent ? parent.clientWidth : LIBRARY_CARD_DESIGN_WIDTH;
        const fit = Math.min(1, Math.max(0.2, avail / LIBRARY_CARD_DESIGN_WIDTH));
        el.style.zoom = fit * zoom;
      }
    } else {
      el.style.zoom = zoom === 1 ? '' : zoom;
    }
    el.style.transition = 'filter .25s ease';
    el.style.filter = blurred ? 'blur(14px)' : '';
  });
  const btn = document.getElementById('library-panel-eye-btn');
  if (btn) {
    const svg = btn.querySelector('svg');
    if (svg) svg.innerHTML = blurred ? LIBRARY_EYE_OFF : LIBRARY_EYE_OPEN;
    btn.style.background = blurred ? '#0E4D45' : 'transparent';
    btn.style.color = blurred ? '#fff' : '#55625C';
    btn.title = blurred ? 'Show page' : 'Hide page';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', blurred ? 'true' : 'false');
  }
  libraryPanelSyncPosition(items);
}
window.libraryPanelSync = libraryPanelSync;
let __libraryPanelResizeRaf = false;
window.addEventListener('resize', function () {
  if (__libraryPanelResizeRaf) return;
  __libraryPanelResizeRaf = true;
  requestAnimationFrame(() => {
    __libraryPanelResizeRaf = false;
    if (document.getElementById('library-side-panel')) libraryPanelSync();
  });
});
let __libraryPanelScrollRaf = false;
window.addEventListener('scroll', function () {
  if (__libraryPanelScrollRaf) return;
  __libraryPanelScrollRaf = true;
  requestAnimationFrame(() => {
    __libraryPanelScrollRaf = false;
    if (document.getElementById('library-side-panel')) libraryPanelSyncPosition();
  });
}, { passive: true });
function libraryPanelGo(n, behavior) {
  if (LibraryState.view === 'taleem-topic') {
    libraryOpenTaleemTopic(n);
    return;
  }
  if (LibraryState.view === 'seerat-topic') {
    libraryOpenSeeratTopic(n);
    return;
  }
  if (LibraryState.view === 'prophet-story') {
    libraryOpenProphetStory(Math.min(LIBRARY_PROPHETS.length, Math.max(1, Math.round(Number(n) || 1))) - 1);
    return;
  }
  const items = libraryPanelItems();
  if (!items.length) return;
  const target = Math.min(items.length, Math.max(1, Math.round(Number(n) || 1)));
  const el = items[target - 1];
  const input = document.getElementById('library-panel-input');
  if (input) { input.value = target; input.dataset.goValue = String(target); input.dataset.goAt = String(Date.now()); }
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12);
  window.scrollTo({ top: top, behavior: behavior || (Math.abs(top - window.scrollY) > window.innerHeight * 2 ? 'auto' : 'smooth') });
}
window.libraryPanelGo = libraryPanelGo;
function libraryPanelStep(dir) {
  if (LibraryState.view === 'taleem-topic') {
    libraryPanelGo(LibraryState.taleemTopic + dir);
    return;
  }
  if (LibraryState.view === 'seerat-topic') {
    libraryPanelGo(LibraryState.seeratTopic + dir);
    return;
  }
  if (LibraryState.view === 'prophet-story') {
    libraryPanelGo(LibraryState.prophetStory + 1 + dir);
    return;
  }
  const items = libraryPanelItems();
  if (!items.length) return;
  libraryPanelGo(libraryPanelCurrent(items) + dir, 'smooth');
}
window.libraryPanelStep = libraryPanelStep;
// Hold a chevron to keep scrolling, a tap moves one card or ayah, exactly
// like the Mushaf side bar chevrons.
let __libraryPanelHold = null;
function libraryPanelHoldStart(dir, e) {
  if (e) e.preventDefault();
  libraryPanelHoldStop(false);
  const state = { dir: dir, held: false, timer: null, raf: null };
  __libraryPanelHold = state;
  state.timer = setTimeout(() => {
    state.held = true;
    const started = performance.now();
    const step = () => {
      if (__libraryPanelHold !== state) return;
      const speed = Math.min(44, 16 + (performance.now() - started) / 45);
      window.scrollBy(0, dir * speed);
      state.raf = requestAnimationFrame(step);
    };
    step();
  }, 200);
}
window.libraryPanelHoldStart = libraryPanelHoldStart;
function libraryPanelHoldStop(tap) {
  const state = __libraryPanelHold; if (!state) return;
  __libraryPanelHold = null;
  clearTimeout(state.timer);
  if (state.raf) cancelAnimationFrame(state.raf);
  if (tap && !state.held) libraryPanelStep(state.dir);
}
window.libraryPanelHoldStop = libraryPanelHoldStop;
function libraryPanelToggleBlur() {
  LibraryState.panelBlurred[LibraryState.view] = !LibraryState.panelBlurred[LibraryState.view];
  libraryPanelSync();
}
window.libraryPanelToggleBlur = libraryPanelToggleBlur;
function libraryPanelZoom(delta) {
  const items = libraryPanelItems();
  const current = libraryPanelCurrent(items);
  const maxZoom = LIBRARY_CARD_VIEWS.includes(LibraryState.view) ? 2.8 : 1.8;
  const oldZoom = libraryPanelZoomValue() || 1;
  const zoom = Math.min(maxZoom, Math.max(0.6, Math.round((oldZoom + delta) * 10) / 10));
  LibraryState.panelZoom[LibraryState.view] = zoom;
  libraryPanelSync();
  if (LIBRARY_CARD_VIEWS.includes(LibraryState.view) && items.length && items[0].parentElement) {
    const list = items[0].parentElement;
    list.scrollLeft = Math.max(0, (list.scrollWidth - list.clientWidth) / 2);
  }
  // Keep the card being read at the top after the size change, unless the
  // reader is still at the very top of the folder.
  if (window.scrollY > 40 && current >= 1) {
    const el = libraryPanelItems()[current - 1];
    if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12), behavior: 'auto' });
  }
  if (zoom !== oldZoom && typeof libraryEditorZoomRescale === 'function') {
    const el2 = current >= 1 ? libraryPanelItems()[current - 1] : null;
    libraryEditorZoomRescale(zoom / oldZoom, el2 ? el2.getBoundingClientRect().top : innerHeight / 2);
  }
}
window.libraryPanelZoom = libraryPanelZoom;
function libraryPanelTotalHint() {
  const view = LibraryState.view;
  if (view === 'duas') return LIBRARY_DUAS.length;
  if (view === 'kalimas') return LIBRARY_KALIMAS.length;
  if (view === 'hadith') return LIBRARY_HADITH.length;
  if (view === 'prophets') return LIBRARY_PROPHETS.length;
  if (view === 'prophet-story') return LIBRARY_PROPHETS.length;
  if (view === 'taleem') return 115;
  if (view === 'taleem-group' || view === 'taleem-topic') return libraryTaleemGroupMeta(LibraryState.taleemGroup).count;
  if (view === 'seerat') return 35;
  if (view === 'seerat-grade' || view === 'seerat-topic') return librarySeeratGradeMeta(LibraryState.seeratGrade).count;
  if (view === 'wudu') return (LibraryState.wuduTab === 'women' ? LIBRARY_WUDU_WOMEN : LIBRARY_WUDU_MEN).length;
  if (view === 'salah') return (LibraryState.salahTab === 'women' ? LIBRARY_SALAH_WOMEN : LIBRARY_SALAH_MEN).length;
  if (view === 'list') return 114;
  if (view === 'juz') return Object.keys(LIBRARY_JUZ[LibraryState.juz - 1] || {}).length;
  if (view === 'surah' && LibraryState.data) {
    const surah = LibraryState.data.surahs[LibraryState.surah - 1];
    if (surah) return surah.ayahs.length;
  }
  return '';
}
function librarySidePanel() {
  if (LibraryState.shareMode) return '';
  if (LibraryState.view === 'mushaf' || LibraryState.view === 'qaida' || LibraryState.view === 'qaida2' || LibraryState.view === 'ahsanul') return '';
  if (LibraryState.view === 'home' || LibraryState.view === 'qaida-folders') return libraryPenButton(true);
  const label = libraryPanelLabel();
  const blurred = libraryPanelBlurred();
  const btnStyle = 'width:calc(44px/var(--bz,1));height:calc(44px/var(--bz,1));border:none;border-radius:calc(12px/var(--bz,1));background:transparent;color:#55625C;display:flex;align-items:center;justify-content:center;cursor:pointer';
  const sideBtn = (onclick, title, path) => '<button type="button" onclick="' + onclick + '" title="' + title + '" aria-label="' + title + '" style="' + btnStyle + '"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg></button>';
  const holdBtn = (dir, title, path) => '<button type="button" onpointerdown="libraryPanelHoldStart(' + dir + ',event)" onpointerup="libraryPanelHoldStop(true)" onpointerleave="libraryPanelHoldStop(false)" onpointercancel="libraryPanelHoldStop(false)" oncontextmenu="return false" title="' + title + '" aria-label="' + title + '" style="' + btnStyle + ';touch-action:none;user-select:none;-webkit-user-select:none"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg></button>';
  return '<div id="library-side-panel" style="--bz:' + libraryPenFabZoom() + ';position:fixed;right:0;top:0;bottom:0;z-index:201;width:clamp(calc(52px/var(--bz,1)),calc(14vw/var(--bz,1)),calc(60px/var(--bz,1)));background:#fff;border-left:1px solid #E8E6DF;display:flex;flex-direction:column;align-items:center;overflow-y:auto;scrollbar-width:none;gap:calc(6px/var(--bz,1));padding-top:calc(8px + env(safe-area-inset-top));padding-bottom:calc(28px/var(--bz,1) + env(safe-area-inset-bottom))">'
    + '<div id="mushaf-editor-slot" style="margin-top:auto;display:flex;flex-direction:column;align-items:center"></div>'
    + '<div id="mushaf-editor-divider" style="display:none;width:calc(28px/var(--bz,1));border-top:1px solid #ECE9E2;margin:calc(8px/var(--bz,1)) 0"></div>'
    + '<style>#library-panel-input::-webkit-outer-spin-button,#library-panel-input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}</style>'
    + '<input id="library-panel-input" type="number" min="1" value="1" oninput="this.dataset.editing=\'1\'" onblur="this.dataset.editing=\'\';libraryPanelSyncPosition()" onchange="this.dataset.editing=\'\';libraryPanelGo(this.value)" aria-label="Go to ' + label + '" title="Go to ' + label + '" style="width:clamp(calc(34px/var(--bz,1)),calc(10vw/var(--bz,1)),calc(44px/var(--bz,1)));text-align:center;padding:calc(7px/var(--bz,1)) 0;border:1px solid #E8E6DF;border-radius:calc(10px/var(--bz,1));font-size:clamp(calc(12px/var(--bz,1)),calc(3.6vw/var(--bz,1)),calc(14px/var(--bz,1)));background:#fff;box-sizing:border-box;-moz-appearance:textfield;appearance:textfield">'
    + '<div id="library-panel-total" style="color:#8A938E;font-size:calc(12px/var(--bz,1));margin-bottom:calc(6px/var(--bz,1));text-align:center;width:100%">' + libraryPanelTotalHint() + '</div>'
    + holdBtn(-1, 'Previous ' + label + ' (hold to scroll)', '<path d="M6 15l6-6 6 6"/>')
    + holdBtn(1, 'Next ' + label + ' (hold to scroll)', '<path d="M6 9l6 6 6-6"/>')
    + '<div style="width:calc(28px/var(--bz,1));border-top:1px solid #ECE9E2;margin:calc(8px/var(--bz,1)) 0"></div>'
    + '<button type="button" id="library-panel-eye-btn" onclick="libraryPanelToggleBlur()" title="' + (blurred ? 'Show page' : 'Hide page') + '" aria-label="' + (blurred ? 'Show page' : 'Hide page') + '" aria-pressed="' + (blurred ? 'true' : 'false') + '" style="' + btnStyle + ';background:' + (blurred ? '#0E4D45' : 'transparent') + ';color:' + (blurred ? '#fff' : '#55625C') + '"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="currentColor">' + (blurred ? LIBRARY_EYE_OFF : LIBRARY_EYE_OPEN) + '</svg></button>'
    + sideBtn('libraryPanelZoom(0.1)', 'Zoom in', '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M11 8v6M8 11h6"/>')
    + sideBtn('libraryPanelZoom(-0.1)', 'Zoom out', '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6"/>')
    + '</div>'
    + libraryPenButton(true);
}
function libraryShareButton() {
  if (LibraryState.shareMode) return '';
  return '<button type="button" onclick="libraryShare()" title="Share" aria-label="Share" class="library-share-btn w-10 h-10 rounded-full border cursor-pointer flex items-center justify-center"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8.59 13.51l6.83 3.98m-.01-10.98l-6.82 3.98M21 5a3 3 0 11-6 0 3 3 0 016 0zM9 12a3 3 0 11-6 0 3 3 0 016 0zm12 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg></button>';
}
function initLibraryShareMode(search) {
  const params = new URLSearchParams(search || location.search);
  const share = params.get('share');
  if (!share) return false;
  LibraryState.shareMode = false;
  if (LIBRARY_NOBLE_ENABLED && share === 'quran' && params.get('surah')) {
    LibraryState.view = 'surah';
    LibraryState.surah = Math.min(114, Math.max(1, Number(params.get('surah')) || 1));
  } else if (share === 'mushaf') {
    LibraryState.view = 'mushaf';
    LibraryState.font = 'C';
    LibraryState.fontChosen = true;
    LibraryState.mushafPage = Math.min(549, Math.max(1, Number(params.get('page')) || 1));
    loadMushafData();
  } else if (share === 'qaida') {
    LibraryState.view = 'qaida';
    LibraryState.qaidaPage = Math.min(31, Math.max(1, Number(params.get('page')) || 1));
  } else if (share === 'qaida2') {
    LibraryState.view = 'qaida2';
    LibraryState.qaida2Page = Math.min(33, Math.max(1, Number(params.get('page')) || 1));
  } else if (share === 'ahsanul') {
    LibraryState.view = 'ahsanul';
    LibraryState.ahsanulPage = Math.min(34, Math.max(1, Number(params.get('page')) || 1));
  } else if (share === 'taleem') {
    const g = params.get('group');
    const topic = Number(params.get('topic')) || 0;
    if (g && LIBRARY_TALEEM_GROUPS.some(x => x.key === g)) {
      LibraryState.taleemGroup = g;
      if (topic >= 1 && topic <= libraryTaleemGroupMeta(g).count) {
        LibraryState.taleemTopic = topic;
        LibraryState.view = 'taleem-topic';
      } else {
        LibraryState.view = 'taleem-group';
      }
    } else {
      LibraryState.view = 'taleem';
    }
  } else if (share === 'seerat') {
    const g = params.get('grade');
    const topic = Number(params.get('topic')) || 0;
    if (g && LIBRARY_SEERAT_GRADES.some(x => x.key === g)) {
      LibraryState.seeratGrade = g;
      if (topic >= 1 && topic <= librarySeeratGradeMeta(g).count) {
        LibraryState.seeratTopic = topic;
        LibraryState.view = 'seerat-topic';
      } else {
        LibraryState.view = 'seerat-grade';
      }
    } else {
      LibraryState.view = 'seerat';
    }
  } else if (share === 'prophets') {
    const story = Number(params.get('story')) || 0;
    if (story >= 1 && story <= LIBRARY_PROPHETS.length) {
      LibraryState.view = 'prophet-story';
      LibraryState.prophetStory = story - 1;
    } else {
      LibraryState.view = 'prophets';
    }
  } else {
    LibraryState.view = 'home';
  }
  if (LIBRARY_NOBLE_ENABLED) loadQuranData();
  renderApp();
  return true;
}
window.initLibraryShareMode = initLibraryShareMode;


function libraryTogglePresent() {
  LibraryState.presentMode = !LibraryState.presentMode;
  document.body.classList.toggle('library-present-mode', LibraryState.presentMode);
  if (LibraryState.presentMode && !document.getElementById('library-present-style')) {
    const style = document.createElement('style');
    style.id = 'library-present-style';
    style.textContent = 'body.library-present-mode header, body.library-present-mode #mobile-bottom-nav, body.library-present-mode footer, body.library-full header, body.library-full #mobile-bottom-nav, body.library-full footer { display: none !important; }';
    document.head.appendChild(style);
  }
  renderApp();
}
window.libraryTogglePresent = libraryTogglePresent;
function libraryExitPresentMode() {
  if (!LibraryState.presentMode) return;
  LibraryState.presentMode = false;
  document.body.classList.remove('library-present-mode');
}
window.libraryExitPresentMode = libraryExitPresentMode;
// Sign-out teardown: no lesson overlay, editor ink, audio or present
// mode may survive into the next person's session on this device.
function libraryTeardownForSignOut() {
  try { libraryStopAudio(); } catch (e) {}
  try { libraryStopListen(false); } catch (e) {}
  libraryExitPresentMode();
  LibraryState.shareMode = false;
  document.body.classList.remove('library-share-mode');
  const overlay = document.getElementById('library-lesson-overlay');
  const scrim = document.getElementById('library-lesson-scrim');
  if (overlay) overlay.remove();
  if (scrim) scrim.remove();
  libraryEmojiDiscard();
  libraryEditorCloseText();
  libraryLaserClear();
  libraryMagnifierHide();
  libraryPenOn = false;
  libraryPenDrawing = false;
  // Pending stamp loads and deferred mark saves die with the
  // session: nothing may write this person's ink back after
  // sign-out has cleared it.
  libraryEditorStampGen++;
  libraryEditorPendingStamps.forEach(t => { t.cancelled = true; });
  libraryEditorPendingStamps = [];
  libraryEditorSaveDeferred = false;
  clearTimeout(__libraryEditorAnchorSaveTimer);
  clearTimeout(__libraryEditorResizeTimer);
  libraryEditorGen++;
  libraryEditorTiles = {};
  libraryEditorStoreKey = null;
  libraryEditorCurrentKey = null;
  libraryEditorStacksKey = null;
  libraryUndoStack = [];
  libraryRedoStack = [];
  libraryEditorLoadPending = null;
  ['library-pen-canvas', 'library-pen-bar', 'library-editor-spotlight', 'library-laser-canvas',
   'library-editor-pen-flyout', 'library-editor-shape-flyout', 'library-editor-emoji-flyout',
   'library-editor-laser-flyout', 'library-editor-magnifier-flyout', 'library-editor-effect',
   'library-editor-emoji-placed', 'library-editor-textbox'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  libraryEditorBarEl = null;
  libraryEditorCanvasEl = null;
  libraryEditorSpotEl = null;
  libraryEditorLaserEl = null;
}
window.libraryTeardownForSignOut = libraryTeardownForSignOut;
function libraryPresentButton() {
  return '<button type="button" onclick="libraryTogglePresent()" title="' + (LibraryState.presentMode ? 'Exit clean view' : 'Clean view') + '" aria-label="Clean view" class="library-share-btn w-10 h-10 rounded-full border cursor-pointer flex items-center justify-center"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M2.46 12C3.73 7.94 7.52 5 12 5s8.27 2.94 9.54 7c-1.27 4.06-5.06 7-9.54 7s-8.27-2.94-9.54-7z"/></svg></button>';
}


const LIBRARY_LOGO_SRC = 'data:image/png;base64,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';
const LIBRARY_KALIMAS = [
  {
    n: 1, name: 'Kalima Tayyiba', arName: 'كَلِمَة طَيِّبَة',
    ar: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ مُحَمَّدٌ رَسُولُ ٱللَّهِ',
    translit: 'La ilaha illallah, Muhammadur Rasulullah.',
    en: 'There is no god but Allah, and Muhammad (peace be upon him) is the Messenger of Allah.',
    ur: 'اللہ کے سوا کوئی معبود نہیں، اور محمد ﷺ اللہ کے رسول ہیں۔',
    purposeEn: 'This is the foundation of Islam. It declares that worship belongs to Allah alone, and that the Prophet Muhammad (peace be upon him) is His final Messenger, whose way we follow.',
    purposeUr: 'یہ اسلام کی بنیاد ہے۔ اس کا مطلب ہے کہ عبادت صرف اللہ کی ہے، اور حضرت محمد ﷺ اللہ کے آخری رسول ہیں، جن کے طریقے پر ہم چلتے ہیں۔'
  },
  {
    n: 2, name: 'Kalima Shahadat', arName: 'كَلِمَة شَهَادَة',
    ar: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    translit: 'Ashhadu an la ilaha illallah, wahdahu la sharika lahu, wa ashhadu anna Muhammadan abduhu wa rasuluh.',
    en: 'I bear witness that there is no god but Allah, He is One and has no partner, and I bear witness that Muhammad (peace be upon him) is His servant and Messenger.',
    ur: 'میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ ایک ہے، اس کا کوئی شریک نہیں، اور میں گواہی دیتا ہوں کہ محمد ﷺ اس کے بندے اور رسول ہیں۔',
    purposeEn: 'This is the testimony of faith. A person enters Islam by declaring it with belief in the heart. It also reminds us that the Prophet (peace be upon him) is first Allah\'s servant, then His Messenger.',
    purposeUr: 'یہ ایمان کی گواہی ہے۔ انسان دل کے یقین کے ساتھ یہ کلمہ پڑھ کر اسلام میں داخل ہوتا ہے۔ یہ یہ بھی یاد دلاتا ہے کہ نبی ﷺ پہلے اللہ کے بندے ہیں، پھر اس کے رسول ہیں۔'
  },
  {
    n: 3, name: 'Kalima Tamjeed', arName: 'كَلِمَة تَمْجِيد',
    ar: 'سُبْحَانَ ٱللَّهِ وَٱلْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا ٱللَّهُ وَٱللَّهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّهِ ٱلْعَلِيِّ ٱلْعَظِيمِ',
    translit: 'Subhanallahi wal-hamdu lillahi wa la ilaha illallah, wallahu akbar, wa la hawla wa la quwwata illa billahil aliyyil azim.',
    en: 'Glory be to Allah, and all praise belongs to Allah, and there is no god but Allah, and Allah is the Greatest. There is no power and no strength except with Allah, the Most High, the Most Great.',
    ur: 'اللہ پاک ہے، اور تمام تعریفیں اللہ کے لیے ہیں، اور اللہ کے سوا کوئی معبود نہیں، اور اللہ سب سے بڑا ہے۔ گناہ سے بچنے کی طاقت اور نیکی کرنے کی قوت صرف اللہ کی مدد سے ہے، جو بلند مرتبہ اور عظمت والا ہے۔',
    purposeEn: 'This kalima glorifies Allah. It teaches us to praise Him, to remember His greatness, and to depend on Him alone for strength to avoid sin and to do good.',
    purposeUr: 'یہ کلمہ اللہ کی بڑائی بیان کرتا ہے۔ یہ ہمیں اللہ کی تعریف کرنا، اس کی عظمت یاد رکھنا، اور گناہ سے بچنے اور نیکی کرنے کی طاقت صرف اللہ سے مانگنا سکھاتا ہے۔'
  },
  {
    n: 4, name: 'Kalima Tauheed', arName: 'كَلِمَة تَوْحِيد',
    ar: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ حَيٌّ لَا يَمُوتُ أَبَدًا أَبَدًا، ذُو ٱلْجَلَالِ وَٱلْإِكْرَامِ، بِيَدِهِ ٱلْخَيْرُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    translit: 'La ilaha illallah, wahdahu la sharika lahu, lahul mulku wa lahul hamd, yuhyi wa yumit, wa huwa hayyun la yamutu abadan abada, dhul jalali wal ikram, biyadihil khayr, wa huwa ala kulli shay\'in qadir.',
    en: 'There is no god but Allah, He is One and has no partner. To Him belongs the kingdom and to Him belongs all praise. He gives life and causes death, and He is Ever-Living and never dies. He is the Lord of Majesty and Honour. In His hand is all good, and He has power over everything.',
    ur: 'اللہ کے سوا کوئی معبود نہیں، وہ ایک ہے، اس کا کوئی شریک نہیں۔ بادشاہی اسی کی ہے اور تعریف اسی کے لیے ہے۔ وہی زندگی دیتا ہے اور موت دیتا ہے، اور وہ ہمیشہ زندہ ہے، کبھی نہیں مرے گا۔ وہ جلال اور عزت والا ہے۔ بھلائی اسی کے ہاتھ میں ہے، اور وہ ہر چیز پر قادر ہے۔',
    purposeEn: 'This kalima explains Tauheed, the oneness of Allah, in detail: He alone owns everything, gives life and death, never dies, and all good and power are in His hand.',
    purposeUr: 'یہ کلمہ توحید یعنی اللہ کی وحدانیت کو تفصیل سے بیان کرتا ہے: بادشاہی اسی کی ہے، زندگی اور موت اسی کے اختیار میں ہے، وہ ہمیشہ زندہ ہے، اور ہر بھلائی اور طاقت اسی کے ہاتھ میں ہے۔'
  },
  {
    n: 5, name: 'Kalima Istighfar', arName: 'كَلِمَة اِسْتِغْفَار',
    ar: 'أَسْتَغْفِرُ ٱللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهُ عَمَدًا أَوْ خَطَأً سِرًّا أَوْ عَلَانِيَةً وَأَتُوبُ إِلَيْهِ مِنَ ٱلذَّنْبِ ٱلَّذِي أَعْلَمُ وَمِنَ ٱلذَّنْبِ ٱلَّذِي لَا أَعْلَمُ إِنَّكَ أَنْتَ عَلَّامُ ٱلْغُيُوبِ وَسَتَّارُ ٱلْعُيُوبِ وَغَفَّارُ ٱلذُّنُوبِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِٱللَّهِ ٱلْعَلِيِّ ٱلْعَظِيمِ',
    translit: 'Astaghfirullaha rabbi min kulli dhanbin adhnabtuhu amadan aw khata\'an, sirran aw alaniyah, wa atubu ilayhi minadh-dhanbil ladhi a\'lamu wa minadh-dhanbil ladhi la a\'lam, innaka anta allamul ghuyub, wa sattarul uyub, wa ghaffarudh-dhunub, wa la hawla wa la quwwata illa billahil aliyyil azim.',
    en: 'I seek forgiveness from Allah, my Lord, for every sin I committed, knowingly or by mistake, secretly or openly. And I turn to Him in repentance from the sins I know and the sins I do not know. Surely You are the Knower of the unseen, the Concealer of faults, and the Forgiver of sins. There is no power and no strength except with Allah, the Most High, the Most Great.',
    ur: 'میں اللہ سے معافی مانگتا ہوں، جو میرا رب ہے، ہر اس گناہ سے جو میں نے جان بوجھ کر یا غلطی سے کیا، چھپ کر یا کھلم کھلا۔ اور میں اس کی طرف توبہ کرتا ہوں ان گناہوں سے جو مجھے معلوم ہیں اور ان سے بھی جو معلوم نہیں۔ بے شک تو غیب کا جاننے والا ہے، عیبوں کو چھپانے والا ہے، اور گناہوں کو معاف کرنے والا ہے۔ گناہ سے بچنے اور نیکی کی طاقت صرف اللہ کی مدد سے ہے، جو بلند مرتبہ اور عظمت والا ہے۔',
    purposeEn: 'This kalima teaches repentance. It reminds us to ask Allah\'s forgiveness for all our sins, known and unknown, and to return to Him with a sincere heart.',
    purposeUr: 'یہ کلمہ توبہ سکھاتا ہے۔ یہ ہمیں یاد دلاتا ہے کہ ہم اپنے تمام گناہوں کی، معلوم ہوں یا نامعلوم، اللہ سے معافی مانگیں اور سچے دل سے اس کی طرف لوٹیں۔'
  },
  {
    n: 6, name: 'Kalima Radde Kufr', arName: 'كَلِمَة رَدِّ كُفْر',
    ar: 'ٱللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ أَنْ أُشْرِكَ بِكَ شَيْئًا وَأَنَا أَعْلَمُ بِهِ وَأَسْتَغْفِرُكَ لِمَا لَا أَعْلَمُ بِهِ تُبْتُ عَنْهُ وَتَبَرَّأْتُ مِنَ ٱلْكُفْرِ وَٱلشِّرْكِ وَٱلْكَذِبِ وَٱلْغِيبَةِ وَٱلْبِدْعَةِ وَٱلنَّمِيمَةِ وَٱلْفَوَاحِشِ وَٱلْبُهْتَانِ وَٱلْمَعَاصِي كُلِّهَا وَأَسْلَمْتُ وَأَقُولُ لَا إِلَٰهَ إِلَّا ٱللَّهُ مُحَمَّدٌ رَسُولُ ٱللَّهِ',
    translit: 'Allahumma inni a\'udhu bika min an ushrika bika shay\'an wa ana a\'lamu bihi, wa astaghfiruka lima la a\'lamu bihi, tubtu anhu wa tabarra\'tu minal kufri wash-shirki wal kadhibi wal ghibati wal bid\'ati wan-namimati wal fawahishi wal buhtani wal ma\'asi kulliha, wa aslamtu wa aqulu la ilaha illallah, Muhammadur Rasulullah.',
    en: 'O Allah, I seek refuge in You from knowingly associating anything with You, and I seek Your forgiveness for what I do not know. I repent from it and I reject disbelief, associating partners with Allah, lying, backbiting, innovation, tale-bearing, immorality, slander, and all sins. I submit to Islam and I say: there is no god but Allah, and Muhammad (peace be upon him) is the Messenger of Allah.',
    ur: 'اے اللہ، میں تیری پناہ مانگتا ہوں اس سے کہ میں جان بوجھ کر تیرے ساتھ کسی کو شریک کروں، اور میں تجھ سے معافی مانگتا ہوں اس کی جو مجھے معلوم نہیں۔ میں اس سے توبہ کرتا ہوں اور کفر، شرک، جھوٹ، غیبت، بدعت، چغل خوری، بے حیائی، بہتان اور تمام گناہوں سے بیزاری کا اظہار کرتا ہوں۔ میں اسلام قبول کرتا ہوں اور کہتا ہوں: اللہ کے سوا کوئی معبود نہیں، محمد ﷺ اللہ کے رسول ہیں۔',
    purposeEn: 'This kalima is a rejection of kufr and sin. It teaches us to seek Allah\'s protection from shirk and every evil habit, and to renew our faith with a clean heart.',
    purposeUr: 'یہ کلمہ کفر اور گناہ سے بیزاری ہے۔ یہ ہمیں شرک اور ہر بری عادت سے اللہ کی پناہ مانگنا اور صاف دل کے ساتھ ایمان تازہ کرنا سکھاتا ہے۔'
  }
];
function libraryToggleKalimaTr(n) {
  LibraryState.kalimaShowTr[n] = !LibraryState.kalimaShowTr[n];
  renderApp();
}
window.libraryToggleKalimaTr = libraryToggleKalimaTr;
function libraryToggleKalimaPurpose(n) {
  LibraryState.kalimaShowPurpose[n] = !LibraryState.kalimaShowPurpose[n];
  renderApp();
}
window.libraryToggleKalimaPurpose = libraryToggleKalimaPurpose;
function libraryOpenKalimas() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  LibraryState.view = 'kalimas';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenKalimas = libraryOpenKalimas;

// Forty Hadith: forty short hadith (Jawami al-Kalim), as listed at the end of Taleem-ul-Islam.
const LIBRARY_HADITH = [
[1,'Actions and Intentions','إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ','All deeds depend on intentions.','تمام اعمال کا دارومدار نیتوں پر ہے۔','Bukhari and Muslim','This hadith teaches us that Allah looks at our hearts before He looks at our deeds. Two children may do the same good work, but the one who does it to please Allah gets the reward, and the one who does it only to show people gets nothing. For example, if you help your friend with his homework so that Allah is happy with you, Allah will reward you. But if you help him only so that everyone praises you, there is no reward. So before every good deed — praying, studying, helping at home, giving charity — quietly say in your heart: O Allah, I am doing this for You. A pure intention makes even small deeds very big in Allah’s sight, and a bad intention spoils even big deeds.','یہ حدیث ہمیں سکھاتی ہے کہ اللہ ہمارے اعمال سے پہلے ہمارے دلوں کو دیکھتا ہے۔ دو بچے ایک ہی نیک کام کریں، لیکن جو اللہ کو خوش کرنے کے لیے کرے اسے اجر ملتا ہے اور جو صرف لوگوں کو دکھانے کے لیے کرے اسے کچھ نہیں ملتا۔ مثال کے طور پر اگر آپ اپنے دوست کی پڑھائی میں مدد اس لیے کریں کہ اللہ آپ سے خوش ہو تو اللہ آپ کو اجر دے گا، لیکن اگر صرف اس لیے کریں کہ سب آپ کی تعریف کریں تو کوئی اجر نہیں۔ اس لیے ہر نیک کام سے پہلے — نماز، پڑھائی، گھر میں مدد، صدقہ — دل میں چپکے سے کہیں: اے اللہ! میں یہ تیرے لیے کر رہا ہوں۔ خالص نیت چھوٹے سے چھوٹے عمل کو بھی اللہ کے نزدیک بہت بڑا بنا دیتی ہے اور بری نیت بڑے عمل کو بھی خراب کر دیتی ہے۔'],
[2,'Five Rights of a Muslim','حَقُّ الْمُسْلِمِ عَلَى الْمُسْلِمِ خَمْسٌ: رَدُّ السَّلَامِ، وَعِيَادَةُ الْمَرِيضِ، وَاتِّبَاعُ الْجَنَائِزِ، وَإِجَابَةُ الدَّعْوَةِ، وَتَشْمِيتُ الْعَاطِسِ','A Muslim has five rights over another Muslim: to reply to his salam, to visit him when he is sick, to be present at his janazah, to accept his invitation, and to reply to his sneeze — that is, to say Yarhamukallah (May Allah have mercy on you).','مسلمان کے مسلمان پر پانچ حق ہیں: سلام کا جواب دینا، بیمار کی عیادت کرنا، جنازے میں شریک ہونا، دعوت قبول کرنا، اور چھینک کا جواب دینا یعنی یرحمک اللہ کہنا۔','Bukhari, Muslim and Targhib','Islam is not only about praying alone; it also teaches us to look after one another like one big family. In this hadith the Prophet, peace be upon him, told us five rights that every Muslim has over us. When someone says Assalamu alaikum, we must reply with Wa alaikum assalam. When a Muslim is sick, we should visit him, ask about his health and make dua for him. When a Muslim passes away, we join his janazah prayer. When we are invited, we accept kindly if we can. And when someone sneezes and says Alhamdulillah, we say Yarhamukallah. For example, if your classmate is ill and absent, visiting him or sending him a kind message will make his heart happy. Doing these small things spreads love between Muslims.','اسلام صرف اکیلے نماز پڑھنے کا نام نہیں؛ یہ ہمیں ایک بڑے خاندان کی طرح ایک دوسرے کا خیال رکھنا بھی سکھاتا ہے۔ اس حدیث میں نبی کریم ﷺ نے ہمیں پانچ حق بتائے جو ہر مسلمان کے ہم پر ہیں۔ جب کوئی السلام علیکم کہے تو ہم وعلیکم السلام جواب دیں۔ جب کوئی مسلمان بیمار ہو تو اس کی عیادت کریں، حال پوچھیں اور اس کے لیے دعا کریں۔ جب کوئی مسلمان وفات پا جائے تو اس کے جنازے میں شریک ہوں۔ دعوت ملے تو خوشی سے قبول کریں۔ اور جب کوئی چھینک کر الحمدللہ کہے تو ہم یرحمک اللہ کہیں۔ مثال کے طور پر اگر آپ کا ساتھی بیمار ہو اور اسکول نہ آئے تو اس سے ملنا یا پیار بھرا پیغام بھیجنا اس کے دل کو خوش کر دے گا۔ یہ چھوٹے چھوٹے کام مسلمانوں میں محبت پھیلاتے ہیں۔'],
[3,'Mercy to People','لَا يَرْحَمُ اللَّهُ مَنْ لَا يَرْحَمُ النَّاسَ','Allah does not show mercy to a person who does not show mercy to people.','اللہ اس شخص پر رحم نہیں کرتا جو لوگوں پر رحم نہیں کرتا۔','Bukhari and Muslim','Allah is Ar-Rahman, the Most Merciful, and He loves people who show mercy to others. This hadith warns us that a hard-hearted person who never feels sorry for others will not receive Allah’s mercy. Mercy means being gentle with everyone: your parents, your brothers and sisters, your friends, poor people, and even animals. For example, if you see a small kitten thirsty in the heat, giving it water is mercy. If your younger brother falls and cries, comforting him instead of laughing is mercy. If a poor person asks for help, giving even a little is mercy. Remember, the mercy we show to people on earth is the reason Allah will show mercy to us on the Day of Qiyamah.','اللہ الرحمٰن ہے، سب سے زیادہ رحم کرنے والا، اور وہ ان لوگوں کو پسند کرتا ہے جو دوسروں پر رحم کرتے ہیں۔ یہ حدیث ہمیں خبردار کرتی ہے کہ سخت دل انسان، جسے دوسروں پر کبھی ترس نہ آئے، اللہ کی رحمت سے محروم رہے گا۔ رحم کا مطلب ہے ہر ایک کے ساتھ نرمی کرنا: والدین، بہن بھائی، دوست، غریب لوگ، بلکہ جانور بھی۔ مثال کے طور پر اگر گرمی میں پیاسی چھوٹی بلی نظر آئے تو اسے پانی پلانا رحم ہے۔ اگر چھوٹا بھائی گر کر روئے تو ہنسنے کے بجائے اسے دلاسا دینا رحم ہے۔ اگر کوئی غریب مدد مانگے تو تھوڑا سا دینا بھی رحم ہے۔ یاد رکھو، زمین والوں پر ہمارا رحم ہی قیامت کے دن اللہ کی رحمت کا سبب بنے گا۔'],
[4,'The Tale-Bearer','لَا يَدْخُلُ الْجَنَّةَ قَتَّاتٌ','A tale-bearer (one who carries tales between people) will not enter Jannah (at first).','چغل خور (جو لوگوں کے درمیان باتیں لے جاتا ہے) جنت میں داخل نہیں ہوگا۔','Bukhari and Muslim','A tale-bearer is a person who listens to what one person says and carries it to another person to make them angry with each other. This is a very bad habit, because it breaks friendships, spreads hatred and starts fights between people who loved each other. For example, suppose your friend tells you in secret that he is upset with another boy. If you run and tell that boy, the two of them will fight, and you will be the cause of their fight. The Prophet, peace be upon him, warned that such a person will not enter Jannah at first. So if you hear something about someone, keep it to yourself. Instead of carrying tales, try to make peace between people. That is what a good Muslim does.','چغل خور وہ شخص ہے جو ایک کی بات سن کر دوسرے تک پہنچاتا ہے تاکہ دونوں ایک دوسرے سے ناراض ہو جائیں۔ یہ بہت بری عادت ہے کیونکہ اس سے دوستیاں ٹوٹتی ہیں، نفرت پھیلتی ہے اور محبت کرنے والوں کے درمیان لڑائی شروع ہو جاتی ہے۔ مثال کے طور پر آپ کا دوست چپکے سے بتائے کہ وہ دوسرے لڑکے سے ناراض ہے، اور آپ دوڑ کر اس لڑکے کو بتا دیں تو دونوں لڑ پڑیں گے اور اس لڑائی کا سبب آپ بنیں گے۔ نبی کریم ﷺ نے خبردار کیا کہ ایسا شخص پہلے جنت میں داخل نہیں ہوگا۔ اس لیے کسی کے بارے میں کوئی بات سنو تو اپنے پاس رکھو۔ چغلی کے بجائے لوگوں کے درمیان صلح کرانے کی کوشش کرو، یہی اچھے مسلمان کا کام ہے۔'],
[5,'Cutting Family Ties','لَا يَدْخُلُ الْجَنَّةَ قَاطِعٌ','One who cuts off ties with relatives will not enter Jannah (at first).','رشتہ داروں سے تعلق توڑنے والا جنت میں داخل نہیں ہوگا۔','Bukhari and Muslim','Our relatives — grandparents, uncles, aunts and cousins — have a special right over us in Islam. This hadith warns that a person who cuts off relations with his relatives will not enter Jannah at first. Cutting ties means not visiting them, not calling them, and staying angry with them for a long time. Sometimes relatives may speak harshly or make a mistake, but a good Muslim still keeps the relationship alive. For example, if your uncle has not visited for a long time, you can ask your parents to call him or visit him on Eid. Even a smile, a salam or a small gift keeps hearts joined. Allah loves the one who joins family ties, and He gives him blessings in his life and provision.','ہمارے رشتہ داروں — دادا دادی، نانا نانی، چچا، ماموں، خالہ، پھوپھی — کا اسلام میں ہم پر خاص حق ہے۔ یہ حدیث خبردار کرتی ہے کہ جو شخص رشتہ داروں سے تعلق توڑے گا وہ پہلے جنت میں داخل نہیں ہوگا۔ تعلق توڑنے کا مطلب ہے ان سے نہ ملنا، فون نہ کرنا اور لمبے عرصے تک ناراض رہنا۔ کبھی رشتہ دار سختی سے بات کر دیں یا غلطی کر دیں، تب بھی اچھا مسلمان تعلق قائم رکھتا ہے۔ مثال کے طور پر اگر چچا بہت عرصے سے نہ آئے ہوں تو والدین سے کہہ کر انہیں فون کرو یا عید پر ان سے ملنے جاؤ۔ مسکراہٹ، سلام یا چھوٹا سا تحفہ بھی دلوں کو جوڑے رکھتا ہے۔ اللہ صلہ رحمی کرنے والے کو پسند کرتا ہے اور اس کی زندگی اور رزق میں برکت دیتا ہے۔'],
[6,'Injustice Is Darkness','الظُّلْمُ ظُلُمَاتٌ يَوْمَ الْقِيَامَةِ','Injustice will appear as darknesses on the Day of Qiyamah.','ظلم قیامت کے دن اندھیروں کی صورت میں ظاہر ہوگا۔','Bukhari and Muslim','Zulm means injustice: taking someone’s right or hurting someone without any right. This hadith tells us that on the Day of Qiyamah, injustice will turn into darkness around the unjust person, and he will not find his way. In this world, a strong person may take a weak person’s toy, money or turn, and nobody may stop him. For example, pushing a smaller child in a queue to go first, or taking your brother’s share of sweets, is also zulm. But Allah sees everything, and on the Day of Qiyamah every right will be returned to its owner. So always be fair, even in small things. If you ever take someone’s right by mistake, return it and say sorry at once.','ظلم کا مطلب ہے ناانصافی: کسی کا حق چھیننا یا بغیر حق کے کسی کو تکلیف دینا۔ یہ حدیث بتاتی ہے کہ قیامت کے دن ظلم ظالم کے گرد اندھیروں کی شکل اختیار کر لے گا اور اسے راستہ نہیں ملے گا۔ اس دنیا میں طاقتور شخص کمزور کا کھلونا، پیسے یا باری چھین لیتا ہے اور کوئی اسے روکتا بھی نہیں۔ مثال کے طور پر قطار میں چھوٹے بچے کو دھکا دے کر آگے نکلنا، یا بھائی کے حصے کی مٹھائی کھا لینا بھی ظلم ہے۔ لیکن اللہ سب دیکھتا ہے اور قیامت کے دن ہر حق اس کے مالک کو واپس ملے گا۔ اس لیے چھوٹی باتوں میں بھی ہمیشہ انصاف کرو۔ اگر غلطی سے کسی کا حق لے لو تو فوراً واپس کرو اور معافی مانگو۔'],
[7,'Clothing Below the Ankles','مَا أَسْفَلَ مِنَ الْكَعْبَيْنِ مِنَ الْإِزَارِ فَفِي النَّارِ','The part of the legs below the ankles that stays covered by clothing will be in Jahannam. (This warning is for men.)','ٹخنوں سے نیچے جو حصہ کپڑے سے ڈھکا رہے گا وہ جہنم میں ہوگا۔ (یہ وعید مردوں کے لیے ہے۔)','Bukhari and Muslim','This hadith is a warning for boys and men about their clothing. The Prophet, peace be upon him, taught that a man’s trousers, shalwar or lower garment should stay above the ankles. In old times, rich and proud people used to let their clothes drag on the ground to show off their wealth, and Allah does not like pride. Keeping the garment above the ankles is the Sunnah way, and it also keeps our clothes clean from dirt. For example, when you wear your shalwar for salah or school, check that it ends above your ankles, not covering them. This small Sunnah shows that we obey the Prophet, peace be upon him, and stay humble instead of proud. Girls and women, however, keep their clothing long to cover properly.','یہ حدیث لڑکوں اور مردوں کے لیے لباس کے بارے میں تنبیہ ہے۔ نبی کریم ﷺ نے سکھایا کہ مرد کی پتلون، شلوار یا تہبند ٹخنوں سے اوپر رہے۔ پرانے زمانے میں مالدار اور متکبر لوگ اپنی دولت دکھانے کے لیے کپڑے زمین پر گھسیٹتے تھے، اور اللہ کو تکبر پسند نہیں۔ کپڑا ٹخنوں سے اوپر رکھنا سنت کا طریقہ ہے اور اس سے کپڑے گندگی سے بھی صاف رہتے ہیں۔ مثال کے طور پر جب نماز یا اسکول کے لیے شلوار پہنو تو دیکھ لو کہ وہ ٹخنوں سے اوپر ختم ہو، انہیں ڈھانپے نہیں۔ یہ چھوٹی سی سنت ظاہر کرتی ہے کہ ہم نبی کریم ﷺ کی اطاعت کرتے ہیں اور تکبر کے بجائے عاجزی اختیار کرتے ہیں۔ البتہ لڑکیاں اور عورتیں اپنا لباس لمبا رکھتی ہیں تاکہ پردہ مکمل ہو۔'],
[8,'A True Muslim','الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ','A complete Muslim is the one from whose tongue and hand other Muslims stay safe.','کامل مسلمان وہ ہے جس کی زبان اور ہاتھ سے دوسرے مسلمان محفوظ رہیں۔','Bukhari and Muslim','A true and complete Muslim is not known only by his name, but by his behaviour. This hadith tells us that other Muslims should stay safe from our tongue and our hand. Safe from the tongue means we do not abuse, tease, backbite or say hurtful words. Safe from the hand means we do not hit, push or harm anyone. For example, when you are playing with friends and someone makes a mistake, do not shout bad words at him or push him. Instead, speak kindly and keep playing happily. People should feel peaceful and safe when they are near you, just as they felt safe near the Prophet, peace be upon him. If everyone followed this one hadith, our homes, schools and streets would become full of peace.','سچا اور کامل مسلمان صرف نام سے نہیں پہچانا جاتا بلکہ اپنے برتاؤ سے پہچانا جاتا ہے۔ یہ حدیث بتاتی ہے کہ دوسرے مسلمان ہماری زبان اور ہاتھ سے محفوظ رہیں۔ زبان سے محفوظ رہنے کا مطلب ہے کہ ہم گالی نہ دیں، مذاق نہ اڑائیں، غیبت نہ کریں اور تکلیف دہ بات نہ کہیں۔ ہاتھ سے محفوظ رہنے کا مطلب ہے کہ کسی کو نہ ماریں، نہ دھکا دیں اور نہ نقصان پہنچائیں۔ مثال کے طور پر دوستوں کے ساتھ کھیلتے ہوئے کوئی غلطی کر دے تو اسے برے الفاظ نہ کہو اور نہ دھکا دو، بلکہ نرمی سے بات کرو اور خوشی سے کھیل جاری رکھو۔ لوگ تمہارے قریب خود کو پرامن اور محفوظ محسوس کریں، جیسے نبی کریم ﷺ کے قریب محسوس کرتے تھے۔ اگر سب اس ایک حدیث پر عمل کریں تو ہمارے گھر، اسکول اور گلیاں امن سے بھر جائیں۔'],
[9,'Gentleness','مَنْ يُحْرَمِ الرِّفْقَ يُحْرَمِ الْخَيْرَ كُلَّهُ','Whoever is deprived of gentleness is deprived of all goodness.','جو نرمی سے محروم رہا وہ تمام بھلائی سے محروم رہا۔','Muslim','Gentleness means speaking softly, behaving kindly and handling matters with patience instead of harshness. This hadith tells us that whoever loses gentleness loses all goodness, because harsh words close people’s hearts while gentle words open them. For example, if your younger sister spills water on your book, shouting at her will only make her cry and afraid. But if you speak gently and teach her to be careful, she will listen and love you more. The Prophet, peace be upon him, was gentle with children, servants, and even with people who were rude to him. Gentleness makes our home peaceful, our friends happy and our work easy. So always choose soft words, a calm voice and a smiling face.','نرمی کا مطلب ہے آہستہ اور پیار سے بولنا، اچھا برتاؤ کرنا اور معاملات کو سختی کے بجائے صبر سے سنبھالنا۔ یہ حدیث بتاتی ہے کہ جو نرمی سے محروم رہا وہ ساری بھلائی سے محروم رہا، کیونکہ سخت الفاظ لوگوں کے دل بند کر دیتے ہیں اور نرم الفاظ دل کھول دیتے ہیں۔ مثال کے طور پر اگر چھوٹی بہن تمہاری کتاب پر پانی گرا دے تو اس پر چلانے سے وہ صرف روئے گی اور ڈرے گی۔ لیکن نرمی سے سمجھاؤ گے تو وہ بات مانے گی اور تم سے زیادہ محبت کرے گی۔ نبی کریم ﷺ بچوں، خادموں، بلکہ بدتمیزی کرنے والوں کے ساتھ بھی نرم تھے۔ نرمی گھر کو پرامن، دوستوں کو خوش اور کام کو آسان بنا دیتی ہے۔ اس لیے ہمیشہ نرم الفاظ، دھیمی آواز اور مسکراتا چہرہ اختیار کرو۔'],
[10,'The Truly Strong Person','لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ','The strong person is not the one who throws people down; the strong person is the one who controls himself at the time of anger.','طاقتور وہ نہیں جو لوگوں کو پچھاڑ دے؛ طاقتور وہ ہے جو غصے کے وقت خود پر قابو رکھے۔','Bukhari and Muslim','Many people think a strong person is the one who can throw others down in wrestling or fighting. But the Prophet, peace be upon him, taught us the real meaning of strength: controlling yourself when you are angry. Anger makes a person shout, break things and hurt people, and later he feels sorry. For example, if a friend breaks your toy by mistake, your heart will want to shout or hit him. A truly strong child stops, stays quiet, sits down, drinks water and remembers Allah until the anger goes away. Then he can talk calmly and forgive. Controlling anger is harder than fighting, and that is why Allah loves it. Whenever anger comes, say A‘udhu billahi minash-shaytanir-rajim and do not speak until you are calm.','بہت سے لوگ سمجھتے ہیں کہ طاقتور وہ ہے جو کشتی یا لڑائی میں دوسروں کو پچھاڑ دے۔ لیکن نبی کریم ﷺ نے ہمیں طاقت کا اصل مطلب سکھایا: غصے کے وقت خود پر قابو رکھنا۔ غصہ انسان سے چلواتا ہے، چیزیں تڑواتا ہے اور لوگوں کو تکلیف پہنچاتا ہے، پھر بعد میں شرمندگی ہوتی ہے۔ مثال کے طور پر اگر دوست غلطی سے تمہارا کھلونا توڑ دے تو دل چاہے گا کہ چلاؤ یا اسے مارو۔ اصل طاقتور بچہ رک جاتا ہے، خاموش رہتا ہے، بیٹھ جاتا ہے، پانی پیتا ہے اور اللہ کو یاد کرتا ہے یہاں تک کہ غصہ ختم ہو جائے۔ پھر وہ سکون سے بات کر کے معاف کر دیتا ہے۔ غصے پر قابو پانا لڑنے سے مشکل ہے، اسی لیے اللہ اسے پسند کرتا ہے۔ جب غصہ آئے تو اعوذ باللہ من الشیطان الرجیم پڑھو اور پرسکون ہونے تک نہ بولو۔'],
[11,'Haya (Modesty)','إِذَا لَمْ تَسْتَحْيِ فَاصْنَعْ مَا شِئْتَ','When you do not feel haya (shame and modesty), then do whatever you wish.','جب تم میں حیا نہ رہے تو جو چاہو کرو۔','Bukhari and Muslim','Haya means modesty and shyness that stops a person from doing shameful and wrong things. This hadith tells us that when haya leaves a person’s heart, he no longer feels ashamed of anything, so he can do any evil without caring. Haya is like a guard inside us: it stops us from lying, stealing, using bad words and looking at bad things, even when no one is watching. For example, if you find money on the classroom floor and nobody sees you, haya will remind you that Allah is watching, so you will give it to your teacher. The Prophet, peace be upon him, said that haya is a part of iman. So always protect your haya, dress modestly, lower your gaze and feel shy before Allah.','حیا کا مطلب ہے وہ شرم و حیا جو انسان کو شرمناک اور غلط کاموں سے روکتی ہے۔ یہ حدیث بتاتی ہے کہ جب دل سے حیا نکل جائے تو انسان کو کسی بات پر شرم نہیں آتی، پھر وہ بے پروائی سے ہر برائی کر سکتا ہے۔ حیا ہمارے اندر ایک پہرے دار کی طرح ہے: یہ ہمیں جھوٹ، چوری، برے الفاظ اور بری چیزوں کو دیکھنے سے روکتی ہے، چاہے کوئی دیکھ بھی نہ رہا ہو۔ مثال کے طور پر اگر کلاس کے فرش پر پیسے مل جائیں اور کوئی نہ دیکھے تو حیا یاد دلائے گی کہ اللہ دیکھ رہا ہے، اس لیے تم وہ پیسے استاد کو دے دو گے۔ نبی کریم ﷺ نے فرمایا کہ حیا ایمان کا حصہ ہے۔ اس لیے ہمیشہ اپنی حیا کی حفاظت کرو، باپردہ لباس پہنو، نگاہ نیچی رکھو اور اللہ سے شرم کرو۔'],
[12,'Regular Deeds','أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ','The deed most beloved to Allah is the one done regularly, even if it is small.','اللہ کو سب سے پسندیدہ عمل وہ ہے جو ہمیشہ کیا جائے، چاہے تھوڑا ہو۔','Bukhari and Muslim','Allah loves deeds that are done regularly, even if they are small. This hadith teaches us not to do a lot of worship for one day and then leave it completely. Small good habits done every day build a strong Muslim, just like small drops of water fill a big bucket. For example, reading five ayahs of the Quran every day is better than reading a whole juz one day and then not opening the Quran for a month. Praying on time daily, saying morning and evening duas, and helping your mother a little every day are all beloved to Allah. So choose small good deeds and never leave them. Regularity makes deeds easy, and Allah keeps rewarding the one who continues.','اللہ ان اعمال کو پسند کرتا ہے جو باقاعدگی سے کیے جائیں، چاہے تھوڑے ہوں۔ یہ حدیث سکھاتی ہے کہ ایک دن بہت عبادت کر کے پھر بالکل چھوڑ نہ دو۔ روز کی چھوٹی نیک عادتیں مضبوط مسلمان بناتی ہیں، جیسے پانی کے چھوٹے قطرے بڑی بالٹی بھر دیتے ہیں۔ مثال کے طور پر روز قرآن کی پانچ آیات پڑھنا، ایک دن پورا پارہ پڑھ کر مہینہ بھر قرآن نہ کھولنے سے بہتر ہے۔ روز وقت پر نماز، صبح شام کی دعائیں اور روز امی کی تھوڑی مدد، یہ سب اللہ کو پسند ہیں۔ اس لیے چھوٹے نیک کام چنو اور انہیں کبھی نہ چھوڑو۔ باقاعدگی اعمال کو آسان بنا دیتی ہے اور اللہ جاری رکھنے والے کو اجر دیتا رہتا ہے۔'],
[13,'Angels and Pictures','لَا تَدْخُلُ الْمَلَائِكَةُ بَيْتًا فِيهِ كَلْبٌ وَلَا تَصَاوِيرُ','The angels of mercy do not enter a house in which there is a dog, or pictures of living beings.','رحمت کے فرشتے اس گھر میں داخل نہیں ہوتے جس میں کتا ہو یا جانداروں کی تصویریں ہوں۔','Bukhari and Muslim','The angels of mercy bring blessings, peace and protection into our homes. This hadith tells us that they do not enter a house where there is a dog kept inside, or pictures and statues of living beings hanging on the walls. That is why Muslim homes are kept clean from such pictures, so that the angels may visit and the home stays full of barakah. For example, instead of hanging posters of cartoon characters or animals in your room, you can hang beautiful calligraphy of Allah’s names or ayahs of the Quran. That looks beautiful and also brings reward. Remember, we want our homes to be places where angels feel welcome, where salah is prayed and the Quran is read every day.','رحمت کے فرشتے ہمارے گھروں میں برکت، سکون اور حفاظت لاتے ہیں۔ یہ حدیث بتاتی ہے کہ وہ اس گھر میں داخل نہیں ہوتے جہاں اندر کتا رکھا ہو یا دیواروں پر جانداروں کی تصویریں اور مجسمے لگے ہوں۔ اسی لیے مسلمانوں کے گھر ایسی تصویروں سے پاک رکھے جاتے ہیں تاکہ فرشتے آئیں اور گھر برکت سے بھرا رہے۔ مثال کے طور پر اپنے کمرے میں کارٹون کرداروں یا جانوروں کے پوسٹر لگانے کے بجائے اللہ کے ناموں یا قرآنی آیات کی خوبصورت خطاطی لگاؤ۔ یہ خوبصورت بھی لگے گی اور اجر بھی ملے گا۔ یاد رکھو، ہم چاہتے ہیں کہ ہمارے گھر ایسی جگہ ہوں جہاں فرشتے خوش آمدید محسوس کریں، جہاں نماز پڑھی جائے اور روز قرآن کی تلاوت ہو۔'],
[14,'Best Manners','إِنَّ مِنْ أَحَبِّكُمْ إِلَيَّ أَحْسَنَكُمْ أَخْلَاقًا','Among you, the person most beloved to me is the one with the best manners.','تم میں سے مجھے سب سے زیادہ محبوب وہ ہے جس کے اخلاق سب سے اچھے ہوں۔','Bukhari and Muslim','Good manners are one of the most beloved qualities to the Prophet, peace be upon him. This hadith tells us that the person closest and most beloved to him will be the one with the best manners. Best manners means speaking politely, smiling at people, keeping promises, forgiving mistakes and treating elders with respect and youngers with love. For example, saying Assalamu alaikum with a smile, saying please and JazakAllah khair, and not interrupting when someone is speaking are all good manners. A child with good manners is loved by Allah, by the Prophet, peace be upon him, by his parents and by everyone around him. On the Day of Qiyamah, good manners will be very heavy on the scale of good deeds, so practise them every day.','اچھے اخلاق نبی کریم ﷺ کو سب سے زیادہ پسندیدہ صفات میں سے ہیں۔ یہ حدیث بتاتی ہے کہ آپ ﷺ کے سب سے قریب اور سب سے محبوب وہ ہوگا جس کے اخلاق سب سے اچھے ہوں گے۔ اچھے اخلاق کا مطلب ہے نرمی سے بولنا، لوگوں کو دیکھ کر مسکرانا، وعدہ پورا کرنا، غلطیاں معاف کرنا، بڑوں کا احترام اور چھوٹوں سے محبت کرنا۔ مثال کے طور پر مسکرا کر السلام علیکم کہنا، براہ کرم اور جزاک اللہ خیر کہنا، اور کسی کی بات نہ کاٹنا، یہ سب اچھے اخلاق ہیں۔ اچھے اخلاق والے بچے کو اللہ، نبی کریم ﷺ، والدین اور سب لوگ پسند کرتے ہیں۔ قیامت کے دن اچھے اخلاق نیکیوں کے ترازو میں بہت بھاری ہوں گے، اس لیے روز ان کی مشق کرو۔'],
[15,'The World: Prison and Jannah','الدُّنْيَا سِجْنُ الْمُؤْمِنِ وَجَنَّةُ الْكَافِرِ','The world is a prison for a believer and Jannah for a disbeliever.','دنیا مومن کے لیے قید خانہ ہے اور کافر کے لیے جنت۔','Bukhari and Muslim','This hadith explains the difference between a believer and a disbeliever in this world. A believer obeys Allah’s commands: he prays, fasts, speaks the truth and stays away from haram things, even when his heart wants them. So this world feels like a prison to him, because he cannot do whatever he wishes. But after death, Jannah will be his freedom, where he will enjoy forever whatever he desires. A disbeliever, on the other hand, does whatever he wants in this world, so the world feels like Jannah to him, but after death he will face punishment. For example, when you leave a game to pray salah, it may feel hard for a moment, but Allah is preparing Jannah for you. Be patient in this short life for the sake of the forever life.','یہ حدیث اس دنیا میں مومن اور کافر کا فرق سمجھاتی ہے۔ مومن اللہ کے حکموں کی اطاعت کرتا ہے: نماز پڑھتا ہے، روزہ رکھتا ہے، سچ بولتا ہے اور حرام چیزوں سے بچتا ہے، چاہے دل ان کی طرف مائل ہو۔ اس لیے دنیا اسے قید خانے جیسی لگتی ہے کیونکہ وہ جو چاہے نہیں کر سکتا۔ لیکن موت کے بعد جنت اس کی آزادی ہوگی جہاں وہ ہمیشہ اپنی پسند کی نعمتوں سے لطف اٹھائے گا۔ اس کے برعکس کافر اس دنیا میں جو چاہتا ہے کرتا ہے، اس لیے دنیا اسے جنت جیسی لگتی ہے، مگر موت کے بعد اسے عذاب کا سامنا ہوگا۔ مثال کے طور پر جب تم کھیل چھوڑ کر نماز پڑھتے ہو تو لمحہ بھر مشکل لگتا ہے، لیکن اللہ تمہارے لیے جنت تیار کر رہا ہے۔ ہمیشہ کی زندگی کے لیے اس چھوٹی زندگی میں صبر کرو۔'],
[16,'Not Speaking for Three Days','لَا يَحِلُّ لِمُؤْمِنٍ أَنْ يَهْجُرَ أَخَاهُ فَوْقَ ثَلَاثِ لَيَالٍ','It is not allowed for a Muslim to cut off ties with his Muslim brother for more than three days.','کسی مسلمان کے لیے جائز نہیں کہ وہ اپنے مسلمان بھائی سے تین دن سے زیادہ تعلق توڑے رکھے۔','Bukhari and Muslim','Sometimes friends and brothers quarrel over small things and stop talking to each other. This hadith teaches us that a Muslim must not stay cut off from his Muslim brother for more than three days. Three days are enough for anger to cool down; after that, we must make peace. The one who starts with salam and forgiveness first is the better of the two. For example, if you fought with your friend over a game and did not talk for two days, on the third day go to him, say Assalamu alaikum, say sorry and shake hands. You will feel light in your heart, and Allah will be pleased with you. Do not let Shaytan keep hatred alive between you and your brother.','کبھی دوست اور بھائی چھوٹی باتوں پر لڑ کر ایک دوسرے سے بات کرنا چھوڑ دیتے ہیں۔ یہ حدیث سکھاتی ہے کہ مسلمان اپنے مسلمان بھائی سے تین دن سے زیادہ تعلق توڑے نہ رکھے۔ غصہ ٹھنڈا ہونے کے لیے تین دن کافی ہیں؛ اس کے بعد صلح کر لینی چاہیے۔ جو پہلے سلام اور معافی کی ابتدا کرے وہ دونوں میں بہتر ہے۔ مثال کے طور پر اگر کھیل پر دوست سے لڑائی ہو گئی اور دو دن بات نہ ہوئی تو تیسرے دن اس کے پاس جاؤ، السلام علیکم کہو، معافی مانگو اور ہاتھ ملاؤ۔ تمہارے دل کو سکون ملے گا اور اللہ تم سے خوش ہوگا۔ شیطان کو اپنے اور بھائی کے درمیان نفرت زندہ نہ رکھنے دو۔'],
[17,'Not Stung Twice','لَا يُلْدَغُ الْمَرْءُ مِنْ جُحْرٍ وَاحِدٍ مَرَّتَيْنِ','A believer is not stung twice from the same hole.','مومن ایک ہی سوراخ سے دو بار نہیں ڈسا جاتا۔','Bukhari and Muslim','This hadith gives a beautiful example: a wise believer does not put his hand into the same hole twice after being stung once. It means we should learn from our mistakes and from bad experiences, so that the same harm does not happen again. For example, if you once touched a hot pot and burnt your finger, you will be careful next time and use a cloth. If a friend once cheated you in a game, you will be careful before trusting him in the same way again. Making a mistake once is human, but repeating the same mistake again and again is foolish. A smart Muslim thinks, learns and becomes careful. Always ask yourself: what did I learn from this?','یہ حدیث ایک خوبصورت مثال دیتی ہے: عقلمند مومن ایک بار ڈسے جانے کے بعد اسی سوراخ میں دوبارہ ہاتھ نہیں ڈالتا۔ اس کا مطلب ہے کہ ہمیں اپنی غلطیوں اور برے تجربوں سے سیکھنا چاہیے تاکہ وہی نقصان دوبارہ نہ ہو۔ مثال کے طور پر اگر ایک بار گرم برتن چھو کر انگلی جل گئی تو اگلی بار احتیاط کرو گے اور کپڑا استعمال کرو گے۔ اگر دوست نے ایک بار کھیل میں دھوکا دیا تو دوبارہ اسی طرح بھروسا کرنے سے پہلے محتاط رہو گے۔ ایک بار غلطی کرنا انسانی بات ہے، لیکن بار بار وہی غلطی دہرانا بے وقوفی ہے۔ سمجھدار مسلمان سوچتا ہے، سیکھتا ہے اور محتاط ہو جاتا ہے۔ ہمیشہ خود سے پوچھو: میں نے اس سے کیا سیکھا؟'],
[18,'Richness of the Heart','الْغِنَى غِنَى النَّفْسِ','True richness is the richness of the heart.','اصل دولت دل کی دولت ہے۔','Bukhari and Muslim','Many people think a rich person is the one who has lots of money, a big house and many toys. But this hadith tells us that true richness is the richness of the heart. A person whose heart is content and thankful feels rich even with little, while a greedy person never feels satisfied even with a lot. For example, a child who has one toy and plays happily, thanking Allah, is richer in heart than a child who has ten toys but keeps crying for more. Contentment brings peace, and thankfulness brings more blessings from Allah. So always say Alhamdulillah for what you have, share with others, and do not keep looking at what others have. A thankful heart is a real treasure.','بہت سے لوگ سمجھتے ہیں کہ امیر وہ ہے جس کے پاس بہت پیسہ، بڑا گھر اور بہت سے کھلونے ہوں۔ لیکن یہ حدیث بتاتی ہے کہ اصل دولت دل کی دولت ہے۔ جس کا دل مطمئن اور شکر گزار ہو وہ تھوڑے میں بھی خود کو امیر محسوس کرتا ہے، جبکہ لالچی انسان بہت کچھ پا کر بھی مطمئن نہیں ہوتا۔ مثال کے طور پر وہ بچہ جس کے پاس ایک کھلونا ہے اور وہ اللہ کا شکر کر کے خوشی سے کھیلتا ہے، دل کا زیادہ امیر ہے اس بچے سے جس کے پاس دس کھلونے ہیں مگر وہ مزید کے لیے روتا رہتا ہے۔ قناعت سکون لاتی ہے اور شکر اللہ کی مزید نعمتیں لاتا ہے۔ اس لیے جو کچھ ہے اس پر الحمدللہ کہو، دوسروں کے ساتھ بانٹو اور دوسروں کی چیزوں کو دیکھتے نہ رہو۔ شکر گزار دل اصل خزانہ ہے۔'],
[19,'Like a Traveller','كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ أَوْ عَابِرُ سَبِيلٍ','Live in this world as if you are a traveller, or one who is crossing a road.','دنیا میں اس طرح رہو جیسے تم مسافر ہو یا راستہ عبور کرنے والے۔','Bukhari and Muslim','The Prophet, peace be upon him, taught us to live in this world like a traveller. A traveller does not build a palace on the road; he carries only what he needs and keeps moving towards his home. In the same way, this world is not our forever home. Our real home is the Hereafter, and we are only passing through this world for a short time. For example, when your family travels to another city, you do not unpack everything and settle in the hotel; you know you will return home soon. So do not love this world too much, and do not forget death. Use your time for salah, Quran, good manners and helping others, because these good deeds are the luggage we will take with us.','نبی کریم ﷺ نے ہمیں اس دنیا میں مسافر کی طرح رہنا سکھایا۔ مسافر راستے میں محل نہیں بناتا؛ وہ صرف ضرورت کا سامان لیتا ہے اور اپنے گھر کی طرف بڑھتا رہتا ہے۔ اسی طرح یہ دنیا ہمارا ہمیشہ کا گھر نہیں ہے۔ ہمارا اصل گھر آخرت ہے اور ہم اس دنیا سے صرف تھوڑے وقت کے لیے گزر رہے ہیں۔ مثال کے طور پر جب خاندان کسی دوسرے شہر سفر کرے تو ہوٹل میں سارا سامان کھول کر بس نہیں جاتے؛ معلوم ہوتا ہے کہ جلد گھر واپس جانا ہے۔ اس لیے اس دنیا سے زیادہ محبت نہ کرو اور موت کو نہ بھولو۔ اپنا وقت نماز، قرآن، اچھے اخلاق اور دوسروں کی مدد میں لگاؤ، کیونکہ یہی نیک اعمال وہ سامان ہیں جو ہم اپنے ساتھ لے جائیں گے۔'],
[20,'Telling Everything You Hear','كَفَى بِالْمَرْءِ كَذِبًا أَنْ يُحَدِّثَ بِكُلِّ مَا سَمِعَ','It is enough for a person to be a liar that he starts telling people everything he hears, without checking it.','انسان کے جھوٹا ہونے کے لیے یہی کافی ہے کہ وہ ہر سنی ہوئی بات بغیر تحقیق کے بیان کر دے۔','Muslim and Mishkat','This hadith warns us about spreading news without checking it. A person who repeats everything he hears will certainly spread some lies, because much of what people say is wrong or incomplete. That is why the Prophet, peace be upon him, said it is enough for a person to be counted a liar if he tells everything he hears. For example, if someone says that tomorrow is a holiday, do not announce it to the whole class until your teacher confirms it. On the phone and internet also, many messages and videos are false. A wise Muslim first checks: is this true? Who said it? Only then does he share it. Protecting our tongue from unverified talk protects us from sin and protects others from harm.','یہ حدیث ہمیں بغیر تحقیق کے خبر پھیلانے سے خبردار کرتی ہے۔ جو شخص ہر سنی ہوئی بات آگے بیان کرتا ہے وہ یقیناً کچھ جھوٹ بھی پھیلائے گا، کیونکہ لوگوں کی بہت سی باتیں غلط یا ادھوری ہوتی ہیں۔ اسی لیے نبی کریم ﷺ نے فرمایا کہ انسان کے جھوٹا ہونے کے لیے یہی کافی ہے کہ وہ ہر سنی بات بیان کر دے۔ مثال کے طور پر اگر کوئی کہے کہ کل چھٹی ہے تو پوری کلاس میں اعلان نہ کرو جب تک استاد تصدیق نہ کرے۔ فون اور انٹرنیٹ پر بھی بہت سے پیغامات اور ویڈیوز جھوٹے ہوتے ہیں۔ سمجھدار مسلمان پہلے تحقیق کرتا ہے: کیا یہ سچ ہے؟ کس نے کہا؟ پھر ہی آگے بتاتا ہے۔ غیر مصدقہ بات سے زبان کی حفاظت ہمیں گناہ سے اور دوسروں کو نقصان سے بچاتی ہے۔'],
[21,'Deen Is Goodwill','الدِّينُ النَّصِيحَةُ','Deen is the name of goodwill, wishing well for others.','دین خیر خواہی کا نام ہے۔','Muslim','Deen is goodwill: wishing well for Allah, His Book, His Prophet, the leaders of the Muslims and all ordinary people. Goodwill for Allah means worshipping Him sincerely and obeying Him. Goodwill for His Book means reading the Quran, learning it and acting upon it. Goodwill for His Prophet, peace be upon him, means loving him and following his Sunnah. And goodwill for people means wanting goodness for them, advising them kindly and never cheating them. For example, if your friend is about to make a mistake, gently stopping him is goodwill. If you see someone struggling with homework, helping him sincerely is goodwill. A heart full of goodwill has no jealousy, no hatred and no cheating in it.','دین خیر خواہی کا نام ہے: اللہ، اس کی کتاب، اس کے نبی ﷺ، مسلمانوں کے حکمرانوں اور تمام عام لوگوں کی خیر خواہی۔ اللہ کی خیر خواہی کا مطلب ہے اخلاص سے اس کی عبادت اور اطاعت کرنا۔ اس کی کتاب کی خیر خواہی کا مطلب ہے قرآن پڑھنا، سیکھنا اور اس پر عمل کرنا۔ اس کے نبی ﷺ کی خیر خواہی کا مطلب ہے ان سے محبت کرنا اور ان کی سنت پر چلنا۔ اور لوگوں کی خیر خواہی کا مطلب ہے ان کے لیے بھلائی چاہنا، نرمی سے نصیحت کرنا اور کبھی دھوکا نہ دینا۔ مثال کے طور پر اگر دوست غلطی کرنے لگے تو نرمی سے روک دینا خیر خواہی ہے۔ اگر کوئی پڑھائی میں مشکل میں ہو تو اخلاص سے مدد کرنا خیر خواہی ہے۔ خیر خواہی سے بھرے دل میں حسد، نفرت اور دھوکا نہیں ہوتا۔'],
[22,'Covering Faults','مَنْ سَتَرَ مُسْلِمًا سَتَرَهُ اللَّهُ يَوْمَ الْقِيَامَةِ','Whoever covers the faults of a Muslim, Allah will cover his faults on the Day of Qiyamah.','جو کسی مسلمان کی پردہ پوشی کرے، اللہ قیامت کے دن اس کی پردہ پوشی کرے گا۔','Bukhari and Muslim','Every person makes mistakes, and nobody likes his faults to be announced in front of everyone. This hadith teaches us to cover the faults of a Muslim instead of exposing them. If you see your friend do something wrong in private, do not run and tell the whole class to shame him. Instead, advise him quietly and keep his secret. For example, if your brother breaks something at home and feels sorry, do not tell every guest about it to embarrass him. Allah promises that whoever covers a Muslim’s fault in this world, Allah will cover his faults on the Day of Qiyamah, when everyone will need His mercy most. Covering faults is kindness, and exposing faults is cruelty. Choose kindness.','ہر انسان غلطی کرتا ہے اور کوئی پسند نہیں کرتا کہ اس کی غلطیاں سب کے سامنے بیان کی جائیں۔ یہ حدیث سکھاتی ہے کہ مسلمان کی پردہ پوشی کرو، اسے رسوا نہ کرو۔ اگر دوست کو تنہائی میں غلط کام کرتے دیکھو تو دوڑ کر پوری کلاس کو بتا کر اسے شرمندہ نہ کرو۔ بلکہ چپکے سے نصیحت کرو اور اس کا راز رکھو۔ مثال کے طور پر اگر بھائی گھر میں کوئی چیز توڑ دے اور شرمندہ ہو تو ہر مہمان کو بتا کر اسے خجل نہ کرو۔ اللہ کا وعدہ ہے کہ جو دنیا میں کسی مسلمان کی پردہ پوشی کرے گا، اللہ قیامت کے دن اس کی پردہ پوشی کرے گا، جب ہر ایک کو اس کی رحمت کی سب سے زیادہ ضرورت ہوگی۔ پردہ پوشی مہربانی ہے اور عیب اچھالنا ظلم ہے۔ مہربانی اختیار کرو۔'],
[23,'Leaving Useless Things','مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ','The goodness of a person\'s Islam is that he leaves useless things.','انسان کے اسلام کی خوبی یہ ہے کہ وہ بے فائدہ چیزوں کو چھوڑ دے۔','Tirmidhi and Ahmad','Time is a great gift from Allah, and a good Muslim does not waste it in useless things. This hadith tells us that leaving useless talk, useless questions and useless activities is a sign of the goodness of a person’s Islam. Useless things are those that bring no benefit in this world or the Hereafter, like gossiping about others, arguing about silly matters, or spending hours on games and videos. For example, instead of watching cartoons for three hours, you could read the Quran, learn something new, help your mother and still play for a little while. Every minute that passes never returns. So before doing something, ask yourself: will this benefit me? If not, leave it and choose something useful.','وقت اللہ کی بڑی نعمت ہے اور اچھا مسلمان اسے بے فائدہ چیزوں میں ضائع نہیں کرتا۔ یہ حدیث بتاتی ہے کہ بے فائدہ باتیں، بے فائدہ سوال اور بے فائدہ کام چھوڑ دینا انسان کے اسلام کی خوبی کی علامت ہے۔ بے فائدہ چیزیں وہ ہیں جن سے دنیا یا آخرت میں کوئی فائدہ نہ ہو، جیسے دوسروں کی غیبت، فضول باتوں پر بحث، یا گھنٹوں کھیل اور ویڈیوز میں گزارنا۔ مثال کے طور پر تین گھنٹے کارٹون دیکھنے کے بجائے قرآن پڑھ سکتے ہو، کچھ نیا سیکھ سکتے ہو، امی کی مدد کر سکتے ہو اور تھوڑی دیر کھیل بھی سکتے ہو۔ گزرا ہوا ہر لمحہ واپس نہیں آتا۔ اس لیے کوئی کام کرنے سے پہلے خود سے پوچھو: کیا اس سے مجھے فائدہ ہوگا؟ اگر نہیں تو اسے چھوڑ کر مفید کام اختیار کرو۔'],
[24,'Picture-Makers','أَشَدُّ النَّاسِ عَذَابًا يَوْمَ الْقِيَامَةِ الْمُصَوِّرُونَ','On the Day of Qiyamah, the people in the greatest punishment will be the picture-makers.','قیامت کے دن سب سے سخت عذاب تصویر بنانے والوں کو ہوگا۔','Bukhari and Muslim','This hadith gives a very strong warning about making pictures and statues of living beings, like humans and animals. On the Day of Qiyamah, such picture-makers will be in severe punishment, because only Allah is the Creator who gives life and shape to His creation. Making images of living beings imitates Allah’s creation, which is a serious sin in Islam. For example, when you draw in your art class, you can draw trees, flowers, houses, mountains, the sun and the moon — there are so many beautiful things in nature to draw. But avoid drawing faces and bodies of people and animals. This keeps us safe from a major sin and still lets us enjoy art in a halal way. Always ask your teacher if you are unsure.','یہ حدیث جانداروں، جیسے انسانوں اور جانوروں، کی تصویریں اور مجسمے بنانے کے بارے میں سخت تنبیہ کرتی ہے۔ قیامت کے دن ایسے تصویر ساز سخت عذاب میں ہوں گے، کیونکہ صرف اللہ خالق ہے جو اپنی مخلوق کو زندگی اور شکل دیتا ہے۔ جانداروں کی تصویریں بنانا اللہ کی تخلیق کی مشابہت ہے، جو اسلام میں بڑا گناہ ہے۔ مثال کے طور پر آرٹ کی کلاس میں درخت، پھول، گھر، پہاڑ، سورج اور چاند بنا سکتے ہو — قدرت میں بنانے کے لیے بہت سی خوبصورت چیزیں ہیں۔ لیکن انسانوں اور جانوروں کے چہرے اور جسم بنانے سے بچو۔ اس سے ہم بڑے گناہ سے محفوظ رہتے ہیں اور حلال طریقے سے فن سے لطف بھی اٹھا سکتے ہیں۔ شک ہو تو ہمیشہ استاد سے پوچھ لو۔'],
[25,'A Muslim\'s Brother','الْمُسْلِمُ أَخُو الْمُسْلِمِ','A Muslim is the brother of a Muslim.','مسلمان مسلمان کا بھائی ہے۔','Muslim','This short hadith carries a very big meaning: a Muslim is the brother of a Muslim. Brotherhood in Islam is not only by blood; it is by faith. That means we should love one another, help one another in difficulty, visit one another when sick, and never leave a Muslim brother alone in trouble. For example, if a new student joins your class and feels shy and lonely, sitting with him, sharing your lunch and helping him learn the rules is true brotherhood. If your friend is being teased by others, standing with him and stopping the teasing is brotherhood. When Muslims live like brothers, Shaytan cannot divide them, and Allah’s mercy comes down upon them. Treat every Muslim as you treat your own brother.','یہ چھوٹی سی حدیث بہت بڑا مطلب رکھتی ہے: مسلمان مسلمان کا بھائی ہے۔ اسلام میں بھائی چارہ صرف خون سے نہیں، ایمان سے ہے۔ اس کا مطلب ہے کہ ہم ایک دوسرے سے محبت کریں، مشکل میں مدد کریں، بیماری میں عیادت کریں اور مسلمان بھائی کو تکلیف میں اکیلا نہ چھوڑیں۔ مثال کے طور پر اگر نیا طالب علم کلاس میں آئے اور شرمائے اور اکیلا محسوس کرے تو اس کے ساتھ بیٹھنا، کھانا بانٹنا اور اصول سمجھانا اصل بھائی چارہ ہے۔ اگر دوست کو دوسرے تنگ کر رہے ہوں تو اس کے ساتھ کھڑے ہو کر تنگ کرنا رکوانا بھائی چارہ ہے۔ جب مسلمان بھائیوں کی طرح رہتے ہیں تو شیطان انہیں تقسیم نہیں کر سکتا اور اللہ کی رحمت ان پر نازل ہوتی ہے۔ ہر مسلمان کے ساتھ ایسا برتاؤ کرو جیسا اپنے بھائی کے ساتھ کرتے ہو۔'],
[26,'Liking for Your Brother','لَا يُؤْمِنُ عَبْدٌ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ','No servant can become a complete Muslim until he likes for his brother what he likes for himself.','کوئی بندہ کامل مسلمان نہیں ہو سکتا جب تک وہ اپنے بھائی کے لیے وہی پسند نہ کرے جو اپنے لیے پسند کرتا ہے۔','Bukhari and Muslim','This hadith teaches us the secret of complete iman: to like for your brother what you like for yourself. If you like good food, good clothes, success in exams and happiness for yourself, then wish the same for your brother and friend. A heart that feels jealous when others succeed is not yet complete in faith. For example, if your friend gets the first position in class, be happy for him and congratulate him instead of feeling jealous. If you have two sweets and your brother has none, sharing one with him is this hadith in action. When we wish good for others, Allah gives us good as well, and love grows between people. Selfishness makes hearts small; wishing well for others makes hearts big.','یہ حدیث ہمیں مکمل ایمان کا راز سکھاتی ہے: اپنے بھائی کے لیے وہی پسند کرو جو اپنے لیے پسند کرتے ہو۔ اگر تم اپنے لیے اچھا کھانا، اچھے کپڑے، امتحان میں کامیابی اور خوشی پسند کرتے ہو تو اپنے بھائی اور دوست کے لیے بھی وہی چاہو۔ جو دل دوسروں کی کامیابی پر حسد کرے اس کا ایمان ابھی مکمل نہیں۔ مثال کے طور پر اگر دوست کلاس میں اول آ جائے تو حسد کے بجائے خوش ہو کر مبارک باد دو۔ اگر تمہارے پاس دو مٹھائیاں ہوں اور بھائی کے پاس کوئی نہ ہو تو ایک اسے دے دینا اس حدیث پر عمل ہے۔ جب ہم دوسروں کے لیے بھلائی چاہتے ہیں تو اللہ ہمیں بھی بھلائی دیتا ہے اور لوگوں میں محبت بڑھتی ہے۔ خود غرضی دل کو چھوٹا کرتی ہے؛ دوسروں کی خیر خواہی دل کو بڑا کرتی ہے۔'],
[27,'Safety of Neighbours','لَا يَدْخُلُ الْجَنَّةَ مَنْ لَا يَأْمَنُ جَارُهُ بَوَائِقَهُ','The person from whose evil his neighbours are not safe will not enter Jannah (at first).','وہ شخص جنت میں داخل نہیں ہوگا جس کے شر سے اس کے پڑوسی محفوظ نہ ہوں۔','Muslim','Neighbours have a great right in Islam. This hadith warns that a person whose neighbours are not safe from his evil will not enter Jannah at first. Evil to neighbours includes making loud noise at night, throwing litter near their door, blocking their way, and speaking harshly to them. Our neighbours should feel safe and happy living near us. For example, when you play outside, do not throw the ball into the neighbour’s window or shout under their window when someone is sleeping. If your mother cooks something special, sending a plate to the neighbour is a beautiful Sunnah. The Prophet, peace be upon him, was so kind to his neighbours that the Companions thought neighbours would even inherit from one another.','اسلام میں پڑوسیوں کا بہت بڑا حق ہے۔ یہ حدیث خبردار کرتی ہے کہ جس شخص کے شر سے اس کے پڑوسی محفوظ نہ ہوں وہ پہلے جنت میں داخل نہیں ہوگا۔ پڑوسیوں کو تکلیف دینے میں رات کو شور کرنا، ان کے دروازے کے پاس گندگی پھینکنا، راستہ روکنا اور سختی سے بولنا شامل ہے۔ ہمارے پڑوسی ہمارے قریب خود کو محفوظ اور خوش محسوس کریں۔ مثال کے طور پر باہر کھیلتے ہوئے گیند پڑوسی کی کھڑکی میں نہ مارو اور جب کوئی سو رہا ہو تو اس کی کھڑکی کے نیچے شور نہ کرو۔ اگر امی کچھ خاص پکائیں تو پڑوسی کو ایک پلیٹ بھیجنا خوبصورت سنت ہے۔ نبی کریم ﷺ پڑوسیوں کے ساتھ اتنے مہربان تھے کہ صحابہ سمجھے کہ شاید پڑوسی ایک دوسرے کے وارث بھی بن جائیں گے۔'],
[28,'The Last Prophet','أَنَا خَاتَمُ النَّبِيِّينَ لَا نَبِيَّ بَعْدِي','I am the last Prophet. There will be no Prophet after me.','میں آخری نبی ہوں۔ میرے بعد کوئی نبی نہیں آئے گا۔','Bukhari and Muslim','This hadith tells us a very important belief of Islam: Prophet Muhammad, peace be upon him, is the last Prophet of Allah. Before him, Allah sent many prophets, like Adam, Nuh, Ibrahim, Musa and Isa, peace be upon them all. But after Muhammad, peace be upon him, no new prophet will ever come until the Day of Qiyamah. Anyone who claims to be a prophet after him is a liar. The Quran is Allah’s final Book, and Islam is the complete and final religion for all people until the end of time. For example, just as a building is completed with its last brick, the building of prophethood was completed with our Prophet, peace be upon him. We love him, follow his Sunnah, and believe that guidance will always be found in the Quran and his teachings.','یہ حدیث ہمیں اسلام کا بہت اہم عقیدہ بتاتی ہے: حضرت محمد ﷺ اللہ کے آخری نبی ہیں۔ ان سے پہلے اللہ نے بہت سے انبیاء بھیجے، جیسے آدم، نوح، ابراہیم، موسیٰ اور عیسیٰ علیہم السلام۔ لیکن محمد ﷺ کے بعد قیامت تک کوئی نیا نبی کبھی نہیں آئے گا۔ جو ان کے بعد نبوت کا دعویٰ کرے وہ جھوٹا ہے۔ قرآن اللہ کی آخری کتاب ہے اور اسلام قیامت تک تمام انسانوں کے لیے مکمل اور آخری دین ہے۔ مثال کے طور پر جیسے عمارت آخری اینٹ سے مکمل ہوتی ہے، ویسے ہی نبوت کی عمارت ہمارے نبی ﷺ سے مکمل ہوئی۔ ہم ان سے محبت کرتے ہیں، ان کی سنت پر چلتے ہیں اور یقین رکھتے ہیں کہ ہدایت ہمیشہ قرآن اور ان کی تعلیمات میں ملے گی۔'],
[29,'Live as Brothers','لَا تَقَاطَعُوا وَلَا تَدَابَرُوا وَلَا تَبَاغَضُوا وَلَا تَحَاسَدُوا وَكُونُوا عِبَادَ اللَّهِ إِخْوَانًا','Do not cut off ties with one another, do not turn against one another, do not keep hatred for one another, and do not envy one another. And O servants of Allah, live together as brothers.','آپس میں تعلق نہ توڑو، ایک دوسرے سے منہ نہ موڑو، بغض نہ رکھو اور حسد نہ کرو۔ اور اے اللہ کے بندو، بھائی بھائی بن کر رہو۔','Bukhari','In this hadith the Prophet, peace be upon him, forbade four bad habits that destroy love between Muslims: cutting off ties, turning away from one another, keeping hatred in the heart, and envying one another. Then he gave the cure: O servants of Allah, live as brothers. Hatred and envy make the heart sick and unhappy, while brotherhood makes life sweet. For example, if your friend gets a new bicycle, do not envy him or stop talking to him; be happy for him and make dua that Allah blesses it for him. If a misunderstanding happens, talk kindly and clear it instead of turning your face away. A community of brothers helps one another, forgives quickly and stays united, and Allah loves such people.','اس حدیث میں نبی کریم ﷺ نے چار بری عادتوں سے منع فرمایا جو مسلمانوں کی محبت ختم کر دیتی ہیں: تعلق توڑنا، ایک دوسرے سے منہ موڑنا، دل میں بغض رکھنا اور حسد کرنا۔ پھر علاج بتایا: اے اللہ کے بندو، بھائی بھائی بن کر رہو۔ نفرت اور حسد دل کو بیمار اور ناخوش کرتے ہیں، جبکہ بھائی چارہ زندگی کو میٹھا بنا دیتا ہے۔ مثال کے طور پر اگر دوست کو نئی سائیکل ملے تو حسد نہ کرو اور بات بند نہ کرو؛ خوش ہو اور دعا کرو کہ اللہ اس میں برکت دے۔ اگر غلط فہمی ہو جائے تو منہ موڑنے کے بجائے نرمی سے بات کر کے دور کرو۔ بھائیوں کی جماعت ایک دوسرے کی مدد کرتی ہے، جلد معاف کرتی ہے اور متحد رہتی ہے، اور اللہ ایسے لوگوں کو پسند کرتا ہے۔'],
[30,'Truth Saves','إِنَّ الصِّدْقَ يُنْجِي وَالْكَذِبَ يُهْلِكُ','Truly, truthfulness saves, and lying destroys.','بے شک سچ نجات دیتا ہے اور جھوٹ ہلاک کرتا ہے۔','Muslim','Truthfulness is one of the greatest qualities of a Muslim. This hadith tells us that truth saves a person, while lying destroys him. Truth may seem difficult for a moment, but it always brings safety, honour and peace in the end. Lying may seem easy and clever, but it brings shame, fear and destruction. For example, if you break a glass at home and tell your mother the truth, she may forgive you quickly because you were honest. But if you lie and blame your brother, the lie will grow, your heart will feel heavy, and when the truth comes out you will lose trust. The Prophet, peace be upon him, was known as Al-Amin, the trustworthy, even before prophethood. Always speak the truth, even when it is hard.','سچائی مسلمان کی سب سے بڑی صفات میں سے ہے۔ یہ حدیث بتاتی ہے کہ سچ انسان کو بچاتا ہے اور جھوٹ اسے ہلاک کرتا ہے۔ سچ لمحہ بھر مشکل لگ سکتا ہے، لیکن آخر میں ہمیشہ سلامتی، عزت اور سکون لاتا ہے۔ جھوٹ آسان اور چالاکی لگ سکتا ہے، مگر شرمندگی، خوف اور تباہی لاتا ہے۔ مثال کے طور پر اگر گھر میں گلاس ٹوٹ جائے اور امی کو سچ بتا دو تو وہ جلد معاف کر دیں گی کیونکہ تم سچے تھے۔ لیکن اگر جھوٹ بول کر بھائی پر الزام لگا دو تو جھوٹ بڑھے گا، دل بوجھل رہے گا اور سچ سامنے آنے پر اعتماد ختم ہو جائے گا۔ نبی کریم ﷺ نبوت سے پہلے بھی الامین، امانت دار، کے نام سے مشہور تھے۔ ہمیشہ سچ بولو، چاہے مشکل ہو۔'],
[31,'Major Sins','الْكَبَائِرُ: الْإِشْرَاكُ بِاللَّهِ، وَعُقُوقُ الْوَالِدَيْنِ، وَقَتْلُ النَّفْسِ، وَشَهَادَةُ الزُّورِ','Among the major sins are: joining partners with Allah, disobeying parents, killing someone unjustly, and giving false witness.','بڑے گناہوں میں سے ہیں: اللہ کے ساتھ شرک کرنا، والدین کی نافرمانی، ناحق قتل کرنا، اور جھوٹی گواہی دینا۔','Bukhari and Muslim','Major sins are the biggest sins that bring Allah’s anger and severe punishment. In this hadith the Prophet, peace be upon him, named four of them: joining partners with Allah, disobeying parents, killing someone unjustly, and giving false witness. Shirk is the greatest sin because worship belongs to Allah alone. Disobeying parents hurts those who raised us with love. Killing an innocent person destroys a life that Allah made sacred. And false witness means lying in a way that takes away someone’s right. For example, if you are asked what you saw in a fight at school, say only the truth, even if your friend is involved. Stay far from these sins, obey your parents, and always worship Allah alone.','بڑے گناہ وہ ہیں جو اللہ کی ناراضی اور سخت عذاب کا سبب بنتے ہیں۔ اس حدیث میں نبی کریم ﷺ نے ان میں سے چار بتائے: اللہ کے ساتھ شرک کرنا، والدین کی نافرمانی، ناحق قتل کرنا اور جھوٹی گواہی دینا۔ شرک سب سے بڑا گناہ ہے کیونکہ عبادت صرف اللہ کا حق ہے۔ والدین کی نافرمانی ان کا دل دکھاتی ہے جنہوں نے محبت سے پالا۔ بے گناہ انسان کو قتل کرنا اس زندگی کو ختم کرنا ہے جسے اللہ نے محترم بنایا۔ اور جھوٹی گواہی کا مطلب ہے ایسا جھوٹ بولنا جس سے کسی کا حق چھن جائے۔ مثال کے طور پر اسکول کی لڑائی کے بارے میں پوچھا جائے تو صرف سچ بتاؤ، چاہے دوست ہی کیوں نہ شامل ہو۔ ان گناہوں سے دور رہو، والدین کی اطاعت کرو اور ہمیشہ صرف اللہ کی عبادت کرو۔'],
[32,'Trustworthiness','لَا إِيمَانَ لِمَنْ لَا أَمَانَةَ لَهُ','Whoever has no trustworthiness has no iman.','جس میں امانت داری نہیں، اس کا ایمان نہیں۔','Bayhaqi','Amanah means trust: anything given to you to keep safe, like someone’s book, money, secret or responsibility. This hadith tells us that a person who has no trustworthiness has no complete iman. Keeping trusts is a sign of a true believer, and breaking trusts is a sign of hypocrisy. For example, if your friend lends you his pen or his story book, take care of it and return it in good condition on time. If someone tells you a secret, do not spread it to others. Even our body, our time and our knowledge are trusts from Allah, and we must use them in good ways. When people know you are trustworthy, they trust you and love you, just as people trusted the Prophet, peace be upon him.','امانت کا مطلب ہے وہ چیز جو حفاظت کے لیے تمہیں دی جائے، جیسے کسی کی کتاب، پیسے، راز یا ذمہ داری۔ یہ حدیث بتاتی ہے کہ جس میں امانت داری نہیں اس کا ایمان مکمل نہیں۔ امانت کی حفاظت سچے مومن کی علامت ہے اور خیانت منافقت کی علامت ہے۔ مثال کے طور پر اگر دوست اپنا قلم یا کہانی کی کتاب ادھار دے تو اس کی حفاظت کرو اور وقت پر اچھی حالت میں واپس کرو۔ اگر کوئی راز بتائے تو دوسروں تک نہ پھیلاؤ۔ ہمارا جسم، وقت اور علم بھی اللہ کی امانتیں ہیں اور انہیں اچھے کاموں میں استعمال کرنا چاہیے۔ جب لوگ جانیں کہ تم امانت دار ہو تو تم پر بھروسا اور محبت کرتے ہیں، جیسے لوگ نبی کریم ﷺ پر بھروسا کرتے تھے۔'],
[33,'Every Bid\'ah','كُلُّ بِدْعَةٍ ضَلَالَةٌ','Every bid\'ah (innovation in deen) is misguidance.','ہر بدعت گمراہی ہے۔','Muslim','Bid‘ah means inventing a new way of worship in deen that the Prophet, peace be upon him, and his Companions did not do. This hadith tells us that every bid‘ah is misguidance, because Islam is already complete. Allah completed our religion, and the Prophet, peace be upon him, taught us everything we need to worship Allah correctly. Adding new acts of worship means thinking that the religion was incomplete, which is wrong. For example, we pray salah exactly as the Prophet, peace be upon him, prayed, and we do not add extra rak‘ahs or new words of our own invention. New things in worldly matters, like cars and computers, are not bid‘ah; bid‘ah is only in matters of worship. So learn the Sunnah and follow it carefully.','بدعت کا مطلب ہے دین میں عبادت کا نیا طریقہ ایجاد کرنا جو نبی کریم ﷺ اور صحابہ کرام نے نہ کیا ہو۔ یہ حدیث بتاتی ہے کہ ہر بدعت گمراہی ہے، کیونکہ اسلام پہلے ہی مکمل ہے۔ اللہ نے ہمارا دین مکمل کر دیا اور نبی کریم ﷺ نے اللہ کی صحیح عبادت کے لیے ہر ضروری بات سکھا دی۔ عبادت کے نئے طریقے شامل کرنا یہ سمجھنا ہے کہ دین ادھورا تھا، جو غلط ہے۔ مثال کے طور پر ہم نماز بالکل ویسے پڑھتے ہیں جیسے نبی کریم ﷺ نے پڑھی، اور اپنی طرف سے اضافی رکعتیں یا نئے الفاظ شامل نہیں کرتے۔ دنیاوی معاملات میں نئی چیزیں، جیسے گاڑیاں اور کمپیوٹر، بدعت نہیں؛ بدعت صرف عبادت کے معاملات میں ہے۔ اس لیے سنت سیکھو اور احتیاط سے اس پر عمل کرو۔'],
[34,'The Quarrelsome Person','أَبْغَضُ الرِّجَالِ عِنْدَ اللَّهِ الْأَلَدُّ الْخَصِمُ','The person most hated by Allah is the quarrelsome person.','اللہ کے نزدیک سب سے ناپسندیدہ شخص جھگڑالو ہے۔','Bukhari and Muslim','A quarrelsome person is one who always argues, fights and insists on winning every argument, even over small things. This hadith tells us that such a person is the most hated by Allah. Arguing all the time destroys friendships, wastes time and hardens the heart. Even when we are right, we should speak gently and not turn every discussion into a fight. For example, if you and your friend disagree about the rules of a game, do not shout and argue for an hour. Speak calmly, listen to each other, and if needed, let it go for the sake of friendship. Allah loves gentle, peaceful people who forgive and move on. Leaving an argument even when you are right brings great reward in Jannah.','جھگڑالو وہ شخص ہے جو ہمیشہ بحث کرتا ہے، لڑتا ہے اور ہر بحث جیتنے پر اصرار کرتا ہے، چاہے بات چھوٹی ہی ہو۔ یہ حدیث بتاتی ہے کہ ایسا شخص اللہ کے نزدیک سب سے ناپسندیدہ ہے۔ ہر وقت بحث کرنا دوستیاں ختم کرتا ہے، وقت ضائع کرتا ہے اور دل سخت کر دیتا ہے۔ حق پر ہونے کے باوجود نرمی سے بات کرنی چاہیے اور ہر گفتگو کو لڑائی نہیں بنانا چاہیے۔ مثال کے طور پر کھیل کے اصولوں پر دوست سے اختلاف ہو جائے تو گھنٹہ بھر چلا کر بحث نہ کرو۔ سکون سے بات کرو، ایک دوسرے کی سنو اور ضرورت پڑے تو دوستی کی خاطر چھوڑ دو۔ اللہ نرم مزاج اور امن پسند لوگوں کو پسند کرتا ہے جو معاف کر کے آگے بڑھ جاتے ہیں۔ حق پر ہوتے ہوئے بحث چھوڑ دینا جنت میں بڑا اجر لاتا ہے۔'],
[35,'Cleanliness Is Half of Iman','الطُّهُورُ شَطْرُ الْإِيمَانِ','Cleanliness is half of iman.','صفائی نصف ایمان ہے۔','Muslim','Cleanliness is so important in Islam that the Prophet, peace be upon him, called it half of iman. This includes cleanliness of the body, clothes and surroundings, and also purity of the heart from sins like jealousy and hatred. A Muslim makes wudu before salah, keeps his teeth clean with miswak or brush, wears clean clothes and keeps his room and street clean. For example, washing your hands before eating, throwing litter in the dustbin instead of on the road, and keeping your school bag and desk tidy are all part of this hadith. Allah is Pure and loves purity, and the angels also love clean places. A clean child looks good, feels fresh, stays healthy and earns Allah’s love.','اسلام میں صفائی اتنی اہم ہے کہ نبی کریم ﷺ نے اسے نصف ایمان کہا۔ اس میں جسم، کپڑوں اور ماحول کی صفائی بھی ہے اور حسد و نفرت جیسے گناہوں سے دل کی پاکیزگی بھی۔ مسلمان نماز سے پہلے وضو کرتا ہے، مسواک یا برش سے دانت صاف رکھتا ہے، صاف کپڑے پہنتا ہے اور اپنا کمرہ اور گلی صاف رکھتا ہے۔ مثال کے طور پر کھانے سے پہلے ہاتھ دھونا، کوڑا سڑک کے بجائے کوڑے دان میں ڈالنا اور اسکول بیگ اور میز صاف رکھنا، یہ سب اس حدیث کا حصہ ہے۔ اللہ پاک ہے اور پاکیزگی کو پسند کرتا ہے، اور فرشتے بھی صاف جگہوں کو پسند کرتے ہیں۔ صاف ستھرا بچہ اچھا لگتا ہے، تازہ محسوس کرتا ہے، صحت مند رہتا ہے اور اللہ کی محبت پاتا ہے۔'],
[36,'The Most Beloved Places','أَحَبُّ الْبِلَادِ إِلَى اللَّهِ مَسَاجِدُهَا','The places most beloved to Allah are the masjids.','اللہ کو سب سے زیادہ محبوب جگہیں مسجدیں ہیں۔','Muslim','Masjids are the houses of Allah on earth and the places most beloved to Him. In the masjid, Muslims gather five times a day to pray, listen to the Quran, learn deen and meet one another with love. This hadith teaches us to love the masjid and to go there happily, especially for salah in congregation. When we enter the masjid, we should be clean, wear good clothes, walk calmly and behave respectfully, without running or shouting. For example, going with your father for Fajr or Maghrib salah, sitting quietly and listening to the imam, will fill your heart with light. Every step towards the masjid brings reward and removes sins. A heart attached to the masjid will be shaded by Allah on the Day of Qiyamah.','مسجدیں زمین پر اللہ کے گھر اور اسے سب سے زیادہ محبوب جگہیں ہیں۔ مسجد میں مسلمان دن میں پانچ بار نماز کے لیے جمع ہوتے ہیں، قرآن سنتے ہیں، دین سیکھتے ہیں اور محبت سے ملتے ہیں۔ یہ حدیث سکھاتی ہے کہ مسجد سے محبت کرو اور خوشی سے وہاں جاؤ، خاص طور پر جماعت کی نماز کے لیے۔ مسجد میں داخل ہوتے وقت صاف ستھرے ہو، اچھے کپڑے پہنو، سکون سے چلو اور ادب سے رہو، بھاگو یا شور نہ کرو۔ مثال کے طور پر والد کے ساتھ فجر یا مغرب کی نماز کے لیے جانا، خاموش بیٹھ کر امام کو سننا، تمہارے دل کو نور سے بھر دے گا۔ مسجد کی طرف ہر قدم اجر لاتا ہے اور گناہ مٹاتا ہے۔ مسجد سے جڑے دل کو اللہ قیامت کے دن اپنے سائے میں رکھے گا۔'],
[37,'Graves and Sajdah','لَا تَتَّخِذُوا الْقُبُورَ مَسَاجِدَ','Do not make graves into places of sajdah.','قبروں کو سجدے کی جگہ نہ بناؤ۔','Muslim','Sajdah is the highest act of worship, and it belongs to Allah alone. This hadith forbids making graves into places of sajdah and worship. We may visit the graveyard to remember death, to learn that this world will end, and to make dua for the deceased Muslims. But we never pray to the dead, never ask them for help, and never do sajdah at a grave, because help is asked only from Allah. For example, when you pass by a graveyard, you can say Assalamu alaikum and make dua: O Allah, forgive them and have mercy on them. This is the correct way taught by the Prophet, peace be upon him. Protecting tawheed, the oneness of Allah, is the most important lesson of this hadith.','سجدہ عبادت کا سب سے اعلیٰ عمل ہے اور یہ صرف اللہ کا حق ہے۔ یہ حدیث قبروں کو سجدے اور عبادت کی جگہ بنانے سے منع کرتی ہے۔ ہم قبرستان موت یاد کرنے، یہ سیکھنے کہ دنیا ختم ہو جائے گی، اور مرحوم مسلمانوں کے لیے دعا کرنے جا سکتے ہیں۔ لیکن ہم مردوں سے دعا نہیں مانگتے، ان سے مدد نہیں چاہتے اور قبر پر سجدہ نہیں کرتے، کیونکہ مدد صرف اللہ سے مانگی جاتی ہے۔ مثال کے طور پر قبرستان کے پاس سے گزرو تو السلام علیکم کہو اور دعا کرو: اے اللہ! ان کی مغفرت فرما اور ان پر رحم فرما۔ یہی نبی کریم ﷺ کا سکھایا ہوا صحیح طریقہ ہے۔ توحید، اللہ کی وحدانیت، کی حفاظت اس حدیث کا سب سے اہم سبق ہے۔'],
[38,'Straight Rows','لَتُسَوُّنَّ صُفُوفَكُمْ أَوْ لَيُخَالِفَنَّ اللَّهُ بَيْنَ وُجُوهِكُمْ','In salah, keep your rows straight, otherwise Allah will put differences between your faces (hearts).','نماز میں اپنی صفیں سیدھی رکھو، ورنہ اللہ تمہارے چہروں (دلوں) میں اختلاف ڈال دے گا۔','Muslim','In salah in congregation, Muslims stand in straight rows, shoulder to shoulder and foot to foot, with no gaps. This hadith warns that if rows are crooked, Allah will put differences and disunity in people’s hearts. Straight rows show that all Muslims are equal before Allah: rich and poor, young and old, stand side by side in one line. For example, when you stand for salah in the masjid, look at the line, move close to the person next to you, and straighten your row before the imam says Allahu Akbar. This small action keeps our hearts united and our salah beautiful. The angels also stand in straight rows before Allah, and we are taught to be like them in our prayer.','جماعت کی نماز میں مسلمان سیدھی صفوں میں کھڑے ہوتے ہیں، کندھے سے کندھا اور پاؤں سے پاؤں ملائے ہوئے، بغیر کسی خلا کے۔ یہ حدیث خبردار کرتی ہے کہ اگر صفیں ٹیڑھی ہوں تو اللہ لوگوں کے دلوں میں اختلاف اور نااتفاقی ڈال دے گا۔ سیدھی صفیں ظاہر کرتی ہیں کہ اللہ کے سامنے تمام مسلمان برابر ہیں: امیر اور غریب، چھوٹے اور بڑے، ایک ہی قطار میں ساتھ کھڑے ہوتے ہیں۔ مثال کے طور پر مسجد میں نماز کے لیے کھڑے ہو تو قطار دیکھو، ساتھ والے کے قریب ہو جاؤ اور امام کے اللہ اکبر کہنے سے پہلے صف سیدھی کر لو۔ یہ چھوٹا سا عمل ہمارے دلوں کو متحد اور نماز کو خوبصورت رکھتا ہے۔ فرشتے بھی اللہ کے سامنے سیدھی صفوں میں کھڑے ہوتے ہیں اور ہمیں نماز میں ان جیسا بننا سکھایا گیا ہے۔'],
[39,'Durood and Ten Mercies','مَنْ صَلَّى عَلَيَّ وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ عَشْرًا','Whoever sends durood upon me once, Allah will send ten mercies upon that person.','جو مجھ پر ایک بار درود بھیجے، اللہ اس پر دس رحمتیں بھیجتا ہے۔','Muslim','Sending durood upon the Prophet, peace be upon him, is an easy deed with a huge reward. This hadith tells us that whoever sends durood upon him once, Allah sends ten mercies upon that person. Allah also removes sins and raises ranks for the one who sends durood often. Durood means saying Sallallahu alayhi wa sallam, asking Allah to bless our Prophet, peace be upon him, who taught us Islam and prayed for his ummah day and night. For example, whenever you hear or read the name of the Prophet Muhammad, peace be upon him, say Sallallahu alayhi wa sallam at once. Make it a habit in the morning, evening and especially on Friday. The one closest to the Prophet, peace be upon him, on the Day of Qiyamah will be the one who sent the most durood upon him.','نبی کریم ﷺ پر درود بھیجنا آسان عمل ہے اور اس کا اجر بہت بڑا ہے۔ یہ حدیث بتاتی ہے کہ جو آپ ﷺ پر ایک بار درود بھیجے، اللہ اس پر دس رحمتیں بھیجتا ہے۔ اللہ کثرت سے درود بھیجنے والے کے گناہ بھی مٹاتا ہے اور درجات بلند کرتا ہے۔ درود کا مطلب ہے صلی اللہ علیہ وسلم کہنا، یعنی اللہ سے دعا کرنا کہ وہ ہمارے نبی ﷺ پر رحمت نازل فرمائے، جنہوں نے ہمیں اسلام سکھایا اور دن رات امت کے لیے دعا کی۔ مثال کے طور پر جب بھی نبی محمد ﷺ کا نام سنو یا پڑھو تو فوراً صلی اللہ علیہ وسلم کہو۔ صبح، شام اور خاص طور پر جمعہ کے دن اس کی عادت بناؤ۔ قیامت کے دن نبی کریم ﷺ کے سب سے قریب وہ ہوگا جو آپ ﷺ پر سب سے زیادہ درود بھیجتا تھا۔'],
[40,'Deeds and Their Endings','إِنَّمَا الْأَعْمَالُ بِالْخَوَاتِيمِ','Truly, deeds depend on their endings.','بے شک اعمال کا دارومدار ان کے خاتمے پر ہے۔','Bukhari and Muslim','This hadith reminds us that what matters most is how our life ends. A person may do good deeds for a long time, but if he leaves goodness at the end, his ending is bad. And a person who was far from Allah may repent sincerely at the end and meet Allah with a good ending. That is why we should never become proud of our good deeds and never lose hope in Allah’s mercy. For example, a student who studies well all year must also work hard in the final exam; the result depends on how he finishes. In the same way, keep praying, keep repenting and keep doing good until your last breath. Always make dua: O Allah, give me a good ending and let me die as a Muslim.','یہ حدیث یاد دلاتی ہے کہ سب سے اہم بات یہ ہے کہ ہماری زندگی کا خاتمہ کیسا ہوتا ہے۔ انسان لمبے عرصے تک نیک اعمال کرے لیکن آخر میں نیکی چھوڑ دے تو اس کا خاتمہ برا ہوتا ہے۔ اور جو اللہ سے دور تھا وہ آخر میں سچی توبہ کر کے اچھے خاتمے کے ساتھ اللہ سے مل سکتا ہے۔ اسی لیے اپنے نیک اعمال پر کبھی غرور نہ کرو اور اللہ کی رحمت سے کبھی مایوس نہ ہو۔ مثال کے طور پر جو طالب علم سارا سال اچھی پڑھائی کرے اسے آخری امتحان میں بھی محنت کرنی ہوتی ہے؛ نتیجہ اس پر ہے کہ وہ ختم کیسے کرتا ہے۔ اسی طرح آخری سانس تک نماز پڑھتے رہو، توبہ کرتے رہو اور نیکی کرتے رہو۔ ہمیشہ دعا کرو: اے اللہ! مجھے اچھا خاتمہ عطا فرما اور مسلمان کی حالت میں موت دے۔']
];
function libraryToggleHadithTr(n) {
  LibraryState.hadithShowTr[n] = !LibraryState.hadithShowTr[n];
  renderApp();
}
window.libraryToggleHadithTr = libraryToggleHadithTr;
function libraryToggleHadithExplain(n) {
  LibraryState.hadithShowExplain[n] = !LibraryState.hadithShowExplain[n];
  renderApp();
}
window.libraryToggleHadithExplain = libraryToggleHadithExplain;
function libraryOpenHadith() {
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  LibraryState.view = 'hadith';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryOpenHadith = libraryOpenHadith;

// Daily Duas: forty-eight masnoon duas for everyday life, most important first.
const LIBRARY_DUA_NAMES_UR = ["کھانے سے پہلے کی دعا", "کھانے کے بعد کی دعا", "کھانے سے پہلے بسم اللہ بھول جانے کی دعا", "پانی پینے کی دعا", "پانی پینے کے بعد کی دعا", "دودھ پینے کی دعا", "سونے سے پہلے کی دعا", "جاگنے کے بعد کی دعا", "بیت الخلا جانے کی دعا", "بیت الخلا سے نکلنے کی دعا", "وضو سے پہلے کی دعا", "وضو کے دوران کی دعا", "وضو کے بعد کی دعا", "گھر میں داخل ہونے کی دعا", "گھر سے نکلنے کی دعا", "اذان کے بعد کی دعا", "مسجد میں داخل ہونے کی دعا", "مسجد سے نکلنے کی دعا", "کپڑے پہننے کی دعا", "نئے کپڑے پہننے کی دعا", "کسی کو نیا لباس پہنے دیکھ کر دعا", "آئینہ دیکھنے کی دعا", "والدین کے لیے دعا", "علم کے لیے دعا", "پڑھنے سے پہلے کی دعا", "چھینک آنے کی دعا", "بارش ہونے کی دعا", "غصے کے وقت کی دعا", "اچھی اخلاق کی دعا", "مغفرت کی دعا", "بیمار کی عیادت کی دعا", "سفر کی دعا", "سفر سے واپسی کی دعا", "گھر واپسی کی دعا", "کسی کو رخصت کرنے کی دعا", "بازار میں داخل ہونے کی دعا", "قبرستان میں داخل ہونے کی دعا", "مجلس سے اٹھنے کی دعا", "مشکل کے وقت کی دعا", "کسی کو مشکل میں دیکھنے کی دعا", "برے اخلاق اور اعمال سے حفاظت کی دعا", "قرض واپس کرنے کی دعا", "پسندیدہ چیز دیکھنے کی دعا", "برکت اور رحمت کی دعا", "میزبان کے گھر سے نکلنے کی دعا", "روزہ رکھنے کی دعا (سحری)", "روزہ افطار کرنے کی دعا", "نیا چاند دیکھنے کی دعا", "مسلمان سے ملاقات کی دعا", "امتحان کے لیے دعا"];
const LIBRARY_HADITH_TITLES_UR = ["اعمال اور نیت", "مسلمان کے پانچ حق", "لوگوں پر رحم", "چغل خور", "قطع رحمی", "ظلم اندھیرا ہے", "ٹخنوں سے نیچے کپڑا", "سچا مسلمان", "نرمی", "اصل طاقتور کون", "حیا (شرم)", "باقاعدہ اعمال", "فرشتے اور تصویریں", "بہترین اخلاق", "دنیا: قید خانہ اور جنت", "تین دن بات نہ کرنا", "ایک سوراخ سے دو بار نہیں ڈسا جاتا", "دل کی دولت", "مسافر کی طرح", "سنی سنائی بات آگے کہنا", "دین خیر خواہی ہے", "عیب چھپانا", "بے کار چیزیں چھوڑنا", "تصویر بنانے والے", "مسلمان مسلمان کا بھائی ہے", "بھائی کے لیے پسند کرنا", "پڑوسیوں کی سلامتی", "آخری نبی", "بھائیوں کی طرح رہو", "سچ نجات دیتا ہے", "کبیرہ گناہ", "امانت داری", "ہر بدعت", "جھگڑالو آدمی", "صفائی آدھا ایمان ہے", "سب سے محبوب جگہیں", "قبریں اور سجدہ", "صفیں سیدھی کرنا", "درود اور دس رحمتیں", "اعمال اور ان کا انجام"];
const LIBRARY_CARD_BG = 'data:image/png;base64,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';
const LIBRARY_CARD_STRIP = '<div class="-mx-[22px] sm:-mx-[30px] -mb-[22px] sm:-mb-[30px] mt-[18px]" style="background:#0E4D45;color:#fff;padding:11px 18px;display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:15px;font-weight:600"><span style="display:flex;align-items:center;gap:7px;white-space:nowrap"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20 15 15 0 010-20z"/></svg>www.quranicskills.com</span><span style="display:flex;align-items:center;gap:7px;white-space:nowrap"><svg width="17" height="17" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg>+44 7438 622542</span></div>';
const LIBRARY_CARD_TOP = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2057%2088%22%3E%3Crect%20width%3D%2257%22%20height%3D%2288%22%20fill%3D%22%23fff%22%2F%3E%3Crect%20width%3D%2257%22%20height%3D%2217%22%20fill%3D%22%230E4D45%22%2F%3E%3CclipPath%20id%3D%22c%22%3E%3Crect%20y%3D%2217%22%20width%3D%2257%22%20height%3D%2271%22%2F%3E%3C%2FclipPath%3E%3Cg%20clip-path%3D%22url%28%23c%29%22%3E%3Cg%20fill%3D%22%230E4D45%22%3E%3Cpath%20transform%3D%22translate%2814.5%2024.5%29%20rotate%28-45%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20transform%3D%22translate%2843%2024.5%29%20rotate%2845%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20transform%3D%22translate%2814.5%2052.5%29%20rotate%2845%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20transform%3D%22translate%2843%2052.5%29%20rotate%28-45%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20transform%3D%22translate%2814.5%2080.5%29%20rotate%28-45%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20transform%3D%22translate%2843%2080.5%29%20rotate%2845%29%22%20d%3D%22M-7.5%2C0%20Q0%2C-6%207.5%2C0%20Q0%2C6%20-7.5%2C0%20Z%22%2F%3E%3Cpath%20d%3D%22M0%2C26.0%20Q7%2C38.5%200%2C51.0%20Q-7%2C38.5%200%2C26.0%20Z%22%2F%3E%3Cpath%20d%3D%22M-12.5%2C38.5%20Q0%2C31.5%2012.5%2C38.5%20Q0%2C45.5%20-12.5%2C38.5%20Z%22%2F%3E%3Cpath%20d%3D%22M57%2C26.0%20Q64%2C38.5%2057%2C51.0%20Q50%2C38.5%2057%2C26.0%20Z%22%2F%3E%3Cpath%20d%3D%22M44.5%2C38.5%20Q57%2C31.5%2069.5%2C38.5%20Q57%2C45.5%2044.5%2C38.5%20Z%22%2F%3E%3Cpath%20d%3D%22M28.5%2C54.0%20Q35.5%2C66.5%2028.5%2C79.0%20Q21.5%2C66.5%2028.5%2C54.0%20Z%22%2F%3E%3Cpath%20d%3D%22M16.0%2C66.5%20Q28.5%2C59.5%2041.0%2C66.5%20Q28.5%2C73.5%2016.0%2C66.5%20Z%22%2F%3E%3Cpath%20d%3D%22M28.5%2C-2.0%20Q35.5%2C10.5%2028.5%2C23.0%20Q21.5%2C10.5%2028.5%2C-2.0%20Z%22%2F%3E%3Cpath%20d%3D%22M16.0%2C10.5%20Q28.5%2C3.5%2041.0%2C10.5%20Q28.5%2C17.5%2016.0%2C10.5%20Z%22%2F%3E%3Cpath%20d%3D%22M0%2C82.0%20Q7%2C94.5%200%2C107.0%20Q-7%2C94.5%200%2C82.0%20Z%22%2F%3E%3Cpath%20d%3D%22M-12.5%2C94.5%20Q0%2C87.5%2012.5%2C94.5%20Q0%2C101.5%20-12.5%2C94.5%20Z%22%2F%3E%3Cpath%20d%3D%22M57%2C82.0%20Q64%2C94.5%2057%2C107.0%20Q50%2C94.5%2057%2C82.0%20Z%22%2F%3E%3Cpath%20d%3D%22M44.5%2C94.5%20Q57%2C87.5%2069.5%2C94.5%20Q57%2C101.5%2044.5%2C94.5%20Z%22%2F%3E%3Ccircle%20cx%3D%2228.5%22%20cy%3D%2238.5%22%20r%3D%223.2%22%2F%3E%3Ccircle%20cx%3D%2228.5%22%20cy%3D%2238.5%22%20r%3D%221.2%22%20fill%3D%22%23fff%22%2F%3E%3Ccircle%20cx%3D%220%22%20cy%3D%2266.5%22%20r%3D%223.2%22%2F%3E%3Ccircle%20cx%3D%220%22%20cy%3D%2266.5%22%20r%3D%221.2%22%20fill%3D%22%23fff%22%2F%3E%3Ccircle%20cx%3D%2257%22%20cy%3D%2266.5%22%20r%3D%223.2%22%2F%3E%3Ccircle%20cx%3D%2257%22%20cy%3D%2266.5%22%20r%3D%221.2%22%20fill%3D%22%23fff%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E';
const LIBRARY_CARD_LOGO_SRC = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAeAAAACdCAYAAABsH6s+AACHY0lEQVR42u1ddZwd1fX/nntnnqxmJe5CEiIESHArNVqKlUKhxb1AcXd3L22RGlXaX4EKFCueAIEQIO7JRnY36/5kZu69vz9mZt/dt5J9bzebhM43n/dZyb55M1fO95xzjxACBAgQYBeAUooAhACYAGzvKwA4AAQR2cEoBdiVwIIhCBAgwK4AIlIA/BcAhAEIj4BlMEIBdjUYwRAECBBgF7KApWf9AoAVkG+AwAIOECBAgIGxgCVc1zMBaPWMCOb9HCBAQMABAgQIsJ1gAjDtpvV7tFSsOhCuOzoSyLIAAQEHCBAgwPaFAmA1rJt/av3q938FIM/7nRMMTYCAgAMECBBg+0EAYGhZPwGNy6egZf1U73c8GJoAAQEHCBAgwPaDBFBoN9ZOCbVuZGgtH0dECQSBWAECAg4QIECA7QOlFIMbdBU2hB1h8UZYbS1RpZSBVE5wgAABAQcIECBAP4M8Ak5wE3HBBcBlEoELOkBAwAECBAiwHdmXSABIAshRYW7IkAEZCuV5xJwIRihAQMABAgQIsB3gFeIgALGc3JF1OTmTEMkZ2YhUZawAAQICDhAgQIB+F1aMKQBTmr586vHkprkz26pWoObTP92Q2PTmGQiq+gXYBREs2gABAuz0li8RKSnloNqPf/a4s+wv30rWrYCACaxcP0PEq34xrHD35QA+DUYrQGABBwgQIEA/wStBCdQtmpIs//jrVtUqSDCAFESiHqJ2UU7bxrmnBuIsQEDAAQIECLAdYCcTIWqrVwwSUnFI4pAUgYy1IFG3eQZYEAgdICDgAAECBOg3eMFXMEfsV8lKJjVKBgACSikIEMz8IQgPmfARpAgGK0BAwAECBAjQX2h3QQPrC6cf82R43NcsUzFw4SCSNwrh3b77Sd70E58NimEFCAg4QIAAAbYPEcvo+CN+o0bM2sRME6RssMKRqmjW0Q8T0aZghAIEBBwgQIAA2wGeK7qBFwxbgrzhEGYekD+iAeGilb6bOkCAAAECBAiwHQhYKWUqpSY2vHnNlxX/d6JyNr5xg1LK8OpEBwgQWMABAgQIsJ0gmRFZx6N5K0KFw8GHjPmcGA96AQcICDhAgAABthe8YCwmnQQ5EtKmMMBZHEoCQTOGAAEBBwgQIMD25WHGQ0qR4dggCXOy5ZaHhhmcAwcICDhAgAABth+Ul5OkAFIApNeLIUgCDhAQcIAAAQJsRzhEBCjFSEkGu8yXYbaWLxwgQEDAAQIECNB/pq8iAFxBAWQwRoyAeFhrUxggQEDAAQIECLAdQABM5VhhRZE8QwEQLHrYr59AQMABAgIOECBAgO1sCKNt/TdV08b9qWYl4qs/O+79cy+LBrIsQEDAAQIECLA9yReg+kX/viZe9u7Q5i2LULf87VNglU0GEOQCBwgIOECAAAG2B7wgq1zOEkMdUQVFtYhQYwh2fCQRBZ0YAgQEHCBAgAD9bvq6ZSh5bM0/r4xvmjtZOW3gnBBvWBlqWPj3B5VSY4NRChAQcIAAAQL0p4hiBogMBWBi4/r3Lopv+pQxCxAihHjdRljr35kW3/juSWAmQIYn1oKYrAA7P4JVGiBAgEwsUQ73LNbPueXa9/C+9xV7CSDs/SyJKO6LHaWkAcD03j8IQBEa15Y4idbcZEvDMGk3DyendQSSzYOl02YoKZQSiSHNa18/yKldDSUZFAwomUQoWoiCKd+pVHmjFjBmKDNaIFQ4v1YZhZvMSEElhfIaWDS/ziyaXAGgFYAFoJXIsNxbVP6zhQGEACThFvbg3lfynkURkVJK+SwvvOdSXjMIA0E+coCAgAMECNDPxEseIYU84nE8+aEARLyfbY9UIwCSxHhCSUHETaWEHQVQDCDs1H0xoWnTim/xWNX+TryxONFSmwOrJR92rIirpCGdGKSIgcskOCxAOpAScISDZKIOSkkoRSAiAAxEBIObMM18gBS4aUKSAUVhsFAUZEQhVMRhZm4t5RS0Uv4Qi8KD1/Ocok8LR06aa5TuXwagBUAcQJKIC6UEAxD1nlVo8lJqCoaviPi/M9z3BwQcICDgAAEC9C8BszTrlnsv0/udAyDhyZUC2OsnobaiNF6/dU6isWJPu6VqWrK1fLCTqM5nifoQYk0QwgaEDSWTIOmAIAElvQ+RICgoBThQAGOAIkApz2ZlngAjMCgQecaqIoAIyvs7Rg4YcRCFAcYBzkCmCTNaACdaapk5I5pZ7pgqnjd8pZk/fGXekJGfoWhsGUIjywC0kHth3/oPe8/uaCTsW8oqCAYLEBBwgAABtgcBGxoB2973JhGPEzcgneRYtKwfY235fGpb7boT4g1rDlHN5VGebIKM10HEmyGlAyEJpJhLpKT5s4mBGxwqZIKFIjBYBAohgEIwQmEoxqEIkFAgUHtRaCLXG0ywQFJC2Q7gJKDsNggnDjg24DhQUnh/p7yEJgbFOQgEzgwYkXyIaDGcSDFChWOaIoUTPs4ZOv7t8Mi9FiB/t8XEQw2Qtj8WYe8lvLHw3e2xgIQDBAQcIECA/iRg0yMYApAgYrZ3jjtWVHy8v129dJ+2urJD7YayKax1S47dXAU70QLIOKTiEMq1SJkCTNMEjxbAyB8KwaKwEFFmTomtjNx4JJpbwXNzaiIFhS0sUhhTlFOHcGGFEc1vgGFYTLI24fE1V0x5vRmUIIeDKCzteA6s5sGIN4wTyfpiJ9aQI2OtQ+xEYriVaM2xY40hw2kzQmiDE2uAbGuDEG0QyvIEIgdTHJwM8HAUrHA4nIJxScofuzqvZPxb0SFTvgiN/drHALaio3uaASgEUE9EdrBiAgQEHCBAgH4VF8Q4pLCHoX7JobGyBUda5Uv2jtWtnUGJzWQnawAn5rbnFQzk2qlAOB8sdwh4TgmscIkdLRy+2Swa/Flo0Oi1PLeo1cgpruR5Q6pgjKsDUAegBq4rWwCQjJtKCpuIcdVu9nZUD+AFdhHjhpLC8WtDM7hn1gUAhsKpHIFYQ4ndUjWEWstL2xq3DhfNNQcmWivGUKIyolpqINqaATsBR9hQkCA44IwAswCUMxTIGQqzZML6vGF7vx8ZvvffjBGzFgCIeTci4DaLCM6AAwQEHCBAgB6tWo4uzi39vropIiEoJXMQXz07vu7j0+IVi78Wq1kzkbduZE68EradAIQBLjiIEVhODlReKXjBKMnzx24NFw7fHC4cvjBaOGQpCsetRd7ui11Lkds+eaYikaV/zuyfrfrnyzZSAU9KI1gfUpNnPgFL7ff+9TyCZFBK5AEYhMT6qaJmzVTRtHV8vLl6n0Rr1dhkY9ko1rSOWS31QCIGpoR7pswBbkRg5A2GnTtS5A6euiY6ZNbHeZMPew754z8hoqQ/hv746eOplOL+mXKAAAEBBwjwv0e8Psn5Ub5JjcT8wCrATdeZKKo+PLxly2cn2Fu+OETVrog6DRtgOUlIYlBKgptRGNEisLxhMEsmNoeGTF7Diya9kzd4wlso3HMDgGoAzemWoXcf7b/T/1/rcKRHHMsu/iZdnnW6nvc50BUNfwyIKFXCkhlQws4DUIrWRRNiW1d+O1G94WuqesV0Ubc+z2quRDLZDGY7UFzA4QwRFkY0dzBk6cwYGzbn7eLxc/7GRx/6IYCN3v2ENUXAPycW2oulP1eAgIADBAjw1SVgnwT89BnSyQBusNWMttV//W5y05IzRNWS3ezmVUjGaqEsBpMUFJPgeUNgDNoNrHTixsiwqasiJRM/MEd+6xWPfJIADCJq2WWFIzchHasIdvnU+OZFh4v6dYfEK5dPaatdN161roNorQNzAOIEZoZgRkpgFE2AOXT6hpxhM58Lzzz1nwDWa9a7n7pleEpOEkAu3NzheLAyAwIOECDAV5+ATc2qhEcGDgAT9pY946tfPzm25csfyupFw5N1ayCSrQApCDCEIsUIDRoNVjypLTpi1qehEfu/ZA474A2457bN6FiIwwBg7YrWnVZYAwAcYoZU0gkBGCaq3vtB68YFx8QqVuxNDWsKnKYNsOINAJkwFcEIRcBKxoEP3WtrdNi+L+RO/NZfUDByETEWU1KG0NElHgIQJyIrWJkBAQcIEOCrT8B+MQ2fCAzYdXvF17x+SlvZ+z8W1YuKndq1UJYDm4UB7iCaVwg2eDbCI2cuzBk+6yVz3HHzACwH0KARlYJ7Zqvguq9pV40I1gqP+M8jNe8AecS5e7Lsha/HNy85orX8y4N53TJmtdYiSWGQUogaQKh4AmTp3k0F4w94MWfGaU8BWOJdx/S+wrOAg3PhgIADBAjwP0DAYc36HRdf9deL28o++LHY+kWpXbsBjmMBSoAxA6Hi8aBhe7flj571Xs6oOS+hZL83AFQiVUbSJ1ifTPSgKeyqxKKdQfuE6wdztadiucTJlVIiF/VfHtm2/v1TY+VffNOuWZYj6rcAIg6QggpHYQwajdCwfepyxxz+p+j0E3/ujaEvf63AAg4IOECAAP8bBGwAGJYs+8+pLev/e6nYPH+4qF0PIZJwFAeFDJgloxEavl9j3qgDn4+OPfgPyBm3DG6pRj+ASz8z1gm4g1zpEOS0641TRFMyfIWFQat8BTeQzSLicaVECRKb9k6sm3dU2+a5p8jKT0usunLYVhKMAdw0YBZNAB9+8IaC3b75S3PSd/8ON+3K9qOnAwQEHCBAgF3LUoNnqaU3SZDaPhdEJJVSOWic/8O6VW9fba39YDpVLIe02mAzBRWOwBw8CbmjZ1eHRx3wanTSSb8GsBBusBBHqt6xbwGaHhH5Xy2kRS7v4hawHw3ujyvXlA7/GXO8Z0941nESrnt6YmzF30+Ml398ulM5f3Syai1gOVDMhhEuQLhkBsxRBy6NTvrmI6ExB/0d7jmwHqXtN7kgjfCh/7wrKzcBAgIOEOCrQMDME/yGJ/x1oe2nFYGYEVPSmZVY/IcbW9a+8YN49cfcaWmEmeRgpgANGQ1j1OE1eZO/83LO2O/8DsBnRCyhlGyPmPYIPC1HuKu84a+2wtPds2vlOk0ASSJDKOVMTm7865UtK+ce42z+dHiyfi2ko2AyBh7Nhxi8t8jf7RuvFE479mnkjn4HqRKffnQ6eVa24yk4vrLlBG7rgIADBAiwY620EDq2BHS8V8QjgjYA3N7034ua1r5+BZXNG5OsWQuhLAgimIVjYY6aEy/c7YCXwhOPfQ7G0DUAapFqqmB4BCyCGse9mhOOVM1sp13GWg1T4qv++dPmDXNPtio/LrAaa2A6gDIVwnkTYI46sC489dBf5k3+wZNwA9uYZnEr7aufziQDCzgg4AABAuxg65eI4l5gVdSzkiyPBCwAs1oXPnlbYu3rx9qVn8BKJKDIQCgyCOHheyI6+fC5OVOPvBuR3d7yLGnf3Sm9r2G4QUJBfePekW/U80T4XogCbxybAQjEqvZpXfHCDbH1bx3jlC+EFW8Fkwoww+BDpyJ/6vc+LZhx/O1UMPU1Jexc7zp6oFvIeyWJKBaMekDAAQIE2HEEbGgWEmlWb0hsefPC5pX/ujGxcW6pXbsFXEpYhoHoiCkIjztibcHYw+7iow7zc3gJqb6+vmXln4EKuClFgcW1bY+EXunK0DwIUe/7OgBFaPjo5Oblb/y0bc3buydrlwC2AMkQIgVDwcZ9ralgxjF3h8d/99eeJ4JrCpF/5g4iSgSjHhBwgAABdqzV5efz+ikyU1pW/O7K1mX/OkVtnA/bSoLIRCS/FBh3QDxv92//KWfCSY8RM1Yo6filEoFUCpFfb1kvl4ggVzUjAuZp4+cTsX5OPsRa+8LNLWtfPaNtw6c5qmELOJJAqADm8P2QP+Xbr+fMOvlmmKVfelYvecqR2+Y4iJwOCDhAgAA7nIBT0bpNy49vWvz3+xNrXx2XqNkIKAnOBIwRe8CcdMRHJdNPeAJ5k/4DN6Uo7JFDUiONdNng57+yIOinVwQcQsfCHT75cs2a1XOMldO29uDkyn/e3Lry1YPbKr4Ekw5AIeQOGgo+4dsVhdN+dC0fse8L3rWZ5+FA4JEICDhAgADbX7CHPOvUQccOP36BiBwAIbvs1QvaVvzj+vi6d/LR3IIkc8AKcpA76utW/rSjnwhNOvExAPXeZXVrjBGR7Uf4atG8/vkjA8ADAu4VAeuFSPyULJFGun7t7QiAJBGzlJKliXUvXd626tWrrQ3vhO2mBhBJyJwoCkZ8I5Y/88SfGVOPewxAC1LBXbpFDM36FoG3IiDgAAEC9I9g188S/TNf4VlEAkBefMnz97es+L+zrfIPSSVsSBiIDh0Pc8q3ygqmH38vHzT79/DrPbspLIGA3nnm12y3jJuXfrPhyxdvS2x4ZbZduQoAgQwD4eFzEJly4j8K5px7BYAtGrmrdu+H5rUI5jcg4AABAvSPgE7PC/VTj5phtU5vWfTUk4nVL38tXrEGcGwozhAeNQuF00/8b3TW+VcDWO1ZR35qkQys2Z1qfsMATKyBjd1gAxgRX/Wbx5qW/eOE5PpPQCIBBY5QyRSEJx39RfF+p1+K6JhPfbLVZLny1oYdRK0HBBwgQID+s5B8FzTzvo+hZd3+DQv/+JS95sWZiYZNUIKD8nKQM/ZQu2DaCb8MTTr+biJWq5T0c4L99JjAAt655jeqKVgSrvu6MLbl1VNaF790l1zzdn6yrQ6SAZH8EkSmHl9RNPvMn1LJ3v9QwjY9r4i/NnwXdNBfeBeAEQxBgAA7PfSSiAQg5lQvOLZlyR+etla/PDje3AAuCUZhCYypR1aUzjntBhTMeQ1AUinptxr0LecgcGfng63Ns4B7pm/ljj76CdW8aHNz3tAH1bKXJsYbN8FqroNa9uIIO9Hye6vs7ZEA/gS/o5Wb962XrQwQEHCAAAH6CF+w5gKAqP7kxLovfvuEs/Jfg0QsBsE4coeMQs6UHy7N3e+8c2EO+xKp6NuQRt6+BRx4vnYu6G5kP0grppSIAPhnwaH3bKXc4kflFy/sZ9WuRjLeALn6H/lNKvlIPpdGeMTXnkLqTDg4WtiFEGzEAAF2IqTXGvZ+117e0N4679LGhb+71VrzZo6MN0MpjtDoGcif+YO3cve87DIA6zxBbCNVOcnP6/V72zrBGeFONee+C9qPaPbLTeqFUCa1Ln3ugebP//h9q2IhwBSYEUVk9Net3Jkn3ZU79dh7kUpT6lAn2m+tGJQSDSzgAAECdC+IGQDuffVzSf3uOzmi/P1Lmj77w3X2uv/kKCsBwULIHT8HedN/8J/o9HMvhNtjNuwJb+bliSY0IewL8+B8cOeCn7Ik4DKlT5SOp3xFAJTlzTjzXB6KVjV89sefxDd/BNg2EhvfDCWtptudRAyFe/7oUY+ETaWUblWb3hqwEdT0Dgg4QIAAncjXD7Ty8279814GwEhsee3KxsXP35Tc8D4xKwbHVDDGHIrCvc/4ZWjiD+7zyFc/4+1w1utZ1YHVuxOiu4IaWktE//8bo5NPupkbOYlaFFxibX6dK8SgKj/hLSJ5F+dOQd7M027VvB1++Uo/f9z/XYCAgAMECKBBD7TyLaJBAFrsTe9e2LjkLzcl17xKPB6HMqKIjj1EFOx56qOhiT+4wROqfiSs37fWD8oJsOvDz/eWAFpCE46+aTDlVTbm4J74mtcNZik4VZ+ifpl1DcCsvJmn3I5UQw5o3hQnIOCAgAMECNAZFlKlIRWAPABSVH1yeuPnf7ndWjeXuG2BsxywMYegaM5Zj4bGHXMLUud+lvfVd0GLrs6TA+xy8NOSfFc0ARDm+MN/XhxCay2L3J9Y+U6+ctqQLP8SteoP1/OcaEt04vGPoGOpURaQb0DAAQIE6B5+IQUJoFk0LTih7rPnHpJlb+ST1QhlhGGMP1QWzjn73tC4ox7yhDL3BLRfGcv/OSDfXR/MI90EOla6AgDJRx7+TDELO02MP55Y9p8obAuq/DPeuqjoLmYWJcJjDv+1RuIcblxAsCYCAg4QIEAa/EpGrsXTtvKbjQt+/6S14eUCJFogwgyh0fujcO/THwmNO+oez8o1kKpu5VvBOUhFQQf4ali/JlLHCfoRAzeHH/j70jkiXCeTjzqrXjcoKRFfO9dUoYL7S0Km4MMOfhqpmt5m4BUJCDhAgP9dEzcVjZxeMMFr+cdiKlk3s/nzPzxjrXllsIw1Q3EGc9RhKJ595oOhCcfd7v19DtyuOAypJvASbpcjf18HZ8BfDSvYd0H7zRf8HG8LgMKwQ54btI9TYNvslra1r4VJxpBc+0qkDvye4q8NX2HkTXzPX18eCfupTr5bWrlrb+etjubtG6YpIXrMA7QmInrqFsdOXhWMBes7QIABt3RDSBVc8Mk46soZOb7x02d/27b832OTzXWQkiFv7GwU7XninyMTvn8bUrm9LZoAbUPKDd0GoBlALBjqXXyhuMSR8KKkbQCWR5IWUtXNFIAkH374w0V7n3Zv7oSDFUjBSbQhXvZmQeOC3zwDYA/v7/VSpn5hlxy4Z8U5u4Cx6GcKGEidb5sAQl49bebtDT+vOrKzc1xAwAECDKwWH/GEhF/dimv7sKB1yTOPJdb+fY7VsBFMMkSGTEbulB++kDP51Mu99+g1oQFAEZEkIpX+Ckb8K0PC0OfU+9qhnSQACo//xs8L9/zRr/JGzoEEh2ppAlvxr4nNnzz4NIDR3ntszfMi0bHv8069fZDqAuZ4Hh+fkMPevvJTtvz8eQs7ec57QMABAgzsfjM8ARFGylUsAbQl1rx4XXz5P4+NVa+CVBJm0RBEph73aWTWBVd6Fq8J98zXj2oNB3v4f1efQ6o3tOmtg6bobidcmzPjpBfzhkwDFxKtzVuQWPWvfVuW/v5OuJH1vtLnpzUJzTremeErD4SO5VSltycSGkHbmrdppzfrAwQIMHBCM+4JwLAmQC3UfnJq3cqXLrY3LYRpG1AFEfDJx60edOCN58J1KRd5JOxHSjsI8jr/15U5PzLaJ1FFjDUpKa+W8Zaxyba6OXZbBVjFSkj2t9N5XkFVzrjv3+29L+IpcgqdI6x3SmdAmtXONEveQcr17MdB+M8UWMABAgRoJ2D/5WvsHInNR9R98bfHnLJ3okxYoFAIeROOaBky+9RLAazw9mkjUrnCvtC1A1fz/yx0a9D2CCispAwDqC6Yc8Yl0elHl4XDBYBwIMs/orZF/7gcDQuP8dYePBIWmlW8s4M0Ys3z9sV4p3XlYd73DO5Ztn6ss1MrFgEBBwgwsOBIFduPAyhuXv7Svfa610pYaxsk4zAm7I/CPU+9HYWz3vOEZMwTlNRuMbvfR7xawQH+9+ATix7xnnIrmyWfDd7nzMujk77TJsMhJKWAtfGDUMOyf94PYDJSUfNAyhW9syMHKXe7A8BuWfvHa2vXvPIPJNbuC6BVU2z9vRYQcIAAAdr3G/eESA4AFVv5wsVtK/69V6KpAhImIsMmo2DmcX/mI7/5B498/UASgdT5lu+6Dqzf/20C9gOxfELyy026npX8aW/kTjvuKjZiHweMw441IbHm1VGJT5++Fan4Ab+SGu1Cz00A4nDKDomve+/71rK/FLas/u+VAAo8xcKHszOnVgUEHCDAwMK3NNwCGi1Ljm1d88qVVvkKEEnwQSXImXLsipzJZ90BoB6psyzpRToLIrKIyCYih4hiO7uACbCdWMhdC4KIkt5LemvC964QABGZ+L0/D9rzhNeiQ8ZDSYFEzXq0rn/lpOSG18/x1pfeL3pnhn9s45NwXsuq/97sbP60SG5dg5YNH3wP9Z9/C6ncdwMAaXn3AQEHCBBYwMj1iLikccWLt1lb3gs5KgFmhBGaeHhzwexTLyLG1iDlPosE+zRAhuCal4Typp19jzH5yA08ZxAgFWJbP0T98n/eDKt6OtzjDd/DsisosC6aP/9uYvW7X0vUV8AhA1T5GWtY9Z+rARRrhK12BYEQIECAgdXiY/EVf74xsfrtWXZzE4jbMEfuIwdNO+EJGKM+VFL6hRKi2DVSRALsnEQV8pS4z0r3+OHVuRO+luQIQSYd8M1vlbZ8/scHNIUwvJNb/L6rPQlgUNOaV6+zt3zCOSkwSNjNVUhufGtO24aXzyJm2AEBBwgQoBMBE1EMtSsPbV372lmxqsVQAMKDxqFgyvdeD4361mNIpVj4aUoB+QbIFKb3NVWuMX/WP3OmHfmcOWIauCCIpq1IbHjz28myV89BKr5gV7Dsmb35P6e2rX1rejJeCwUCkxyScciapUhueOtCJZ2JSBXmCAg4QIAAABFTSqnxLav+fbe95eM8R1pQ4RyExhxRmzP95NuIsQakgqv8aj+EIF8/QG81PPfM07f8HI+EQgCM6KST7zInHr7YyCtBUppIbv0CLctfuwZt1bOIyNoFnosBmN2w6vWr7PI1UEwBCiAwgBisRBLO5vkTWpf/8Ra4aUrY2dP02K6+2PxXsPUC7IQCI+13krdt+teVLZtfPzDRWIuQE0LOiL1QsPt3fgazdInnes7zLBi/SILfnjBAL8f5f1vJay9T6Qf8+SVPTWK8vHTm929hYw6NSwaoeCvUlrnDmle/eJtSykwf0x0pW/XPVUoRMaYA2PE1z11rbflkqLKT4CoEBQmQe9ytEEWsbg1i6944BY3L94XbE5ulP8/OtGZYtoPjP5j3VX9I1s2LenG9TF5+NaEQ3A4fLNiMAXYSUohoa5IppULe2pzZtva9HzVvXQIJCXPQCORM/vbc8Ohv/sqzVgTcyNQ4UtWN/GL8ATrLC9Mb55BSimcre7qRQ9Tba2RoLHDvfg2llH/v/W0ICW/NOESUhBt3EFdSMBTs8Vru7l/7U3joeEgZRbxpI2Lr3vgeti48AiB4TQ3C3tjmY4Bzzf1xgdtgIeJ9n6OkjKBxyfdal73xPadmNUAhcMFApGBzAMqtz6FsQJXPM5qWvXoO3LQkP1/er5SVCyBXVzh2RQuYtPf7rgG/IwV182Le4uv00q6T6UtqrwABdkb47uNw2+LfXm9t+LDETFgwWAh89KEthbsdeS/clCPyUkmSWnMFGZBvt1aeXwtZaTKoOzlheETX6aXLpfRreOPvv3rlyuyCxMkjWP/lHy/I7Tw+ICLpfRXe9woA5U056xeRsV9fy6J54I6EU7HYbFj9+p1KyfGaXDU8RdAeKPmqKTmG9/L5yQaQ37juzWtjFQvDSrodGhUJKHAwwcElA5cCihmIt9QhVv7eUYnKd0/wL43UUY6eP73LErBvferdXEh7yIF4UZoyAOwCeV8BvvrWWdp+cF2BLcu/07bm3e8na8rARQjRIVNQMOWbv0LupP9qwjlAZkaALkT1RvXpr57I2ezmxbtyW/ZCvrBtvPx79yuiDSQZENwCMMtKpn3/EWPELCEVQSRq4JS/t5dV9uqZGtnyHWDcdNVowQTgiKr//rht/Tv7y9YqKA4osiEYgYHBECZIAkwJSNjgMgRULkDTqtevBTAOqdx7v4qcs6sTsNJcZukdNfSX3ceX08XPjvbZRhfCK3BFB9jR1lnSW6++4C9oXPnalcmKz0JSAQgXwBhz4Lqc3U78lScQDewaUag7g4LjHz8pTWj7/ZVtTRZlImOctJ8FAKlZrnpJQ+r6fN/9nWdtOt7LL5bhMMZszrjtF1QBIE3DdPooh7OBBSCKoQe9EJ38tdepqBS2JMSql6B+zX9/DGC8Nh4RXRkZ4Hv0YyAYgJlNK9+81t78JZnSAFc2FHEQlPtSgATB5gBjDiA47JgDWTF3orX+pfO1fehb9DudeywT94BPwIoxJshdqd5OICioLtXTvqi2qd+7/+P7E6RSljZJSNMwgzJ9AXYYT2ibXllVH/+gddV7BydbqkEkER4yAbnjv/Eo46GVUliFcM/oAqWxF+Trka192K+fYO+fe5nfEaeNMy6lkkDmaVsy3Y0GIkgp9ejzXskTpVRkQ1XV4ae++HvTjXiX+nsYMS6dZNLhpoFDn30ssm5rhQ1gI4CVA6QcSqVU0iPU1kEzvvfreOXCb7GG/4aceCvMyo8mxZb++czcPc64QUlHIeVplAN4fzyNClhy/d8vkmXvj+BWDIoYSEWgyONTFYbgSUARbGYgJDhAEo7BQFXr0Lz69XNKR33tjwgVr/SU3Z2qixhlsPjJP1tgRDC4gaRt5QAoATAkadtjk46dJ6U0AEAqgBEgpCTOmAKIergJApG3YIkARVIqCCWJEWNCSnI/kwsAkhHxgpycLQDWeNpSFYAkESlNEw0IOMCOIgr/aMYBML7ug7v/FVv49PREvBVmbgkK9jptYfGht38TbntB5lkZwguYCdCzEWAAcDhjSkgZAjAYwNiWeHxKLJmMEoEr5Zbu7ODq8+SBkBKcuXq6VIqEFGRwzhlRSEhFJudNRXl5GwCsAlCrWWLkEQSDm8+t0uWiUmrKyLNOXtxaVx/qlfuRGxiz18x/Lrr1gZMGIg1IGz/De6781hW//1Xzez87MVm7CqGIgfDuJ9eXHvX0N4joS20dD1jXLe8zqV2RTa49qubdh55PLnkhqpSCYASSJgAHRA4UTEgSgHQ910xyKLIhOUBSIlIyEtG9Lv7XoL0vOs27rt+0Qu0M8RWGZtkyTctr76WYIl2mlFL5ACZvbWjY5+sP3bHP+J+eMz3Z1rZborklImw7Z0A1B8accF5uazQ/v80Ihz8tHDZ0g1LqdW/jbE5bdP6zKX0hef9H6Zs1QIAsBFtqaRITUskogFkAjl25ftH0qCMRCuUjZ8iceOGMox/wXGFRpIJcgmCrrseUdK8CEdlKqYiQ8oDZD952Yt2Gjd9qq28YacXj0f6ULXklxVX5g0vfXXH/z/4F4A0iatn9hst8l7RUSsELlFMaCVOssdlvDbht01s4SDS3DuS8++56P72tNW/3M55oWzfvCDRXFbQIha2VS4p5a+s1SqlfAtgAoMZ7xnQ3udoWKfvj4mUF+J/ZXt/cI3f/KNH/ne72jzaveONiu2xe1FEKxAkKDIpZMKWEo8JQpECSA0qAK+G5MwhcEgSTSDZugdj07jE54/c7OlQ0+29IZc5IuN2TdiwBa64ynk6+AARnTDhCjDns10+cPPW6S05qqqyaEWtsDO3wDSqlkWhuGZRobhkE4Ps16zeg5AdHXVkwfGhFydjRryml/gjgQ2+gI5rrQaQtJtK12AABsiAK/aWkkrvvde9NN9as2/D9lpraXPcvZ+CyaTU4Yuru1SOLZ3+gXcJGKiAnQGpMue6GROpcdsacB2+/ccvipcfHm5vD20u2tNTUjmypqT215MSjTh2x+9R3lVJ3hkzzPdz7uE8OQqn2KfO9HYoZTMnMTvOTkXB4oIpgKG+9Kc/rEgKwMDlsrw/mLlty1KUfF0IpBbx8/I9D0eiPC4cPXTPv9gceUkr9HguhMLvdW6O857e6M148S9ZQSgkAOcnqz77eunXtuSUTDr8GeUNXevMa9u7H1O7N9BTTFlH/4fHJDf/9hmrcAsUjXkRWEiRNWAxQsGE6ppsHrExYPAEmCIaQsA0JSBMEB6hYRK0r/3tp8QGz3wPQgFSzih0OQ5sYoS0mvzTZoLLqqtPHX3z2FfWbt4zd2TeuY1uo37R5RP2mzeeUfnbsKaNmTnvxy5vv+zmABd6Am0opPcpPzwFUgSUcIFMLzdPwdQtj9tgLzni+sbJyQvp7nlg+GE9vXDRi4f61Px5dWvo4Ur1NfcEWC0a2fW8q7cXhsu+pE3969j31m8tHDZhMSVrY9OXiw0ec8cM5m2tq7gbwJDq2vEOflKeBjX33z9D1+5/w7RdWjq9cXtDhMax4HDXry3abds6pz0z/9jfGzL3gyrvRsd2h8gjW6UZuRjx+aQZgxNa9dj1VfDI7ZohluTPOuEpJx+eZArhHMbZm+cYADG1a8e+rk5sWMCIJRnGQiAAIQxJ52q4DRQ4Uk2BCgSkCiEOCQALgSoKIQbRVIrnl3f3iG6aeGh1/3BPYiepEM42EmUbKBGD2lGsu/s/0s378+K5Avumw4/HIhk8XnjL8jB++ceCT99+qaVm6q93UhGBggQTI1J3H0tKORky97pKfd0W+7eZOW5s557Lz7wVwBFJu6HAwnN3SEjMNw5FSnjLi9BOfHUjy1dHW0Jg//fzTHzjoFw/eBkBNu/FyaPMu29dBplJEQVfgBsICTnokGgdQsPv1l/6mcvnK6d29Qdg2rXzn/Rstxz6VM6ZHjwv0HB2dAGATM5W94ZUfORvfnt22bh5iGz44UyWX74eUGzihjWPIk8e2teKFS5w18yejrRkWGRBQYNIGJMEhBSYBJgHJBAQpKBLgkkGRgiAGUgwKFiySUIrB3rIYbevnXQE3LYm8fbdTLHSZptkkAJw0+rxTX9m6as0Bu/pOjjU0Fiz77zu37nXPjX8BMExzfRBSKQfbWkwBAnTNwt7RBedcNLa1fa9y5ep9tvWeREtrZNad15/j7T/Le9nBaHYgiigAk4iE7Tizx1145qPxpuYdqqjYiQRWf/DhtS3x+BnL733cP3LgmuxgoAwpWPnZHQM2rhxAyOCGqqiv/0HF8pX7b+tNVjzOZl5/+YVCykKkip9sa18IALaS9syWtW9cY1Ush6OAROWHxU1L37gJbpWtqKYQtOs6aFv6jcZ1r12UqF4BxTiYMqBkCDYpABakF8TMFIMiBj9WjCS5FjE5UGQjSW5WDlMcsNpgV/x3WMMXz17lffZOkfbX4SzUYFwA+OHIs3/0VHNV9dCv0o5e/8lnx8268/o/ABiB1GG/4wk/Pfk7QIBe86931iVNw8Q3fv7gBPTSmmmsqDwUwDjOWLoACpAyCKRSqmD6zVfe31S5tXhnuDErHqfpl1/wEIDZXZCRzEaODKAFDLgezkJHOHnffvye43r7puaamklI9dpFmtHW1TMRgEjbyuduim36aKSTELBNhmTTFrSVfXgkGhZ+07PCuSaPFQDZXL76AKGk5CNmN8qxh9XwUYfWhsd9PckKR4CQdHUcpaDAAcXBvFMctw2Fe5qqmAAfuiciE7/VzMcfWhuacFgNyx1XYzmxw5GsG+IZmjscvruZiEgopfYYd+GZj7bW1uV9FXd12WefH7rvo3fd/+mVt/wUQJumwe4q7bgC7ETki9T5rQUoJYXTa5Joq6vPBVAspNwC1+1mBUPaAQKAaonHz6xYtuKbO9ONNVVuLd3vsbvP/+SKm79AxzxZtYuMaxyATLbGIr1+k2X7PKG0Yxenu+BVIlKqbeXXE2vePi5eXwluMBg2wJiErPyU1698/briA2a/A6ARbn6u79qmgsnHP1swat/XIM0Y8oa6OfLWigO2vnzzU07DhihJDgnhZawC3HVQQ5GCIgYuAB42ERn/jS+GfO3WC+AGXrn3bG0OIVRSjp2k+I0vQEgplTf95ivvaSivGPZV3tXrPv70RwB+5E82OqZeBQjQa8NFs4AYAEhH9DoVjzg34ebQc00wBuio3Aza5/Zrz5Ri5xua8mUrjgUwVSPfrDxoSik5gBawf49xABY3jV4rfUbI1Etx6lXBuFKqUGuIEfVKdxY1r3z9oraKT8MMAjaXblCUNGG31iNZ9tYeybJXz0IqItnPyBFEVIGcUZ9TwfAlANYBWIPQ7gtthC0ww3U1e1uQuTcFqRQUEZhSrkVphCAR2grgC+8aGwCsR2j0crjpRzuF14kBUJxxkbTt71cuX3nUV31nO8kkplz70/PgRt+l5z0HCNA7SUbUIXYikUzySH5edW/fn1tc1AqgDqkz4CAGIQW/Zu9u9Zu2TNsZb7Cluqb0kGce/a7BDQcAGGNuAwOZoRzZQVInZIacwRPHf9Lr9VpSUgbXa8jT7lw/B+ftP1d9eGbjhnnfslqqwBRAkuBwyy0eSRxW1Qo0r337CgAzvOva+mgQkQ0319pvhFHAmGRQHOR5+pkEQG5BShCg4FZhUZAgSJAhwwDCXr62Q0S2Vh50pzkDdoQUxj733HSUcP43jqKq16zbA8ABSNWyRpCCFCBDyyW9gA3/5IqbP8kZVNirjT1k0oRPASz2hE7EewXwLS7G1UG/fHDPZFvbThsh3rCl/OuOcAx4hTkAkMrQkUYYuPoDnoxLAlCWbfG551/5YvHokVW9ee/wqZP/BbcymN4owSdgW7MoHQDja9e989Nk+XwypAJJBkMwMGVAMAEowEracLa8M7ht+XPXemtfIJWR0r3PqdM+7MlFRTtNulGPFjCAopaa2n3+Vza3FILmPHjbEaZh+G7EoItSgD7JNu/rfycdfMBfuNlzq9GRM6bVvvaj7/8KqcIDQRR0umBiDA1bKvbdme8x3tw8CUCeZ/32beUMnNKoe1oWL3zgyTvNSM86zug993j9g/OveFIjXp/U/E54vjdIAECi7OVzYmVvTTAS9ZAwIEmBMeUFS7lHt4wYrNoNaFn3+g/QvPxQIuY3gOi1ZaqgoJTwLF7yehF4g6p2jbhaPwc4L97UnL+jb2biAfu9V1u2cfemyq3bPQI71thUxIhBW5AcQTRqgMxEp1+hyY8laJp7/pW3bD7+9JKDbrryu02VWztIACMcwrjZe5cvvP7OSwG8jlQHH0LQjrCDpRYOhSFsu08V9wYNH761dPzYt6KDCj4EqAVKMXIbLRjCtifXbdx8TPXadVm7uO1EMgI3paVRM2gykvpKDXAMdMeAMSrOy/vN/CeeyfnmnTdc3VBe2UHuRgsKkiNnTn9h4XV3XElE1XodbO97jlR5STeoya7co2n5fy6wy5eAEIZNJjg5IOl4Z7Ru0DOBwREcRsXCUOOa169XSi6A2xe72/tWnUzftMY/hPaa0ACBYeevbujX4Azt6ECH/MGltZ/fcNfF+z9x70lNlVtv3e7aoJQmc4uy+9FwQRBWgIxIQgtI0WvYbhldWnrmR9ddfsSyxR9+r76ufI4UVm5OfmTV5ClTFk+fefjfGTPmSbcSUHpv6wAuKbFIOCJBlPW4TDpw//8svP7OGwEsY0SCEfMsJk/wGQYs23p0/5/dd+uKt979aTafIWzbBBDuWAktM08aUR8eMkvnAlLpUgyAnDR8xKNlT/3+taRtz/7Gb342VTpOoREK1Xxw/hVvA1hARAmvXK/ULGmJjtUTOYDcpuUvXxff/P4gUyhYLAqQAJcCHAZsEuBSAYpBkgMBE3ZDHWIb3z40d+xeZ5ulhz/cc0ngnqxa1WHoXX7eBQiYMaaklDtgHaS5OWbN/FPYDC1P2tZvx69ec2b95vIx21mCGvFkgqdZMp1cNv1ZIzrT6/XH56d1a+ny+219Zm/vI5Nr7gCh3m2XrGzGwrue37ItjI7lXBtHTdj7r6Mm7P0SgCLvdw2cmzEh7IiUjn/eK9DLdm87ei0OMHgimVBTr780q8C0UXvMWLjw+jvPh3tmaUy94TK1/N7HoXkZ/HaqNVLKG/ZqbZ2wfv6CIzM2JR2RbvGyLOahVxZwX+cr7YhNavfLvLFYppRaxhmHIxwOoJhzXiOECCulQgAcbc37qZv+80oillCNnx8XL3v7WLupCpxMMCXAlAVTEqQKQ/IEOCkwySBIgeBAQsDe9AWaVr7109KDD/8/AGXbfl7qin4BKLfnnmcOS91MHiAZk6nsZN70iwF3hHgI5eTYkw87+JGPL73hvqRtRQFs3vCL3502ZOKEL7b3RyNViciGew4c9sLpQ96iM73QekMpZXpfuRdm77+49n9M+5lroflcKWV42rKpb4a0azHtZQCIaJ9naNdi2vf++wzvpT8DBxDyfk8A/Pdw714M7WV6XUtCac/LvHEwlFIR/Xm8z/XTE0Lee5n2/Ib3HKZ3P+Eu7pnSrR9tPAztff41zJ7O673/9//e9O8HbtWdXO13/vyEtbHQ58L07rvDy/tbprkbBTqW5/MFnPRccxWMsXJiLCaErSt8vnCwoDUJ0Z5bv59Q2jzCn6MsBUVYe7aQ9ll8J4mFcKKRiKIshCfjDMvufvQZkxsV/uMuv/dxPwDJz/eXRCSllMzgvPWLG++5P5QTbct8HCXz9hTzBs3JVOATEXoyfbR5Dml7hvl9c7uaL239M+39Ye+VnjYlAZCUkimlchzhGLHNr11U+fETH8RrymYg1bgh6q3bMNygKd/97HhjMb5p+StXJzZ9YhJTbn8EcjnaYQyCO2CKIBXB4RKkOBgUHGZCJppglb07Orbi7+d5azAMoFCTFwyAJAXlbizl5vz6hq9vGxNS24rg9s3txmTWZKWpyTT9pe97X+aybhQaaHKS6fvYkxehLjiEKaUY0ydhe+2m0nFj60bOnL6sk5vooP3fqvnrP49cfMM9VwNo8ibU5Ix/sOaxpw+vfenV64tHj2rqdvEyhvzBgxuQRXNlIkrXXiUAyRm3GDGLiPyX0ELYHe9n5b+QCkpQaX6Sdtck59y/RoIR69BbU7+WF3IvOeP+fFi620gLoW//nhEpRiQZkcOIHNMwkgY3LK+/qF7jOuIflzBigogS3j055L7XJxH9WCWEVKAFwU28F9qY+CkCICKLM57UAlKUJvD8TieWe89MEZFkxDol8vvX9Nu7aXPrxytI1pNG6T6HxRm3vdq1QOda39z9W2YBsFlqLNrngrnvVdraEBrZKm2OlXdPjpfaIDljQn8OpdzKPd64xRlRzJtb4RGDv46grSndTQhv7B1tvB1ynzVzHySxJHPXh9LmqUP70R3s3ldSyKx6eucPHlwLYJ4tHL/BRXvTlbR9CwDKEcIAsCJ/cOnKLBSZdL+oRKbnjj3UgtaOONoLBbn7nEk/jaarMSKiJBHZnJj00qQEUt3gfM+3RMfm9Ka3toe2rXnnSrHhjanWlg8u0jw1puZq9nPf22Nm7M0vn9ZaNm9PK9YEJgmSC+8ZGCQRFEkw73xWQoErCQ63mhUhjET1GtStm3cBYrV7etdOakc7EWgO5s4KC3Wyhf2x7UEh8ve01Awyzt1qkJIzZnsy39ZkrtTXaBdyy/L/zpMheqljkcZTCoAyBmJD5RYXrVx8+4MnHPLMI2etnTf/hlhTUz4AxBoaiwCUJK1kDmMsJqUrg4QUDMDYw555dHRbQ0One8wfMrh28Pixb86/9o4XwqbZPOzUE/4ab24uzWavp00QCSkOADBaW2hCSgmplBLSFQoGY4BLfAxut493kCqplt5ZKiqEOADAII2M3LZ1UirvHJpJKYm5P5gAlgNYpJ3XKAClSqkD/XNDKaXwXEdM2zx6UQcOYB6ArehYNm6QVHIG3Ebmfim4HO/7j+EGlPjPYAFQh/36Cfn+uZdJz4IcDbemdkgTbn4qQr33qmSM2VJKn7wNuGlfI732ZNDG106bA39zbwGwEB3bY4YBfF0qlaOUint/3B7BTgAxxkwAppDC9j53Odx0Hwk3590WUoQBTJBK7i6VypFK+U26/TPZFgCrAWxijCWklLpS5T+z6ROX16N2EoD9AHDhLmTbW89gjKW7opg3Th8ppVp1odhFepM+/2PTxh7ourNLd8VllLcOYgCqvVe9JsEMpZS9U7imibLqUiCFUNo+86s19RTgwgG0QmER3PKS2ciQDhZtf45CmgwokEp9HUAegKRUyka7oQfS1ptCx/iCVm9vN/jWfxqJCG/dCWf9i5eozR+ME1s3I543/IzImGnvmEWzX1BKpvfs9T/DBjCtbtkb5ycqFiPEACUIDlfgnsc6fRbbH0oKEONQCINZzVA175fUrplxXems805DqlmDv76ZP7bbWhSKVG/MyXall3MuhRASwHghxVgAYSGl/3xsG+9XaXLL1PbYegBbGDHbjT9Qfg9kw1dejG42aq8Ryc+3iFGypyhq4TgSQN2nP73hvqRtfTTxsvOfrt1QNrVi+crZxT/43l9Hz5rxXynlT+FWK3EAnDTuorN+0bClvL20nxmJOEMnT/ro7atv+eewQUVvAljplc8cq5TM2BJQ7mLVrSwFYNLUay95sWb9huEgjZ+V/0V5LiNqX0lFI0duWvPY03M8C16/VhgApJQHjb/wzP+01tWDOG//bErbukqlbmfYlN3mLbv70SO9SQQRyYOeeuiY9fMX/CrZ0tYxjIK6PhcJ5UQx8YB9fz7vJ1dfDgDhUNhOWskjpt10xW21G8r2lLYT1Sc9nBPFpIMPOO+D8674DTr2iZbvn3uZCeD4mbddc2H9pi3T483NRdTuO0vxIzfMWF5JceOQyZP+IaW8mxHbKpXkAIrH//Sc3zVXVk0gTh2fVy+BolzBSwQUjx61aPUjTx3qCQ9fg9xt1Dmn/Cne2JQHRt2ZJe0CnDGG4btPfnnx7Q+dAICFTDMhpNhr1l033Fm7fsMBiebWEgUFYu6cuidG7uaNFhbWDp4w7mMp5b0APkmLFWC6NquUotn333rzxi++PEPaDsgL+Gkvsk/a9vR+l1s0KLnp2T9+m4g+8F1bmsVjaEpQ7taGhgsPu++Wsxs2l4+WwskFUuuxs8SmboSPfi9KhXJymkrGjlm55I6HHgbwT+1zd4p0KG+LZcxmLTW1g2uam74zorh0te3Y8W2cw6X2a3ZKR3paT78fK+qKxJba2ov3veriu5Oxtk4NHFRqA7kVGrX9NWjEMKz72a+/DuA9b45l+rgQkaOU2qtu1ZvniroycJJIVr6fE1s57jql5NueocE0RZ/g1VNuW/zMT1A+byRz3C6HiimQ6v44XEJ55a8YFDmwAEQUA+o2IL7mzWOcIft93Ri+x1u+i5uIxV13P/VSDXLNZWLbPAsHACWE2H/2g7ddULNuwxGxhoZSl0QpJUs6yRrStrXSJkC1l8cEQeYUFNSWjB+7UCp5l8GNjzW54SuEhtGDFt0rjNl71kcLrrr1qoN+8eAhjZVbv9NSU7t3a23dEGHb2rkMNwEMStpWC2PsfSnliRMvO/+l2g1luwnbRtlnX3xrv8fuvumTK24+E8Bu4y466z6ffLlpYMT0aR8vvfPhhwC8DaDFCxwzKOWaZH1Y3LqI5K319TmOZWWy4UOeBdmAjtVhJGfMampr483V1ZCi917yRHNzjrf4/HrVSLa2RdvqG3p/iJZMwoolfK9AeM7jd10z7NQTroo3Nxd09/f/OPncZBdnlCX7P37PHevmLzjXisXMnj/Tykm2teXUbdp88aR1G+ZIJa8wOP/YEcJpqalhjm31Wry31tZHAHDPKmSMmJRKhlpqajJap7GGprD/PDVNTWeNPu/Uu5urqkdsc16ra0pbqmuOHnn2jw788P4nHhs3ZMijnkdAryHbblkl29rCdrz39d2btlYxAHka6erPJbz5P2CPO669YdPni77TzzEaZCeSg9rqG/YvPfHo/xu/3z5PL7j61jvRcxrIgEIplbU5edAdN1xsO/arcAN6qBdyAFkRqeqUdpT5JPXQCsk7vvDX2F4H3njFJW0NDRl/RKSg4B9we6Ib3RASA5DfuviZm6wtC0psR4CYAjXXw9o4f05y1Os/CY/6zkOath3yPDbNqnHpdxJlc0+36jaCYMIBwBWBg7oMQvanVJBLwCAHEjYcFUIoycArPw83l710R/HwPT73PFH+CKfO11VnC9ethuXdnvexUnbr0vefI+eQZx65cf38BRe11tUX9vMSZk3xxJCmqurvDj/9xDkHPv3Q4wCeQSpljdCBuCg7ApaOaAOw+MOLr31y2d2PHrXpmT8cVv/if87Y7ZADfx8tKKjXBl24BqE0TcNYuu6JZy8sHDa0fTVt/PzL4wEcuO+jd13ZsKV8HAAUDB1SVf/iqxcvvfPhYwD8y7MIuZTS1BYT1w/He73uGdOJxnfHJBnjThYbyOyC0KGUgiWEQ4xnenOOtuCM7s56tm3liyQAdsDP7rt32Rtv39Ed+QKAEQ7FSvLz1/huSu/8YuisO69/bsU771+4LfJNR82Gsv3GX3zWi44QBwGIEcjJcH709amkkv4ZZWbr0/XLWa2JxPmTzzv1N70h346KQF3JXhecefeBP3/gAc0tBs0HgZBpqkzjELz51Mek/VkZMQFg+qTLz//DxoVffmd7BkjaySRb/cG8i/a696ZnARTuNJHRShelmaFqzdrJM2+75rcARiFVa7g78nWFchbBZ1IK6qsHcRtKiE8Yefs8fPu1TVurMq6PkFtS1Lzs7kfv8pR5/7opeblsmStL25YeHd/w3rFO42ZIz7PFlIG2qkVo2/D2VQD21p6TAUgopUY0rv73HbEtn0SVUhBIQEJCqp4dCgwGFEkoUuDSgCkBRwnEiRBrqUVsw9v7tK166Xz4nerc9S/7b2W5TtV9Hrnz8cWvvnnDdiDfjkZAY9PgJa++cc/+P7vvAc27pToQcLYbjzFq0c4FOIA1AP686vaHzxyz1x4fu0+s/ConIQAR23GMkGG+vfaXv7vICIUcAIg3Neftde9Nz5YvXX4yAAybstvnm3/1p+9xYr+EWzM3vXGCpVKqQzYtwFQ3hJoRmWsKrEwjYLcOmspm3bSfSRIA4oxntcONcNhsicevXfX+vMu3JcQjefnV3pkFeUpO7n6P331v2WefH5ntwqvfXD58/MVn/xbALBBlU+SkPbiFu+daGbsKuWnmAzhh0nmn3ploac3KopLCwdoP5/9ESvlDzrmtWal6E/ZMn08CSHLGdQuMAJBUctAet197f836srEDxXfr5y84Zr/H77nfi0BNj84f8Mho1cdO9Zu+WHTIjFuu+hOA2V5QI7p4Fl+mqHB+XtIIh8A4A+MMxLSXd+ykvwAgd9Cg9niPdkdkpka72qabVAD4xuYvlx6XzTiMnjXzjwCWIhVM6Ys/N5J/+nQDwJjGxW+cmyz/1ICIw1ACJAiKBCyrGdamj0qSK58/zSOPKIAEEVmi/ovD7Fj1vrxoAqKjZiJ39AzkDJkCFTLhivyuPRsk3VAsUhKGYDAjQ5E3eg9EJ0xDaOwcGLwIrc0Vx8ONU/H3m9nhHEXTzhT17JP2sy7a5SI3VENr65nrPvrkHAxQ9o8UEmvmfnROeV3dOV4FRgBgvhWZ9SaTStkGN6QjnA6BH4lkAsJ2lLbIbLiRbSEA0nLsEICXx+w966318xd8xxMC0wBg9J4zP1x65yMnA6gQSjIthUAfVO5tBCebfapU+wrRid1SUiYyFBQSbnSv8g7ZfUvRYYwhNxwxM1aQVXtEqlRKCc4ZKAs3e0N5xZETzjz5ZP04oDvklRQ3auc8AsDRGz5ZeFpfF1795i2TZ9xy1W+JUUmW5Ot7ORx4UcMqs4meOfHSc5+NNzX3SctNtrWZEy85714hxDwAmz0CFV7Uuu9RyczFCgjtHLc9EnXd1srzNn7+5TcGmvQ2fPLZ2QBeZsT+pXmYDG+POQNlHSulmMG5jBTkN/flOpsXLTlo3EVnvZa0rRsMzv/kFZQwPGLXW5GyFfc98WRTLPaekJKR59GyhfADLeG4QTpQUMSIMZNzpzg/v8Zzc/twlMx0eSq4HyF0y9S/RwEgMv3mKy+LNzdnXBO7aNTITZ9cfvNDmuz0LWpTk9VMVr5xWbLsrUOTzXVgZLoeXgKkUjBgIlm5Es1r3z998KRD/wVj5FyPwI1kc/nCyKRjL8ybfFwObBuKMcVly9SaeU+ca21ewIi4+3wdbT03PkJxQClwUyJnyjcrcvY6/edAQihJFiMzLsJ5mz2l1p8jS5GbeyT9xguu5dheglKpjiUouRud1h5F7XtDHOGMGfuTM27rjVzsTzjJJPa79pK7bceZ5ylFjtHuFejFsokWFMRCuTlJbpqspbo6104kDUhlekTY0UJVbs3lLs459MCnxBc33vPLkhOP/rqTTIYAYOhuE9cvvfORS+BG7/ZYpMATYswLqMKoPWYsIMbqK1esOshJJvN6IQG7ihLNRsjILrTqds8CZcqdrqATHYgoi+OwyuUrB/X2b8MFeSs1bZPNuPWqU5Jtbf1i+WxetGS37D1FHX7K2CtZvW59QX9toPrNm0esraw4YdLwEY8iFfWe7fSQ9jY9J7Po2/fecvaO8Pom29po2k1XXCKkeK2LNT2gBrCUCu9eduObY+d//4K+XKhhS3np0JOP/dW42Xsfq5S6xeD8S0cIrrlSfcG8vCg3d6m+utxStakgQz+wSXrGimEYynEc/Vw14yOS9sjeVJEL/0MFZ1zWNDedXb5k2aGZPjc3DKx8/JlHDMPY6DhOe0YHUrm8ft76bvVL3j6hpWKJG01NTOtw4B2+SsDeMr+g+Yt/XFOwz08/bvcaFIxcHy4YuQZ62mV808GgwWcqioaom7LOrvsZUBJQ3ASM3PLosP1+5bmc/ZSpVMCSO0a8K/1c+daKrzV0LZsVtNiWg596+IzGisrhO2KPtdTUFu33+D1nfnHN7Vdatt2eB7zNGqbEGLb+6YVbNj3zhz03/Pw3B42cMX2eNw6m7disx7MQ1SGFg6Fj+so7xaNHfeK6Cw25+pGn7vS0Az3NpTsvMgEwlZSMcY5ldz96/9I7Hz42v7Tks4Ea0G11MwmbpuiXKr/b2VUSikQqIqGw8M4fJ9Zt3HwYdiLsLLUaj3nywRMBFHYhSbMRvKQ67hsHwOzG8q0Td9TzNZZXzAYwkdwjAz1HeECnQCrJBuXmfpI/uLS875aHhbUfzT9qzPmnvbqppuYqAEXcjfXwczM5gJB0C820F38QUjAhpf+VSyW5dAtgEADmkW9HpT1TTYxAnDGgUz4xlJBizOzrL7s2Gw/fsKmTP46EQn92HCeMjnkGyvNEGgDM5Kq/XuBsfHcoc9r8uItU7JtSXmCvgNO8Gcn1//2GqPr4OO39vkwPeVZ1BLIlVzIbqoeeCgSlRRgbcAQsuGfUbd61Hc/NnSQiodw0QK6PMXU2xDotUKWg59j76Y7Ruk07VrbVbdx8hGXbRR39AtvaYEqhqa2tlog2RcLhZY5l1XmT1e4u7cZChbbQ9ShhP5G8bfCEcf8HAMOnTvkAwAtIVaiSvbJIiUhJibZkwgqboaR0su6rqDIOxqDurWZvITP0rUXogDTsfuX8yzcJKcAYoSUe3yve2FS8E3AuSxsVuaOpuKly6+4ARmoeCldyZu6CZkjrrRoyQ2r/n913gGNb5o56vnhT8yBHiL12sP7D4GYWVA2dstub/TZ3W6uG737myQ/vfv2lrwspvg+AmBvwKNNkjaF5spQmxCU6NjNQaTnG2WxU/6hbL/rCAUT3efjOy+o3bR6dsTKdk5Ncfu/jD8CNuGXaPmKa+9lBovzgphWv/9iqXwMwSgV1K+a+wKAUgUsGCQtOzULevPy1nwLIRSq4jTQZL1x2lNRzTC9z/ykCSQnmughDafxAaeVjU9UaVddNH1X3/GOn7g+jmrZu3WtHypCW6uphAEoYY5JlsEpgCbeGrZQKyi0EAQVQyAyprly47ZoJtS8sxyNWvZ4o5l50zcIhu01MfHLzvc8Y3GjThJvs6dzJ+7/2KtwmN1zdKPts+IyDfHosiwiV7abU35e1C7q3MMJha9igoi9sxzGICEf+8anSHVWadFuetR3dM6O1rj4CYDeD8/7uH60s26Kmyq1zduTzSSHw9d8+OdjrFCbT3HgDrYAZC6+945GikcMr+/PCFctXzh588nF/3+fhO34plZyJjtnofrUzPdM+/eVXrRP98ZTuOXCHIi0KwCGbFy0+P5tLjt5z5j+R6rbloGOxG78FZmnTyheuF+Uf57vt61knXYs8/55SBiRTSMZbEd88b//Y2n/eoMlvX65LImZB8SSTrOfV4p3VkqfXMFKmp3CFNGvaROdKhdl4mfzKZ9yr0lfcVtewQ3tM2/FEPoARSqnMnKNSKsngFjggIu5NkmBu1RrqzivnKSySEUtP1XH7ATJWN3zq5I/yotG3HbeEnK9p9qY2LSnpFlMIGYY36NmTVVeWfNaXcm9dZMydbsRvB4cL9aXn6DYQLSxog1t5ihMRnEQyd0czrdIq1fTRwuh362x91dbtFZ0cbampLd3RDyhsK5+l3KJ6MYgBnH4kATDO2LJljz1zoxnuX5lpxWJ89Qcfnj3m/NPeXV+19S4AJZzxZBrxqm5epNcs76OYUEop3yPiKwLmXvfceEm8qTkv06sVDB3S/Pn1dz2MjkcH+hGjCcAR1R+eElv5zjfiLVWQjGm9dLuYDCZAMgJSBpy6pYhteOMiAPuiY1UsUkoykDQU9GJkXfGvcgs7kxfs5bmcvTlPekaalZLFhEzWnzeegCuA/TkyGTE4QhSii3zo3iC3qKg6f3DporzSki/yBw9eWDhs2ArGeTa532ZzLDYM2o30SrgzRlL6/nvy64wo3QWvuvFcuRPUMeJTaRZk+QfnXXE53O4l0LrN9HhfXgk2fZJspWSPye06Pabtgr5spK7eq6SbgiSzvBgfKPIZNHzYOriFRIQQEkqp6E5i8banD3hrR+4MN3XGP/8MPdjVr6TVBy+H7xEylJChHf18diJZoq1BtQPG3T+iUkJKA8Bfd//G1/ZZ9t93LurvyNWmrVUle513+o3Dpu72HSHFIwBegXsWydE5ehhpnr5OpWz76oxixGyp5Lc2fbn4W9lcYOTM6c/CLeHqlzxMIhV348/jlMZl/zrbKf+CPHseDApKX8PakzlMwnRyoFgMwrEhKz4tiC36zak5s86Z71m/vsveAldCkoJShkbp1HHgKFWeUrpi1z+P9zM/OlQuU0oS7CoOxShVnVCrUthtUTzSS8cKpSRiyWROpsokEVkzv3fE3XPPv/IfAKq8MRUAQo4Q5w7/8fH3WPG4mcmul25pz8w0AV/oEJFe8k8qJf3+qN0FYwntYdILEMBb8EvSHlqPBO5aU3cP5x2/NErCsoRXr7l3alLnzZMtEauuP6G9PlnGtrNGPulnRFkjt7iooXj0qA+ihYWLmcFsxg1mhEJi7gVXfg4gRkQOpbTkzF1fs2a+XzB0yFwASWJERCy/csXK42vLNk3MckzTtfesY9FGzpi2MH9I6asAHNdjwopr12/4Xm3ZpkmZXuv3x51iTfzJ1R3ulIhlOMWU7g0S6FGc9Lw1x83Z+61oQf7HWiyoE29uObDss8+PyPSaSsqhXkCORMcWfgPDvp5r11v4DICa+5Orbtxy4hnr97nyojtiDY397qHZunLN3qUnHfPnMbP2+OfnN959F9z64Uhbf+0Wn+4pS6vfnWkiMGftsbBgUsmhk6+68E4naWWsiBWPGb1+/qU3/FxLibTSFAYHgJFc9/y11pZ5U22rGZwzSGVAMgnmbS6lncQqAEwxcNhQChAw0FazCc76d36cM2722yjc8yWkylsSpJ0DJsir5Q2A2om93VJTqZgwL/G9vbtYV2VDiUgpa6tf7gpuNpI2JYr5JVa1tC73ahqp21IpcJ65J7Fk3Jgv5p5/5SNIBSXa3hjHDM6fKJ0w7siKZSu+lsk1I6Y7vUYGmyL9F14QFXN65rjt6At0S1Iy9F+QyID2jxxIjJuz9z8W3Xr/7XALpTgAVMg0HQIBF1zJ/cXPGVPEWMYumjF7zXpzyR0P/SBkhlq9Fi+wHYcA/HbSFT/5d8269RmlIlE/xv2M3nOPuUvvfPiHJje22sJh4VBIMmKIJxPPjTnv1NebqqozqjB05r+fl520L+qvdZP5ppl86EF/XnD1bZeGQ+HGpJWkkGEqEMGyraJ9H73rt6vem3tchgRseql9coBdz+mEpncDskaVlD5V+fv/Wz712kseqly5anq/W/7xBNbN//S4sRecfsjcux95dszgwU+b3Nhku/1xfYuyf01wmaroB0Bsqa29sGrNuqziABbc+9gjADZ57Qf9anp+3q8kIqmsyj1bl79/TKxyHWzDBFcc3CexLuwdX+7b3IYfMqSkhKj6IFy/dO/ziw/a8z3Pe+alDjGDCUaSZKpbyHblgczkhMG4namia5ihMk+ZyYVbjdFv46vCobC15wO3lFUsW5HRfYRNM6y3I+wVuHcOGU8mKDVbanvIlN7pBO0tDdK0g50lZ6VvikDHR2LZy8EJ+815adGt95/BOV+MRoS9hWRath1O2pYffSj81nnZbJj5N9z1H0bUatkWt2zbtN0UDcPkxsqlD/zs4UwDVlQ/8Vm0sCC+9M6HbzZc8uUAeNKyjHgykQNgdfHYMe9nes3fHnWS3G7znmEQIOPMWXD1bf8HIJ60kgYAshzbtGzLNLjR8OmVt/zNCIUyXnzEaEfuJNIs4fYiOZ7MeX3lg09+e8Z3vnV3XklJ8/b48MbKrSUzzznlhqnXXvKyLZzjPHJ0Dvv1Ew56To3MStlIWEnPk4cpB9xw+cXZXGfo5EkflxYU/AWpACa/Rr4JL8JYKVXcsuylW+xN8wq5bYMrDkMCBuIwkezWeGKSwBSDgIIiG1zZUE0NSGx+6+DElrePImIx+N3BLGowJJd+Jd1+Ff1Kr+uU3YU5YyLjNzPyPYIJpNq6AgAlrSQTjpOTmSdZImYl27geBZ2J0I2Ew1r4faegJfINGJ8hFdT26BjiB6N7dZclHCHcJj29G2DVzc7PrKH2tveiymKxdKhT3RdJWDxmdNUXN937AIA2IYSJQe2BDr57j6XGULmjJ2VGBGOGw8iNRLZqT+lHR0pbOBQJhV6OFhaWZ7Hb0s/ZGGVoGucWF20GsNq5xWHomJJhccZjucWDNmXheekPAexW0upkcGTmyw7n5lV47tL0YCk/BqGGm6bIYv0NqNt5G+Ok50kbRFTx6SU33FL+u+ePG7PXrHl9UU57QuXKVXsMPeX4v+3z8B3PAJj44QVX+W0++/MD248h9rr3pkuaq6ozDsILRaPW6od/eTfczmHKU1b01CNXyW749KS29e8elWjeBMkFGAQkSSQpFyLt1En3eEomQYpDshBsMiBgwEYU1tYlrG3lKzcoJSe1rz3FBEgov7JTV6eBfn9szZLK2POoejTs3CPSrjapzKI0sLCsGQBKTW74AWKGpuAoMxyuzistQc6gQidnUKGIFhbInMJCmVNYqKKFBcgpLES0sEBGCwtUzqBBKB49qiU3HKkGSHNBZy1Sum+EoNoDVbZzCTv33CAjE7gfo523lwGs0HcpKN6/7f67AHyJVFBXAqnWcz5Z+o3js5oo5jbVSqbynjtFX8RBSOyYsaStABK4vb2xhdYzWYEbZtMOtPL6vDHCuTlJuL2coc2pDbfHNANgex11eGZbSu3wDeDvU60pgXdr7RHD7y+546Gj6ltbL9z7mp9e3lBeMbS/byTR0hpa/cGHZ06uvPBgRziXw+3IJvpPdClEQmGVsJLfK1+6/PRsrjF61sxXAbyFVFMYoZGv8vb80OoV75ztbFro1qcnBqg4SIXAYUApju5OExUBAgwkAUMxkJIgFoMZi0NseXds6+I/Xp23x2lXAuAI2TmOIQiKb9fUyexcpgSDZR61XLO+bPKsu65/2hbO054sbdIMA/7xpTfcAeD5NMNGP0bR+yhH4brsVwspQkYGllx3C4j15sG3qzZNpKAkDM4z2eE78VkvdYo8zUbLLxo1sm7M4MH/Qqq9na7B++le3JtHiVRtYpapEAEQ8zRSob2/vXAB7aDdSC4Z2Vprt/a64t6az6ZG9E6zdrhp6u3VonADGpm7ZJiUUiqvklAmgkpkGlTWz4JSz5DooDB78sZ/ZhNAvDgv78Gyp557fZ+Hbr++bOGXJ1ixWL973KrWrJs06pxT/rr2qd9dFwmFnupHAqaElQxPufri65OtbRlnH+SWFLd+fuPdjyOV6+tHPBtI1VxIOI2rJsVa6uaYw3ZHBDPBSUAIgUTtKvBYAyTZUN2EBHHp9vBlZCNUOBpmySQICBAUnJCBlpba7+YBDwHYAoSUlN2TL6UFZA00GGMWsohtKFvw+bGlPzz66OIxo1cUjx712vzLbnwTwCec8WYQaoUQdd3VrGCMQUnV3iPc6+zGAYSNTOxfonZhnaql5w1qepcRxpjfqABSiDxofVTTgiyAVLJ0Nm4y5nsjFMAtx6axF55BvZgIA9s3xUIL9cs0MLJdyPQpwCy3uOgLuDW1/QhIoRFjemqFXvSkLzk1ujtJpvU0zWDwmB65qVUJYJTJlJHBBdxmAqQpBO0pbu31yjPAmf/+a8q1oxSZhplt9HKn6nlZNIb3x8jW5lcBUFLKEID44Anj6pqrakqJkW5FagIxtVSNUAgvnXVx2Zhrbg9pQh0D2aZQ61Gr0n6nry2/OTwDwBixL6WSpwH4v6nXXXJf5YpVk/v7vlpqavLGn3PKo5V//HubwY3f244d9gSp5bXvDGWqnBluK8vLtq5ec0A29zR2r1m/BDAPqSYqfv6vPndSNZcvGjfrmyfDOMKACAFwFJgxsfK9h26KrfsoDOq+Yr0Cc2NuzRzkT/3u8sI5P74HVsIRkMQN23TaqA5ueo50T1H8rGKGVGP7tNBquMeGihQUJ94LWUeKgRxyBT0DgyIJSQpMdWwRrMjfAF1ORSvjTEghMw40tRNJVrV67fSq1Wunl8z76LLScWM/2//n9//jw4uueQfAOgIa3aYQiqOLehfoLB+TRgabAgB452obrCuCUe4kdPwP33Wkabi6tZWx4PFcbBH/c6SUMiccVYPP+uE2JbR/1tYx32ynMWz6pfZubnFRtcG4IzLMR1YZuitJK5beTfoYZRFUpTQCz1oxoI4xCh1q7TtSyIOffrjPSpZXyShTM6+/zEXdVeu7oW3NElq64v6fHepZ+v5+d7pxo/rN1jdqJCc9wqYB7hXc3blg+joWQHtepeKMvySkWHjw04+cs37+p5e11TcU9OdNxZqawuMuPPNh27E/A7ASfg5slpFBkYK8cZMuP/9ryOJcuXT8uPKPL73hN4xISM0z0FXAIxWMrAXwtzR5PEPR49cQIZx+YqqvaeWV6eA8DMHyKyh/9l86VuXUexdLRuR2QErlFXeRJ6/8CVZ+nmbPz28O1QY4FX7bncu8C4UO0vUEVRQMHdrQWFE5rC/rwEla5tZVaw7YumrNAUM//Li1aNTIFQf84sGXPrzomlcArDM4jztCuPWx3SMAvSmEv24pIy3AEVLbgUp1syE42vN8vSIKbtlK2ZWrSWXXMNefi/aACHIrUEqr94n6X8l0ow7adSiUHMCH7F9PAvVPShil4qU6bdeQYap9f36/yO72ujdj+/jU/emq95Wh9S45uVkMsgdF0xNWPO0aNMD7JRsFlABwIQUBqPjs0htvTVjJuTNuvfr2LYuXHqhk/y3PhvKK0tn333rZwuvvvAjuuR+8z01mOk6VK1YdmGhpzeo+Prz9gZ8D2CDdtCPpKQPSI8+eusgZRMyBXRlONzr0n3USpnYZC6aUzTWPpuy8Pigti0FBc5qmvqqOFnHWa4yQZmX3uFWrC4cP/bSxovKY/loPiZbWvMoVq/apXLFqn2EffXJT0eiRCzZWV/8XwD8ArPXJVysw5SscPMOKIO0ujW0RGSWSSdKenembKr3YBWVXf9nXzmNgkABDTjhscPccmPXmYXZW9LGGdEfrICurvv8bsO+wfBZi3Y4lEUFzy/Yafzj2x2CMowsXaTYEub3H3oDbfo4LKUlIyfQyin6zcq2soomOEdV8J1BWVRfjla6g+e5XBYASVjIM4O2ldz78vRW/+8ulg0YMr+jPGypftvwkADO9zzSQoddIE95Zff7wqVPmDSsq+gU6VuXKbKuZwzMc/r4tzW49jJTNtTp433q7xwhAcvFtD/4f43y7LNR4c3NexbIVh08760f3jj7v1Pf3efjOBwBMDJkh5bmmua6wZOT+7XiA3oFc04eTedaHf90czf2VdR5dWu1V/yEc8qpxSSlZ0k5u253RwYDvm1ncC9eq6sPCpW0u3u3BeyqrNAuV1ebL7P4z7gesrcEumqWorDQxv4xcb9bTNsarC7bN6gy4O1et5VllcW+f6MLa0F5c+94PovPLC/oBKwMZldVV61Jd1hA6ptDpe97/ne/ZaB5dOvjJjU///oiJB+z3UijaP1VW403NBfs+evcPtPN/OVCONSMcdlY++OTDRNSieTkkOlcY3OY4K0jS3cH+aPq97aUn4fyd0qsEPPf4sSuu6GQAEXqZhmRXk1KdNTCNibXP9n+m9JgBYBlMAK+Mm7P3K9t7npqrqoes/mDelRMuOefdqob66wDka/uP0FMKUVdg2kO2p0N3FkYCAExutJdra6mpHQZgf9295PfczNyicQWUaZgOgDwAe0gho1AKccviOZFoX9za21N732WQqTXXCyWEvgrVUbR9QP0wyP2ShpSRsFXKQNet9vSXb/E6mkDvz2pzvdZzOOMOZ9zmxGQ4FJIhMyRCpilNwxCmYXovQxjcEOFQyIF7BmyhY1lPcoQIAVj5+Q13/ajmb/86rXTsmE39cYMt1dVftx3bBOB4nXZYPx8hdIlBw4eVA5inZZfoLuBMCk0oKFLthR27Y0K/AIZSkKpf5EvHqKley/5U0K//3gxux1U6p0MBaPnipnuuHjt7z/cGYiHXbdw8csJpJ9x/wJP3PwAgz+u13e6e8jShbajwRJAesSWTSTbz9mvaHRmObesNFBgAZQuHDvrlgwsAHNVcVV0y9sIzfrfxqd9fArfYuX7GQ0qry6xdp93K9X+nuaqjLbG2Y2fcctWF1WvXzxa2HTXDYZiGIWOJOI254PRMmzHsCqyY3UrP6vQuM4LpOSRixyohqv+t8u15f/1WCjVtHzF0rmkse3iPblXuqEGSSds65Gu/evx7UMohzhxIFXKL+pAkuFzgrTwGBXbw0w+r2uamZXCDjWx0LpohDM7/5AixYL/H775p7bz5pzqWlTVhJlpah3gCtcGXhQOhqDRXVw8HcJBS6t9deDF7P192pZsTrBFs35ezyowTs9RlO4q1bSYhkOZN8aPEVy++7cEfbK6tveSQW685v2FL+YjtupiFxKr35p5fccr5G5VS9/ueJUMzYrY5EiY3lCdsDfICuJItrROFkocDWASgRdvg5ocXXfvI/padv+bD+Zc2lleOGXXOj/+w5Td/uRbArzQ3k+4y0xdBewcPpZRkRI5SakhFff0JEy899/T6zRX7SeEgnJvrlI4ds7hk3JiPQoaxCIBJ6FUSo4yGI05fiaIX5MMyvaxXwqjvgS9ey8jtS7/6c/b4VJnmonZIEaPU7zPdqPoBlj6mSkjpW6IZQXQV0JOpQucXLVEdujxJv892X+fKO28Ko2MjeT9uIv2YhrS957tT9WYYDgYWEgCfdds1V2xZvPT7mbxx9rIV1euf/M08Itqg5X239/BVSjEiWqWUOnvTKTUL51x6/kPJtrasmo/YiYQJIFcp1ej3nM3y+CYjWLF4aPpNV9yolHoXbm3ikCcrE0j1ABbdrAuWEnU2FIikx4Okutg1HbiV/EXiK3R+XQGn/XO5sBVTpMBAXRRbkFDoKDB7baxLSKEI0svSFCC/HouXY8G6sYr9ZgxI1QPwS53Wm6Z5h2VZf1i3tfL47zx4548aKypnWbGYsT3mTdg29rn64mvKf/v8ewA+0Qm4VxqHaXDuJRHbPvNs+nLxrMEnHftOOD9v3aDhw75484qb/jmiuPj9SCi8JWlbllLqZlyONcNP/+F9LTW1xSPOOOkXW373PGOMPatNnl50nTQh4J9HFVY01B8z/uJzrm6qrJxGnGPYlEnvvnH1La+OKR38KYClAJq1BdGXSjU7p2WctdeT8D8Q8J3VAChXYc94cHjXvZl3iI+9h7tvj5HgjDtCCgNuvW+nC2Wn3QJijEG46RN+ni004h5ICGHZyYxJMZ5Q6BzFnS6MGQAxZvDgJyv//CIbevJxD9qJRMZCV1h2GECEaf27M023ixYUqHhzc8Zrp3zZiv22NjScN3rwkEdtx/bzwGUvZBhtx/U2sK4jtzcSencs7VX6S3lpyVNSBYCNu48e84hl288CmH3QLx88onrthm/UlW3cWzhOv0ZrtdbWDdrn4TvOWnD1bfMBCCMT4iGQ4owpISX/4Opb/3DYI3ejpbpm77b6hsLW2rqJLdU1E3c/8+QT8kpKKqbeetU7X95878sA3uXEnhVKlo278Mw/N5RXlI46+0cPVzz3tziAP6Ub2b627lXxYQBO2P2Gy66oXLFqXyMcxvBpU/+z7O5HfwHgnZBhJqVbA5oDIEZMSSUFWC/mRCmKJxPpuY1quywVpVRfF2iWx47ZFS3eCd3zfqiFUjLD8+ltjDtj2RCL3FkUN49MurK6fGWWCSmmARgKtyyl08P9+nnAawDU72jtTSkpshgP/5y7o/ulY3Wt9poNnLGnJh64354r33k/4zKQUgre+bMyG65hU3d7v3lr9aS6TZtHZeYlkzj4zhsusR37BQDlmvxEV0rWTmdL9DHRg7ycqO70Z1deqvTMG9aZwj2vgm2HACSI6L2QYb6XtK1iAPvvfd/NxzVWbP1mS3XNeCse75fnr9+05VAAhYxYg5Hmnutx1JRSlpCSyspgjhuX959Ft97/LtzIrjzLcfbc78Hbvl67vuzw5uqaqa11dacOOu47pw6eOH5hVVPjLwD8veyp57438bLzf1e7oWzamPNPe3jTs39cwhn/XEgR9gbEr74jpZT5hzzzyM0r3517hRWLmaXjx85f98SvbgPwFicmhZJhy7H9ClsEt5emG1nGDN5LwdWZsDIkOr0hRLe+14zL+nW5OrPKJ+pvNbcnKtvGMGVb6SydT7OJEu52fWcTHSbT3NbZpI15wZrUlZab4dPJbhQC36M0a9IVP3mttaZ2KHHmndLJ1Hyk9REzQmEat89ev573k6t/QkTC2yf9cyTSe+GqIqEwxl52Xjbu3Ahc13tPlpD0vweQUErdOfyLRUfFGhqLs1jzPM3GzugC8cbmsk/vfWzuxFNPuCXTB61Zt37cwU8/fO6CS264NWnbvAflsMcnSF9y1CmPN6XKbls+ehFWWpCVX4JR/4v2GGjVTsnbuLDRwQmovNBtLQ4gtUq79kToR1Dt3iFtHh2NqEMAmhnRq6FQ6NVEMjkEwJ77PXb3t6rWrDuyYUv5tD5ZwXV1gwGUgtBg9Nr6JSA3ElEmN5QCElIKSKUsANVEtBXAWg56wVFykFTqkL3uvuG02vUbv1m9Zt3siaee8Nvhu0/5ycoHnrxl3RPPnjbhp+f8u27T5pFTr7vkGSHFUQDqkCoargCM2+vemx5dP3/BsUY4JKZ98/AnPr70hlu8gfrmQc88st/e9928e6KldbIdT5R4gRRKScl4yERjRcWQLAV8NpWWemMt9dkCzhLOAAYasW0oKv3x/NkEKamuNF7tP3eQ5drpHpnLCRnyr8slPbSFQU7jlvJCO5nsShh1iURL63gA3CMqynZv9J2Js1COpAh5ArRHgk+zispyiwZ9FGtoPCoLW65PkFLy0oKCXw6ZOOHo6nXr98z0/WULPr84adsvAVjiKVyZVC2jHoyKHbUXtrMTrf38Wg/I8qvu+XFIjqZocwD1RPRmyDDfTNrWI0qpr81+4NaTazdsPLipcmtJpjdixxN5AMYAWNNrF7QUEuX1dfvbwmnwrNSkd3PcC3ZIwD2HrWdEb62952cvtyVio/d99O7LN33x5XmVK1btW/rDo/8zYf/9frn+57+5ZcQZJ91XuWLVnP2fuPe2+ZfdeAPcXEUbwNTpN1/5hy2Ll87JH1xateU3f7kAQMWBT95/Q9WadT9orKjcrS+Ri9tYfDKr2Piex46r7VDYopcwiWj7r3DapoDur3b1ijKvq70N5WrHeFi76GDtBZ1l1qVLCdklmWpdhCzK1M2ulF86zxdWXZUX3a6IJxM09bpLMtc4E5bpeeU6KIdeVSeR5gHzx47T9uppuC2tlTEeMUNbE7b1UOkPj/mzncisaVhLTW3x3vfdfN3nN9x9Km6HxO2ZCDBTpZoE7KAtQQDR9qdgzfORC2AEUjnvfrqd0qrAGWlk3aSUavQ4r4GI/vb59Xf9C8DYQ5599Pxlb7x1mbCdTNaPKaQcqlSq/UWvXK8zzjnlQjMSvdBtF5uyHYgzcG5IbppNzOBtkYL81t3vvOYNAO99euXNTwN4cb/H7z5xzdyPz1/13geXTi6/aF7F7//23KBjj7h8w6efnQfgBUb0jlRq9Ixbr/6/LYuXzsgrKdm85Td/+eXs+2/9QcWKld+PNTTm9fOciGg40q4JexojyzQ3WikZBVCilCr3Jq+90YE3pjmekOyTtZeNJauyNH8zzaOWQgJAQVoRfaV9Pwhup57e34NWL5GIJOt7FxXZjeWXMbGc+e/nO7VMzsJYU11YwBmTgHSPbwqUUq3++vOEjS9ghoEyHns/l9bQrIMd0Ywh40FNtrXhoF88+HWD83fQseqQ0og3pR1z7gghZrY1NBycpVElNQJjGa8DBuVx/79Gzpj2ctlnnx+d6V1sWbzsWACHmncb79q3OyF/66fVue98Y+Zwz+qj9ozFnvVnpe+ZbuaHaPucVTiUlr3aQUT2ZnV6Sum+4y8+53dWLMa9cfeTkj3yVUwpxYkISkpJjDml48f948ub770cqeNOwyPj9XPPv/LWqWs3zKlcueqQDNY3mmOxEDSmV1rFoB4FbbKtrScXZBGAouaqalSvWTe1cN63L8stKqovHDHsvcV3PfK2eblxy/iLzzq3as3agydedn7RjO98a/6S1948ZPrNV14ilVow56Hbb9n85eIZuUVFsUVPPLNwzPmnXdS0tWr09trl3hcONyJOIosatHYiUQRgGoBl2LzZxOjRSX9xSinpgJ/d9zXHsrJbce6CybobDZGbZN8Hd00vrY4EEpY1KDcSUUJKvYKSAuDYjnNkorU1szw7SnWqUkoRI5Zd56qOkkNvWE99sOz8cZVEpDhj2Ya7qU57KENfQVt9/SgAB8CtOwtvLev5qKXCsjMurGJwQznCkRoJD6zzGWDZenjLly4/w3acvwNYDC2w0yNf/3mEd8adP/v+W+/MsmlDitg9EdkbOZp+jXgyQYyxNinlbSPOPOmgtvqGjM6ik21t0ek3X3m77TifA2hFx6wSfUypqyfw0qi7rw5IaHfOMAYwIyylk0w/niAiUir+pYJ0E4O6YuKOIa9KL2eltu0zYqT8qA0vNIHgZoWTn5Hkldaizs0liIhUWzJRXL95c0acEikoGIVUSp7+3ApAW7SwIKPCLkpKNMdjooPlS8S2i5u0raGhuGLZiuNLjz/yF+MuOuuy0bP2WD9un9k1tRvKptes27DH4AnjZNXqtd9rTSR+se6j+WczztWoWTPU5LNOPm67kS/SKof3oQCCk7Swz8N3HgMgPzxhYjxkhiRn3MmJ5tgATti8eOl52HFg/dMlb9u6zH7333KUkLIIgB0JhRNItccbM+3aS36aRU/aTqSQlQu6N51WdgBUR8UgVSAjQ++DsB22z8N3nAwgxzQMK2yGbJMbtuFWhGL7/+y+g4XjZDhgO7ZqmXcWJyjL1KeG8opR02+64o8ADgJAYTMkTG4og3NpGqaFVMBN8YE/f+CxdfM/PSqrzWUY6TLDUVnuNSmlCWDJpAP3fyabe6lcsepQy3GO9tzsXQXmdaXAtk91/804V37PAKW8BBDVRw0/fdOori+ovKYP6ObUiYjAiWVsDXGTtyJV2lU3Ltz2Y+EQZSovhedCM7wWTQkjHNruZzwNW8rHNGwpH1MwZLAVikaxdfWaIv//xp52wmlSSOQWF2HVe3NztzszcZ6IJxPpmmJW62LN3A9PnBW7ftBeD9++FERM2rYStlM46pxTftBSU1OwowSZkjIrrYoYZSz4yj774oip113yn7zSks/2fOg2a/+f3aek44QbtpR/rXrt+uk7Up6jYyeS7fYh/aAYOABlvA9Xz/3ouL2sm8ReD96+Dl4DViUV7X3vzWM3LVr8/SxWTtLrHrQ9+2X3JKCYbh9lgy1Lls0cceZJr5aMHfPmng/euoEYk0QkmMFp/5/dR8nW1qLmrVWH1ZZtmpLtZxihUAJAq+uhIZWVIq8UIuGwSiSTHID44PwrfjZpxarv1mQYkCVsG9OvveQ6pdRbXlBsJ29YF+Ql9Sbe1ANhEPVeMUt3EndLppRdJax0y1qhl1GuCvDKkmYoR9VIACEiinmeUsncg2tHKZXTVt+QcRWtM//9vLuGvJ9j4bzc1paa2iEDscGaq2tCXVmSrkutYUA2eV5pSaW/drW584PLMhUYvOyzz78D4Dv9IswZS68S1gdLPwudnCiZzW1Xrlh1gOcO7Q8hrEeq+haxBGVICJRyY/cXd/7u6JNpEq7s6yNKdHZ/S0CJLAaL1s9fcEK/KROMt+3o2t0G52raLVdZfblGW31Dflt9ww+21z2Gc3L8wNO++Oi5x4kSgDS5sTVhWw8OPvHoPws7s6OD6rXrZhz0iwfPM7hxl+3YLM2j0I2oYd2WZU61I6R2WdJzV0fWwYrZVvhju7ma8r6q3i13n9yV25/AG0D/9LknmWcaho0Ms1Iayyv3A3COUupFAI0AItI9ujTrWprPqlq99sDMjD+GP3//NDXm/CtheKPWEsnP/xzABPwPwAiHxSeX3/SGZxUBqQL0cWKseWe5T9pBLRMZ5/ZXaLp7PtfP7pBcdvanUaaWT1f3JVl2hUH6d/4N3sL5jvfaFwwb8uXOvLDC+XnrALShLznSRMoLMHQAwBYOA/Dy6D33eKVswcKMA7I2fbn4EtuxXySi5V4gXo8KqF+GP52Eswt27Mrr3Znu2q/dt9JEHSzyztZ55/tnjBA2zRZvrHtdfjTZ1hYp/eExT+SVFF1GjMWVgimFYFKIUGtN7djMx4qQEw61tyM0ADhL7nrkL9w0Bf4HMHji+E8AfJlWeJ4AtOYPKa3e4TfodQDzjgf8kolZbe4sCbjtKzPZKuWC7maMMia8s1/5v/4iSV3zJwCqcMTwxI4eMiMUqtNEpEIqRWPAZs0Rgub95Or54dzc5M66tAYNH/Yu51wgFUuTldc8nkz4EcV+Ckxs0S33PZpTNCiW6bWaq6oHz77/1guMtH7V6FwLvbf7p8Nbtq2WCfIDqpUW4aDSz28p43jXtG3bk2WdHnvpqQfuZ1uklQ7tLexEghrKKyfWby6f0bClfEpT5dbdWqprxmaZlWGX5BdU++MZBmAyov+M2mP6X7/q5BvJz3NW3v+zJ+FGC/oNkiUAaXBD5ZWULNwJblMP8VdCiD41Fc4UL/7o3IadYAz8cH+mbVyZ6a71ix5pylZagErmLt8/HPsjTn01pKlTEw8JQBUMHTx/Rw/8y2dcuNXtB9IebDLQ/YC5Z6GsLh0/dtHOKEfySkvqPrz42leEWwbXV5YzD3qU7QznR+T763Hu6D1mPJXNvW1ZsvQcWzjf8eaPaWu/Y+cku5K5hqTX0EDrA9zeD5h87ZB6wcCE9kpY6bZqe7Cv+71fOkApghK9O8ZV5OXNen2K21Vncv/Pr0no9vmkdJuFeXNUk1tUFN+Rayecm9sMYIM/nEkAihGzFt/24K2l48Zu+CoT8IT99/0lgFfT/BQSADnC4fMvu/H9He6C7Wht+KpjX6/TawwdNOiznKJBO9YVrzp4JrK/TMcGpkw7D8vawe8IwTsdD/StfGd73MqHF137iWGGdpgbOmfQoJaS/IIvhRAMfcwQ6NPsu3uy+Ys7HnqKd4423uEYvvuUlwCsQqdYjUwVMYiQYSoikt5LeB4b8elVtz5YOn5sWab3lmhpzZ1569U3ACjA39uJTXa+Sdvz46bsxc4vleG09SSOuvt/v7BEj7uOCABTHRXeVF3JVPlM6tpa8XPCy/OHDl62I9dO/uDSWgANSinu18AkqWSUM75+3c9+dU7RyBG1X0ny3W/Oax9fcv2dcFt46Q2s4XkCQgAWlo4bu2rHcg86FSJQMguZnH3xhMUlY0f/ayecwmysMML2LgXqJx9mphylW5WGZ/UtKhwxbP2OGuDi0SMXAFiJjr10lV5FagAt4HDYNP82Ysa0l3emRVg4fFjdZ9fc/mvNak3VYe5jHUe/GpNSinPGqufd/sBj2VynYsWqgwAcbZzMhbZ30pUp5feJUV7PmO5IUmXiXe+FMqo067ivbjJdV1c+0SvlexcoTc63lo4Z89GOXD+DRg5/DW4wF9fLzDlCCsM0jHfLnnruzJKxYyq/SuQ7ZOKEzV/cdO9PATSkWx1IJVgLAPUf3fHAH/orAGrs7D23ZK4WK/0blS35dNNwohd8QmLpnY/8OpKXZ/XHGIyaOX1jKDenNcv9hb6QZ89nNATKIu2H+mNxdLwEaZ6Y2hHTpj63I/ZIKBq1l93z2EOegupbJYYnqAc6Kotcs4fiS+98+LqiUSO37gxyJJSbYy9+9KnrACzQNyvL4lxR8/R06QEQUvLhRcV/HDZ5t4yPJZxkku925YXXO0IM0wyMzpkVMhUopXrIs/V/1xs7gLrxmehtLzuKuP7ideq8vVNKjX/nfN5FVz9fMHRI0w7xMBUNql9w9W2/9R9JJ2AJALbjmABeXf/kr783ft85LwxEfvBAoH7zlmHNsdiRYde9R2muLt0FYgwuKHxuxPTdP+wz8ewx493Ftz14OzfNzM4tpepQYSZr60/KbJr9QCkVATB/7Ow9f93XMSgZO2bzsnseu4xAVVlYuyzNeu2LddFld6k/fv+UjIN8zvz38zxdGGRYP0NX/PSfOQA+78Krfz1y5vQBPwseO2ev5wG8oykDSruvAa4QjATc9onM4MbKsl/+7rzCoUNqdij55uSIBU88e8ug3NzfItWQ3qWxVHBRpkUZOhiBRKSISHhBgxJA06qHf3FPODc3Y2W4eu266Ztray+A69nz5XxHzY91rBXvW8H6q323EMC2eQbc0QWsk65+PX+UPEOVereB/RQjpdvlaY+k4DukvUh+3YDx5emSLx755aPcNAd8DU3Yb86jAFbA7doVYl0Ieb+M3aIvb7731Lq/v/L9EdN3/8gIh3dpAnYsy9zjqgtvStrW3l0Iel9DYt5irV1+7+MXlIwZvSnbzxs2dfIXy+5+9GwA6zKNuqPO5AtkoWErpbI11RwA4tOrbr1r9J4zs3bXlI4fV7X+yV+fAuD9LIxGPTCj/dxWU056qcxIjm7q1nqVc7LpOdv3FLFU4ff0Zw4BqF5+z2MXDJk0ccDiMcbuPWvuZ9fcfh1uh+NZvQY6dowZ0O3a4QfhhAG8selXf/rRsCm7rdkR8qNw2LC6Db97/qJxQ4Y80oVi6K9PAxk2XnGbpWxTEX1j1Mzp/8jmvg+747oLAUz2FBq9NjYAs8MZVXuAFFHX2qvq2QJWShIcLwpa9cYD5ZF6L8uvpsaKUoQuJaRSkJpR7RcOSZsLfb+p0oKCpyYfcuBvDTM0IOuHiDDp4AP+/OFF1z6q/Vr4bZl0IeXoLiAAr6y474nv1f395R+Om7P3nwqGDinbUfmpfUVDeeWwWXde/wCAEu25TXQONgkBWLX+5785cfi0qfOysHznrnrw56cSUZkr5zOL0FGpjSK7ca70zgAWIsyya/LiRyDXLr3zkeOnHHbwbw0zM09I6fixq9Y98eyppmHMdcVIxuk+ep1m3+trZFrSUrlN07skYEYMBs/KdRjy7seNrs6mUYaXAqil9+jl7UIAlqx59KkfjN17z3e2557ghqF2O+TAPy2+/aEfA6jF7R1kAUvzDg0UfGXYT8shAGRw4+1VD/3iiOnf+vrP80pKBsSFaEYjYsL++7y66dk/HFlcUPCs5jXT64r7k0iZrk8QmOXYtA0vifP5jXc/WjB0SF2m91+3cfPQfR6+8yxPzvlKVci3f5VSpJQDSAdK2lDeV0in/aWkDYIDBQFi0pRO0kDnAEkvshpRqQQDHDfBQAlIaXvJBu7PpIQb0yIFlHKgFMKaUtMNBOcAE969khJQ3vXce3RfrobgQEKAuTXRWRfGFgGon3/5TZcv/fUfbskrKW7dnmsoWlgQm3nkt+9ZeO0dP4HX7977qgwisrdpRRE1Avh7OBT+eyKZGJqwrK8f8uT9B7XW1B7cVt9QYsXjQ6QQISVl6gA8fR117Z7vZJGkwtpc3vIrZPUXNn2x+JvNsdhpBTk5j6FjGUqCW+vT0oT+p0qpozdUVZ3z3cfuOb2pYus4O5EokI4DKYT/V2CcwwiHnPzBpRuGTZn8tw8vuuZpAFu9czMnf3CJ01ixNeR23/Drlaby4VL6jHutvJIiS9NWiQD8+aSzrAM+WYBES+/WihEOwwyHleXYlEUjB0cbgyql1EW4Cq/NvPXqc+u3lO8Xb2oaJGzHu3eCW01HwQiFkFtSXD5k0oRXPr3ylocY0Tqvp2Y0t2hQTqK5pdc3ECnI7+A+kq4lG8kfMpg1V9eAMWp3YXVFgAoAYww5RUVcI5IO/y2k4Enbrs8rKUassRluKebU2utmM+GfPzovUXL+lakIZkYqWlDQZEajsOO9y3DIKylW3lrz0+CEd192yjtIX0iljt1SV3v2tx+5+4yG8oqJdjxeKIVoD8rTn7/DPVPX4S3ECMwwEcnPaygZM+rzxbc/9DSA/xBR3GtMIuCevep9ZQc0Ktv7bJFePtQRDgEo++iS6y8F8Pv9H7/nlIaKym+1VFWPTsbiBdJx0Lm8tidtNJenn81GRB1C9IhxMMbATCORX1JSMWjk8Hc+u/aOFzwPTkIpxdKC0Rz//rxPjeUPHiybKreCGEHJnnVvbpqIFhb4wXdWF+Mgvd60BGDxR/c9/vQ+V/zkpnhTZgkKDVvKLwTwAoCPPfIdBGArbCXsnNEUGToFTIRgcwZifpqQNn6Mg5MFM6cQyC0BgDzPog57X0OezGDgOUSFu4n8sW1MwmjPydXPlw0pIVUEiiVhRBkQHewPoekTU2dNaHTCzhtlszF7ImJzSCJIJkGKgykFQW5VTVOFoXgcTn4eEC5uQao7mIDbgENpaVmJ4UXF95X/7q/z5jx0+1kNm8sPba2rG+MkLCal6HHuqENhkY4/E2Pe3BaWF48e9eWXN9/7mGmYb9NProa3hvzmICIrU5YAmKaJpGXlAigGMBJuJySWrhmmfe2sMXUOke8w7FOvv/TKyuUrD+vPDZ4/eHDjlt/8+YeM6L8y1Rc0vV8oFR7zbbS88paSUjJv0Y0FMMpyHKMtkeCW40giyOK8fGlw3gxglWmYNbZjhzzBasPtTbpvwrJyLeFIy3aEIzoYk8Q5o4gZUowRcsOREIAyuJ1cfC+EAjDi0Gcf21s4tpvbJ5XBGIeCJGYY6s/fP00xIs45k3HLcs7891/FB+ddvhbA6kwJ2Be8fqco7ZULYFRbIjFya2ODaRoG5YTCUiopw2aIFebkOABWA9iEjmUWzaZY7EAh5eDGtlZ56t9/bxMjEGNMuQmnSjNzFeOcv3LaBbUF0ZyF3hj6JFWQtO19GlpbDamUcqQgg3FlC6ddW8gNR0ylFDHGQIAsyssrB7DI+wyfWHQLrxTAXs2xGAGguGWxpGMrISSd8e/n6bljTmYG48QZM5KO7RicJ8eUDv4UQJM2xwrA2MqG+j04YyEhpSOkdADAchwCgDP/9Tw9d+yPVNg0TQAiZBhtgwsKPwHQnEZ2Xc6HN/bjAYxujcd50nEYI1JxyxJSyfbzZL+LoxASjJEvfChihhhjRJyYKM7PVwA2eutMr+RkArAHsvVgFu5/EwA4Y7aQMqSNy9DGtlbDYBxJd8wp5ekgZXKuAMAWggCQyblsd5J4VU/zo1HyhGM1gEq4kaoJTaZJpBV10fYKeeN3WF1LS4QRGXHLkgnbwpn/ep4UFKQjlJJSECP66w/Pzi3MyZEFOTkrACzvLspcuz4DUABg3y11tZEfv/QnBqXUc8f+CARSZ/z7+XZL77ljTobBOA+ZhimlguU48XFDhnzorVnlrVsHLS1FTU2LjudWQ56TRDOFTMP1PfCU2ciYcoQT5yR4KGwaLDxqYWjw7ks1TyHzxsgfz9xkxcLDmWoabgslmZ84pJSSUnl5x+BghgLZYc5ICir+KGf4Xos8WdlERE4X42BUl336zRzWPI3isgmMKcklcTINSAmEYBBjYdkm6riJsJNnRhL2sDcHj5y6sptxdYtQ/R0CJ7r6EIAhAHZTSuW2JhLMcmzmCKn09qxh02wfGumyKRwpKMQN38JWjDGZH43G4aapbSUiSyupq7o4buydUNY2qn9WLBhjtt5LUvX/hps+5oLT32mq3NqvdapHzpj25fJ7Hz+SiCr94u9pG0tXIgwAijPmgAiMCEJKEAhSC75RSoU0y1Vo5AmDG1LIbXtxGTGIlNtUT3MgzrhNBDhCEGdMwft87la9gX998rQwIQQrPObbqvnl/2ZKwLo7qMO5UVebo91XxhgcN3/USHOpcm3DJjhjgsjtNpemjKTGwb3/sEdwHRrDUy+qVzFi3iaRUEr5AQyWpli0W8U9pdgwYpDKbXsmU9ZYSDsDbJ9jzpgUUhIj1m0bSKUUmYaplJJw3CIO0O5DdbPfuDcmjn+epKTsW0SaO8f+8YvvFiPKojLYAJKvHhDGtH2mGJFU/ftZ/vGUg44FXHqurIbuIwbJs8Sl62EJe/sk4V1P9vDM0PaA48oTrkQ3B7LMKxOlW/1CCt/S5vBqPwDIAWATN1y3jZToHPNIUEoydysYjpJO+v6OINX5rMD7uQVALPVM1Pms2CuyQ8SS3vX9NNDWrvajN14Rb7xsxg0JEKSwiYgrpYQBIELcaFXC8d3sOT0Qun+8oXtAhbuPuZQZBlUSEaSUnBET7aFh7u/C3px1uXYyImCtowZpC4LQsdm56EceVpwxVd3UdOFuZ570c2E7/ZoKMfPII56Y95OrrvIWpehJC9U2QQc3ZpoFr0e2SiJyvIn2LSXDW0TxHqx+SiM84QlLji6T6dvfo7T36pMtsxTOKs0Klt3ImfRn959XaO5U/f71v+fa36TLLj0mgaVZIT2dG+t/49+7H2kR99x67Tm43hx1V/BDpbmsuopK993HvWoC4wkFeC5Hn1BlL/Yb0s7J+tL3nGnC2HeF+88gd3ILWFdafEHuC7kE+h4w1lX5Rn8tyK6U9S72Tvcc3LmvrK9Uql7sSX8tG0g1jukujSm9C1hIOwNOaPtK6mfNXVxPaeTo/+x4a0Z6v9flf9T7/yS67rWtNAXWr8ksdHnXzfPnetePI1XB0dYUYD9wUGmEFwaQ6IVyA20tGZqCkolTWHUzdtz3vKXva2S7WDULAhkInmzgT6yYff+tT639aP75/XnxSH6+U/XnF08H8NeetP+0500feNEFOZvaQkgnKqRZhV0tUJ9IRNoGoV4uBmgL2s5ifjsImTShot8j0p5dF476eYvuFSDtb3siVJVmdRhp48i6eY/Qxldfo7K7sfCK1rMehLF/H+lHK/79c+1zGbrvQSzT9kqHCOMs119fSEYvekSa4rgzE3BXY8vSFND+IGClrT2Zthd6IuBQD9elbohe9DD3rAcFvTuZ4Gh7oKtIYF+xFR5J6aTV7ZG1RvwCqT4CQvt/2z+hRMd4hk6ngN7/JTzC9hXAqKcki272qD9mhd7nNKeRn/COCsNw6z1s01uWVqYz3QDoi+LWq/mlPmyC9FzV7RU16Q/s6CnXXPza1lVrdu/PDT1k4oSNax57+hgiWrwNQkoXvumR07wbEpRdbJyeKjOxNEtRdaGNo4vNTGnWp9MHC9gnJFsjB/2cS3Zj9bM0EvQ1U/+ZnLQN2hWZ62Sla/Csl2tWdvF3vjUgutF+e1JudGUK6JwfK3uYo67ujac9X2+tqu7WX6b7ON1z007COzPx9nA8grSxoS7GCdv4XVfjJzzvU1dWktMDYZrdXE/3ysg0hU1uY+5VF7ELqgeri9IUXkobs6hGpP6xWQxp6V9pFivS10vaZ5va//tWcXc59mF0TjP0YxAS3XiEuDb+UbixC6nz7JR7msGNC/CtfKenda1xGU/jm2y4UVd6OsjB7u6B+rgZuqrXm80ZUneCi2kDLAB8d+gpx/890dKa05+besL++7z4xY33nEFEbb1wVaALUkIX58eqi4XP0jTU7sZC175ET5+dFinK0qxyypKAu3I7pze1N9KUDOZtAgfuWatUaQFuaeeahI7FDHpy7bA092tPTRmkJqyYrgSluXSpC1La1h4RPVxDV0J6ml+9vKPspVW1zfWXIXSlSA5wmUn0k8zxn0MnG6ePij66cDl3ZWyITOcqfW+mHW2oXhIwR+fKfT3tG64rfERka8dZSrNgmbdnu7uHqHZU4ZOtg86Ry7p3q0fvm6eo+C5sf58me3BBm114nKC5jHM0l7SPkPdcYhvzxDXi9PsjZF5ZJyV3kCb3Zb9awDtQ48XBTz18/5LX3ry2Pz+DcQOrnvvLFcOKih/3WwDuCtZAgAABAnwV0FMWwFcZxi5wjx2KiM+78OpH9qiqnlCzoWwPArhSYG6aMZGCZ3EpzaImN0neKzpORPBCVJX3IxEzDeeo3zw5xYuc3R5n2QECBAgQoAfr8X/yuXcFzQgdo2B9t0eRpkDoLqKuyvvpZB5Cqu+miVQSfCWAlsDyDRAgQIAAA4H/B1XDaf7vU58iAAAAAElFTkSuQmCC';
let LIBRARY_DUAS = [];

function libraryToggleDuaTr(n) { LibraryState.duaShowTr[n] = !LibraryState.duaShowTr[n]; renderApp(); }
window.libraryToggleDuaTr = libraryToggleDuaTr;
function libraryToggleDuaWhen(n) { LibraryState.duaShowWhen[n] = !LibraryState.duaShowWhen[n]; renderApp(); }
window.libraryToggleDuaWhen = libraryToggleDuaWhen;
function libraryToggleDuaPic(n) { LibraryState.duaShowPic[n] = !LibraryState.duaShowPic[n]; renderApp(); }
window.libraryToggleDuaPic = libraryToggleDuaPic;
function libraryOpenDuas() { if (Date.now() - (window.__libraryNavAt || 0) < 700) return; LibraryState.view = 'duas'; renderApp(); window.scrollTo({ top: 0 }); }
window.libraryOpenDuas = libraryOpenDuas;

// Method of Wudu: Hanafi step-by-step wudu for men and women. Pictures are added later (img field).
let LIBRARY_WUDU_MEN = [];
let LIBRARY_WUDU_WOMEN = [];
function libraryOpenWudu() { if (Date.now() - (window.__libraryNavAt || 0) < 700) return; LibraryState.view = 'wudu'; renderApp(); window.scrollTo({ top: 0 }); }
window.libraryOpenWudu = libraryOpenWudu;
function librarySetWuduTab(tab) { LibraryState.wuduTab = tab === 'women' ? 'women' : 'men'; renderApp(); }
window.librarySetWuduTab = librarySetWuduTab;
function libraryToggleWuduHow(n) { const k = LibraryState.wuduTab + '-' + n; LibraryState.wuduShowHow[k] = !LibraryState.wuduShowHow[k]; renderApp(); }
window.libraryToggleWuduHow = libraryToggleWuduHow;
function libraryToggleWuduPic(n) { const k = LibraryState.wuduTab + '-' + n; LibraryState.wuduShowPic[k] = !LibraryState.wuduShowPic[k]; renderApp(); }
window.libraryToggleWuduPic = libraryToggleWuduPic;
let LIBRARY_SALAH_MEN = [];
let LIBRARY_SALAH_WOMEN = [];
function libraryOpenSalah() { if (Date.now() - (window.__libraryNavAt || 0) < 700) return; LibraryState.view = 'salah'; renderApp(); window.scrollTo({ top: 0 }); }
window.libraryOpenSalah = libraryOpenSalah;
function librarySetSalahTab(tab) { LibraryState.salahTab = tab === 'women' ? 'women' : 'men'; renderApp(); }
window.librarySetSalahTab = librarySetSalahTab;
function libraryToggleSalahHow(n) { const k = LibraryState.salahTab + '-' + n; LibraryState.salahShowHow[k] = !LibraryState.salahShowHow[k]; renderApp(); }
window.libraryToggleSalahHow = libraryToggleSalahHow;
function libraryToggleSalahPic(n) { const k = LibraryState.salahTab + '-' + n; LibraryState.salahShowPic[k] = !LibraryState.salahShowPic[k]; renderApp(); }
window.libraryToggleSalahPic = libraryToggleSalahPic;
function libraryToggleSalahTr(n) { const k = LibraryState.salahTab + '-' + n; LibraryState.salahShowTr[k] = !LibraryState.salahShowTr[k]; renderApp(); }
window.libraryToggleSalahTr = libraryToggleSalahTr;


function libraryToggleWordMark(key, event) {
  if (event) event.stopPropagation();
  if (LibraryState.wordMarks[key]) delete LibraryState.wordMarks[key];
  else LibraryState.wordMarks[key] = true;
  const parts = key.split(':');
  if (parts[0] === 'mushaf') LibraryState.playingKey = parts[1] + ':' + parts[2];
  else LibraryState.playingKey = parts[0] + ':' + parts[1];
  renderApp();
}
window.libraryToggleWordMark = libraryToggleWordMark;
function libraryWordSpans(html, ayahIndex) {
  // Split on word spaces only, never on spaces inside a tag. A plain
  // split(' ') tore the tajweed colour spans apart (<span | style=...)
  // and the style text showed on screen. A colour span may also cross
  // a word boundary, so close it at the break and reopen it after.
  const chunks = [];
  let cur = '', open = [], inTag = false, tag = '';
  for (const ch of String(html)) {
    if (inTag) {
      cur += ch; tag += ch;
      if (ch === '>') {
        inTag = false;
        if (/^<span[\s>]/.test(tag)) open.push(tag);
        else if (tag === '</span>') open.pop();
        tag = '';
      }
      continue;
    }
    if (ch === '<') { inTag = true; tag = '<'; cur += ch; continue; }
    if (ch === ' ') {
      chunks.push(cur + open.map(() => '</span>').join(''));
      cur = open.join('');
      continue;
    }
    cur += ch;
  }
  chunks.push(cur);
  return chunks.filter(w => w.replace(/<[^>]*>/g, '')).map((w, wi) => {
    const key = LibraryState.surah + ':' + (ayahIndex + 1) + ':' + wi;
    const marked = LibraryState.wordMarks[key];
    return '<span data-library-word="' + key + '" onpointerdown="libraryWordPointerDown(\'' + key + '\', event)" onpointerenter="libraryWordPointerEnter(\'' + key + '\', event)" onpointerup="libraryWordPointerUp(\'' + key + '\', event)" title="Drag to highlight words" class="cursor-pointer rounded px-0.5 select-none">' + w + '</span>';
  }).join(' ');
}


let libraryDragStart = null;
let libraryDragKeys = [];
function libraryWordOrder() {
  return Array.from(document.querySelectorAll('[data-library-word]')).map(el => el.getAttribute('data-library-word'));
}
let libraryDragPoint = null;

function libraryFitMushaf() {
  const lines = document.querySelectorAll('.library-mushaf-line');
  if (!lines.length) return;
  let widest = 0, box = 0;
  lines.forEach(l => { widest = Math.max(widest, l.scrollWidth); box = Math.max(box, l.clientWidth); });
  if (!widest || !box) return;
  const scale = Math.min(0.94, (box / widest) * 0.94);
  lines.forEach(l => {
    const size = parseFloat(getComputedStyle(l).fontSize);
    l.style.fontSize = Math.floor(size * scale * 10) / 10 + 'px';
  });
}
window.libraryFitMushaf = libraryFitMushaf;
function libraryWordPointerDown(key, event) {
  event.stopPropagation();
  libraryDragStart = key;
  libraryDragKeys = [key];
  libraryDragPoint = event ? { x: event.clientX, y: event.clientY } : null;
  
}
window.libraryWordPointerDown = libraryWordPointerDown;
function libraryWordPointerEnter(key, event) {
  if (event && event.pointerType === 'mouse' && !event.buttons) {
    // Cursor follow: the word under the mouse is the selected place.
    document.querySelectorAll('[data-library-word].library-cursor-word').forEach(el => el.classList.remove('library-cursor-word', 'bg-[#FFF3C4]'));
    const el = document.querySelector('[data-library-word="' + key + '"]');
    // no hover selection
    const parts = key.split(':');
    LibraryState.playingKey = parts[0] === 'mushaf' ? parts[1] + ':' + parts[2] : parts[0] + ':' + parts[1];
    return;
  }
  if (!libraryDragStart) return;
  if (event && event.pointerType === 'touch' && libraryDragPoint) {
    const moved = Math.hypot(event.clientX - libraryDragPoint.x, event.clientY - libraryDragPoint.y);
    if (moved < 28) return;
  }
  return; // No drag selection: only tilawat audio highlights.
}
window.libraryWordPointerEnter = libraryWordPointerEnter;
function libraryWordPointerUp(key, event) {
  if (event) event.stopPropagation();
  if (!libraryDragStart) return;
  const parts = key.split(':');
  if (parts[0] === 'mushaf') LibraryState.playingKey = parts[1] + ':' + parts[2];
  else LibraryState.playingKey = parts[0] + ':' + parts[1];
  libraryDragStart = null;
  libraryDragKeys = [];
  renderApp();
  if (LibraryState.playing) {
    if (parts[0] === 'mushaf') libraryPlayPage();
    else libraryPlayFrom(Number(parts[1]) - 1);
  }
}
window.libraryWordPointerUp = libraryWordPointerUp;

function libraryEscape(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// The noon qutni in Dua After Adhan is written as a small noon set low,
// exactly as on the poster, in both places where it occurs.
function librarySmallNoonHtml(text) {
  const smallNoon = '<span style="font-size:0.55em;vertical-align:-0.32em">نِ</span>';
  return String(text || '')
    .replace('مُحَمَّدَنِ', 'مُحَمَّدَ' + smallNoon)
    .replace('مَّحْمُودَنِ', 'مَّحْمُودَ' + smallNoon);
}

function libraryViewNeedsQuranData() {
  return LIBRARY_NOBLE_ENABLED && ['list', 'surah', 'juz'].includes(LibraryState.view);
}
function loadQuranData() {
  if (!LIBRARY_NOBLE_ENABLED || LibraryState.data || LibraryState.loading) return;
  LibraryState.loading = true;
  LibraryState.loadError = false;
  const fetchPart = n => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    return fetch('quran-data-' + n + '.json?v=39016130a6', ctrl ? { signal: ctrl.signal } : undefined) // group 4: content-hash version, bump with data
      .then(r => { if (!r.ok) throw new Error('load failed'); return r.json(); })
      .finally(() => { if (timer) clearTimeout(timer); });
  };
  Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(fetchPart))
    .then(parts => { LibraryState.data = { surahs: parts.flatMap(p => p.surahs) }; LibraryState.loading = false; if (libraryViewNeedsQuranData()) renderApp(); })
    .catch(() => { LibraryState.loading = false; LibraryState.loadError = true; if (libraryViewNeedsQuranData()) renderApp(); });
}

function libraryOpenFolder() {
  if (!LIBRARY_NOBLE_ENABLED) { LibraryState.view = 'home'; renderApp(); window.scrollTo({ top: 0 }); return; }
  if (Date.now() - (window.__libraryNavAt || 0) < 700) return;
  loadQuranData();
  const savedSurah = libraryResumeSurah();
  if (savedSurah) {
    LibraryState.surah = savedSurah;
    LibraryState.view = 'surah';
    renderApp();
    if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
  } else {
    LibraryState.view = 'list';
    renderApp();
  }
  window.scrollTo({ top: 0 });
}
window.libraryOpenFolder = libraryOpenFolder;

function libraryShowHome() {
  libraryStopAudio();
  LibraryState.view = 'home';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowHome = libraryShowHome;

function libraryShowList() {
  libraryStopAudio();
  LibraryState.view = LIBRARY_NOBLE_ENABLED ? 'list' : 'home';
  renderApp();
  window.scrollTo({ top: 0 });
}
window.libraryShowList = libraryShowList;

function libraryOpenSurah(n) {
  if (!LIBRARY_NOBLE_ENABLED) { LibraryState.view = 'home'; renderApp(); window.scrollTo({ top: 0 }); return; }
  if (typeof libraryEditorBeforePage === 'function') libraryEditorBeforePage();
  libraryStopAudio();
  LibraryState.surah = Math.min(114, Math.max(1, Number(n) || 1));
  try { localStorage.setItem('qs-library-noble-surah', String(LibraryState.surah)); } catch (e) {}
  LibraryState.view = 'surah';
  LibraryState.openTranslation = {};
  LibraryState.openTafsir = {};
  renderApp();
  if (typeof libraryEditorAfterPage === 'function') libraryEditorAfterPage();
  window.scrollTo({ top: 0 });
}
window.libraryOpenSurah = libraryOpenSurah;

function librarySetTab(tab) {
  LibraryState.tab = tab;
  renderApp();
}
window.librarySetTab = librarySetTab;

function librarySearch(value) {
  LibraryState.query = value;
  const grid = document.getElementById('library-surah-grid');
  if (grid) grid.innerHTML = renderLibrarySurahCards();
  if (typeof libraryPanelSync === 'function') libraryPanelSync();
}
window.librarySearch = librarySearch;

function libraryCardMatches(query, num, names) {
  const norm = (x) => String(x || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ۃ').replace(/ؤ/g, 'و');
  const q = norm(String(query || '').trim());
  if (!q) return true;
  const numPart = q.replace(/^(dua|hadith|kalima|step|wudu|salah|namaz)\s*#?\s*/, '');
  if (/^\d+$/.test(numPart)) return String(num) === numPart;
  return names.some(n => norm(n).includes(q));
}
function libraryCardSearch(view, value) {
  LibraryState[view + 'Query'] = value;
  let shown = 0;
  document.querySelectorAll('[data-library-card="' + view + '"]').forEach(card => {
    const ok = libraryCardMatches(value, card.dataset.num, [card.dataset.name, card.dataset.arname]);
    card.style.display = ok ? '' : 'none';
    if (ok) shown++;
  });
  const empty = document.getElementById('library-' + view + '-empty');
  if (empty) empty.style.display = shown ? 'none' : '';
  if (typeof libraryPanelSync === 'function') libraryPanelSync();
  if (typeof libraryEditorAfterPage === 'function' && document.getElementById('library-pen-canvas')
      && libraryEditorKey() !== libraryEditorCurrentKey) libraryEditorAfterPage();
}
window.libraryCardSearch = libraryCardSearch;

// Copy-card button: icon only, top-right of every Library card. Clicking it
// copies the whole card as a PNG image; the button itself is removed from
// the clone before rendering, so it never appears in the copied image.
const LIBRARY_COPY_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const LIBRARY_COPY_TICK_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
function libraryCopyCardBtn() {
  return '<button type="button" class="qs-copy-card-btn" aria-label="Copy card image" title="Copy card image" onclick="libraryCopyCardImage(this, event)" '
    + 'style="position:absolute;top:49px;right:12px;z-index:3;width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;background:#fff;border:1.5px solid #0E4D45;color:#0E4D45;border-radius:50%;padding:0;cursor:pointer;box-shadow:0 3px 10px rgba(20,31,30,0.14)">'
    + LIBRARY_COPY_ICON + '</button>';
}
window.libraryCopyCardBtn = libraryCopyCardBtn;

// Webfonts do not load inside a standalone SVG image, so the faces a card
// actually uses are fetched once and embedded as data URLs. The selected
// Arabic font must be among them: App font is Scheherazade New, Mushaf font
// is IndoPak Nastaleeq and Digital Khatt V2 is its own face. IndoPak is
// declared in an inline style element in index.html, not in a stylesheet
// link, so inline styles are read too; leaving it out made every Mushaf
// font copy fall back to a default serif that is none of the three fonts.
const LIBRARY_CARD_FONT_FAMILIES = ['Scheherazade New', 'IndoPak Nastaleeq',
  'Digital Khatt V2', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu'];
function libraryCardFontFamilies(card) {
  const found = new Set();
  [card].concat(Array.from(card.querySelectorAll('*'))).forEach(el => {
    const family = getComputedStyle(el).fontFamily || '';
    LIBRARY_CARD_FONT_FAMILIES.forEach(f => { if (family.includes(f)) found.add(f); });
  });
  // The main Arabic line always follows the selected font, even if a
  // future card template forgets to set it on the element itself.
  if (LibraryState.font === 'C') found.add('IndoPak Nastaleeq');
  else if (LibraryState.font === 'D') found.add('Digital Khatt V2');
  else found.add('Scheherazade New');
  return Array.from(found).sort();
}
const libraryCardFontCssCache = {};
function libraryCardFontCss(wanted) {
  const key = wanted.join('|');
  if (libraryCardFontCssCache[key]) return libraryCardFontCssCache[key];
  const promise = (async () => {
    const hrefs = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map(l => l.href);
    const sources = Array.from(document.querySelectorAll('style'))
      .map(s => s.textContent || '');
    const fetchCss = [];
    if (wanted.some(f => f === 'Scheherazade New' || f === 'Noto Nastaliq Urdu')) {
      fetchCss.push(...hrefs.filter(h => /fonts\.googleapis\.com/.test(h)
        && /Scheherazade|Noto/.test(decodeURIComponent(h))));
    }
    if (wanted.includes('Jameel Noori Nastaleeq')) {
      fetchCss.push(...hrefs.filter(h => /fonts\.cdnfonts\.com/.test(h)));
    }
    if (wanted.includes('Digital Khatt V2')) fetchCss.push('digital-khatt.css');
    for (const href of Array.from(new Set(fetchCss))) {
      try { sources.push(await (await fetch(href)).text()); }
      catch (e) { /* font CSS unavailable; rendering still proceeds */ }
    }
    const toDataUrl = blob => new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
    let css = '';
    let complete = true;
    const seen = new Set();
    const embedded = new Set();
    for (const text of sources) {
      const blocks = text.match(/@font-face\s*{[^}]*}/g) || [];
      for (let block of blocks) {
        const family = (block.match(/font-family:\s*['"]?([^;'"]+)/) || [])[1];
        if (!family || !wanted.includes(family.trim())) continue;
        // Google serves one block per subset; the cards need the Arabic
        // subset, not the Latin ones. The Jameel face is several MB, so
        // it is only embedded for Urdu cards that actually use it.
        const range = (block.match(/unicode-range:\s*([^;]+)/) || [])[1];
        if (range && !range.includes('U+0600')) continue;
        const urls = Array.from(block.matchAll(/url\((['"]?)(https?:[^)'"]+)\1\)/g)).map(m => m[2]);
        for (const url of urls) {
          try {
            const dataUrl = await toDataUrl(await (await fetch(url)).blob());
            if (dataUrl) block = block.split(url).join(dataUrl);
            else complete = false;
          } catch (e) { complete = false; /* external URL cannot load in the image */ }
        }
        if (seen.has(block)) continue;
        seen.add(block);
        embedded.add(family.trim());
        css += block + '\n';
      }
    }
    // Do not cache a partial result from a transient network failure;
    // the next copy should try to embed the selected font again.
    if (!css || !complete || wanted.some(f => !embedded.has(f))) {
      delete libraryCardFontCssCache[key];
    }
    return css;
  })().catch(() => { delete libraryCardFontCssCache[key]; return ''; });
  libraryCardFontCssCache[key] = promise;
  return promise;
}

async function libraryCardToPngBlob(card) {
  const fontFamilies = libraryCardFontFamilies(card);
  const fontCss = await libraryCardFontCss(fontFamilies);
  // Measure the clone with the selected font really loaded, so its height
  // matches the image, where that same font is embedded.
  try {
    await Promise.all(fontFamilies.map(f =>
      document.fonts.load('30px "' + f + '"', card.textContent || '')));
  } catch (e) { /* offline; embedded copy still renders */ }
  // Always lay the copied image out at the fixed PC card width, on phone
  // and PC alike, whatever the on-screen zoom: the same card always
  // copies as the same complete image, bottom strip included, with the
  // same words on every line as on screen. The PNG itself is then scaled
  // to exactly LIBRARY_CARD_IMAGE_WIDTH (1024px) wide below.
  const width = LIBRARY_CARD_DESIGN_WIDTH;
  const clone = card.cloneNode(true);
  const copyBtn = clone.querySelector('.qs-copy-card-btn');
  if (copyBtn) copyBtn.remove();
  clone.style.width = width + 'px';
  clone.style.height = 'auto';
  clone.style.margin = '0';
  clone.style.zoom = '1';
  clone.style.filter = 'none';
  clone.style.transform = 'none';
  clone.style.display = 'block';
  // Square corners in the copied image only (Majid 2026-12-19): the
  // on-screen card is rounded, but in the PNG that left empty white
  // corners. The image is full-bleed, top and bottom strips included.
  clone.style.borderRadius = '0';
  clone.style.boxShadow = 'none';
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + width + 'px;visibility:hidden;pointer-events:none';
  holder.appendChild(clone);
  document.body.appendChild(holder);
  let height;
  let xhtml;
  try {
    height = Math.ceil(clone.getBoundingClientRect().height) + 2;
    const skip = new Set(['zoom', 'filter', 'visibility', 'cursor', '-webkit-text-fill-color', 'webkit-text-fill-color', 'pointer-events', 'touch-action',
      'user-select', '-webkit-user-select', 'transition', 'transition-property',
      'transition-duration', 'transition-delay', 'transition-timing-function',
      'animation', 'animation-name', 'animation-duration', 'animation-delay',
      'animation-timing-function', 'animation-iteration-count', 'animation-direction',
      'animation-fill-mode', 'animation-play-state']);
    // Do not freeze text boxes at their on-screen pixel size. Inside the
    // SVG image a font can render wider than on screen (Georgia is not
    // present on Android phones, so the name box fell back to a wider
    // serif there), and a frozen shrink-to-fit width then wrapped the
    // last word of the name out of its bordered box while the frozen
    // height kept the box one line tall. Let the name box, the toggle
    // buttons and the bottom-strip labels size to their text again in
    // the image, and let text blocks grow taller instead of spilling
    // over the next line if their words re-wrap. Images, icons and the
    // top strip keep their exact size.
    const stripSpans = clone.lastElementChild
      ? Array.from(clone.lastElementChild.querySelectorAll('span')) : [];
    [clone].concat(Array.from(clone.querySelectorAll('*'))).forEach(el => {
      const cs = getComputedStyle(el);
      const keepHeight = el === clone || el === clone.firstElementChild
        || el.tagName === 'IMG' || el.tagName === 'svg';
      const autoWidth = el.classList.contains('qs-card-name-box')
        || el.tagName === 'BUTTON' || stripSpans.includes(el);
      let css = '';
      for (const prop of cs) {
        if (skip.has(prop) || prop.startsWith('--')) continue;
        if (!keepHeight && (prop === 'height' || prop === 'block-size')) continue;
        if (autoWidth && (prop === 'width' || prop === 'inline-size'
          || prop === 'flex-basis')) continue;
        const value = cs.getPropertyValue(prop);
        if (value) css += prop + ':' + value + ';';
      }
      el.setAttribute('style', css);
      if (autoWidth) el.style.whiteSpace = 'nowrap';
      el.removeAttribute('onclick');
      el.removeAttribute('oninput');
      el.removeAttribute('onchange');
      el.removeAttribute('onerror');
    });
    clone.style.width = width + 'px';
    clone.style.height = height + 'px';
    clone.style.margin = '0';
    clone.style.zoom = '1';
    clone.style.filter = 'none';
    clone.style.transform = 'none';
    clone.style.display = 'block';
    clone.style.borderRadius = '0';
    clone.style.boxShadow = 'none';
    xhtml = new XMLSerializer().serializeToString(clone);
  } finally {
    holder.remove();
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height
    + '" viewBox="0 0 ' + width + ' ' + height + '">'
    + (fontCss ? '<style>' + fontCss + '</style>' : '')
    + '<foreignObject x="0" y="0" width="' + width + '" height="' + height + '">'
    + '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + width + 'px;height:' + height + 'px;margin:0;padding:0;background:#fff">'
    + xhtml + '</div></foreignObject></svg>';
  // A data URL is required here: an SVG with foreignObject loaded from a
  // blob URL taints the canvas and cannot be exported as PNG.
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  const scale = LIBRARY_CARD_IMAGE_WIDTH / width;
  const canvas = document.createElement('canvas');
  canvas.width = LIBRARY_CARD_IMAGE_WIDTH;
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Card image could not be created');
  return blob;
}

async function libraryCopyCardImage(btn, event) {
  if (event) event.stopPropagation();
  const card = btn.closest('[data-library-card]') || btn.closest('.qs-prop-scard');
  if (!card || btn.dataset.busy) return;
  btn.dataset.busy = '1';
  btn.style.opacity = '0.55';
  const blobPromise = libraryCardToPngBlob(card);
  let copied = false;
  if (navigator.clipboard && window.ClipboardItem) {
    try {
      // Passing the promise keeps the tap's permission alive on Safari while
      // the image is still rendering.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
      copied = true;
    } catch (e) {
      try {
        const blob = await blobPromise;
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        copied = true;
      } catch (e2) { /* fall through to download */ }
    }
  }
  try {
    if (copied) {
      btn.innerHTML = LIBRARY_COPY_TICK_ICON;
      btn.style.background = '#0E4D45';
      btn.style.color = '#fff';
      btn.style.opacity = '';
      showToastNotification('Card image copied');
      setTimeout(() => {
        btn.innerHTML = LIBRARY_COPY_ICON;
        btn.style.background = '#fff';
        btn.style.color = '#0E4D45';
        delete btn.dataset.busy;
      }, 1800);
    } else {
      // Some mobile browsers cannot put images on the clipboard; download
      // the same PNG instead so the button still gives the card image.
      const blob = await blobPromise;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'quranic-skills-' + (card.dataset.libraryCard || 'card') + '-' + (card.dataset.num || '') + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      btn.style.opacity = '';
      delete btn.dataset.busy;
      showToastNotification('Card image downloaded');
    }
  } catch (e) {
    btn.style.opacity = '';
    delete btn.dataset.busy;
    showToastNotification('Card image could not be copied', 'error');
  }
}
window.libraryCopyCardImage = libraryCopyCardImage;
function libraryHadithSourceUr(src) {
  const names = [['Ibn Majah','ابن ماجہ'],['Abu Dawud','ابو داؤد'],['Bukhari','بخاری'],['Muslim','مسلم'],['Tirmidhi','ترمذی'],["Nasa'i",'نسائی'],['Ahmad','احمد'],['Malik','مالک'],['Darimi','دارمی'],['Bayhaqi','بیہقی'],['Tabarani','طبرانی'],['Hakim','حاکم'],['Mishkat','مشکوٰۃ'],['Targhib','ترغیب']];
  let out = String(src || '');
  names.forEach(([en, ur]) => { out = out.split(en).join(ur); });
  return out.replace(/\band\b/g, 'و').replace(/,/g, '،');
}
function librarySearchBar(view, value) {
  const ur = LibraryState.lang === 'ur';
  return '<input type="text" value="' + libraryEscape(value) + '" oninput="libraryCardSearch(\'' + view + '\', this.value)" placeholder="' + (ur ? 'تلاش' : 'Search') + '" aria-label="' + (ur ? 'تلاش' : 'Search') + '" ' + (ur ? 'dir="rtl" ' : '') + 'class="library-card-search flex-1 min-w-0 px-1 sm:px-4 py-2 border border-[#E8E6DF] rounded-xl text-[11.5px] sm:text-[15px] bg-white outline-none focus:border-[#0E4D45]">';
}

function librarySetReciter(v) {
  if (LibraryState.reciter === v) return;
  LibraryState.reciter = v;
  const wasPlaying = (LibraryState.playing || !!libraryAudioPending) && !LibraryState.paused;
  const wasPaused = LibraryState.playing && LibraryState.paused;
  const key = LibraryState.playingKey
    || (libraryAudioPending ? libraryAudioPending.surah + ':' + (libraryAudioPending.idx + 1) : null);
  if ((wasPlaying || wasPaused) && key && LibraryState.view === 'surah') {
    const idx = Number(key.split(':')[1]) - 1;
    libraryStopAudio(true);
    LibraryState.playingKey = key;
    LibraryState._resumeIdx = idx;
    if (wasPlaying) {
      LibraryState.playing = true;
      LibraryState.paused = false;
      libraryPlayFrom(idx);
    } else {
      // Keep the paused resume state visible with the new reciter;
      // Stop had cleared playing/paused, which turned Resume into a
      // fresh Play and lost the place.
      LibraryState.playing = true;
      LibraryState.paused = true;
      renderApp();
    }
    return;
  }
  renderApp();
}
window.librarySetReciter = librarySetReciter;
function librarySetRepeat(v) { LibraryState.repeat = Number(v) || 1; }
window.librarySetRepeat = librarySetRepeat;
function librarySetLang(v) {
  LibraryState.lang = v === 'ur' ? 'ur' : 'en';
  LibraryState.langChosen = true;
  Object.keys(LibraryState.openTafsir || {}).forEach(k => {
    if (LibraryState.openTafsir[k]) libraryLoadMaArifTafsir(LibraryState.surah, Number(k));
  });
  renderApp();
}
window.librarySetLang = librarySetLang;
function librarySetNobleMode(mode) {
  LibraryState.nobleMode = mode === 'full' ? 'full' : 'ayahs';
  try { localStorage.setItem('qs-library-noble-mode', LibraryState.nobleMode); } catch (e) {}
  renderApp();
}
window.librarySetNobleMode = librarySetNobleMode;
function librarySetNobleTranslation(value) {
  LibraryState.nobleTranslation = ['en', 'ur', 'off'].includes(value) ? value : 'en';
  LibraryState.langChosen = true;
  try { localStorage.setItem('qs-library-noble-translation', LibraryState.nobleTranslation); } catch (e) {}
  if (LibraryState.nobleTranslation !== 'off') LibraryState.lang = LibraryState.nobleTranslation;
  Object.keys(LibraryState.openTafsir || {}).forEach(k => {
    if (LibraryState.openTafsir[k]) libraryLoadMaArifTafsir(LibraryState.surah, Number(k));
  });
  renderApp();
}
window.librarySetNobleTranslation = librarySetNobleTranslation;
function libraryArabicNumber(n) {
  return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
}

// Red ornamental ayah medallion, matching the reference: pointed
// crown with a filled diamond, scroll curls top and bottom, and the
// Arabic-Indic ayah number in the middle.
function libraryAyahMarkerHtml(n) {
  const num = libraryArabicNumber(n);
  const w = num.length >= 3 ? 2.4 : (num.length === 2 ? 2 : 1.76);
  return '<span class="library-full-marker" style="width:' + w + 'em" aria-label="Ayah ' + n + '">'
    + '<svg viewBox="0 0 40 48" preserveAspectRatio="none" aria-hidden="true">'
    + '<path d="M20 1.5 L23.5 6.5 C31 9.5 37 16 37 24 C37 32.5 31 39 23.5 42 L20 46.5 L16.5 42 C9 39 3 32.5 3 24 C3 16 9 9.5 16.5 6.5 Z" fill="none" stroke="#D64541" stroke-width="1.6"/>'
    + '<ellipse cx="20" cy="24" rx="14.6" ry="15.6" fill="#FFFFFF" stroke="#D64541" stroke-width="1.1"/>'
    + '<polygon points="20,3.6 23.2,8 20,12.4 16.8,8" fill="#D64541"/>'
    + '<path d="M5.8 17 C7.5 11.8 12 10 14.2 12.6 M34.2 17 C32.5 11.8 28 10 25.8 12.6" fill="none" stroke="#D64541" stroke-width="1.4" stroke-linecap="round"/>'
    + '<path d="M5.8 31.5 C7.5 36.8 12 38.6 14.2 36 M34.2 31.5 C32.5 36.8 28 38.6 25.8 36" fill="none" stroke="#D64541" stroke-width="1.4" stroke-linecap="round"/>'
    + '<polygon points="20,40.5 22,43 20,45.5 18,43" fill="none" stroke="#D64541" stroke-width="1.1"/>'
    + '</svg><span>' + num + '</span></span>';
}

function libraryToggleTranslation(i) {
  LibraryState.openTranslation[i] = !LibraryState.openTranslation[i];
  renderApp();
}
window.libraryToggleTranslation = libraryToggleTranslation;

// Preview v4 header artwork (floral band + green Bismillah), embedded so
// it needs no extra request. The band's centre cartouche is covered by a
// matching light panel carrying each surah's own name.
const LIBRARY_NOBLE_BAND_IMG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCABOAqEDASIAAhEBAxEB/8QAHAAAAQUBAQEAAAAAAAAAAAAABgADBAUHAQII/8QAWBAAAQMDAgMDBQsHBgwEBgMAAQIDBAUGEQAhBxIxE0FRFCJhcdEIFRYjMkJUWIGU0iQ0UpGSlaEYM1Zik7E4Q1NjZHJzdHWEs8EXJUS0JmWCorLwg8Lx/8QAGgEAAgMBAQAAAAAAAAAAAAAAAAMBAgQFBv/EAC4RAAIBAwQBAwMCBwEAAAAAAAABAgMREgQTITFBBTJRFCIjQmEVM0OBkaHBcf/aAAwDAQACEQMRAD8ANG6zxMuG57ycicSV0OmUitSIbTRprLiUNoGQStWOg1B+Ed0pTzfyjKXjwMSH/wBzr3R/zPi/6K3UMf2eofAq0bIuC0ay1V6BAqNfTHHkzTyEpc7LsB2ZZPzSVZyrx1mcnl2ZpTaljckfCa6Dv/KMpX3SH7ddNy3Rj/CMpQ/5SH7dVVp8M7uqUKPFnW9GooYZSJs+oMtnkKRhfIhPyzscHp3nTaXrDooWLesWk14tkhys3CpJQ6odVNtAYCc5xgDIx10vdk++BUa7T+7guU3Jc+NvdHUsnwMSHn+/XPhLdGfO90ZSh64kP26poj1pXRTKlUa1w0t5FOp7jTDlSt13yd9DizgcjagO0UO8HI9GuyDRbCapsWFaVlVqDUGlSIlcqUdS3JKQrdLiMHlcHfjA7wNNu3zcc+sr8FybkunGB7oykk9fzWH0/XpG5Lox/hGUoDrnyWH7dU7JsOvyGkV60KVbbspXKzXqFjsEKPQuNKGME95GNOXPwwu6CHKa1abFXS5hLE+AhpLbiSRkqB3bVj7B3HS3Ul+nkS6zdnHlFmLluc7j3R1JIPT8kh/9jrvwkuj6xlK+6xPbp7jTa9h0Or27Et6h02FUAh1U5llpB5WuUYU6Rtzc2ME9cHQrS7eRW47MxuI2zTX3ixHMaG2uVUXBupMcEcqUj5zqvNGqurOM1Bf5Kyrz3MI/5CQ3JdAwFe6NpYJ6fkkP26Xwjujv90bSc/7rD9uh2nXHw9tSbMYTw8odfcaPL5jaXg2sHCi5KdyHVZ69mjlB7zp+TePCuvq8muXhTGpTZ6VCllvnZ8DhISf7/Vp3PyW+rpp4ufJdfCW6frGUn7pE9uui5LoO/wDKLpZ9IiRMD+Oheq0ilUeY22iRTKpSJbKpNNqKWmwHmgPOS5sMOI7x/DT8el2NTaaxcF/MlbUtrtqbb8JpKXnm+557ABAUMEJyBg750mNSbm0+LFI6iWTi/HkIvhJdH1jaSf8AlIf4teRct0E7e6NpC/HEWHt/HVSxfXCZsBg8DaWlkZT2hTGcWnwyCM/ZnVfDptn1xp6o0aFEoqWlntXWYyixHBPmplRnCVISenatqKc9w027/Sy61MZ+yV2ExuS6M/4RtJ+6w/brouO6Tt/KNpR/5SH7dBlapi4DdQpsuixolWjsFYbDKFJWnGzjZxhSDvg9dHl78PLV+BVsVywLSRVFF1BlSIbYcW40UecXQTlSirv6g6VCrOSf7eCIaiU01bleCMq5Lp+sbSfukP26QuO6CP8ACMpf3SH7dV7tgx6fSDXr/jCgUnmCGYEZlsz5iz0TsPi9u4b+ONQJ9asymo+K4U2PGjqHMPfVfbyXAOpKgk759Pfq8ajatJ8kwr8Wnx+xffCS6QrH8oul/bEh5/v16+EV1fWLpn3OH7dUzNrWe7KpNTrNrtU52uJR73WvSnyht5Kz5rz7ysBpKu4Dl8N9MJqttMVCXRF8HrDjPxX1xnYj7nNIBSog4c5ME7dc76vJuPuY6UsOZF98JLpJx/KMpX3WH7ddFx3Vn/CMpR7vzSH7dQKXZluXR5Sux6e3R6zGSFvW9Uyl1pxHcph0gqAx6x4gan8O+G4q18Mt3jYbrVKiRHecS2EJY7fPmhRB88cvTu79LU53/wCiVVlKVl18nBcd1AkH3RlK2/0WH7dd+El0fWMpX3WH7dDc6j21GuKuRaHDhu0hiapMLLQVhASOZKVHcoCsgerbTMmHSo7Ljz0SC222glSiwnAA7+n93jrLLWOM8XyZZ+o4TwXIVfCS5/rG0n7rD9ul8JLo+sXS/ukP26YpPD+luUuLWbyaep0eaCabRKfGT5dLHXmWQMpGMEpAASNydTqvw9sRptPlNGuu0gvATPfS3LYGf00kr5fXtrZHNm2E6j5Z4p8ji/X5pjWjxdbqrbOFS55pkdMOMk74UsZ5lY3wkH1jVmZlxtISiZ7pmmpe6HsaXHUnPrz01e2zbdHnMs2vS3ku2jQChLxZCQiqzlgLWtwp2Ugc2SNwpSsfN1oUaHBjspZjxIzTaQAEttBKQB4AabmOyMn7e4TuPdMwMH/5VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2Bo3AzMk7a4vrNQP3VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2Bo3AzMk7a4vrNQP3VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2Bo3AzMk7a4vrNQP3VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2BqdwMzJO2uL6zUD91RfbpdtcX1moH7qi+3Wt+TRvo7X7A0vJo30dr9gaNwMzJO2uL6zUD91RfbpdtcX1moH7qi+3Wt+Txvo7P7A0vJ430dn9gajcDMyXtbi+szB/dUX26521xfWagfuqL7da55NG+jtfsDXDHj4I8mZOeh5E9Oh/V6dGYZmSdtcX1moH7qi+3S7a4vrNQP3VF9utb8mj98dnPf5g0vJo30dr9gancDMyTtri+s1A/dUX26XbXF9ZqB+6ovt1rfk0b6O1+wNLyaN9Ha/YGjcDMyTtri+s1A/dUX26XbXF9ZqB+6ovt1rfk0b6O1+wNLyaN9Ha/YGo3AzMk7a4vrNQP3VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2Bo3AzMk7a4vrNQP3VF9ul21xfWagfuqL7da35NG+jtfsDS8mjfR2v2Bo3AzMe8trxeLTfum4CnsYSlVJjhOfSc6rqqvjFRFtS6vxea94pX5vWIdMYdjJJ6JcPzM9yvk521uS40ZSChUdhSDsUlAIOgi56RTrdecniOj4NVNQjVyn8mGEpWeUSUjokpURzY6hQPdozyDK5nnwkun6xtJ+5xPbpfCO6PrG0r7rE9unadw0sJiW9Cjs3LePkyigqgNNxo7KRsE9p5vOodCeY58NKdw3oczykWa1KhViI32r9CrTSVKdR3qbWQT6iCQe/GlycxU5TS+Rn4S3QNv5RtJ+6Q/brvwlulQyPdF0rA6kxYY/76FYjFOkoz71x2lhRQ40uMkLbcScKQRjqD101V6fS/IgJMJpqOp1oSHEMJKkMlaQtSdv0Sd+vfrEta88Vwc+PqLc1BqwXi5bpUCR7oyk4/3SH7dIXJdBHMPdGUrA6/ksP26k8UuHFEp9SoFRsGzFSoMiK6mS5T2UvNOEgdkrB35s5yrbVXPsWmUWnM1biFERHRIV+Q0CnoR5VKX4OOAeaPEDAHedaZSnlb/ZslVmpW8fJL+Et0nce6MpeP8Ac4f4td+Ed1EZ/lF0zA7/ACOGB/8AlocqNds6ntKaTwhsdDJ81tiQ6VynM4AHPyk83pzq2fsi1Jtxrp8a1G6TX4jQkOW1Kl88KaCnPIh1O6Vgb8mcejTItvpjozz5gyYLkun6xtK+yJD/ABaXwlun6xlK+6Q/boep9ctOehTH/hHYLjYJQuMz8XIbxsU8/L8odPXq2p1jUa4oD9S4dQklyKQJlu1MI7ZjPQsuHOUkdOYkEY3GquduuxU61/Z2vBK+Et0pwT7oyl5VsPyOJ+LXTcl1JOD7oyl5G35pD9upXCvh3SqjcNamX3ZCWKZHitpjrqcdLLSF5PaDl2ycYIX3DpoBhw6Ulww6TT2Z7L011mktiOlTr7IWQ3jbfzcbnu31SVWcUm+2LqaicYqVu/AaC47pV5w90ZS8Dr+SRPbpfCS6TuPdG0vH+6Q/xaGqpbtBpcR6fcTFPlqjvBlaSlTcBh3vZAbHaynh0ISUoBG51NF8cKWoiI7fBGlSeRISt1TEdorONyAeZQ9RUSPHTU2/cy71UYL73Zlx8I7p+UPdG0ogdcRYft0vhJdJ3HujaXg/6HD9uqVqncProbdfsWAKBXkIK1UKehKmJaR1DKj0VjJHKd+mMaraXAi1yTEhUyJTojkltTrj8phARDaR8txzI7txg750qdSakolHqZprHm/kLRcl1Hb+UZSvukP26SrjulJyfdGUr7YkMfwzqjauHhFbjhj0aw03jJbPnVSpJbS2tfeUJUDhPhgY14rF68P69HYaf4Z0CiO9qkuSVw0uNLTjGC4zyuNf62CPHTufku9XTvi58l/8JLp+sZS/uUT26Xwkukbn3RlL+6Q/+50PS7VbgRnpdOpaX4zLSX3oDzaHpDTB/wAew4kYkM+keckddWnCmjWRVeITTFzUylyob9PzAbfYR2LrpX5wO2CrlwRn06U6s88WQq8s8XwiYLluk9PdG0n7pD9uum5LpTur3RdLwe/ySH7dQ18MbiF0VOl0ixWWIPlzvkL0gNmO0x83z9yR4J6jppmbSLJtWquwRbsC9K/FwmbMmpDUCIsdW0tgbkd/UjG+NG5JPngneknzwixNx3SNz7o2lgHoTEhj/vpG47pSMfyjaWfT5JD9uqmDPp17VL4OtWFw7DymHHXZzEZTPkDSR5zucedyjoEnrpsMWTbVtrrFBsOnXJFhzEQZFZuBfMrnUAUrTHAJDR5hggbjfO2m3b5uPUrrJPgu/hJdRHm+6MpSvVEh+3XPhJdQ2Pui6X90h+3VMatZlXYDlw8N7cMT5Kqhbw7F5g568qsZx16nbu1NqnDipQYceo2/TmLtospPPGlRoyA+lJG3aIIGcbbjB8Rpbqt+0Q67/RyTTcd1ZA/lGUvfwiQz/wD214u+t8UKDaJuaJxc99orbrWAimxwh1KlhJ88f9tduGx7SoHBKmO1i2IMC8X1oXhSEGQ48V+dzdfM5dyOg1S1ptLfua22wE4Ehv5PQ/lfXVsnkuRm48krn0x75zvpn/2N6WmO2d/yq/2jpa0XHc/Jh1H/ADTi9/xuo/8AT1m9UWI9m0+azG7aU2zHQ2UZ5xnGcEb9NaTRfzXi/wD8bqH/AEtZ8vshaFOck9p5O03Gce7M4X2eU85T4kJJP8Nc3U8SRyta7TiEcS7anSbCr9vw0zZ8KrsByA6kqccjrVjnSrJ+SU7jwOn7JYgSrwh+VRUzIFFiP1KRHT0HZNZbSoeknofDQwqh1aDLh2t5PFWidBSBD8uAeQ7jIQknCUKWnDgbJyM4B1bUerVZqx5Fs00UmmRZKFR5kqPBLU11O4UhzJ2UO8+vQ7pp1PBD4knV6QR3pVH6he0S7H7fNFhNUNuawz2iVLkFa8IdWlOwKQcDv120au7aVZuy7F0EVmjMx46lNoWjnjKdOTyhXzVE748dSBNaqViUO6JKVqTRopolfabHOthKMFp7lHVPQ5/r+jUW70ttcMvepwBMm8JzcpTQWCWYDQHIT3ZPKNvFXo10XUgqeR6iep0/8PSXuKm+KdDpF33BRQwliI+Uy4kYgAdm82FkI8QF8w26HXqrXLVbotu26NMbmw4tJgpQ72rpbckyAkJJPKfkADYHqeumLiqlwV+3maFWTSJrbCOzZqD0MmchsfNC+blHT5XU6gPvCIymnQEh19LWRzE8jKBgdq4oZCUDvJ1yHO7e15PHyneTVHyTbYs0XjVp9t01aYjTcRb8xxK/jX18p7JsKO5Odz4D160ZuO/UqS2qjwnG3nbUdpUNIQR5FKa2daVj5JVg4PfoarEyBwwp0Wmy1raueI87UaXUorHbtVYOJAcQ4AfMBwEHOAAEkZ0B3HxDuutXC7XoTpth19sNvt0p5ae3UBupwn5SvDb7ddCklTji+zZvUdJTxm+WBiViNFKVJ7NyOOVTavNUlQwCkjuOdtHLvDCul2kMTKtGjuVEr522m1FbOEc2CfT0JHTS4f0y2atQKhU6/Q65WpkuS52sssLdQkDvCgd1E9ToxnXNSo0+jOplOJVTJIDzMhKm3wysFBJCuuMpO2dWxSV/Jr0XoundOVabu+0MP8P7auOiIoseALfqlNeQJYYWo8zZx2ihn5aXEZwrxxrxeFl0SuTFQLVp6IcmmD8tqgUpwJwnZj/OrON+5OiDi487QYkC7KYgLloUIBA6PJe81vPoQ5yq38TqdX3I9lcN1xELQZHYGM0pZx28h3PMonxKiVE+GNRuJ/3N0p050VHFXZidbtWo0O2aLX5ExiVFqHZpWG0FKmFLTzDOdiNtEHAJEg8SkTkNOKp8GFJNUKAVJDJbI5CPnEqxgfbokcetKq0iDSpsSTWWKYhAS3GivPJyBjm83APf6s6BK5UZFo3pOi2PUq7bkSosNvLjFK2fP+SeVKwdTjGLuc3XemUNHUWohLj4RqNWtGVdNPtijwnvI65RqU/LW6rBDSFqzHYdPgU7cvcNZ9AYbeZdXBfl0qSVEOpiyFt8jo6kgEdD39/XVlafFF6JQTbFZTHpcWapRqlcZS49KfTgZK09edQ83nyQPAaI70pKqiy1e1t0sxIUwojx6aVgPVBhDQ5ZCEDo4ANkfOTgnSNRDL74dmetKOojuUXyisuy7p92TKCifBktSKXBcRJcLfxKniQOdJzjcAnfpnVzwvn0mh0k1mVbTlcmXLV3aVBCUoWORpvKU5WPkKKXCSPRoEfYi1V2DUIqosryVXOGpCVLYdB2UlxAIP8AcRq6rtx1qTUqBWJTVPiRrZkNyINNpyClhsAgOHfcq5Mj7TpFCrHO9TsVp6sXPOr2docZxiFJpNWaPllSqMmMsBZUIwbWoNNoPclvbH6xojt1UWtcJoNqVe03WarNpsqVFqiezX5Q9HBV23N8vnUcZB6Zxp68UtQLoddgtqnIuJ5M+3lpSOR515IC2yru5ThZB+afHOq+8qhOt+77bo9sVPEiz6aWXHlo5m5El/HaIWPDCcnwKh4a6depBQ5PUep6jTfS02lz5Bq1q/7zVy27lQ0+8I7vx3kyColBQedBGdt/HodPVqZVLlqc2pVeXNT5a7ziCmWtLTDeMJRyg4OABnxO+o1UbXV7jFdkUykUpaQSWaYhaUOk9VuZODuegA9Z1KgwKjXau3b9G/PXU8z7yj5kRofKdWf9XYDvOuLKpN/jg3yePdSTapU27FexUqM00ppqfCaQweUo5wkIx7DttoqsujxpDaLxuaO8KDDeSabDKPjKrKPyAEd6QegPU79Bo1oNLVNitR7XpNte8NNbEaJKqlNL7sxSdlvJOR5vMPt0UUm2XEVVus1+pO1mptJxHUtsNMRRjB7FsZCfAqOVenWulo4U3nLlm6hoI0pZy5YrTpEtEuRcVwFtyvTQFLCFcyIjXzWWz4JHUj5Ss50QKQkpKVIGCMKSR3d4Ou+jS1pubrkWlU6n0mKYlMhR4THOpzsmUhCeZRyTj1k9NSser7NLS1AC0tLS0ALS0tC1/LvaKqDUbRRT5bUZSlz6fI81cpGBhLavmqAz6/T01Kjk7AFRzuCMkjIG42//AHv1wnYgk58dh/Dv0G8Jlx6hRnrqQ7Uw5WpC3lsS38hkocWhCUoOyMAAEDrjXbTuRuHaq5FzMuW+mG+thx2orCA+4FZUtGclSTnY9+2Bq2FugC5p9l8L7J5C+ycLa+Q5KVg4KT6QddS42ta0hwKU3soJ7jtt69wfUdZlwraqNP4m39Su1HvUqa1NZSskqbW8kK5gD80g49aR4atX7kZs+vVhy5anTW40ySH6bGjhTs57KEggtJ3OOXAwNS6fNkRcO868lQGEqUASfNGdyf8A/NClDrt1VqrMFq1VUWipVl1+qOYlujGwbYQTy796z9mh/iNTV3tcFPpttVN+JWKE45JVUmF5Zhr5QA0ruWtRAyn5oznrqI0+eWFzQWanTXqo/SmZ8ZyoRm0uvRkOJLjaFZ5VKT1APs8dS8p3x9mOno9PXbQPwojy5rM65K7RWadXn5z7TyuQFxKU8qSArvQVIPL6MauqW/5Tetf5ln8kYiR0J5h5vMlazj1kgbeGiUbdEjF3PTaxTqpQ7UrzVPuCIGHAeRK+zCjkBQP6QSobZ7s40NU+06nXRUINd4nVasqiOGPIjwm0Qmm1lIIC+TzlYyDjOo5hzonumnJcVTKYk2gJXMSokKcShXJlI8QoD7Dr1w/hzYHHO/kNSGxBdTGlLY3CytaQUrT3fNUCfVpiXHBU0KXOpdGiRUTp0eC0paIzPbuJRzqIwlIyd1EjAGfXqeQUkpPUbay/ihDevWpwaVarrEiqUV8vyX3hmG0MD4pSsH404SMI3SMk9dG9cuCNQaOxNq7TiZT/ACITDjJU+68+oZ7JoJHnnPoxjc466o4dFi4B6EZzv3Z0zElR5rZdiyWH2wstlTLgWkKBwRkbbdDoOdotz3fym5310KjnrR4L3M+8B3SX0n5PihGB4nRQmlQG6GqjQWhT4nYFhpMXzOxQUkZRjYEePiNRigFXa1SqDCM6tVBiDG7RLfO8sJAUdgMn1eHidT0KBAWClYxzeb0I8QenT7O/WX2zSLlpF7Uq163LXX6PFhSZMOfKGXFJKQ0WXh0UU52UeoV6NH1x1Ol0qlqXVH+zaeCmW220kuSFFOORpCd1L9A9ew1Lir2A7b1dpFfhKmUWox57Db62FLZPMkOJ2Kc9++/hg6sftzoE4PW5cVtwp0esyGVx5DiXojRwZEdISEBt1SQEKIQlAyO/OjvVJJJ8ALS0tLUALA0zNiR58N2HLZbfjvJ5HGlp5gsHuI7xp7S0AMwYsaDDahwmER4zKQlpptPKlAAwAB3arbqoZrEVt2K/5HVYSu1gS0jdpzwPilXQjVxpd2O7Up+QMQvekvVnt7so9MWzW4p7G56S3usKAwJCE94I3yPlJx350CrrNHTH7ZyoRUtKOFcy9htuCOvd019HV+3WajPZqsKdIpNYYTyMzo+Cop/QWkgpWj0H7NDlTp1Woy11iq0e1qxEQSmo+TUcsy3I6hhaweYjIzkp+cM46az1tLCrLJcGPUaGFaWa4ZjUZuTAaRIok6TDeaWl5hLMlaGe0ByMozy8pOAR031ZXfdbl3Xcqszoj8JpinMtlmQnCWnMkuhKuhB6579eK5SRa9UagtyUy6NNR29DqCVcyH2DuGienOnIG/UDPXVa7BSmuR6oIkCodkORUSoBS460+lII87wO+smVSm9uXRz3OpTk6U27BrZUinUiwPJjai67Wbgp8uqdotLfIlpKylIJVukBOCMDQaA41w8XSm5byaumAmf5YVkuIfIGCFegHlB8NEtFuupPcTKbWbpehs06TFcoq4sdPIxEZd+RgEZPnDc7bakw7edcuBuwVpAqcdaWpj3L5qKehXMHSennJASAddfTSg4nr/Ra+mVKd/jgkXiuHUrCmW87aKqXXLUp0WpJeYCFJUCoJIQpO5CkBZIV6M76G7Sur4K3nHrceLJqDb0F9oojIC0uKwkthSgccuQd9SaldNUXxQrN5W5KYQ05/wCXoZkoK2JUVoco5gN91ZII7joffjNGtv16VEplJCkcgjU8KbjIB6nCjuT6MfbrBqKsc7w7POamvDPOHaFUy5JTJqNxzpMp15a3ZCHZK1NFRJUUJbzjboNvDx0c8P7Vl0OrUq5KmtLc6v0mVEg5UOygPqGWUZHRZSMKO2+RqrsWhTqtN9/XKZ5ZFpBZmx6M4rs356Qs/GhJxlKcEpB2UrGe7US5OKtNYp1Qt204Ue4aDNWt5lNRZcZMB5SytSE96wFkqSRjlPedM08H76hFBqit2uyu41sSW6TZEkRn4tNapionKtBSGpiV4dCvBRIO/foVtC3J90TpMaDJZitRG0reeeBVjmzhKQO/XldbrVzzKLbV03DXatR3JSFvxUKK1LSkbYSkZIH6wNaRTU2dQZjsuBSJ9F8pQltxTsN1tCsE4O4I+3bWpRjLk16P06h6hWVecuPhlFZNowKM3DuC6YaKnBmNpDUnCkpp7hOPPHgo/O7umrcWPalsLrE2ow11gVF8tU+Ct1SsBY5i0P0jzkknw0TcNJ1Lq1sSrfcWzIRFU4ytsEHtGFElKh6DsPszqs4YxZUq66hHqWXTa6jTo6lblS1ZUXfX2XZjm6/K1XNXZ06U6NGnKniuOgHd4Y1RFedpjdThxOaF5WlhTalpY5nCOzCupSP0joMlByI9IYqASy+w4tl9APMAtKikjPgcbeOtoqVz00X/AFCWuUjEZtuAyEAqU4oKK14SOu5A+w6Er0t+1jaVQmRLar7E5KVSkT1xXElTucntFKONz46MUzDq/RtPXoKtfGfbRonDFmTRrVspysNLiIgNzJ8l10YSxCWCEsqz1UokYRoHr1nm2KVSZkyOU06uqcfVDePnQXVKUpAx1CCkpHoO2hWm3zczU2n1CXVZFfhw8LRAqr6nY6z807d47idaRR7vh8SXZ8CqwVSbpq8cwo8INFuLTooWFqdDpxzK5gFkg5ylIAxqJ4zjYwrUUa8NuLsyBY9wzLIr6qlFE2bBfYLEuOh9S1gYPI42lZ+Uk9R3jQ9Q4prDVEozvbCRVpzbTyM/G8rjmXV4G4PLzZPq1Nktv0usP0SovNynGXVtNTGgexmcpIyhXTnB+UO45GnbPm1a0PKxb7dES8+VKROlQi5Lj82xCF8wBHr6DHXXOVSzxqt2RljUxahWfCCviZNRdMKnw6Pbgo1Lolx+9L8oLQkuJTlBZQEjPIrAJB9GdVlGflzeIVtVyn0NuoOJlSIb8EuhKHQhlRQvcEFaBkJz0BOMa7w7Ydl0O5rNblLXVJLia7THXlgF6SgjtUqJ2yVAEjwUfDVraVVpsZEniB5O5Ho9CjP9iHE4Mie8OXsUD5xT8jPeVnuGuvTqQcMj12i1GmehqZdvoqOIUmnVCtUS8adTVUmPX4shp1lYSkCQw8W9yNuYjPTrjVfSrpqbVgSrKhsy4rLtScdemc/ZpRGJSrs28b+cQd+7fUOnVu4aZZLtBqK6JVKevtJC0VWKXvJnVkrcKCkjzeZRwD01SQqVUmZlLt0MsRETmzIWiVNDLzqV55Ac5DAcPmpCjnHTXPvnNyp+ezzN85t0fPZ21HGpcuoyFMr5mpHZsvrUpRKMbFKlb420RVvf3NzZ/wBIb/8Ad6pbZhMQvK2GI7sdDLiWFNOdUOIA509+wXzDHo1c1s59zY2f8+3/AO60uj/OaI0196R9HaWvWlredXkw2i/m3F//AI3UP+loRoaUOW7BbeCVtrhtoWgj5SS2Af79F1G/NuL/APxuof8AS0HUp1qNbEOQ+sJbbhIWs9cAIHd/27865+t/6cj1Jcq3ZZ0uuT6CmkMOQYMyPSn3H40h+Op0gqQEgutjdSkD5Kxvga4lq2XnZM6PxgtZapb65Egyoq21JcWcqwkH0nrrtOt+NUJ1Fbr9bjwZdQnGOunPxC8mIez52EONZBcU53q+QOnXVixd10MSJtOjs2dBTCkuRSItEQpCy2op5vl9+NaOqa3h0bKkt8jUquUi1ZbtTs+55N11SQlLUxluMG6Y60NilajvzbnCtzvqROXwrqVQE6VV6lYdRWjs1R5I7WKBucIyCAMk4Gw36DXuDFN+OzE1Sj0K32aVyu1G6aeFRuyT1LfZ55S4R1JJAznGpDtdt61qgxBtXh0w469HDzVXuQKK5bfc42kjJTn0p2wcaurY3ftHcY5P2DT0XhTDw/VOL65rfUMQUIQtz0eaCf1aqa/xLp0Cjyrf4bUNFIhSUckmpyk80iQkjBwFeI71H7Bomc4hTZbJYuPh5adViKGFIjAtrx/V7RJH8R69D1ctSw7kpE6r2PNNtVWnsqkS6HVXChsoA3KCSeUZ2C0FSc7YGohKl/SM1VxlC2mfJlkeO2wgBHn4SEcy1lRwPXpSeTky8FKbyntQn5RRkc2PSE92pUuJUacqOiqUqo01choPMJmR1NFxHin9L7NMO4PKHGy6nnSpbQOC4kHKh6MjR55PNrdhqVu/JvdGTTmIQrvDpyLIp7vKiRTwsobcIHVB25HQOuflabuK67Aq8J2j3iWoDi0lJj1FAStPpSoA512i1Ri9IbRo89qj2w0nlKUKSzKkHoUAbdk33c3ylHptr3Varw7s6G52caFIkIQVKjRGhIkud25wcZPeojTJW+D3+odJxW2uTMK1cclynKtCiVWHXaRClR5cSoF5RUhtpzmDC+9RBTjPo1bUy57UuSuuVviPWoUeVBeUiFSCVGPHAGQ6cAhxShgjPTUa97drL1uy+IM11uiSpS47USmMMJLbbS3ORPanHnO4UPV00Sx2XeFVV8nqTblatapyOYSywlUmHIIwoLSPloPdj5OMavJQwTXZeq9K9NFQX5PLCWFesWpxRGsunuVFA81D4QGYjPpJ6nHgkb6BuLsegwqMI1RmJqV5SX23Q4G1JLaM7hPclrHRPU9++jxulWjXwmoW5UY8KckZblU55KFg/wBdvooeKVDQLxarzTlvC169BbVczT6HWZbDWGVNJWfjkq+bn5Jb7tVVmvgz1pUVpZprn9zNh0OMYPh01Y2nXqtaVfjVyiSEeUx0qQhiQStpSVHKk8p+TnxTjVapQQgqVkIAzuADoksqy63ctcpcJ9l+hU6phS2KnNjkNupAyQ0M4UsjcBWBjcZ0uF/B4fRx1DqfiDeTenCq7XTOuWl1G0q0rdybBPM0tWN1KKdj/wDUnPp1Cdc4VhKlJ4xSHkDYtM05JcUP0c46+nVs2OE9quKiUC1nL1qbJ5HqhOdBjJWNsdorzevc2k6bm3gp9kmRw4sFMUnzkraUClPf5/Jj7dVcqN7ys2ekjKla1VrIqoF/2xSAi2YkOvVmz89s29KIalQn85LrChg4BJONsd2qx1q0+1YVSb+ZqlMkTk+Wxncs1MF1RBKjjCjkgKOc4A0RwLOtKqMwbxqdqO0aLUfiqTa8CWVvVV4f4wk4CUd4xgcu6u4aq59crjy3Kai3aLRafAnJTLoEOMltxXYnPIp8jJPQg4AOOunTcUlmaYvBqVdrG56ve14tHgPzKIqTBkR0qcUEOKWFpHUELOOYgHB1pNlWoJ9Bjx49PcoNuygl59kvdpOqZIBHbu/NQevINzrMLrrtTr7C4cKgPwgo/HKmyUIJSTlSU9mVbkbc2tDsK5lMwHHLcTUpUKnoSKlbs1fazITeNnYzh/nW/Qd8DbHQzlSfsfJ19fV0M5x+mte3JrEdpqOw2ww0llppIS2hAwEAdAB3Y17wPDUamT4lTp0eo0+QiTEfRztOo6Ef/vXO4OpOoOcLS0tLUALS0tLQAtLS0tAHev8AdqvplQMuZU0jCGoT4ZSvPzg2FLJPoKh+rU/w9egK149eHES6YK3Yy7YS+Xlb/GuSHmkczRB+akDmz/Wxq8V5YDrFSuevoU1aVOj29ReZXJVprQU46CSStiMnAwc5C3CAc5AOpFLtG2KVWosmpPrrVwPlRYlVV/tnlFI37JJ81vHXzEjGrtiXQqDFplJ8vjQ0OgR4DT8nznUpT0STuogd5PhoQ470F6ZbsK5YLTjlRtuSJzbaFlKnmRjtWxjoeUf36sn8eQIV2JrELilWW7dUkVKt2zmMSsIBdYdwo8yvNB5FnfuI0YWladvW00p+nU9KJj455M2S720p043K3Tuo7nocbE6HrvmNO3pw4uRhWY8x96LzeLchjmR/FOr+kuzXbtuKHUKZJMRxDLrUtYBjutlsI7Id5UFBfMOm+plwBWweJ1g1avm24tfZemuuFhLYQtKXVfoIXjBPdkasbor9ucPrYRLmNoiQkuBDEaMx57rh35UISN1HOT68nUtFs0hu4mK35MPKozPYwwUpDcYd5bSABkjYqJJ8MaCeL1ZFp3tad0VSH5RQ2w/DkKLfOYjrhTyPAb4IAIz4ZHUnUKzlwB2h8U63VXedvhVd4iHcPgIzjuPIvGfsOrmFbcSuXfEvqPKrVOc7Ps5NLfa7EPOt8yUKcRnOUZPQEHAOdFVOqlNqdORUYFQjzIa084fbcCkEdc5zt9vTv0Ku8TLXcueJbNJfdrlTfeDS0U9Patx043W44PN5QBnU3fhWAYu1XkPGOyaiDhEyPOpqiPEoDiR9pB008y2jjrLjPFSGaxbKckLKDzMvbkEehQ164zkRRadayMQLjjcygeiHMoJz/wDUNer1PkPFqxagrYSPLacr08yAtI/WnVl4Kjt5xb4gSaLD4esUOPTULUzMakIBDHMByuYBBwOpx5xz01N4ZMXREo66deNUg1KsRXyUvM7rSwo5QV7Agncg4BxjWdcWKZX+H15f+JltPqmNT3kszqW+twh11ScJUlKD8YPNJx1GiP3PdehV23ajIekSHbiVLU7W0yGyHG3D8hIA+YEDCcdNS/YAU2deNGuSrVekwe0Zn0iUpiRHcThWOYgLT4pVjY9R3675XVWr/XCNHkPQJcNtTVQBHYtcvNztq/rFRTjuIJ0NvwH7X42RahEVzU27UKYmNYBDUtpHMlz1FI3xqx4qXvKtSPT4lHob1brVUWtMWG2SMpQMqUrAOwz3aphzZFgzdC1NKS04GnFpPIpSebB7iRkZPoHq66o6Ha8KBVF1qZJkVasrTymbLwVNp/QaSnzWk57kj1k6C6TxytJ6235tZ8opdUYcLL1HUgrkLex0bGNwfsI79FfD684V2WgivuJap6kqcTJjuPJPkxQoghZJGDgZ9Hp1DpziRdEu0qnKnrqceZBmxnYk1xvtH0crTqeYlJaPzkhPJkj9LV6Og1klR40UR+37nk0ar0xufT3CKcxKVgyUpCcqG2FA4XjG/TWrxHkyYbMhIwl1tKwPWM6rOLXZI5paWlqgC0tLS0ALS0tLQAtcwMYwMYxj0a7ry8pLbS3FuIQlIJUpR2SMZyfAY7zoAB7ptF1MWUxToDFWo0tztZdEkK5AF4/nIzn+Kczk42HfrErUo8KtTpbstdSXT2pTrUSJJewtpKNvjFJ+WrPfrWrqvBMql++ztQl0a1luFqKYrX/mNbc6cscH+bZ/r9VDfzRg6yahVGVRahIcYt500x6Qp6PFYmB1+OFdUrUvHPnrnOr3ormp2dD06roYVb6u3XFz3UoFstVaqU2RfFPoNHYCYz7E3mkSedScqDKcZxgjc5wdTnOIdtx2Rb1KbuAUWWkN1WtKUF1GWAOUAZ+SjbHq0wu6axDkVOpR6bS0U6UtDjlJqcdEsSHMBPMSkZQpQwAEkjPXOr16xbbn1BdTiWe/BrVMZEmq2dIl4RIaI2cYUk7b/YcFJGqRkm/x9HMrOM6knpmrXKiIrhOltKWuLUunMpGG48qnpK0p7hnHUDA1NjV/g1Q3BNiuVa+Kk2OZrt0ERkKHfggJG/r12lXiymIl+l8NLGjRVYKG3W1uOY8CrkGD45Gpj1V4Y10hm9uH7NvPLwlNUpTmWkKPeVICVI+1Kh46WnSvx2ZHKle0WsjO+Id41i/Ku1UqqEQ2WGlNRY0QlKUNE+clShhSzsMj5O2w0PIQlCUoSkJSkAAeGOmjS++HlQolwMxLaeeu2BLi+WNOQmw4+yznAU7y+aUnflUN1EYwNBLbgdTltST4p7x6PHRK77PPa+GqUr1eUGfChFtypk6BUJC4VwuuIXTZSSoOJSkZ+LI2znqD1G2tRTd0yiM9ldcNQjp833yijmaWPFaDugnv7vDWYcJK/CpMqoU0Ul2ZX6g4j3uUlPmrAG6FL+YkdT4jWoIoFEhtpq131ONUZgAK3JToTHa8A230AHTJyTpnUT2WidF6GC7l+wBXjclhwZCrtsq44kSutgAx2mldlPST/NrRjHqV1GqSHeldiT6up0U6iIuWchyROU6VinJ7MIIA+cohOQe7OdGlcnNcQ5j1n2vGMOjISldTqnkwQSjPmtMAjqr9L7dDlu2PVJ0+syaZWEyahbtZVHhxZTKSxKSlOR2pHziFYBHeNWjgoXfZq0/0saU1XV5eAttO4uGFrREwKDU2qjMX8osJL0mQs7klRA3JJPXqTqxqLj9ZzUrtbTSLdiZcVCfcyt7Hzn8ZwnwQO/UegXPZNzwfJazSYdInFRaeh1FhLakuJOFJQs4CvRgg6kVFKbNYcmwp6J9vgflVPfkJcWyj9JhaiSR4tq6/NxqsH+xXSOlF3q3uYfV3KW9Xai9Q2+zpapKjDCegRgZI8BnoPDUN5tt1ICt8HKSklODv0x06n9eplZmwKhX6jUaOwY9MkyC5Gb5eXzNt8fNBO4HdnTUONNmTUQadAmTpboJbYisKcWsDqQB0A7zpb7PB6vclq57XPIbWRxDTS7fTaV2UOPcFuJ2aSQA9HB32PzvHPXRFHb4O1HzqPxPmUP8ASh1ABRR6PjE526ddUdl2jake32Lo4h1dfYPOKbi0ODzmS6sHCkOhIC+YEbpGAO8nRZGvyPTW/J7S4aW7SYwGEqnrSt1Q7iUtg/8A5HUzcP6jO/QcowtqbFYhnhVGqCHXL3qV4yYxKmYdMbDQBxgha0DoRkHKumvFXuGkXKlqLdEmTZNLpjg95WIjCH4TYwQFPY3Kz3bYG5BOpybpjXFVI9MunhfSqs9IC+ycoCVNy2gnJUpKVYKgAOoUMZ6aj1Gl0yzojd1UGn0y8qNUXeyi1KsLcWqkOZwWnWgPOyfNBwlYUCFHpqV8x9pqXMbwawKiVBtWVT1NSeMFqojOIwVNR1lwjPXlJ9GpU+7J9TnS3Ke1S5plU4U1dVTCLSJKEnKXSkklbiQPN7hnbTtUvm64FMfkuMWo+yy2VKiOUNKW8dAM82QkH7dteK7bkKPcE5Ddx02PVW6czMdYhwOwiqfeUA1HCAT2nOFbLRuOp66qsXB7ItYuD2CDBYRFjtMtlZSkdV/KV6VeJPUnxJ07XNvc3ND/AD7f/utMw31yGT2zSmJCXC080vBU04k4Uk42yCCNP13B9ze0R07dvH3rWLS3zlkY9BkpyUj6R0tLS12LI7ZhlG/NOL3/ABuo/wDT1nz6mxaVLS8wZDChGDrQOO0QAFKT6iNj69aDRvzXi9/xyof9LWee97lw21Bt+DGlzZjkaO72MRhTriUjGSoJ2A2IySOuudqPeuLnM1t9yNlewkS63OZiV4VOrlMOmdhFaC0iQpCtyErCedKPmpBPNygaIaBQ3ptmzahQK5CdqFLirlSqI7BWwppAGThatyfEkYOrscNazVeH9yVuqUidDlRGCikU97KFDkwVulKT1I81IPhqptmrUmDcNPqlTWfeWXHep8x9BI5GX0AAkjoAdDbyW50yrvkt3phHNjRKTZtsW5KSy7ANO9/asFbiU86oBtKvFIKlHHoGolxKQ5wknO8rjyrQqDT0M83nmHIwOyJ67cx/ZGmrlh0T4YojW/V5lZto01FPkPqmKkNU98qKmmu1JzhQ5tj0yNerch0SqV+uQbwrj9HtaoxWm6cTKEZuoljzVq7QfK5CNk9+ddJqG3Y9TUhppenxXm5WXbR51r0iPIqldiKrshhMlFEjwHHVdmceap1JPKrfqRg4xqteYRUYzEkdpHko5XmFjBWwvqDjoem4PUDGpN1ViLV6/cNyRyswpTobic4ILjLTaWmyO/zuUkD0g6v6rw2rVuW1bdQpFKqM0y4KEVWFHSX1svlAIdSCcgE5Ch0yM65EqV3elxY8hOjk5OirW/2SYKIfE2MmPVoaKjeE2S5FkPyG1qZo0dtAVztJBwOfIUnvWpWDsnQlVuFFX9/3qVZstVxQ4vxMmXJUiKEvJ+U2lROHTsc46aci3HWbRq82oUuHMYqaYa486mSGS0640UkoUEnqpByUkddweuj+OWJFFpwt99K+2s9wUBSTjMrA7cA/5Y756HrrdSluR+7s2KnT1NP8sfuRkVqV62Ldh1Oi3TabcuoRZzhLyWG3yVnbkKumxBAPQ9daa/SIr8u3aa3T2oTEx8yXmENpSMNo5wlXLsdyM92sGjoZchBrB7PkwRjB26g+Bz46IVXteTbcAt1OO6unsrbYW6wOcIUkAkqzucDYnV87LEZovXIqEtPUjb4Nf4lRPhc+i0GFqKGkGXPdScpbWB+TpJ8echWPBA1OeeF18N5rb4Dc9EdTbqFbLYmNDIOP9YZB7wdAtQ4iMUWxob1o0CsrlTHu2ckTmglMgt4U+ouE5WopyARt0xpviVerEaoIdoFOqdLr9RiJEpuYyEx34yk+aoEbOqHzVowfHbUWXXwdKboQpKSfKLi55NAptBpFwV+2kzmqh2SXVojpUttSm+YZ6EjIPfoDj0GVxAuSrz7KoFPp8WnMIacakSUR18oyoukE5AOwyOnQ6q6nX69V6bT6ZV6iH4sFCAy2hkNpUUpwFK71ED+/RHwMQ21xGTNk8iKXDp8hVXcUPixHUjASvO25xhPj01Lkps5mq9XhrqioRjx5CmyuF7KaeuuSSmq3BRwpdQt6dGSYy09SEb+cSk5Q5uFEdNK9arDkGVZ9rSpTVqpdTIkoUVEoWpAJjNE7pbSd1DuPmjYan3FclQtmFaLVGQW7jfpD7EhT6zzRYRVlhbhPUpGyQd9ClEpNdnUfFr21WKo0AQmUGMNLXnJWpSyCvckkjP26TqJtLCn2JrraW1QX/pFlPqivwobLbkWIrzX5LUcveTI7sNpPnbeG2rup2u8ufasWDWWa9QbnnIitzWo5acaIIU4haBnHmJX1xuNS+IViM2VLtuUsrddlxnWpk1a8gyiQrl8AMEhI07YMuxkQJlGvupvUc0ypOVakykzFxwntWgFlCkkZWk8/m7/Kz36RRpqEsZC6FKEKmFRf3LG83oNYu+oF1QYcakGmURSNlQxHAIW34Zc6kd2Bpm6KXULur1n1mneTwZVzUlaao84ctsOxQOZ3HzjgqT17hqiohfjRHHqyzJcqTctyTSufzXKi1IWrsFpHepWRzeGM6sKNLtG3uHaDJqM+RxAjQ5FO973JLpcjSHQUrbDWeVKBnPNjpg5zrpVsHH7j1HqcNK9LTUVz5BypOx4dfRCo9WeuCnhSkuzTD8nQ2sH5pzhxJPeNSe1n0+fHrFHdMeqwVc8dwHr+k2rHVKtwe7cHTln25FuC7retl+MmQyye1ktpPyGUIxnI8TuD+rVpXbLum26jOgtUCrVWlxHT5LOYSl3nYI5khQzzEp6Egd2uM6Mr7kEeOdGX82muvAQwLztpKRUqFfFKt1NVAky6XKpy5AjST/ObpIDeTknPU76NqXdEuPJhxrhTBLE8hMCrU9ZXEkrP+LVn+bcPcCSD0yTrDIrseRG7WNhbbhJX5pSSehyO456537tW1pVuHb0h6kV5pMmzaqeymNH5MNwnCX0Y3SMkBRHydlDodaaWsU5YS4NlD1BTlhNWPonbu6d2loStirSaTUUWncktL8xKC5TagpWEVOOBsQenapGOcd+yhsdE8+VHgQ3JUyQ1HjtDLjryglKPSTnp/HPTWrE6Nh7S1V2xX6Vc1N8vpElbzHbKZyUFtQUnqCFDPeCDtkHVpnO+oIFpaWloAXh69Adm1KMq4rxtd99uNVPfF2QlK1pCnGXm0htxIPUJxg+GNHmgziPw2tq+1sSasmQxUIyeRmXGc5HAnfzSSMFO59Weurwa8gVtWtmjS7LojnFJdMiyqMtKm5LUnsm0BJwkcx3VkJBUMdemh6q33U+J1VkWhw7K4lNKCKnXHkFPIyduVkHffzgCf4ddWFC4C2PBlpkVJdTrjiCClM+R5mR38qcZPrJGrS450fhzUl1WHas2XR5MNqMUUiOnmiraWrlCkdyVBecjfmGnXj45IJ99UmHGo1uLDqIsChVGNJcedPmtMMoUCTnf0Y8dBj12cReIzy//AA6jN2/QELKBWqijz3/Etgg4HqBPpGnoNNujirVET7vpb9As+OoLj0lxeHp6x0U6evKPDA8Bnro2qD8ql3vRocWkSXKY/BXFZXGQAxFWHEqUV9yByDbxyRqL4kHz0u7+J/DfiLMt9+oruCW+6gqjyAt1MkqSOQo5vPTnptjRzULs4v3LTpVEkcJaeGJDRQ6maVJRjpnC14ONa/WbXt6sVODUqpSIUmdBcDkV9SCHGlDcecDuO/B6HUN2ZUGuIzcc0qU9BlU34uY2B2TC0LVzpc8FKyjlx1A1ZVo/AWMB4c8FmXH625e9VMKJSHUolRYT45VAthzKl9wAONsknodarbk1MWI3TOFlkNswMYVVag0qLEVvuoZHbPevABPfqDfUe+LOvmfdVqUNNw0qsMoTUadk86XUJCQtIG+4HcDqE1efGa6HPJaLYLFACiEqm1ArPIPUrGfHGFatJ5+QCPjS9HkWrAtt6W05XqjMiCGy2nCluIdQpTnLklKAAo76n8UIrkisWTKZSVLj3IyT/qqbcCj+rGhWgw7csavOSplRnXzf8pPI55Ph55AV1SB8lhvc+co9OmtHq9QRBpMSdUqRJflghbcSGwZTiXcYPKUgDbJHPsMd+NJlwWBTjHJuenSrarltW2qvqgyXi9FHNkKW3yoWAnfbzt8Hr3aFqZcTtiSKvePER6K1cldQ03GodPbBdQ2nPKlXLnclQ85X8Tq/rU7i3crhiUKjQbQgOHBmVCSl+Xy+KUN5CT+v16sOH3C6hWvNFbkvyK5cLh5nKnN89aTnJKBvy+vc+rV8oxXPJUpuFUS4bxrKOI12FUbse2Yo1JTsiIMlC1qzuVndOeuiDilw3pN/IhOzalUKbIhc4akxikK5FfKBB7sDOe7QdU7uuXhhVajSZVoT65RZU5yTS5kNfyUukrW0rY7gnAzj7ddSriXxTBjTYSrHthw4kJCszZSe9IyAUpPecJ+3po7lkmBV8GLNtNHE6p1GhGVVKdR2Ow98JikqDk1St1NYGPNTnzj3nbRfcXBWw6rc7lfmsy2FyXS5IjtSeRh5ZOckYzueoB39WjGlUWPa9rs0a1KfHbbjpKWGnHChBJ6rWoecdxk9SfHVdMsOk1w9veCRcErlOA+FIYj7/wCJbBwgf1jlR7yNVdXkCvk2dwzrVxR2V0ejyqlASG+zYICWgjGEupSeU4yMBWe8d2jsbADpqroFuUG3wv3ko0Gm9qlKXDHZ5FOBPyeY9VY9JOrTrvpUncsLS0tLVQFpaWoVbqcGjUmXVKg8pmLFaLjygkqIx3AAdT6PHGhK4E3S1BodXptepzdQpMtqVHXsC2d0q70qBwUq9BG3TVZdldkRn2qFQktybimpV5M0d246R8p90jYISO7qo7d2rKLJseazccj34XQbfiNT6m22HZTjznZxYKD855fUEjolO5G+gefc9Aqrhp908S6I5SkuFyXFhwnGhISgZ7IPEkKQSBkD5WMaHr+qcUtu2HQpbjtIiuqcr1Qz59Tlk8y0KUPmA5KsbH5I2B0PPJZaiqDqENsJScggcoSOv6gBrLW1caUsYq5g1GujSljFXY/U6pNuetvXHUG1MqeSG4UQHzYcYfIQkdASMFRHUnHQarX5Oa0xClPv06nEc8ie1DMnkPckISdvWdtW1NoN21+M0aFbdVDMtSUMz3mQ2yhKjgu4WQopAzvg92pl/wBmxbIvduFFQ55LMpzZbkOLJU+8gkOlRPzjsceHTWRQnJ7k0YnSqSvVqIs7bth2ncT6QuoVSNWaFGpr9ejTWkAeUBvZKSkbZBXzbeGoUetrYnMXYVf+fpdTUZTvzlsOHlLJ/qBBAA6AjOvVrzrEXYyoF11aVRq9RmZMKC4xKcYccZeWVoCEpOHOYkApOfA40Ppg1RVou0gU9wXkqKmmeQrTh0rCQoKKckBIQOYnB3212NOoKN4nrvR1plTm5fAR1y1JL/Fi46PTpkekUZplNYfqD6CpDDTuCpKU7AnmCzoRbkpNadhw5j9WphbKmqiuH5Lzb7pKSfOB7iOuiy6ajZCbHfj0OtSazdlwRY1PqPaSlurabQvnc7RBwlAThxATt1xvqHYdqQb3vxFLmNuKjxKe8t51pZSplS8BpSVD5w3I79YNRTi54x7+TzmppQlUwprl+SPbVW94FO0WVPkwbVq77bdQMdXI5DysZUhXyktrxyq5ccvPkaubs4c29V6dIutlItWKXVwqLAp0IF2YQopStxvq4tagSAACEnJOqStW5dFDiS2qzbdVfiRS407NZjhxl1sEgLwk5CVDc4GxJ1b8M7ll1C4aXb0+V5T5FR5aLellYKHXFBIQCTt2iUeak940zTSlH8dUtQvJbVdGc1+z7istmk3PdVDpkynNSwl6MmahxSydlJCRvkHcjfB8NHFmSbXuCoSfee1m4yISEFx6RHbCuZWdgDk/aNUfGFvnpNky47axTG6YYxCujU4L+PSvwWTnc9dCVDrFXoM52fRpvkzriORwKaC23B3EpPePHWrNQG6b1SHplbax+03Sx5MOi2Q/cE5SR5S67KkD56/PIQgHqdgABqosJEq3a8uVV09mm5CZEpxXRmaSSEH0FBCQfFGNBfDm6i7VKfRrliVCqGMomkx6dGK0OO8xUVuoByVjJxtygdcau6RxCarDlywbkteqv05pTj7AiMJfUmMg8h5+XoQtIUFpzjrqlotX+Tq0ZaetCU2/cE9SpsX4ezYa4zL0epQky3GVJCx2iF8itjtkgg6y+87itH4PVGl06zmWKqVqiuOKiNpQwsOcqlhQOT07sY79Q0XzczlSTUItRQlpmO7HhmS0l95LKlBQK1DzVKH6WPQdD+OVtxchxTxUpTj61nJWScqUojbJJ0KduDnaz12NOhGhBXfTDVnhlckN2FKuRCKLQH0pW/UI60SlR0HZKihJ2G4HPuB36PZFs0XhjBlh1B99WY4nUW4YiVB+WouAGM4AeVW5Gw2KSSBkak8Jylm3rIRU14eEecuSlw4DdKOSA6T8zOOXO/TGgSRc0y4IdFhSUyV0yluOs0iMhCnHpZ5yEu8gGThGAkdMb6ipJU45LtiFCnp6eUY/cx91cufVZNdrDjbtWmK5nloA5UA/MTjokfx79O2PCXdklcD4RRqJVXXCiBT5kBeJPKTn43IGSB0SNvTohsWwazdNdU3XqJVqbR4zJcdTLbVHVKdOyGxvzcnerx0EU8u0iHBcDDqpNCmIcdYxlQWy5zKTvvkgK9Y1gVNx+6qr3MKpSTU6yvcL7HM+l2nddwON+T1x2ootuOQcmMcpDqgdjk8xwRj5I8NWtiRaO/WVWzEZBoVxxJFPlMkbJkNN5beH9cp58nrkJOoF/O22WYE3h3XplXVLqxrdWpiZKn0hndTr5ScltSSQMDGemoERNKj3lQm/feZTLdiyHpFSqsN/kQ07IawwypwZ5AtIJz184DO4114xhgex0dPSrQzXF/BW02hSkWKzXbmuWFSWnnHYkON5CqU7OW0otqVypIOFFJOB0GqCjuVqMafWI0mqRlU8ONCOlSe1bbUMKDC3EkoyAFAd3dg6ML1lW45cECl2pJMmiUCI62mSXC8lT77pcc5XCfPwOp05QOH02fw0evOiwpTlVNRddRGbUV+WxOYJxyEgEghRSe/Hp1zn72qfFjzDuptUeLAfaMpEtqQ62wtsK7JRC1ZUtfLhaz4FRHMR4k6vq0Me5saHXD7Yz/zWqqFR5NtVKZFqdMqFMXUHy8wmXFU0FbY5UHOCc77H7NW1dVn3N6Cdz5Qj/wB1qlFXq9WK6dS3ndWPo7S0s6Wujb9zp/3MPoSStji6hCFLUa7PAA3JJbGwGqjg9xAt+0LHrlMqkWqIqcttK2no0RxS3B2IQlrmA8xSFZx9p0UqsfihRLuul+3ahaSoNWqz1QSJofLiQvACTypx0+zUgUTjYP8A1dg9Mfzcj8OlYu7ZV03k2ZnaF3Vu3ExpkK4aiqYGkiW1L7Z9iQrHnBQUDgk53TqzRVbArcxyWt2tWXUHVEyGmYJkwFrVuVIGMpyc7aORQuNmxEvh/t0+Lk/h133j43Zz5ZYH7En8OqKk4+7kVGi+nyAZl2DQ4NQhLrdzXOzP5Fv0uJTDEiPLRjlKyU5HQZwRnXlVTt69JLE+tXLNt2VGb7CNSzQ1uxIjY+a0ehJAHnd+NH3vHxuJyZlgZ8eST+HXn3m41gn8rsLPQ4RI/DptmOxt9vgCG63Y9vzW5cVdZvOqNHnjmTBVGgx19y1JxlRHdqqum7K5XA/Up1y1RyobFlEQvMNNDIJDaBt07z11pnvNxsP/AKywf7KT7NefebjXknyuwM/7OT7NLcGKlQfCXgH+LPEG2Lsm24ujMVBEiAhapEiTCcQtDakAdio43JOFeGU6FqfcDdLDiIpVLpzroedgupcQEujo6ytIyy56R8rv1pXvNxs2/LLB26fFydv4ega9Ch8bTg+WWB02+Lk/h1R0ZOWRWVCTnmANLPDG45smRc82tU2U55yHUwHGnyvvLqkAtOn+sACep66elReClBWmRzXNdUgHLURyO4hgq/rkJAI9G/q0c+8XG3GPK7Ax4dnJ/DryqjcbirJm2AT4lqT7NaLsZ9NFu7ijN6jcaK1VV1KohtlQb8njQmI6w1CYG4bThOD4k+OpFIui3WaM3bV00d6v280T5GpttaZlOz81BwCU+AyPt0fe83GzGDMsD+zk+zXTR+NhGDNsH+zk+zWdU5KeXyKjpZKWV+wNjU3gItryhdWvHlKSfJ3Y76SP6pCWwT+vVSLnocBoxLdp7/YJf52VTIC2YrRGwWWcFch0Dopw4HcB01pHvPxs3/LLB36/Fyd/4aSaLxrAwJlgAehqT7NOalL28F9hR9isZRVJrTsOoqMuXJqE1C1OyXWllbrh8TjYY2A6DoNGHEfiPb112zbNDo0es0/yN1tyUjyd1llttCMcmE45xnpjpjROKLxqHSXYH9lJ9muGjcayCDLsAjw7OT7NKhSlG7+SKemlBPnsB6ZfTsCmO0Srpfua338BcCWh0usEHILTpBOR1GemkhXDaZGcW3dl1UyOUgqiTKKp9xI8ErCd/WdHIovGvGPK7Ax/spPs0jRuNpP57YP9nJ9mpjTl5JVFx93IAx71t6CYVIdhXBXKNShzU6quMGNUoDgO4aODzox0Se7TrC+HK/KJ3w5u9K33VPuIk0RS5Klnc5Xy7nR2KHxu2ImWB6Pi5Phj9Hw15NH41DKTLsH0/FyfZpuLfY1wz4YFM35TqVBep1hw6hRWpIHldYnsLXPfA6ADHxY8PDuxrxw7vKl2lfjNcqL1elRnozjD6kh91XaqKShS0qPnbA+ok6N/efjT9KsD+zk+zSFG41jcTLBHqbk+zS8ZX4FOhPK6ZndTuWlVW561WIsR6BEnTC8w0uMtKuXlAKiMbEkE48SdNLq1LdQtJW4sLGFjsHNwRj9HWle8/GvGPLbC/spPs133m42fTLB/spPs1nno85XMtT09TnkBVBv5uk0hNBrNM+ElvNqC4zDiFtyIRHyeyXjoO7dJT0Gpb3ES0kBtynWXVp0tk80f3/muvMMq6jCCVZPrH26KveTjX9KsH+zk/h1w0XjacgyrAIPiiT+HWmEakTZCnOKtcu7cuHyuG1xCpUZ2TTKs2hNegtJJcgykAJLoSdynAAUOpABGiZi87UeQFi4qfk7kOPBCs+kHWWrtHjczVlVml16zaTNc5Q+uMmQUvgdAtBTyn1kZ1fR43G7l/KjwzlOY+WuE+D/BOnYjsQ4+F1rf0jpP3lOl8LrW/pHSfvKdBXk3Gn6Nwu+6SPw652PGb6Lww+6SPw6NsMA2+F1rf0jpP3lOl8L7Wxj4SUrHh5UnQT2PGb6Lww+6P/h0ux4zfReGH3R/8OjbQYBt8L7Xzn4SUrw/Ok6Qu+1wci5KUCP9KToJ7HjN9F4Yfc3/AMOl2PGb6Lww+5v/AIdW2wwDb4X2tnPwkpWf96TpC77WHS5KUP8Amk6Cex4zfReGH3R/8Ol2PGb6Lww+6P8A4dRthgG3wutb+kdJ2/0lOkbutYgg3HSSD1/KU6Cex4zfReGH3R/8Ol2PGb6Lww+6P/h0bYYBt8LrW3/+JKTv1/KU647dlqOoW2q4qWsLSUqAlJGxGPWPWNBfYcZvovC/7pI/Dpdjxn+i8L/ukj8OjAMAloNSsChRjFo9Qt+A0d1JjvIRz+JUeqie8nc9+rD4XWrk4uOkjPX8pToJ7DjP9F4YfdJH4dLsOM/0Xhf90kfh1OIYBsbutYgg3HScHqPKU66bvtc9bkpR/wCaToI7HjN9F4YfdJH4dLseM30Xhh90f/Dqu2GAbpu+2UnKbkpYPXIlpGufC61sYNx0r70nQV2HGb6Lwv8Aukj8Ol2HGf6Lwv8Aukj8OrYhgGpu+1j1uSleP50nS+F1rf0jpPXP5ynroJ7HjN9F4YfdH/w6XY8ZvovDD7m/+HRtoMA2+F1rf0jpP3lOl8LrW/pHSfvKdBPY8ZvovDD7o/8Ah0ux4zfReGH3R/8ADqNsMA2+F1rf0jpP3lOl8LrW/pHSfvKdBPY8ZvovDD7o/wDh0ux4zfReGH3R/wDDqNsMA1XeFqISVG46XgDJAkpJPqHU6oarVYdwJFWlhUezqQ55Y/JeTyeXOoGUNtp6lAUArPecAdNUz0bjWWstI4YsrG4WmE+SP1p1RT7S451eoty63cNm1JDRDjMZ1D6Y7RHQhtKQCR4npqcbdBgU6+KVv1OauqV2xZ0SW8SoyqNMcjurGfNDoTy5UB1yTvpuZxIZTT3qZaVHkW2xKAEydI5350hPhznJB9JPq0Vmlcazv5bYe/8Am5Ps0hSONQziZYW+5+Kk+zSZKo+hU4VGrXM0iVCmRY7cdguobbGEgR17eJ6dT3nv0xVKpBciJ5UGUG32nFR1Mrw8lDgUps7d4BH2a1EUbjSBgS7Ax/spPs16NI41kYMuwTtj+bkdP1ayR0bU8mYY+nWnkC3FziDQL6rNFcpXv1GiwWHfKS828wkrXy8gATsVJwTzenGoEa+2zSveK6o8q6qKlXMzzpWJ0QgYCkOEedgeJzo695eNqvOMywSSOvJJ/Drwqj8avkmZYWB3dnJ9mtLjJyua3Rm5XvwAjo4YzYSgq8rtbjrGPJpFELjyR1xz8nUeOnXuINBjTh7zxbkJksiNOuOayX6kGcYCGW8eaMdT10cCj8a9iJlg+j4uT7NL3n42fTLB/spPs0xZLoaoOPQBxmuG0KECm9rncjoABjN0NQfUPArxufT46cXfsePSFUKzY8u2KS4vmkSHEuLqEw/pKVjzM/ad+7RuaPxsz+fWFtt/NSPZpCjca8EeV2FgjB8yRuP2dUcHL28C3Ry9vAK8J78olmXPVZFVNckxJsRtLXZtvPpStCiVhSVE4UrI39ehNFQpctExZbkQ2ZM96VHZbYcCoqVuFSAlQHmqGx26a1f3m41/TLB/s5Ps15NK41A48ssPb/NSPZqlSlKaS+ClTTuUUr9GcvXbHktOs1tmTMXIADsyPBLvlPLsDIjLGHFgbdqgpV69WyKZwJfitSTU7rir5AXGGIz4SVY3CQpBIGegzoxFF41EA+V2B6PipPs0lUnjWRyql2CQPFuT7NMipDHp3b7opgI7dVqUuDJpXD2jTaQmV8RKrc5lapbqO9CBjKc/Zqsg1dilSYM2ivORJcDaMSwsp5CMKbWMeclQ651pvvRxq+mWENsfzUn2aXvNxpI3lWCf/wCOT7NKnSlKVxU9LJyTXAFGRwhumT29Vp1dtGqL897yCOtUVwncqSOUgZPTbTdag8JKRGYk0qp1irzEr5lqlU16QEAd6G+VKOb/AF8jvxo4FH41DIEuwhnr8XJ9mu+83Gnb8qsHbp8XJ2/hp1mM+lj3ijNp9zIqqJMZXlUKnyFJMgOBbsqdj5PbuJGOQdzSMJGrzhleVu2zfxq9YZkGMunqjMPIhrWqM4FFStuXbmTgbeGis0rjTk5l2FnGP5uR0/VropHGrAxMsIbf5KT7NKVKWdyi0zzzM7cu+Y/ctSr9MuG4YK3Z7rsIPKeUENE+ahaD5pT6MZA1aTLqtK6Z/lFysVSgVxQSHatSYanosogYBdbKchX2beOjL3n417Hyywcjp8VJ2/hpGjcayMeV2Bj/AGUn2athJe7ktstO8ubgQmTbNrTkXBSr8qEuox0qLDUW31hLwPVp3bcK7x+rTLVcse4KUYDyrgssPSkz5UBiCZVPdfwPjMBORuM8p22Hho9NJ42Z3l2CSP8ANyfZpCk8axgiXYIx0+Lk+zTLMaotKwDyHuHNIDZm1uvXWpI8yFEpqozLh64cVj5Oeo14uK+KlcJSJ1QkU6AwnljU2n9q00yAMJ5ikArIH2aOvejjV9MsL+zk+zXRRuNmxEywtht8XI2/+3S3ScvbwKlQy9vAJT+IVDqHBGDZ77dWl19lxKFvyozqg2tLnMXO0I6Y2HfjbUWupWj3N7aVtKQoPtEhSSkkGVkHB6aNvebjZjHldg4xj5Ej8Oqu7bJ4u3JQlUeqVGy2obrra3FRxICxyuBW2U41ODyL7csrm29p/UH6tLVl70Tf8pG/j7NLTsWO5P/Z';
const LIBRARY_NOBLE_BISMILLAH_IMG = 'data:image/jpeg;base64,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';
function libraryNobleHeaderHtml(surah) {
  const bismillah = (surah.n !== 1 && surah.n !== 9)
    ? '<img class="library-noble-bismillah" src="' + LIBRARY_NOBLE_BISMILLAH_IMG + '" alt="Bismillah">'
    : '';
  return '<div class="library-noble-head" data-noble-header="' + surah.n + '">'
    + '<div class="library-noble-band"><img src="' + LIBRARY_NOBLE_BAND_IMG + '" alt="">'
    + '<div class="library-noble-cartouche"><span dir="rtl">' + libraryEscape(surah.ar) + '</span></div></div>'
    + bismillah + '</div>';
}
function libraryTafsirHtml(html) {
  // Ma'arif al-Qur'an text arrives as simple HTML from api.quran.com.
  // Allowlist sanitizer (security group 1): sirf p/br/b/strong/i/em/u
  // tags, koi attribute nahi — script/style/iframe/img/a/on* sab
  // text ban jata hai ya hat jata hai. Purana regex sanitizer
  // unquoted on* aur <img onerror> jaisi cheezon se toot jata tha.
  const allowed = { p: 1, br: 1, b: 1, strong: 1, i: 1, em: 1, u: 1 };
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|form|svg|math)[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, function (m, tag) {
      const t = String(tag).toLowerCase();
      if (!allowed[t]) return '';
      if (t === 'br') return '<br>';
      return m.charAt(1) === '/' ? '</' + t + '>' : '<' + t + '>';
    });
}
function libraryToggleTafsir(i) {
  // Tafsir always toggles the section (even after a failed load, so
  // it can be closed); retrying is the Retry button in the error
  // box, which re-fetches without closing.
  LibraryState.openTafsir[i] = !LibraryState.openTafsir[i];
  if (LibraryState.openTafsir[i]) libraryLoadMaArifTafsir(LibraryState.surah, i);
  renderApp();
}
window.libraryToggleTafsir = libraryToggleTafsir;
function libraryRetryTafsir(i) {
  LibraryState.openTafsir[i] = true;
  libraryLoadMaArifTafsir(LibraryState.surah, i);
  renderApp();
}
window.libraryRetryTafsir = libraryRetryTafsir;
// Ma'arif al-Qur'an by Mufti Muhammad Shafi. English text: Quran.com
// tafsir 168. Urdu original: Maktaba Jibreel book 3021, served as
// ayah-aligned chunks (grouped entries start at the first ayah of a
// passage, so an ayah without its own entry uses the latest earlier one).
const LIBRARY_URDU_TAFSIR_BASE = 'https://cdn.jsdelivr.net/gh/yasinULLAH/Al-Furqan-Studio@main/data/maktaba/quran/';
let libraryUrduTafsirManifest = null;
// A hung tafsir request must fail into the Retry state, not spin
// forever with the loading flag stuck on.
function libraryTafsirFetchJson(url) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
  return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
    .then(r => { if (!r.ok) throw new Error('tafsir load failed'); return r.json(); })
    .finally(() => { if (timer) clearTimeout(timer); });
}
function libraryTafsirKey(surahNumber) {
  return (LibraryState.lang === 'ur' ? 'ur:' : 'en:') + surahNumber;
}
function libraryUrduTafsirText(surahNumber, ayahNumber) {
  if (!libraryUrduTafsirManifest) {
    const manifestP = libraryTafsirFetchJson(LIBRARY_URDU_TAFSIR_BASE + 'manifest.json');
    libraryUrduTafsirManifest = manifestP;
    // Group 5 (25b): a rejected manifest promise was cached forever,
    // so every Retry re-awaited the same failure until reload. Clear
    // it on failure so Retry really re-fetches.
    manifestP.catch(() => {
      if (libraryUrduTafsirManifest === manifestP) libraryUrduTafsirManifest = null;
    });
  }
  const manifestP = libraryUrduTafsirManifest;
  return manifestP.then(manifest => {
    const chunks = (manifest.surahs || {})[String(surahNumber)] || [];
    let idx = chunks.findIndex(c => ayahNumber >= c[0] && ayahNumber <= c[1]);
    if (idx < 0) idx = chunks.length - 1;
    const search = (i, upto) => {
      if (i < 0) return Promise.resolve('');
      return libraryTafsirFetchJson(LIBRARY_URDU_TAFSIR_BASE + 'chunks/' + chunks[i][2] + '.json')
        .then(data => {
          const ay = data.ay || {};
          for (let a = upto; a >= chunks[i][0]; a--) {
            const t = ay[String(a)] && ay[String(a)].f && ay[String(a)].f.f3021;
            if (t) return t;
          }
          return search(i - 1, chunks[i - 1] ? chunks[i - 1][1] : 0);
        });
    };
    return search(idx, ayahNumber);
  });
}
function libraryLoadMaArifTafsir(surahNumber, ayahIndex) {
  if (!surahNumber) return;
  const key = libraryTafsirKey(surahNumber);
  const ayahNumber = (Number(ayahIndex) || 0) + 1;
  const cache = LibraryState.tafsirCache[key] || (LibraryState.tafsirCache[key] = {});
  const verseKey = surahNumber + ':' + ayahNumber;
  if (cache[verseKey] || LibraryState.tafsirLoading[key + ':' + ayahNumber]) return;
  LibraryState.tafsirLoading[key + ':' + ayahNumber] = true;
  LibraryState.tafsirError[key] = false;
  const done = text => {
    if (text) cache[verseKey] = text;
    LibraryState.tafsirLoading[key + ':' + ayahNumber] = false;
    renderApp();
  };
  const fail = () => {
    LibraryState.tafsirLoading[key + ':' + ayahNumber] = false;
    LibraryState.tafsirError[key] = true;
    renderApp();
  };
  if (LibraryState.lang === 'ur') {
    libraryUrduTafsirText(surahNumber, ayahNumber).then(done).catch(fail);
    return;
  }
  libraryTafsirFetchJson('https://api.quran.com/api/v4/tafsirs/168/by_chapter/' + surahNumber)
    .then(data => {
      (data.tafsirs || []).forEach(t => { cache[t.verse_key] = t.text; });
      done(cache[verseKey] || '');
    })
    .catch(fail);
}
window.libraryLoadMaArifTafsir = libraryLoadMaArifTafsir;

let libraryAudioGen = 0;
function libraryAudioError() {
  libraryAudioPending = null;
  LibraryState.playing = false;
  LibraryState.paused = false;
  LibraryState.playingKey = null;
  if (typeof showToastNotification === 'function') {
    showToastNotification('Audio could not be loaded. Check your connection and tap Play again.', 'error');
  }
  renderApp();
}
function libraryStopAudio(keepKey) {
  // Stop cancels anything still loading (audit 30): a Kurdi server
  // lookup or timings fetch that finishes after Stop must not start
  // playing on its own.
  libraryAudioGen++;
  libraryAudioPending = null;
  libraryAudioRestoreView = null;
  LibraryState._kurdiSegmentEnd = null;
  LibraryState._kurdiBounds = null;
  if (typeof libraryStopListen === 'function') libraryStopListen(false);
  libraryPlayQueue = null;
  LibraryState.playing = false;
  LibraryState.paused = false;
  if (!keepKey) LibraryState.playingKey = null;
  if (libraryAudio) {
    const audio = libraryAudio;
    libraryAudio = null;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); } catch (e) {}
  }
  renderApp();
}
window.libraryStopAudio = libraryStopAudio;
// Group 5 (25c): leaving the Library tab pauses recitation and
// Listen audio into a resume state - nothing keeps playing with its
// controls off screen. Returning to the Library restores the exact
// view that was paused, so Resume/Stop are visible again.
function libraryPauseAudioForLeave() {
  let pausedSomething = false;
  if (libraryAudioPending && !LibraryState.paused) {
    const pending = libraryAudioPending;
    libraryAudioPending = null;
    libraryAudioGen++;
    LibraryState.playing = true;
    LibraryState.paused = true;
    LibraryState._resumeIdx = pending.idx;
    LibraryState.playingKey = pending.surah + ':' + (pending.idx + 1);
    pausedSomething = true;
  } else if (libraryAudio && LibraryState.playing && !LibraryState.paused) {
    LibraryState.paused = true;
    try { libraryAudio.pause(); } catch (e) {}
    pausedSomething = true;
  }
  if (typeof __libraryListen !== 'undefined' && __libraryListen.state === 'playing') {
    if (__libraryListen.audio) { try { __libraryListen.audio.pause(); } catch (e) {} }
    else if (window.speechSynthesis) window.speechSynthesis.pause();
    __libraryListen.state = 'paused';
    pausedSomething = true;
  }
  const hasPaused = pausedSomething
    || (LibraryState.playing && LibraryState.paused)
    || (typeof __libraryListen !== 'undefined' && __libraryListen.state === 'paused');
  if (hasPaused && LibraryState.view && LibraryState.view !== 'home') {
    libraryAudioRestoreView = {
      view: LibraryState.view, surah: LibraryState.surah, juz: LibraryState.juz,
      prophetStory: LibraryState.prophetStory,
      taleemGroup: LibraryState.taleemGroup, taleemTopic: LibraryState.taleemTopic,
      seeratGrade: LibraryState.seeratGrade, seeratTopic: LibraryState.seeratTopic
    };
  }
  return pausedSomething;
}
window.libraryPauseAudioForLeave = libraryPauseAudioForLeave;

const LIBRARY_KURDI_RECITER = 'ar.raadalkurdi';
let libraryKurdiServer = null;
let libraryKurdiMoshafId = null;
const libraryKurdiTimings = {};
// Word-count share of the file, used only when real ayah timings
// cannot be loaded: the start/end are then approximate, and the user
// is told so instead of silently hearing ayah 1 under a range chip.
function libraryKurdiEstimateTime(surah, idx, duration) {
  if (!surah || !duration || !isFinite(duration)) return 0;
  const weights = surah.ayahs.map(a => Math.max(1, String(a[0] || '').split(' ').length));
  const total = weights.reduce((x, y) => x + y, 0);
  let acc = 0;
  for (let i = 0; i < Math.min(idx, weights.length); i++) acc += weights[i];
  return duration * acc / total;
}
function libraryKurdiSyncHighlight(audio, surahNumber, timings, startIdx, endIdx) {
  if (!audio || libraryAudio !== audio || LibraryState.surah !== surahNumber) return;
  const ms = audio.currentTime * 1000;
  let idx = null;
  if (timings && timings.length) {
    for (const t of timings) {
      if (t[0] >= 1 && ms >= t[1] && ms < t[2]) { idx = t[0] - 1; break; }
      if (t[0] >= 1 && ms >= t[1]) idx = t[0] - 1;
    }
  } else if (audio.duration && isFinite(audio.duration)) {
    const surah = LibraryState.data.surahs[surahNumber - 1];
    const weights = surah.ayahs.map(a => Math.max(1, String(a[0] || '').split(' ').length));
    const total = weights.reduce((x, y) => x + y, 0);
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i] / total;
      if (audio.currentTime / audio.duration <= acc) { idx = i; break; }
    }
    if (idx === null) idx = weights.length - 1;
  }
  if (idx === null) return;
  if (idx > endIdx) {
    if (typeof LibraryState._kurdiSegmentEnd === 'function') LibraryState._kurdiSegmentEnd();
    else libraryStopAudio();
    return;
  }
  if (idx < startIdx) idx = startIdx;
  const key = surahNumber + ':' + (idx + 1);
  if (LibraryState.playingKey !== key) {
    LibraryState.playingKey = key;
    renderApp();
    const card = document.getElementById('library-ayah-' + idx);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
function libraryKurdiFetchServer() {
  if (libraryKurdiServer && libraryKurdiMoshafId) return Promise.resolve(libraryKurdiServer);
  return fetch('https://www.mp3quran.net/api/v3/reciters?language=eng')
    .then(r => { if (!r.ok) throw new Error('reciters load failed'); return r.json(); })
    .then(data => {
      const reciter = (data.reciters || []).find(r => /kurdi/i.test(r.name || ''));
      const moshaf = reciter && (reciter.moshaf || [])[0];
      libraryKurdiServer = moshaf && moshaf.server ? moshaf.server : null;
      libraryKurdiMoshafId = moshaf && moshaf.id ? moshaf.id : null;
      return libraryKurdiServer;
    })
    .catch(() => libraryKurdiServer);
}
function libraryKurdiFetchTimings(surahNumber) {
  if (libraryKurdiTimings[surahNumber]) return Promise.resolve(libraryKurdiTimings[surahNumber]);
  if (!libraryKurdiMoshafId) return Promise.resolve(null);
  return fetch('https://www.mp3quran.net/api/v3/ayat_timing?surah=' + surahNumber + '&read=' + libraryKurdiMoshafId)
    .then(r => { if (!r.ok) throw new Error('timings load failed'); return r.json(); })
    .then(data => {
      const rows = Array.isArray(data) ? data : (data.data || data.ayat_timing || data.timings || []);
      const parsed = rows.map(t => Array.isArray(t)
        ? [Number(t[0]), Number(t[1]), Number(t[2])]
        : [Number(t.ayah), Number(t.start_time), Number(t.end_time)])
        .filter(t => t[0] >= 1 && isFinite(t[1]) && isFinite(t[2]));
      if (!parsed.length) return null;
      libraryKurdiTimings[surahNumber] = parsed;
      return parsed;
    })
    .catch(() => null);
}
function libraryPlayKurdiSurah() {
  // Raad Muhammad Abdul Rahman Al-Kurdi plays as one full-surah file
  // (mp3quran catalogue). The segment is clamped to the From-To range
  // (audit 31): a selected ayah outside the range never starts
  // playback beyond it, and timings are fetched BEFORE playing when
  // a seek or an early end is needed, so a range never silently
  // starts at ayah 1.
  const surahNumber = LibraryState.surah;
  const surah = LibraryState.data && LibraryState.data.surahs[surahNumber - 1];
  if (!surah) { libraryAudioError(); return; }
  const bounds = libraryRangeBounds(surah);
  const fromIdx = bounds ? bounds.from - 1 : 0;
  const endIdx = bounds ? bounds.to - 1 : surah.ayahs.length - 1;
  let startIdx = fromIdx;
  if (LibraryState._resumeIdx != null) {
    startIdx = Math.max(fromIdx, Math.min(endIdx, LibraryState._resumeIdx));
    LibraryState._resumeIdx = null;
  } else if (LibraryState.playingKey && LibraryState.playingKey.split(':')[0] === String(surahNumber)) {
    const sel = Number(LibraryState.playingKey.split(':')[1]) - 1;
    if (sel >= fromIdx && sel <= endIdx) startIdx = sel;
  }
  const gen = ++libraryAudioGen;
  // Pending from this moment: the player shows Pause/Stop while the
  // server/timings fetch runs, and Pause/reciter/range can cancel it.
  libraryAudioPending = { gen, idx: startIdx, surah: surahNumber };
  LibraryState.playing = true;
  LibraryState.paused = false;
  LibraryState.playingKey = surahNumber + ':' + (startIdx + 1);
  renderApp();
  const needsTimings = startIdx > 0 || endIdx < surah.ayahs.length - 1;
  libraryKurdiFetchServer()
    .then(server => needsTimings && server
      ? libraryKurdiFetchTimings(surahNumber).then(timings => ({ server, timings }))
      : { server, timings: libraryKurdiTimings[surahNumber] || null })
    .then(({ server, timings }) => {
      if (gen !== libraryAudioGen) return; // paused/stopped/switched while loading
      if (libraryAudioPending && libraryAudioPending.gen === gen) libraryAudioPending = null;
      if (!server || LibraryState.surah !== surahNumber) {
        LibraryState.playing = false; LibraryState.playingKey = null;
        if (!server) libraryAudioError(); else renderApp();
        return;
      }
      libraryStopAudio(true);
      libraryAudioGen = gen;
      const audio = new Audio(server + String(surahNumber).padStart(3, '0') + '.mp3');
      audio.playbackRate = LibraryState.audioSpeed;
      libraryAudio = audio;
      LibraryState.playingKey = surahNumber + ':' + (startIdx + 1);
      const timingAt = idx => timings ? timings.find(x => x[0] === idx + 1) : null;
      const startTime = () => {
        const t = timingAt(startIdx);
        if (t) return t[1] / 1000;
        if (startIdx === 0) return 0;
        return libraryKurdiEstimateTime(surah, startIdx, audio.duration);
      };
      const endTime = () => {
        const t = timingAt(endIdx);
        if (t) return t[2] / 1000;
        if (endIdx >= surah.ayahs.length - 1) return audio.duration || Infinity;
        return libraryKurdiEstimateTime(surah, endIdx + 1, audio.duration);
      };
      let seeked = startIdx === 0;
      let announcedEstimate = false;
      const applyBounds = () => {
        LibraryState._kurdiBounds = { audio, start: startTime(), end: endTime() };
      };
      const maybeSeek = () => {
        applyBounds();
        if (seeked || libraryAudio !== audio) return;
        if (!timingAt(startIdx) && !announcedEstimate) {
          announcedEstimate = true;
          if (typeof showToastNotification === 'function') {
            showToastNotification('Ayah timings are unavailable, so the start position is approximate.', 'error');
          }
        }
        try { audio.currentTime = startTime(); } catch (e) {}
        seeked = true;
      };
      audio.onloadedmetadata = maybeSeek;
      if (audio.readyState >= 1) maybeSeek();
      let repeatsLeft = Math.max(1, Number(LibraryState.repeat) || 1);
      let segmentEnding = false;
      const segmentEnd = () => {
        if (libraryAudio !== audio || gen !== libraryAudioGen || segmentEnding) return;
        if (repeatsLeft > 1) {
          repeatsLeft--;
          segmentEnding = true;
          LibraryState.playingKey = surahNumber + ':' + (startIdx + 1);
          try { audio.currentTime = startTime(); } catch (e) {}
          const played = audio.play();
          if (played && played.catch) played.catch(err => {
            if (err && err.name !== 'AbortError' && libraryAudio === audio) libraryAudioError();
          });
          renderApp();
          const card = document.getElementById('library-ayah-' + startIdx);
          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => { segmentEnding = false; }, 600);
        } else {
          libraryStopAudio();
        }
      };
      LibraryState._kurdiSegmentEnd = segmentEnd;
      audio.onended = segmentEnd;
      audio.ontimeupdate = () => {
        if (libraryAudio !== audio) return;
        // Hard clamp at the segment end, timings or estimate alike:
        // playback never runs past the selected range.
        const end = endTime();
        if (isFinite(end) && end > 0 && audio.currentTime >= end && seeked) { segmentEnd(); return; }
        libraryKurdiSyncHighlight(audio, surahNumber, timings, startIdx, endIdx);
      };
      audio.onerror = () => { if (libraryAudio === audio) { libraryAudio = null; libraryAudioError(); } };
      LibraryState.playing = true;
      LibraryState.paused = false;
      const played = audio.play();
      if (played && played.catch) played.catch(err => {
        if (err && err.name === 'AbortError') return;
        if (libraryAudio === audio && gen === libraryAudioGen && !LibraryState.paused) libraryAudioError();
      });
      renderApp();
      const card = document.getElementById('library-ayah-' + startIdx);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Whole-surah play still loads timings in the background so the
      // highlight is exact; a late arrival only refines the bounds.
      if (!timings && !needsTimings) {
        libraryKurdiFetchTimings(surahNumber).then(late => {
          if (late && gen === libraryAudioGen && libraryAudio === audio) {
            timings = late;
            applyBounds();
          }
        });
      }
    });
}
function libraryPlayAyah(globalNumber, repeatsLeft, onDone) {
  if (LibraryState.reciter === LIBRARY_KURDI_RECITER) { libraryPlayKurdiSurah(); return; }
  libraryAudioPending = null;
  const gen = ++libraryAudioGen;
  libraryStopAudio(true);
  libraryAudioGen = gen;
  const audio = new Audio('https://cdn.islamic.network/quran/audio/128/' + LibraryState.reciter + '/' + globalNumber + '.mp3');
  audio.playbackRate = LibraryState.audioSpeed;
  libraryAudio = audio;
  audio.onended = () => {
    if (libraryAudio !== audio || gen !== libraryAudioGen) return;
    if (repeatsLeft <= 1 && !onDone) { LibraryState.playing = false; LibraryState.playingKey = null; renderApp(); }
    if (repeatsLeft > 1) {
      libraryPlayAyah(globalNumber, repeatsLeft - 1, onDone);
    } else if (onDone) {
      onDone();
    }
  };
  // A failed ayah stops with a reason (audit 30) — it must not
  // silently skip through every remaining ayah at full speed.
  audio.onerror = () => { if (libraryAudio === audio) { libraryAudio = null; libraryAudioError(); } };
  LibraryState.playing = true;
  LibraryState.paused = false;
  audio.play().catch(() => {
    if (libraryAudio === audio && gen === libraryAudioGen && !LibraryState.paused) libraryAudioError();
  });
  renderApp();
}
window.libraryPlayAyah = libraryPlayAyah;

function libraryListen(i) {
  LibraryState.playing = true;
  libraryPlayFrom(i);
}
window.libraryListen = libraryListen;

function libraryRestartPendingForRange(pending) {
  // The fetch was for the old range: cancel it and start again
  // inside the new range, never letting the old segment begin.
  libraryAudioPending = null;
  libraryAudioGen++;
  const surah = LibraryState.data && LibraryState.data.surahs[LibraryState.surah - 1];
  const bounds = surah ? libraryRangeBounds(surah) : null;
  const fromIdx = bounds ? bounds.from - 1 : 0;
  const toIdx = bounds ? bounds.to - 1 : (surah ? surah.ayahs.length - 1 : pending.idx);
  const idx = Math.max(fromIdx, Math.min(toIdx, pending.idx));
  LibraryState.playing = true;
  LibraryState.paused = false;
  LibraryState._resumeIdx = idx;
  LibraryState.playingKey = LibraryState.surah + ':' + (idx + 1);
  libraryPlayFrom(idx);
}
function librarySetRange(which, value) {
  const surah = LibraryState.data.surahs[LibraryState.surah - 1];
  const n = Number(value);
  if (which === 'from') LibraryState.rangeFrom = n >= 1 && n <= surah.ayahs.length ? n : null;
  else LibraryState.rangeTo = n >= 1 && n <= surah.ayahs.length ? n : null;
  if (LibraryState.rangeFrom && LibraryState.rangeTo && LibraryState.rangeTo < LibraryState.rangeFrom) {
    LibraryState.rangeTo = LibraryState.rangeFrom;
  }
  if (libraryAudioPending && !LibraryState.paused) { libraryRestartPendingForRange(libraryAudioPending); return; }
  renderApp();
}
window.librarySetRange = librarySetRange;
function libraryToggleRange() {
  LibraryState.rangeOpen = !LibraryState.rangeOpen;
  if (LibraryState.rangeOpen) LibraryState.playerSettingsOpen = false;
  renderApp();
}
window.libraryToggleRange = libraryToggleRange;
function libraryClearRange() {
  LibraryState.rangeFrom = null;
  LibraryState.rangeTo = null;
  if (libraryAudioPending && !LibraryState.paused) { libraryRestartPendingForRange(libraryAudioPending); return; }
  renderApp();
}
window.libraryClearRange = libraryClearRange;
function libraryPlayAll() {
  const surah = LibraryState.data.surahs[LibraryState.surah - 1];
  let selected = null;
  if (LibraryState.playingKey && LibraryState.playingKey.split(':')[0] === String(LibraryState.surah)) {
    selected = Number(LibraryState.playingKey.split(':')[1]) - 1;
  }
  const markedWords = Object.keys(LibraryState.wordMarks).filter(k => k.split(':')[0] === String(LibraryState.surah));
  if (markedWords.length) selected = Number(markedWords[markedWords.length - 1].split(':')[1]) - 1;
  let from = LibraryState.rangeFrom ? LibraryState.rangeFrom - 1 : (selected !== null ? selected : 0);
  if (LibraryState._resumeIdx != null) {
    const r = LibraryState._resumeIdx;
    LibraryState._resumeIdx = null;
    if (r >= from && r <= (LibraryState.rangeTo ? LibraryState.rangeTo - 1 : surah.ayahs.length - 1)) from = r;
  }
  const to = LibraryState.rangeTo ? LibraryState.rangeTo - 1 : surah.ayahs.length - 1;
  let idx = from;
  const next = () => {
    if (idx > to) { LibraryState.playing = false; LibraryState.paused = false; LibraryState.playingKey = null; renderApp(); return; }
    LibraryState.playingKey = LibraryState.surah + ':' + (idx + 1);
    const card = document.getElementById('library-ayah-' + idx);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    libraryPlayAyah(surah.ayahs[idx][3], LibraryState.repeat, () => { idx++; next(); });
  };
  next();
}
window.libraryPlayAll = libraryPlayAll;

function renderLibrarySurahCards() {
  const data = LibraryState.data;
  if (!data) return '';
  let list = data.surahs.slice().reverse();
  if (LibraryState.tab === 'juz') {
    return LIBRARY_JUZ.map((mapping, i) => {
      const first = Object.keys(mapping)[0];
      const firstSurah = data.surahs[Number(first) - 1];
      return `
    <button type="button" onclick="libraryOpenJuz(${i + 1})" class="bg-white border border-[#E8E6DF] hover:border-[#0E4D45] rounded-2xl p-4 text-left cursor-pointer transition-colors">
      <div class="text-[11px] text-[#8A948F]">Juz ${i + 1}</div>
      <div class="text-sm font-bold text-[#141F1E] mt-1">Starts at ${libraryEscape(firstSurah.en)}</div>
      <div class="text-xs text-[#8A948F]">${Object.keys(mapping).length} surah${Object.keys(mapping).length > 1 ? 's' : ''}</div>
    </button>`;
    }).join('');
  }
  if (LibraryState.tab === 'short') list = list.filter(s => s.ayahs.length <= 10);
  const q = LibraryState.query.trim().toLowerCase();
  if (q) list = list.filter(s => s.en.toLowerCase().includes(q) || String(s.n) === q || s.meaning.toLowerCase().includes(q));
  if (!list.length) return '<p class="text-sm text-[#7A8684] col-span-full text-center py-8">No surah matches your search.</p>';
  return list.map(s => `
    <button type="button" onclick="libraryOpenSurah(${s.n})" class="bg-white border border-[#E8E6DF] hover:border-[#0E4D45] rounded-2xl p-4 text-left cursor-pointer transition-colors">
      <div class="text-[11px] text-[#8A948F]">${LibraryState.lang === 'ur' ? 'سورت' : 'Surah'} ${s.n}</div>
      <div dir="rtl" class="text-right text-[22px] leading-relaxed text-[#0E4D45]" style="font-family:'Scheherazade New',serif">${libraryEscape(s.ar.replace('سُورَةُ ', ''))}</div>
      <div class="text-sm font-bold text-[#141F1E] mt-1">${libraryEscape(s.en)}</div>
      <div class="text-xs text-[#8A948F]">${libraryEscape(s.meaning)} · ${s.ayahs.length} ayahs</div>
    </button>`).join('');
}

function renderQuranLibraryViewInner() {
  const credit = ''; // Source attribution kept in code: Tanzil Uthmani text, Mufti Taqi Usmani (EN), Fateh Muhammad Jalandhry (UR), Islamic Network audio.

  if (LibraryState.view === 'home') {
    const ur = LibraryState.lang === 'ur';
    return `
    <div class="p-4 sm:p-6">
      <div class="max-w-5xl mx-auto">
        <button type="button" onclick="setNavTab('dashboard')" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center mb-3"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="library-hero"><h1>${ur ? 'لائبریری' : 'Library'}</h1><span class="library-hero-pill">${ur ? '۱۲ فولڈر' : '12 folders'}</span></div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
          <button type="button" onclick="libraryOpenFolder()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">ترجمة القرآن والتفسير</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'قرآن ترجمہ و تفسیر کے ساتھ' : 'Quran with Translation and Tafsir'}</div>
            <div class="library-count-pill">${ur ? '۱۱۴ سورتیں' : '114 SURAHS'}</div>
          </button>
          <button type="button" onclick="libraryOpenMushaf()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">القرآن الكريم</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'القرآن الکریم' : 'Al-Quran ul Kareem'}</div>
            <div class="library-count-pill">${ur ? '۱۶ سطریں · ۵۴۹ صفحات' : '16 LINES · 549 PAGES'}</div>
          </button>
          <button type="button" onclick="libraryOpenQaida()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">القاعدة النورانية</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'قاعدہ نورانیہ' : 'Qaida Noorania'}</div>
            <div class="library-count-pill">${ur ? '۲ فولڈر' : '2 FOLDERS'}</div>
          </button>
          <button type="button" onclick="libraryOpenAhsanul()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">احسن القواعد</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'احسن القواعد' : 'Ahsanul Qawaid'}</div>
            <div class="library-count-pill">${ur ? '۳۴ صفحات' : '34 PAGES'}</div>
          </button>
          <button type="button" onclick="libraryOpenProphets()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">قصص الأنبياء</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'انبیاء کی کہانیاں' : 'Stories of the Prophets'}</div>
            <div class="library-count-pill">${ur ? '۱۰ کہانیاں' : '10 STORIES'}</div>
          </button>
          <button type="button" onclick="libraryOpenTaleem()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">تعلیم الاسلام</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'تعلیم الاسلام' : 'Taleem-ul-Islam'}</div>
            <div class="library-count-pill">${ur ? '۱۱۵ موضوعات' : '115 TOPICS'}</div>
          </button>
          <button type="button" onclick="libraryOpenSeerat()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">سیرت النبی ﷺ</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'سیرت النبی ﷺ' : 'Seerat-un-Nabi'}</div>
            <div class="library-count-pill">${ur ? '۳۵ موضوعات' : '35 TOPICS'}</div>
          </button>
          <button type="button" onclick="libraryOpenKalimas()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">الكلمات الست</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'چھ کلمے' : 'The Six Kalimas'}</div>
            <div class="library-count-pill">${ur ? '۶ کلمے' : '6 KALIMAS'}</div>
          </button>
          <button type="button" onclick="libraryOpenHadith()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">الأربعون حديثاً</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'چالیس احادیث' : 'Forty Hadith'}</div>
            <div class="library-count-pill">${ur ? '۴۰ احادیث' : '40 HADITH'}</div>
          </button>
          <button type="button" onclick="libraryOpenDuas()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">الأدعية اليومية</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'روزمرہ دعائیں' : 'Daily Duas'}</div>
            <div class="library-count-pill">${ur ? '۵۰ دعائیں' : '50 DUAS'}</div>
          </button>
          <button type="button" onclick="libraryOpenWudu()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">الوضوء</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'وضو کا طریقہ' : 'Method of Wudu'}</div>
            <div class="library-count-pill">${ur ? 'مرحلہ وار' : 'STEP BY STEP'}</div>
          </button>
          <button type="button" onclick="libraryOpenSalah()" class="library-folder-card">
            <div dir="rtl" class="text-right text-[30px] leading-[1.5] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">الصلاة</div>
            <div class="text-[16px] font-bold text-[#141F1E] mt-1">${ur ? 'نماز کا طریقہ' : 'Method of Salah'}</div>
            <div class="library-count-pill">${ur ? 'مرحلہ وار' : 'STEP BY STEP'}</div>
          </button>
        </div>
        ${credit}
      </div>
    </div>`;
  }


  if (LibraryState.view === 'qaida-folders') {
    const ur = LibraryState.lang === 'ur';
    return `
    <div class="sm:p-6" style="padding:16px 0 24px">
      <div class="max-w-5xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center mb-3"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="library-hero"><h1>${ur ? 'قاعدہ نورانیہ' : 'Qaida Noorania'}</h1><span class="library-hero-pill">${ur ? '۲ فولڈر' : '2 folders'}</span></div>
        <div class="mt-5" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px">
          <button type="button" onclick="libraryOpenQaidaPart(1)" class="library-folder-card" style="display:flex;gap:16px;align-items:center">
            <img src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida/p1-1080.jpg?v=4" alt="Qaida Noorania cover" style="width:86px;aspect-ratio:595/842;object-fit:contain;border:1px solid #E8E6DF;border-radius:8px;flex:none;background:#fff">
            <span>
              <span dir="rtl" style="display:block;text-align:right;font-size:28px;line-height:1.5;color:#0E4D45;font-family:'Scheherazade New',serif">القاعدة النورانية</span>
              <span class="text-[16px] font-bold text-[#141F1E]" style="display:block;margin-top:4px;line-height:1.35">${ur ? 'حصہ ۱ — قاعدہ نورانیہ' : 'Part 1 — Qaida Noorania'}</span>
              <span class="library-count-pill">${ur ? '۳۱ صفحات' : '31 pages'}</span>
            </span>
          </button>
          <button type="button" onclick="libraryOpenQaidaPart(2)" class="library-folder-card" style="display:flex;gap:16px;align-items:center">
            <img src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida-english/p1-1080.jpg" alt="Noorani Qaida with English Instructions cover" style="width:86px;aspect-ratio:595/842;object-fit:contain;border:1px solid #E8E6DF;border-radius:8px;flex:none;background:#fff">
            <span>
              <span dir="rtl" style="display:block;text-align:right;font-size:28px;line-height:1.5;color:#0E4D45;font-family:'Scheherazade New',serif">نورانی قاعدہ</span>
              <span class="text-[16px] font-bold text-[#141F1E]" style="display:block;margin-top:4px;line-height:1.35">${ur ? 'حصہ ۲ — نورانی قاعدہ انگریزی ہدایات کے ساتھ' : 'Part 2 — Noorani Qaida with English Instructions'}</span>
              <span class="library-count-pill">${ur ? '۳۳ صفحات' : '33 pages'}</span>
            </span>
          </button>
        </div>
      </div>
    </div>`;
  }

  if (LibraryState.view === 'duas') {
    const lang = LibraryState.lang;
    return `
    <div class="p-4 sm:p-6 bg-white min-h-screen">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-[28px] font-bold text-[#141F1E] mt-2" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : 'style="font-family:Georgia,serif"'}>${lang === 'ur' ? 'روزانہ کی دعائیں' : 'Daily Duas'}</h1>
        <div class="library-toolbar flex items-center gap-1.5 sm:gap-3 mt-3">
          ${librarySearchBar('dua', LibraryState.duaQuery)}
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span>
            <select aria-label="Translation" onchange="librarySetLang(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>${lang === 'ur' ? 'انگریزی' : 'English'}</option>
              <option value="ur" ${lang === 'ur' ? 'selected' : ''}>${lang === 'ur' ? 'اردو' : 'Urdu'}</option>
            </select>
          </label>
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'فونٹ' : 'Font'}</span>
            <select aria-label="Font" onchange="librarySetFont(this.value)" class="library-select-compact w-[92px] sm:w-[108px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option>
              <option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option>
              <option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option>
            </select>
          </label>
        </div>
        <div class="mt-4 flex flex-col gap-4">
          ${LIBRARY_DUAS.map(d => `
          <div data-library-card="dua" data-bg="1" data-num="${d[0]}" data-name="${libraryEscape(d[1].toLowerCase())}" data-arname="${libraryEscape(d[2] + ' ' + LIBRARY_DUA_NAMES_UR[d[0] - 1])}" style="${libraryCardMatches(LibraryState.duaQuery, d[0], [d[1], d[2], LIBRARY_DUA_NAMES_UR[d[0] - 1]]) ? '' : 'display:none;'}background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff" class="relative border-[1.5px] border-[#0E4D45] rounded-2xl p-5 sm:p-7 overflow-hidden shadow-[0_8px_28px_rgba(20,31,30,0.10)]">
            <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
            ${libraryCopyCardBtn()}
            <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
            <div class="text-center text-[12px] font-bold tracking-[0.14em] text-[#0E4D45]">${lang === 'ur' ? 'دعا' : 'DUA'} ${d[0]}</div>
            <div class="text-center mt-2">${lang === 'ur' ? `<span dir="rtl" class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2;background:rgba(255,255,255,.65)">${LIBRARY_DUA_NAMES_UR[d[0] - 1]}</span>` : `<span class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:Georgia,serif;background:rgba(255,255,255,.65)">${d[1]}</span>`}</div>
            <div dir="rtl" class="text-center text-[30px] leading-[2.1] text-[#1C2B27] mt-3" style="font-family:${libraryFontFamily()}">${librarySmallNoonHtml(d[2])}</div>
            ${LibraryState.duaShowPic[d[0]] && d[7] ? `<img src="${d[7]}" alt="${d[1]}" loading="lazy" onerror="this.style.display='none'" class="w-[260px] h-[260px] max-w-full object-cover rounded-full mx-auto mt-4 border-4 border-[#F3EEDF]">` : ''}
            <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
              <button type="button" onclick="libraryToggleDuaTr(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.duaShowTr[d[0]] ? 'underline underline-offset-4 font-bold' : ''}">${LIBRARY_ICONS.globe}<span>${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span></button>
              <button type="button" onclick="libraryToggleDuaWhen(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.duaShowWhen[d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'کب پڑھیں' : 'When to recite'}</span></button>
              <button type="button" onclick="libraryToggleDuaPic(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.duaShowPic[d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'تصویر' : 'Picture'}</span></button>
            </div>
            ${LibraryState.duaShowTr[d[0]] ? (lang === 'ur'
              ? `<div dir="rtl" class="text-center text-[16px] text-[#37473F] mt-3" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${d[4]}</div>`
              : `<div class="text-center text-[15px] leading-relaxed text-[#37473F] mt-3">${d[3]}</div>`) : ''}
            ${LibraryState.duaShowWhen[d[0]] ? `<div class="bg-[#F4F7F5] border border-[#E8E6DF] rounded-[10px] p-4 mt-4 text-center">
              ${lang === 'ur' ? '<div dir="rtl" class="text-center text-[15px] font-bold text-[#0E4D45]" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2.2">یہ دعا کب پڑھیں</div>' : '<div class="text-center text-[11px] font-bold tracking-[0.12em] text-[#0E4D45]">WHEN TO RECITE THIS DUA</div>'}
              ${lang === 'ur'
                ? `<div dir="rtl" class="text-center text-[15px] text-[#37473F] mt-1.5" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${d[6]}</div>`
                : `<div class="text-center text-[14px] leading-relaxed text-[#37473F] mt-1.5">${d[5]}</div>`}
            </div>` : ''}
            ${LIBRARY_CARD_STRIP}
          </div>`).join('')}
          <div id="library-dua-empty" style="${LIBRARY_DUAS.some(d => libraryCardMatches(LibraryState.duaQuery, d[0], [d[1], d[2], LIBRARY_DUA_NAMES_UR[d[0] - 1]])) ? 'display:none' : ''}" class="text-center text-sm text-[#7A8684] py-10">${lang === 'ur' ? 'کوئی نتیجہ نہیں ملا' : 'No results found'}</div>
        </div>
      </div>
    </div>`;
  }


  if (LibraryState.view === 'wudu') {
    const lang = LibraryState.lang;
    const steps = LibraryState.wuduTab === 'women' ? LIBRARY_WUDU_WOMEN : LIBRARY_WUDU_MEN;
    const tabBtn = (id, en, ur) => `<button type="button" onclick="librarySetWuduTab('${id}')" class="flex-1 text-center px-4 py-2.5 rounded-[10px] border-[1.5px] border-[#0E4D45] text-sm font-bold cursor-pointer ${LibraryState.wuduTab === id ? 'bg-[#0E4D45] text-white' : 'bg-white text-[#0E4D45]'}" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${lang === 'ur' ? ur : en}</button>`;
    return `
    <div class="p-4 sm:p-6 bg-white min-h-screen">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-[28px] font-bold text-[#141F1E] mt-2" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : 'style="font-family:Georgia,serif"'}>${lang === 'ur' ? 'وضو کا طریقہ' : 'Method of Wudu'}</h1>
        <div class="library-toolbar flex items-center gap-1.5 sm:gap-3 mt-3">
          ${librarySearchBar('wudu', LibraryState.wuduQuery)}
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span>
            <select aria-label="Translation" onchange="librarySetLang(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>${lang === 'ur' ? 'انگریزی' : 'English'}</option>
              <option value="ur" ${lang === 'ur' ? 'selected' : ''}>${lang === 'ur' ? 'اردو' : 'Urdu'}</option>
            </select>
          </label>
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'فونٹ' : 'Font'}</span>
            <select aria-label="Font" onchange="librarySetFont(this.value)" class="library-select-compact w-[92px] sm:w-[108px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option>
              <option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option>
              <option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option>
            </select>
          </label>
        </div>
        <div class="flex gap-2.5 mt-3">
          ${tabBtn('men', 'For Men', 'مردوں کے لیے')}
          ${tabBtn('women', 'For Women', 'عورتوں کے لیے')}
        </div>
        <div class="mt-4 flex flex-col gap-4">
          ${steps.map(d => `
          <div data-library-card="wudu" data-bg="1" data-num="${d[0]}" data-name="${libraryEscape(d[1].toLowerCase())}" data-arname="${libraryEscape(d[3] + ' ' + d[2])}" style="${libraryCardMatches(LibraryState.wuduQuery, d[0], [d[1], d[3], d[2]]) ? '' : 'display:none;'}background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff" class="relative border-[1.5px] border-[#0E4D45] rounded-2xl p-5 sm:p-7 overflow-hidden shadow-[0_8px_28px_rgba(20,31,30,0.10)]">
            <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
            ${libraryCopyCardBtn()}
            <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
            <div class="text-center text-[12px] font-bold tracking-[0.14em] text-[#0E4D45]">${lang === 'ur' ? 'مرحلہ' : 'STEP'} ${d[0]}</div>
            <div class="text-center mt-2">${lang === 'ur' ? `<span dir="rtl" class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2;background:rgba(255,255,255,.65)">${d[2]}</span>` : `<span class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:Georgia,serif;background:rgba(255,255,255,.65)">${d[1]}</span>`}</div>
            ${d[3] ? `<div dir="rtl" class="text-center text-[30px] leading-[2.1] text-[#1C2B27] mt-3" style="font-family:${libraryFontFamily()}">${d[3]}</div>` : ''}
            ${LibraryState.wuduShowPic[LibraryState.wuduTab + '-' + d[0]] && d[6] ? `<img src="${d[6]}" alt="${libraryEscape(d[1])}" loading="lazy" onerror="this.style.display='none'" class="max-w-full object-cover mx-auto mt-4 border-4 border-[#F3EEDF]" style="width:min(260px,100%);aspect-ratio:1/2;border-radius:18px">` : ''}
            <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
              <button type="button" onclick="libraryToggleWuduHow(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.wuduShowHow[LibraryState.wuduTab + '-' + d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'طریقہ' : 'How to do it'}</span></button>
              <button type="button" onclick="libraryToggleWuduPic(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.wuduShowPic[LibraryState.wuduTab + '-' + d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'تصویر' : 'Picture'}</span></button>
            </div>
            ${LibraryState.wuduShowHow[LibraryState.wuduTab + '-' + d[0]] ? `<div class="bg-[#F4F7F5] border border-[#E8E6DF] rounded-[10px] p-4 mt-4 text-center">
              ${lang === 'ur' ? '<div dir="rtl" class="text-center text-[15px] font-bold text-[#0E4D45]" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2.2">طریقہ</div>' : '<div class="text-center text-[11px] font-bold tracking-[0.12em] text-[#0E4D45]">HOW TO DO IT</div>'}
              ${lang === 'ur'
                ? `<div dir="rtl" class="text-center text-[15px] text-[#37473F] mt-1.5" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${d[5]}</div>`
                : `<div class="text-center text-[14px] leading-relaxed text-[#37473F] mt-1.5">${d[4]}</div>`}
            </div>` : ''}
            ${LIBRARY_CARD_STRIP}
          </div>`).join('')}
          <div id="library-wudu-empty" style="${steps.some(d => libraryCardMatches(LibraryState.wuduQuery, d[0], [d[1], d[3], d[2]])) ? 'display:none' : ''}" class="text-center text-sm text-[#7A8684] py-10">${lang === 'ur' ? 'کوئی نتیجہ نہیں ملا' : 'No results found'}</div>
        </div>
      </div>
    </div>`;
  }

  if (LibraryState.view === 'salah') {
    const lang = LibraryState.lang;
    const steps = LibraryState.salahTab === 'women' ? LIBRARY_SALAH_WOMEN : LIBRARY_SALAH_MEN;
    const tabBtn = (id, en, ur) => `<button type="button" onclick="librarySetSalahTab('${id}')" class="flex-1 text-center px-4 py-2.5 rounded-[10px] border-[1.5px] border-[#0E4D45] text-sm font-bold cursor-pointer ${LibraryState.salahTab === id ? 'bg-[#0E4D45] text-white' : 'bg-white text-[#0E4D45]'}" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${lang === 'ur' ? ur : en}</button>`;
    return `
    <div class="p-4 sm:p-6 bg-white min-h-screen">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-[28px] font-bold text-[#141F1E] mt-2" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : 'style="font-family:Georgia,serif"'}>${lang === 'ur' ? 'نماز کا طریقہ' : 'Method of Salah'}</h1>
        <div class="library-toolbar flex items-center gap-1.5 sm:gap-3 mt-3">
          ${librarySearchBar('salah', LibraryState.salahQuery)}
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span>
            <select aria-label="Translation" onchange="librarySetLang(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>${lang === 'ur' ? 'انگریزی' : 'English'}</option>
              <option value="ur" ${lang === 'ur' ? 'selected' : ''}>${lang === 'ur' ? 'اردو' : 'Urdu'}</option>
            </select>
          </label>
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'فونٹ' : 'Font'}</span>
            <select aria-label="Font" onchange="librarySetFont(this.value)" class="library-select-compact w-[92px] sm:w-[108px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option>
              <option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option>
              <option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option>
            </select>
          </label>
        </div>
        <div class="flex gap-2.5 mt-3">
          ${tabBtn('men', 'For Men', 'مردوں کے لیے')}
          ${tabBtn('women', 'For Women', 'عورتوں کے لیے')}
        </div>
        <div class="mt-4 flex flex-col gap-4">
          ${steps.map(d => `
          <div data-library-card="salah" data-bg="1" data-num="${d[0]}" data-name="${libraryEscape(d[1].toLowerCase())}" data-arname="${libraryEscape(d[3] + ' ' + d[2])}" style="${libraryCardMatches(LibraryState.salahQuery, d[0], [d[1], d[3], d[2]]) ? '' : 'display:none;'}background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff" class="relative border-[1.5px] border-[#0E4D45] rounded-2xl p-5 sm:p-7 overflow-hidden shadow-[0_8px_28px_rgba(20,31,30,0.10)]">
            <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
            ${libraryCopyCardBtn()}
            <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
            <div class="text-center text-[12px] font-bold tracking-[0.14em] text-[#0E4D45]">${lang === 'ur' ? 'مرحلہ' : 'STEP'} ${d[0]}</div>
            <div class="text-center mt-2">${lang === 'ur' ? `<span dir="rtl" class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2;background:rgba(255,255,255,.65)">${d[2]}</span>` : `<span class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:Georgia,serif;background:rgba(255,255,255,.65)">${d[1]}</span>`}</div>
            ${d[3] ? `<div dir="rtl" class="text-center text-[30px] leading-[2.1] text-[#1C2B27] mt-3" style="font-family:${libraryFontFamily()}">${d[3]}</div>` : ''}
            ${LibraryState.salahShowPic[LibraryState.salahTab + '-' + d[0]] && d[6] ? `<img src="${d[6]}" alt="${libraryEscape(d[1])}" loading="lazy" onerror="this.style.display='none'" class="max-w-full object-cover mx-auto mt-4 border-4 border-[#F3EEDF]" style="width:min(340px,100%);aspect-ratio:500/628;border-radius:18px">` : ''}
            <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
              ${d[7] || d[8] ? `<button type="button" onclick="libraryToggleSalahTr(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.salahShowTr[LibraryState.salahTab + '-' + d[0]] ? 'underline underline-offset-4 font-bold' : ''}">${LIBRARY_ICONS.globe}<span>${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span></button>` : ''}
              <button type="button" onclick="libraryToggleSalahHow(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.salahShowHow[LibraryState.salahTab + '-' + d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'طریقہ' : 'How to do it'}</span></button>
              <button type="button" onclick="libraryToggleSalahPic(${d[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.salahShowPic[LibraryState.salahTab + '-' + d[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'تصویر' : 'Picture'}</span></button>
            </div>
            ${LibraryState.salahShowTr[LibraryState.salahTab + '-' + d[0]] && (d[7] || d[8]) ? (lang === 'ur'
              ? `<div dir="rtl" class="text-center text-[16px] text-[#37473F] mt-3" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${d[8]}</div>`
              : `<div class="text-center text-[15px] leading-relaxed text-[#37473F] mt-3">${d[7]}</div>`) : ''}
            ${LibraryState.salahShowHow[LibraryState.salahTab + '-' + d[0]] ? `<div class="bg-[#F4F7F5] border border-[#E8E6DF] rounded-[10px] p-4 mt-4 text-center">
              ${lang === 'ur' ? '<div dir="rtl" class="text-center text-[15px] font-bold text-[#0E4D45]" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2.2">طریقہ</div>' : '<div class="text-center text-[11px] font-bold tracking-[0.12em] text-[#0E4D45]">HOW TO DO IT</div>'}
              ${lang === 'ur'
                ? `<div dir="rtl" class="text-center text-[15px] text-[#37473F] mt-1.5" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${d[5]}</div>`
                : `<div class="text-center text-[14px] leading-relaxed text-[#37473F] mt-1.5">${d[4]}</div>`}
            </div>` : ''}
            ${LIBRARY_CARD_STRIP}
          </div>`).join('')}
          <div id="library-salah-empty" style="${steps.some(d => libraryCardMatches(LibraryState.salahQuery, d[0], [d[1], d[3], d[2]])) ? 'display:none' : ''}" class="text-center text-sm text-[#7A8684] py-10">${lang === 'ur' ? 'کوئی نتیجہ نہیں ملا' : 'No results found'}</div>
        </div>
      </div>
    </div>`;
  }

  if (LibraryState.view === 'hadith') {
    const lang = LibraryState.lang;
    return `
    <div class="p-4 sm:p-6 bg-white min-h-screen">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-[28px] font-bold text-[#141F1E] mt-2" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : 'style="font-family:Georgia,serif"'}>${lang === 'ur' ? 'چالیس احادیث' : 'Forty Hadith'}</h1>
        <div class="library-toolbar flex items-center gap-1.5 sm:gap-3 mt-3">
          ${librarySearchBar('hadith', LibraryState.hadithQuery)}
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span>
            <select aria-label="Translation" onchange="librarySetLang(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>${lang === 'ur' ? 'انگریزی' : 'English'}</option>
              <option value="ur" ${lang === 'ur' ? 'selected' : ''}>${lang === 'ur' ? 'اردو' : 'Urdu'}</option>
            </select>
          </label>
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'فونٹ' : 'Font'}</span>
            <select aria-label="Font" onchange="librarySetFont(this.value)" class="library-select-compact w-[92px] sm:w-[108px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option>
              <option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option>
              <option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option>
            </select>
          </label>
        </div>
        <div class="mt-4 flex flex-col gap-4">
          ${LIBRARY_HADITH.map(h => `
          <div data-library-card="hadith" data-bg="1" data-num="${h[0]}" data-name="${libraryEscape(h[1].toLowerCase())}" data-arname="${libraryEscape(h[2] + ' ' + LIBRARY_HADITH_TITLES_UR[h[0] - 1])}" style="${libraryCardMatches(LibraryState.hadithQuery, h[0], [h[1], h[2], LIBRARY_HADITH_TITLES_UR[h[0] - 1]]) ? '' : 'display:none;'}background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff" class="relative border-[1.5px] border-[#0E4D45] rounded-2xl p-5 sm:p-7 overflow-hidden shadow-[0_8px_28px_rgba(20,31,30,0.10)]">
            <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
            ${libraryCopyCardBtn()}
            <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
            <div class="text-center text-[12px] font-bold tracking-[0.14em] text-[#0E4D45]">${lang === 'ur' ? 'حدیث' : 'HADITH'} ${h[0]}</div>
            <div class="text-center mt-2">${lang === 'ur' ? `<span dir="rtl" class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2;background:rgba(255,255,255,.65)">${LIBRARY_HADITH_TITLES_UR[h[0] - 1]}</span>` : `<span class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:Georgia,serif;background:rgba(255,255,255,.65)">${h[1]}</span>`}</div>
            <div dir="rtl" class="text-center text-[30px] leading-[2.1] text-[#1C2B27] mt-3" style="font-family:${libraryFontFamily()}">${h[2]}</div>
            <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
              <button type="button" onclick="libraryToggleHadithTr(${h[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.hadithShowTr[h[0]] ? 'underline underline-offset-4 font-bold' : ''}">${LIBRARY_ICONS.globe}<span>${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span></button>
              <button type="button" onclick="libraryToggleHadithExplain(${h[0]})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.hadithShowExplain[h[0]] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'تشریح' : 'Explanation'}</span></button>
            </div>
            ${LibraryState.hadithShowTr[h[0]] ? (lang === 'ur'
              ? `<div dir="rtl" class="text-center text-[16px] text-[#37473F] mt-3" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${h[4]}</div>
              <div dir="rtl" class="text-center text-[12.5px] text-[#8A948F] mt-1" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.2">ماخذ: ${libraryHadithSourceUr(h[5])}</div>`
              : `<div class="text-center text-[15px] leading-relaxed text-[#37473F] mt-3">${h[3]}</div>
              <div class="text-center text-[12.5px] text-[#8A948F] mt-1">Source: ${h[5]}</div>`) : ''}
            ${LibraryState.hadithShowExplain[h[0]] ? `<div class="bg-[#F4F7F5] border border-[#E8E6DF] rounded-[10px] p-4 mt-4 text-center">
              ${lang === 'ur' ? '<div dir="rtl" class="text-center text-[15px] font-bold text-[#0E4D45]" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2.2">اس حدیث کی تشریح</div>' : '<div class="text-center text-[11px] font-bold tracking-[0.12em] text-[#0E4D45]">EXPLANATION OF THIS HADITH</div>'}
              ${lang === 'ur'
                ? `<div dir="rtl" class="text-center text-[15px] text-[#37473F] mt-1.5" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${h[7]}</div>`
                : `<div class="text-center text-[14px] leading-relaxed text-[#37473F] mt-1.5">${h[6]}</div>`}
            </div>` : ''}
            ${LIBRARY_CARD_STRIP}
          </div>`).join('')}
          <div id="library-hadith-empty" style="${LIBRARY_HADITH.some(h => libraryCardMatches(LibraryState.hadithQuery, h[0], [h[1], h[2], LIBRARY_HADITH_TITLES_UR[h[0] - 1]])) ? 'display:none' : ''}" class="text-center text-sm text-[#7A8684] py-10">${lang === 'ur' ? 'کوئی نتیجہ نہیں ملا' : 'No results found'}</div>
        </div>
      </div>
    </div>`;
  }

  if (!LibraryState.data && libraryViewNeedsQuranData()) {
    loadQuranData();
    const backFn = 'libraryShowHome()';
    return `
    <div class="p-4 sm:p-6">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="${backFn}" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center mb-3"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="text-center bg-white border border-[#E8E6DF] rounded-2xl px-6 py-14">
          <h1 class="text-xl font-bold text-[#141F1E]">${LibraryState.lang === 'ur' ? 'قرآن ترجمہ و تفسیر کے ساتھ' : 'Quran with Translation and Tafsir'}</h1>
          ${LibraryState.loadError ? '<p class="text-sm text-[#7A8684] mt-3">The Quran could not be loaded. Check your internet connection and try again.</p><button type="button" onclick="LibraryState.loadError=false;loadQuranData();renderApp()" class="mt-5 px-5 py-2.5 rounded-full bg-[#0E4D45] text-white text-sm font-bold cursor-pointer">Try again</button>' : '<div class="max-w-md mx-auto mt-6 space-y-3" aria-hidden="true"><span class="sk" style="display:block;height:64px;border-radius:16px"></span><span class="sk" style="display:block;height:64px;border-radius:16px"></span><span class="sk" style="display:block;height:64px;border-radius:16px"></span></div><p class="text-sm text-[#7A8684] mt-4">Loading the Quran<span class="qs-load-dots" aria-hidden="true"><i></i><i></i><i></i></span></p>'}
        </div>
      </div>
    </div>`;
  }

  if (LibraryState.view === 'list') {
    const tabBtn = (id, label) => `<button type="button" onclick="librarySetTab('${id}')" class="px-4 py-2 rounded-full text-sm font-semibold border cursor-pointer ${LibraryState.tab === id ? 'bg-[#0E4D45] text-white border-[#0E4D45]' : 'bg-white text-[#141F1E] border-[#E8E6DF]'}">${label}</button>`;
    return `
    <div class="p-4 sm:p-6">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-xl font-bold text-[#141F1E] mt-2">${LibraryState.lang === 'ur' ? 'قرآن ترجمہ و تفسیر کے ساتھ' : 'Quran with Translation and Tafsir'}</h1>
        <input type="text" value="${libraryEscape(LibraryState.query)}" oninput="librarySearch(this.value)" placeholder="${LibraryState.lang === 'ur' ? 'تلاش' : 'Search'}" class="w-full mt-4 px-4 py-3 border border-[#E8E6DF] rounded-xl text-[15px] bg-white outline-none focus:border-[#0E4D45]">
        <div class="flex gap-2 mt-3 flex-wrap">
          ${tabBtn('all', LibraryState.lang === 'ur' ? 'تمام سورتیں' : 'All Surahs')}${tabBtn('short', LibraryState.lang === 'ur' ? 'چھوٹی سورتیں' : 'Short Surahs')}
        </div>
        <div id="library-surah-grid" class="grid grid-cols-2 md:grid-cols-3 gap-2.5 mt-4">
          ${renderLibrarySurahCards()}
        </div>
        ${credit}
      </div>
    </div>`;
  }





  if (LibraryState.view === 'kalimas') {
    const lang = LibraryState.lang;
    return `
    <div class="p-4 sm:p-6 bg-white min-h-screen">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowHome()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-[28px] font-bold text-[#141F1E] mt-2" ${lang === 'ur' ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : 'style="font-family:Georgia,serif"'}>${lang === 'ur' ? 'چھ کلمے' : 'The Six Kalimas'}</h1>
        <div class="library-toolbar flex items-center gap-1.5 sm:gap-3 mt-3">
          ${librarySearchBar('kalima', LibraryState.kalimaQuery)}
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span>
            <select aria-label="Translation" onchange="librarySetLang(this.value)" class="library-select-compact w-[102px] sm:w-[140px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="en" ${lang === 'en' ? 'selected' : ''}>${lang === 'ur' ? 'انگریزی' : 'English'}</option>
              <option value="ur" ${lang === 'ur' ? 'selected' : ''}>${lang === 'ur' ? 'اردو' : 'Urdu'}</option>
            </select>
          </label>
          <label class="flex shrink-0 items-center gap-1.5 text-[13px] text-[#5C6B66]"><span class="hidden sm:inline">${lang === 'ur' ? 'فونٹ' : 'Font'}</span>
            <select aria-label="Font" onchange="librarySetFont(this.value)" class="library-select-compact w-[92px] sm:w-[108px] px-1 sm:px-2.5 py-2 border border-[#E8E6DF] rounded-lg text-[10.5px] sm:text-[13px] bg-white">
              <option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option>
              <option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option>
              <option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option>
            </select>
          </label>
          
        </div>
        <div class="mt-4 flex flex-col gap-4">
          ${LIBRARY_KALIMAS.map(k => `
          <div data-library-card="kalima" data-bg="1" data-num="${k.n}" data-name="${libraryEscape((['First','Second','Third','Fourth','Fifth','Sixth'][k.n-1] + ' ' + k.name).toLowerCase())}" data-arname="${libraryEscape(k.arName)}" style="${libraryCardMatches(LibraryState.kalimaQuery, k.n, [(['First','Second','Third','Fourth','Fifth','Sixth'][k.n-1] + ' ' + k.name), k.arName]) ? '' : 'display:none;'}background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff" class="relative border-[1.5px] border-[#0E4D45] rounded-2xl p-5 sm:p-7 overflow-hidden shadow-[0_8px_28px_rgba(20,31,30,0.10)]">
            <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
            ${libraryCopyCardBtn()}
            <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
            <div class="text-center text-[12px] font-bold tracking-[0.14em] text-[#0E4D45]">${lang === 'ur' ? 'کلمہ' : 'KALIMA'} ${k.n}</div>
            <div class="text-center mt-2">${lang === 'ur' ? `<span dir="rtl" class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2;background:rgba(255,255,255,.65)">${k.arName}</span>` : `<span class="qs-card-name-box inline-block border-[1.5px] border-[#0E4D45] rounded-lg px-4 py-1 text-[22px] font-bold text-[#0E4D45]" style="font-family:Georgia,serif;background:rgba(255,255,255,.65)">${['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][k.n - 1]} ${k.name}</span>`}</div>
            ${lang === 'ur' ? '' : `<div dir="rtl" class="text-center text-[26px] leading-[1.8] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">${k.arName}</div>`}
            <div dir="rtl" class="text-center text-[32px] leading-[2.1] text-[#1C2B27] mt-3" style="font-family:${libraryFontFamily()}">${k.ar}</div>
            <div class="text-center text-[13.5px] italic text-[#7A8684] mt-2">${k.translit}</div>
            <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
              <button type="button" onclick="libraryToggleKalimaTr(${k.n})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.kalimaShowTr[k.n] ? 'underline underline-offset-4 font-bold' : ''}">${LIBRARY_ICONS.globe}<span>${lang === 'ur' ? 'ترجمہ' : 'Translation'}</span></button>
              <button type="button" onclick="libraryToggleKalimaPurpose(${k.n})" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${LibraryState.kalimaShowPurpose[k.n] ? 'underline underline-offset-4 font-bold' : ''}"><span>${lang === 'ur' ? 'اس کلمے کا مقصد' : 'Purpose of this kalima'}</span></button>
            </div>
            ${LibraryState.kalimaShowTr[k.n] ? (lang === 'ur'
              ? `<div dir="rtl" class="text-center text-[16px] text-[#37473F] mt-3" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${k.ur}</div>`
              : `<div class="text-center text-[15px] leading-relaxed text-[#37473F] mt-3">${k.en}</div>`) : ''}
            ${LibraryState.kalimaShowPurpose[k.n] ? `<div class="bg-[#F4F7F5] border border-[#E8E6DF] rounded-[10px] p-4 mt-4 text-center">
              ${lang === 'ur' ? '<div dir="rtl" class="text-center text-[15px] font-bold text-[#0E4D45]" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2.2">اس کلمے کا مقصد</div>' : '<div class="text-center text-[11px] font-bold tracking-[0.12em] text-[#0E4D45]">PURPOSE OF THIS KALIMA</div>'}
              ${lang === 'ur'
                ? `<div dir="rtl" class="text-center text-[15px] text-[#37473F] mt-1.5" style="font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;line-height:2.3">${k.purposeUr}</div>`
                : `<div class="text-center text-[14px] leading-relaxed text-[#37473F] mt-1.5">${k.purposeEn}</div>`}
            </div>` : ''}
            ${LIBRARY_CARD_STRIP}
          </div>`).join('')}
          <div id="library-kalima-empty" style="${LIBRARY_KALIMAS.some(k => libraryCardMatches(LibraryState.kalimaQuery, k.n, [(['First','Second','Third','Fourth','Fifth','Sixth'][k.n-1] + ' ' + k.name), k.arName])) ? 'display:none' : ''}" class="text-center text-sm text-[#7A8684] py-10">${lang === 'ur' ? 'کوئی نتیجہ نہیں ملا' : 'No results found'}</div>
        </div>
      </div>
    </div>`;
  }


  if (LibraryState.view === 'prophets' || LibraryState.view === 'prophet-story') {
    // Stories (Majid 2026-12-26): Search + Select language toolbar
    // like the other folders, no Translation button below. English
    // selected shows the whole story in English, Urdu selected the
    // whole story in Urdu. Lesson and Main Points toggles and the
    // tappable questions follow the selected language.
    const ur = LibraryState.prophetLang === 'ur';
    const propStyle = `<style>
      .qs-prop-wrap{max-width:816px;margin:0 auto;padding:24px 24px 40px;font-family:Georgia,'Times New Roman',serif;color:#1c2b28}
      .qs-prop-title{font-family:Georgia,serif;font-size:28px;font-weight:700;color:#141F1E;margin-top:8px}
      .qs-prop-hero{background:linear-gradient(135deg,#0E4D45,#0a3a34);border-radius:22px;padding:30px;color:#fff;text-align:center;box-shadow:0 10px 28px rgba(14,77,69,.25);margin-top:16px}
      .qs-prop-hero .ar{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:32px;color:#e8cf8f;line-height:1.5}
      .qs-prop-hero h2{color:#fff !important;font-size:32px;font-weight:700;margin:4px 0 10px}
      .qs-prop-pill{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.45);color:#fff;font-family:Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:2px;padding:6px 16px;border-radius:999px}
      .qs-prop-grid{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:1fr;gap:14px;margin-top:26px}
      .qs-prop-card{background:#fff;border:1px solid #E8E6DF;border-radius:18px;overflow:hidden;box-shadow:0 4px 14px rgba(20,40,35,.08);display:flex;flex-direction:column;padding:0;cursor:pointer;text-align:center;font-family:inherit;height:100%;box-sizing:border-box}
      .qs-prop-card .pic{display:block;width:100%;height:118px}
      .qs-prop-card .pic svg{width:100%;height:100%;display:block}
      .qs-prop-card .body{padding:13px 14px 10px;text-align:center;flex:1}
      .qs-prop-card .name{font-size:15.5px;font-weight:700;color:#0E4D45;line-height:1.3;min-height:40px}
      .qs-prop-card .name-ar{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:19px;color:#8a6d2f;line-height:1.6}
      .qs-prop-card .theme{font-family:Arial,sans-serif;font-size:12.5px;color:#5b6b66;margin-top:2px}
      .qs-prop-strip{background:#0E4D45;color:#dcebe6;font-family:Arial,sans-serif;font-size:9px;letter-spacing:0;white-space:nowrap;text-align:center;padding:6px 4px}
      .qs-prop-story{max-width:816px;margin:0 auto}
      .qs-prop-scard{position:relative;border:1.5px solid #0E4D45;border-radius:16px;padding:28px;overflow:hidden;box-shadow:0 8px 28px rgba(20,31,30,.10);background:#fff;margin-top:14px}
      .qs-prop-kicker{text-align:center;font-size:12px;font-weight:700;letter-spacing:.14em;color:#0E4D45}
      .qs-prop-namebox{text-align:center;margin-top:8px}
      .qs-prop-namebox span{display:inline-block;border:1.5px solid #0E4D45;border-radius:8px;padding:4px 16px;font-family:Georgia,serif;font-size:22px;font-weight:700;color:#0E4D45;background:rgba(255,255,255,.65)}
      .qs-prop-arname{text-align:center;font-size:26px;line-height:1.8;color:#0E4D45}
      .qs-prop-picbig{border-radius:18px;overflow:hidden;margin-top:14px;box-shadow:0 10px 28px rgba(14,77,69,.22)}
      .qs-prop-picbig svg{width:100%;display:block}
      .qs-prop-en{font-family:Georgia,serif;font-size:16px;line-height:1.75;color:#1c2b28;margin-top:18px}
      .qs-prop-en p{margin-bottom:13px}
      .qs-prop-dua{background:#f3efe2;border:1px solid #e3d5a8;border-radius:14px;padding:16px 18px;text-align:center;margin:16px 0}
      .qs-prop-dua .ar{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:23px;line-height:1.9;color:#0E4D45}
      .qs-prop-dua .tr{font-family:Arial,sans-serif;font-size:13px;color:#5b6b66;margin-top:6px}
      .qs-prop-ur{direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:18px;line-height:2.05;color:#37473F;margin-top:12px}
      .qs-prop-ur p{margin-bottom:12px}
      .qs-prop-panelbox{background:#F4F7F5;border:1px solid #E8E6DF;border-radius:10px;padding:16px;margin-top:16px}
      .qs-prop-panelbox .ph{text-align:center;font-size:11px;font-weight:700;letter-spacing:.12em;color:#0E4D45}
      .qs-prop-panelbox p{font-family:Arial,sans-serif;font-size:14px;line-height:1.65;color:#37473F;margin-top:6px;text-align:center}
      .qs-prop-panelbox .ur{direction:rtl;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-prop-ref{font-family:Arial,sans-serif;font-size:14px;line-height:1.9;color:#37473F;margin-top:14px}
      .qs-prop-qhead{font-family:Georgia,serif;font-size:20px;color:#0E4D45;margin:22px 0 10px;border-bottom:2px solid #E8E6DF;padding-bottom:8px}
      .qs-prop-qitem{border:1px solid #E8E6DF;border-radius:12px;margin-top:10px;overflow:hidden;background:#fff}
      .qs-prop-qbtn{width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:#fff;border:0;padding:14px 16px;min-height:52px;font-family:Arial,sans-serif;font-size:15px;font-weight:600;color:#141F1E;cursor:pointer}
      .qs-prop-qbtn .qn{flex:none;width:26px;height:26px;border-radius:50%;background:#E6F2EE;color:#0E4D45;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center}
      .qs-prop-qbtn .chev{margin-left:auto;flex:none;color:#0E4D45;transition:transform .2s}
      .qs-prop-qitem.open .chev{transform:rotate(180deg)}
      .qs-prop-qans{display:none;padding:0 16px 16px 52px;font-family:Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#37473F}
      .qs-prop-qitem.open .qs-prop-qans{display:block}
      .qs-prop-qbtn.rtl{direction:rtl;text-align:right}
      .qs-prop-qbtn.rtl .chev{margin-left:0;margin-right:auto}
      .qs-prop-qans.rtl{padding:0 52px 16px 16px;direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-prop-qans .ur{direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1;margin-top:8px}
      .qs-prop-s-strip{margin-top:20px;border-radius:12px;overflow:hidden}
      @media(max-width:640px){
        .qs-prop-wrap{padding:16px 16px 30px}
        .qs-prop-hero{padding:24px 16px}.qs-prop-hero h2{font-size:25px}.qs-prop-hero .ar{font-size:27px}
        .qs-prop-grid{grid-template-columns:repeat(2,1fr);gap:12px;margin-top:18px}
        .qs-prop-card .pic{height:92px}.qs-prop-card .body{padding:13px 8px 10px}.qs-prop-card .name{font-size:14.5px;white-space:nowrap;min-height:0}.qs-prop-card .name-ar{font-size:14px;white-space:nowrap}
        .qs-prop-strip{font-size:5.8px;letter-spacing:-.2px;white-space:nowrap;padding:6px 0}
      }
    </style>`;
    const backBtn = (onclick) => `<button type="button" onclick="${onclick}" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>`;
    if (LibraryState.view === 'prophets') {
      return propStyle + `
      <div class="qs-prop-wrap">
        ${backBtn('libraryShowHome()')}
        <h1 class="qs-prop-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? 'انبیاء کی کہانیاں' : 'Stories of the Prophets'}</h1>
        ${libraryFolderToolbar('prophet')}
        <div class="qs-prop-hero"><div class="ar">قصص الأنبياء</div><h2 ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${ur ? 'انبیاء کی کہانیاں' : 'Stories of the Prophets'}</h2><span class="qs-prop-pill">${ur ? libraryUrNum(10) + ' کہانیاں' : '10 STORIES'}</span></div>
        <div class="qs-prop-grid">
          ${LIBRARY_PROPHETS.map((p, i) => `
          <button type="button" onclick="libraryOpenProphetStory(${i})" data-folder-card="prophet" data-num="${i + 1}" data-search="${libraryEscape(('prophet ' + p.name + ' ' + p.theme + ' ' + p.ar + ' ' + (LIBRARY_PROPHET_THEME_UR[p.key] || '')).toLowerCase())}" style="${libraryCardMatches(LibraryState.prophetQuery, i + 1, ['prophet ' + p.name, p.theme, p.ar, LIBRARY_PROPHET_THEME_UR[p.key] || '']) ? '' : 'display:none'}" class="qs-prop-card">
            <span class="pic">${libraryProphetScene(p.key)}</span>
            <span class="body">${ur
              ? `<span class="name" dir="rtl" style="display:block;font-family:'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif;font-size:17px;line-height:2">حضرت ${p.ar} علیہ السلام</span><span class="theme" dir="rtl" style="display:block;font-family:'Noto Naskh Arabic',serif;font-size:14px;line-height:1.9">${LIBRARY_PROPHET_THEME_UR[p.key] || ''}</span>`
              : `<span class="name" style="display:block">Prophet ${p.name}</span><span class="name-ar" style="display:block">${p.ar} عليه السلام</span><span class="theme" style="display:block">${p.theme}</span>`}</span>
            <span class="qs-prop-strip" style="display:block">www.quranicskills.com | +44 7438 622542</span>
          </button>`).join('')}
        </div>
        ${libraryFolderEmpty('prophet')}
      </div>`;
    }
    const i = LibraryState.prophetStory;
    const p = LIBRARY_PROPHETS[i] || LIBRARY_PROPHETS[0];
    const showLesson = !!LibraryState.prophetShowLesson[i];
    const showPoints = !!LibraryState.prophetShowPoints[i];
    const answers = LIBRARY_PROPHET_ANSWERS[p.key] || [];
    const duaEn = p.dua ? `<div class="qs-prop-dua"><div class="ar" style="font-family:${libraryFontFamily()}">${p.dua.ar}</div><div class="tr">${p.dua.tr}<br>${p.dua.en}</div></div>` : '';
    const duaUr = p.dua ? `<div class="qs-prop-dua"><div class="ar" style="font-family:${libraryFontFamily()}">${p.dua.ar}</div><div class="tr" style="font-family:'Noto Naskh Arabic',serif;font-size:16px">${p.dua.ur}</div></div>` : '';
    const paras = (list, dua) => list.map((t, j) => `<p>${libraryEscape(t)}</p>` + (dua && p.dua && j + 1 === p.dua.after ? dua : '')).join('');
    const tbtn = (onclick, on, inner) => `<button type="button" onclick="${onclick}" aria-pressed="${on ? 'true' : 'false'}" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${on ? 'underline underline-offset-4 font-bold' : ''}">${inner}</button>`;
    return propStyle + `
    <div class="qs-prop-wrap qs-prop-story">
      ${backBtn('libraryShowProphets()')}
      <h1 class="qs-prop-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? 'حضرت ' + p.ar + ' علیہ السلام' : 'Prophet ' + p.name + ' (Alaihis Salaam)'}</h1>
      ${libraryFolderToolbar('prophet')}
      <div data-library-card="prophet" data-bg="1" data-name="${libraryEscape(p.name.toLowerCase())}" class="qs-prop-scard" data-num="${i + 1}" style="background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff">
        <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
        ${libraryCopyCardBtn()}
        <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
        <div class="qs-prop-kicker">${ur ? 'کہانی ' + libraryUrNum(i + 1) : 'STORY ' + (i + 1)}</div>
        <div class="qs-prop-namebox"><span ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${ur ? 'حضرت ' + p.ar + ' علیہ السلام' : 'Prophet ' + p.name}</span></div>
        ${ur ? '' : `<div class="qs-prop-arname" dir="rtl" style="font-family:${libraryFontFamily()}">${p.ar} عليه السلام</div>`}
        <div class="qs-prop-picbig">${libraryProphetScene(p.key)}</div>
        ${ur ? `<div class="qs-prop-ur">${paras(p.ur, duaUr)}</div>` : `<div class="qs-prop-en">${paras(p.en, duaEn)}</div>`}
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
          ${libraryListenHtml('prophet', ur)}
          ${tbtn('libraryToggleProphetLesson(' + i + ')', showLesson, '<span>' + (ur ? 'سبق' : 'Lesson') + '</span>')}
          ${tbtn('libraryToggleProphetPoints(' + i + ')', showPoints, '<span>' + (ur ? 'اہم نکات' : 'Main Points') + '</span>')}
        </div>
        ${showLesson ? `<div class="qs-prop-panelbox">
          <div class="ph">${ur ? 'سبق' : 'LESSON'}</div>
          ${ur ? `<p class="ur">${libraryEscape(p.lessonUr)}</p>` : `<p>${libraryEscape(p.lessonEn)}</p>`}
        </div>` : ''}
        ${showPoints ? `<div class="qs-prop-panelbox">
          <div class="ph">${ur ? 'اہم نکات' : 'MAIN POINTS'}</div>
          ${ur
            ? `<ul class="ur" dir="rtl" style="margin:8px 0 0;padding-right:20px;text-align:right;list-style:disc">${(p.pointsUr || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`
            : `<ul style="margin:8px 0 0;padding-left:20px;list-style:disc;font-family:Arial,sans-serif;font-size:14.5px;line-height:1.7;color:#37473F">${(p.pointsEn || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`}
        </div>` : ''}
        <div class="qs-prop-ref" ${ur ? 'dir="rtl" style="text-align:right;font-family:\'Noto Naskh Arabic\',serif;font-size:16px;line-height:2.1"' : ''}><b>${ur ? 'قرآن سے' : 'From the Quran'}</b><br>${(ur ? (LIBRARY_PROPHET_REFS_UR[p.key] || p.refs) : p.refs).map(r => libraryEscape(r)).join('<br>')}</div>
        <h2 class="qs-prop-qhead" ${ur ? 'dir="rtl" style="text-align:right"' : ''}>${ur ? 'سوالات' : 'Questions'}</h2>
        ${p.qEn.map((q, j) => {
          const open = !!LibraryState.prophetOpenQ[i + '-' + j];
          const a = answers[j] || ['', ''];
          return `<div class="qs-prop-qitem${open ? ' open' : ''}">
          <button type="button" class="qs-prop-qbtn${ur ? ' rtl' : ''}" aria-expanded="${open ? 'true' : 'false'}" onclick="libraryToggleProphetQ(${i},${j})">
            <span class="qn">${ur ? libraryUrNum(j + 1) : j + 1}</span><span ${ur ? 'dir="rtl" style="font-family:\'Noto Naskh Arabic\',serif;font-size:17px;line-height:2"' : ''}>${libraryEscape(ur ? p.qUr[j] : q)}</span>
            <svg class="chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div class="qs-prop-qans${ur ? ' rtl' : ''}">${libraryEscape(ur ? a[1] : a[0])}</div>
        </div>`;
        }).join('')}
        ${LIBRARY_CARD_STRIP}
      </div>
    </div>`;
  }

  if (LibraryState.view === 'taleem' || LibraryState.view === 'taleem-group' || LibraryState.view === 'taleem-topic') {
    // Taleem-ul-Islam (Majid 2026-12-25, preview approved): one folder,
    // five groups, every topic on its own card, no pictures, our
    // branding and Kalimas/Hadith theme. Majid 2026-12-26: Search +
    // Select language toolbar on top, no Translation button below;
    // the whole folder follows the selected language. Main Points
    // toggle only (no Picture, no Lesson).
    const ur = LibraryState.taleemLang === 'ur';
    const taleemTitle = (t) => ur ? (t.title_ur || t.title) : t.title;
    const taleemSearchText = (t) => (t.title + ' ' + (t.title_ur || '') + ' ' + libraryTaleemGroupMeta(t.group).name + ' ' + libraryTaleemGroupMeta(t.group).nameUr).toLowerCase();
    const taleemStyle = `<style>
      .qs-taleem-wrap{max-width:816px;margin:0 auto;padding:24px 24px 40px;font-family:Georgia,'Times New Roman',serif;color:#14312d}
      .qs-taleem-top{margin-bottom:16px}
      .qs-taleem-title{font-family:Georgia,serif;font-size:28px;font-weight:700;color:#141F1E;margin-top:8px}
      .qs-taleem-hero{background:#0E4D45;color:#fff;border-radius:20px;padding:26px 28px;display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px}
      .qs-taleem-hero .ar{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:40px;line-height:1.4;color:#fff}
      .qs-taleem-hero p{font-family:Arial,sans-serif;font-size:14px;opacity:.92;margin-top:4px;color:#fff}
      .qs-taleem-pill{background:#fff;color:#0E4D45;font-family:Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:1px;padding:7px 14px;border-radius:999px;white-space:nowrap}
      .qs-taleem-groups{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:1fr;align-items:stretch;gap:14px}
      .qs-taleem-group{background:#fff;border:1.5px solid #0E4D45;border-radius:16px;overflow:hidden;padding:0;cursor:pointer;text-align:left;font-family:inherit;display:flex;flex-direction:column;align-items:stretch;height:100%;box-sizing:border-box;vertical-align:top}
      .qs-taleem-group .strip{flex:none;height:39px}
      .qs-taleem-group .in{padding:14px;display:flex;flex-direction:column;flex:1;box-sizing:border-box}
      .qs-taleem-group h3{font-size:18px;color:#0E4D45;line-height:1.25;min-height:45px;margin:0}
      .qs-taleem-group .ar2{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:20px;line-height:1.4;color:#7a6a2f;margin:4px 0;display:block;min-height:56px}
      .qs-taleem-count{font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:#0E4D45;background:#E3EFEA;display:inline-block;padding:4px 10px;border-radius:999px;margin-top:auto;align-self:flex-start}
      .qs-taleem-topics{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;align-items:stretch;gap:12px}
      .qs-taleem-topic{background:#fff;border:1px solid #E8E6DF;border-left:5px solid #0E4D45;border-radius:14px;padding:13px 15px;display:flex;gap:12px;align-items:center;cursor:pointer;text-align:left;font-family:inherit;width:100%;height:100%;box-sizing:border-box;vertical-align:top}
      .qs-taleem-topic .num{width:34px;height:34px;border-radius:50%;background:#0E4D45;color:#fff;font-family:Arial,sans-serif;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none;font-size:14px}
      .qs-taleem-topic b{font-size:16px;line-height:1.3;display:block;color:#14312d}
      .qs-taleem-topic.rtl{direction:rtl;text-align:right;border-left:1px solid #E8E6DF;border-right:5px solid #0E4D45}
      .qs-taleem-topic.rtl b{font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:1.9}
      .qs-taleem-topic.rtl span.lbl{letter-spacing:0;text-transform:none;font-size:13px}
      .qs-taleem-topic span.lbl{font-family:Arial,sans-serif;font-size:11px;color:#6b7a76;letter-spacing:.6px;text-transform:uppercase}
      .qs-taleem-story{max-width:816px;margin:0 auto}
      .qs-taleem-scard{position:relative;border:1.5px solid #0E4D45;border-radius:16px;padding:28px;overflow:hidden;box-shadow:0 8px 28px rgba(20,31,30,.10);background:#fff;margin-top:14px}
      .qs-taleem-kicker{text-align:center;font-size:12px;font-weight:700;letter-spacing:.14em;color:#0E4D45;text-transform:uppercase}
      .qs-taleem-namebox{text-align:center;margin-top:8px}
      .qs-taleem-namebox span{display:inline-block;border:1.5px solid #0E4D45;border-radius:8px;padding:4px 16px;font-family:Georgia,serif;font-size:22px;font-weight:700;color:#0E4D45;background:rgba(255,255,255,.65);line-height:1.35}
      .qs-taleem-qa{margin-top:18px}
      .qs-taleem-q{font-family:Georgia,serif;font-size:16.5px;font-weight:700;line-height:1.6;color:#0E4D45;margin-top:16px}
      .qs-taleem-a{font-family:Georgia,serif;font-size:16px;line-height:1.75;color:#1c2b28;margin-top:4px}
      .qs-taleem-a p{margin-bottom:10px}
      .qs-taleem-ur{direction:rtl;text-align:right;margin-top:12px}
      .qs-taleem-ur .qs-taleem-q{font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:19px;line-height:2.05}
      .qs-taleem-ur .qs-taleem-a{font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:18px;line-height:2.05;color:#37473F}
      .qs-taleem-panelbox{background:#F4F7F5;border:1px solid #E8E6DF;border-radius:10px;padding:16px;margin-top:16px}
      .qs-taleem-panelbox .ph{text-align:center;font-size:11px;font-weight:700;letter-spacing:.12em;color:#0E4D45}
      .qs-taleem-panelbox ul{margin:8px 0 0;padding-left:20px;list-style:disc;font-family:Arial,sans-serif;font-size:14.5px;line-height:1.7;color:#37473F}
      .qs-taleem-panelbox ul.ur{margin:10px 0 0;padding-right:20px;padding-left:0;text-align:right;list-style:disc;direction:rtl;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-taleem-strip{background:#0E4D45;color:#dcebe6;font-family:Arial,sans-serif;font-size:10px;white-space:nowrap;text-align:center;padding:9px;margin-top:20px;border-radius:12px}
      @media(max-width:640px){
        .qs-taleem-wrap{padding:16px 16px 30px}
        .qs-taleem-hero{padding:18px;flex-direction:column;align-items:flex-start}
        .qs-taleem-hero .ar{font-size:32px;white-space:nowrap}
        .qs-taleem-groups{grid-template-columns:1fr 1fr}
        .qs-taleem-group h3{min-height:40px;font-size:16px}
        .qs-taleem-topics{grid-template-columns:1fr;grid-auto-rows:auto}
        .qs-taleem-topic{min-height:76px}
      }
    </style>`;
    const taleemBack = (onclick) => `<button type="button" onclick="${onclick}" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center" style="flex:none"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>`;
    if (LibraryState.view === 'taleem') {
      return taleemStyle + `
      <div class="qs-taleem-wrap">
        <div class="qs-taleem-top">${taleemBack('libraryShowHome()')}<h1 class="qs-taleem-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? 'تعلیم الاسلام' : 'Taleem-ul-Islam'}</h1></div>
        ${libraryFolderToolbar('taleem')}
        <div class="qs-taleem-hero"><div><div class="ar">تعلیم الاسلام</div></div><div class="qs-taleem-pill">${ur ? libraryUrNum(115) + ' موضوعات' : '115 TOPICS'}</div></div>
        <div class="qs-taleem-groups" data-folder-groups="taleem" style="${String(LibraryState.taleemQuery || '').trim() ? 'display:none' : ''}">
          ${LIBRARY_TALEEM_GROUPS.map(g => `
          <button type="button" onclick="libraryOpenTaleemGroup('${g.key}')" class="qs-taleem-group">
            <span class="strip" style="display:block;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></span>
            <span class="in">${ur
              ? `<h3 dir="rtl" style="text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;line-height:1.9">${g.nameUr}</h3><span class="qs-taleem-count" style="align-self:flex-end">${libraryUrNum(g.count)} موضوعات</span>`
              : `<h3>${g.name}</h3><span class="ar2">${g.ar}</span><span class="qs-taleem-count">${g.count} TOPICS</span>`}</span>
          </button>`).join('')}
        </div>
        <div class="qs-taleem-topics" data-folder-results="taleem" style="${String(LibraryState.taleemQuery || '').trim() ? '' : 'display:none'}">
          ${LIBRARY_TALEEM.map(t => `
          <button type="button" onclick="LibraryState.taleemGroup='${t.group}';libraryOpenTaleemTopic(${t.n})" data-folder-card="taleem" data-num="${t.n}" data-search="${libraryEscape(taleemSearchText(t))}" style="${libraryCardMatches(LibraryState.taleemQuery, t.n, [taleemSearchText(t)]) ? '' : 'display:none'}" class="qs-taleem-topic${ur ? ' rtl' : ''}">
            <span class="num">${ur ? libraryUrNum(t.n) : t.n}</span>
            <span><span class="lbl">${ur ? libraryTaleemGroupMeta(t.group).nameUr + ' · موضوع ' + libraryUrNum(t.n) : libraryTaleemGroupMeta(t.group).name + ' · Topic ' + t.n}</span><b>${libraryEscape(taleemTitle(t))}</b></span>
          </button>`).join('')}
        </div>
        ${libraryFolderEmpty('taleem')}
      </div>`;
    }
    const meta = libraryTaleemGroupMeta(LibraryState.taleemGroup);
    const topics = libraryTaleemTopics(LibraryState.taleemGroup);
    if (LibraryState.view === 'taleem-group') {
      return taleemStyle + `
      <div class="qs-taleem-wrap">
        <div class="qs-taleem-top">${taleemBack('libraryShowTaleem()')}<h1 class="qs-taleem-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? meta.nameUr : meta.name}</h1></div>
        ${libraryFolderToolbar('taleem')}
        <div class="qs-taleem-hero"><div><div class="ar">${meta.ar}</div>${ur ? '' : `<p>${meta.name} &middot; every topic on its own card</p>`}</div><div class="qs-taleem-pill">${ur ? libraryUrNum(meta.count) + ' موضوعات' : meta.count + ' TOPICS'}</div></div>
        <div class="qs-taleem-topics">
          ${topics.map(t => `
          <button type="button" onclick="libraryOpenTaleemTopic(${t.n})" data-folder-card="taleem" data-num="${t.n}" data-search="${libraryEscape(taleemSearchText(t))}" style="${libraryCardMatches(LibraryState.taleemQuery, t.n, [taleemSearchText(t)]) ? '' : 'display:none'}" class="qs-taleem-topic${ur ? ' rtl' : ''}">
            <span class="num">${ur ? libraryUrNum(t.n) : t.n}</span>
            <span><span class="lbl">${ur ? meta.nameUr + ' · موضوع ' + libraryUrNum(t.n) : meta.name + ' &middot; Topic ' + t.n}</span><b>${libraryEscape(taleemTitle(t))}</b></span>
          </button>`).join('')}
        </div>
        ${libraryFolderEmpty('taleem')}
      </div>`;
    }
    const topic = topics.find(t => t.n === LibraryState.taleemTopic) || topics[0] || { n: 1, title: '', qa_en: [], qa_ur: [], points_en: [], points_ur: [] };
    const tkey = LibraryState.taleemGroup + '-' + topic.n;
    const showPoints = !!LibraryState.taleemShowPoints[tkey];
    const paras = (text) => String(text || '').split(/\n{2,}/).map(x => `<p>${libraryEscape(x.trim())}</p>`).join('');
    const qaHtml = (list) => (list || []).map(item => `
        <div class="qs-taleem-q">Question: ${libraryEscape(item.q)}</div>
        <div class="qs-taleem-a"><b>Answer:</b>${paras(item.a)}</div>`).join('');
    const qaUrHtml = (list) => (list || []).map(item => `
        <div class="qs-taleem-q">سوال: ${libraryEscape(item.q)}</div>
        <div class="qs-taleem-a"><b>جواب:</b>${paras(item.a)}</div>`).join('');
    const tbtn = (onclick, on, inner) => `<button type="button" onclick="${onclick}" aria-pressed="${on ? 'true' : 'false'}" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${on ? 'underline underline-offset-4 font-bold' : ''}">${inner}</button>`;
    return taleemStyle + `
    <div class="qs-taleem-wrap qs-taleem-story">
      <div class="qs-taleem-top">${taleemBack('libraryShowTaleemGroup()')}<h1 class="qs-taleem-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? meta.nameUr : meta.name}</h1></div>
      ${libraryFolderToolbar('taleem')}
      <div data-library-card="taleem" data-bg="1" data-name="${libraryEscape(topic.title.toLowerCase())}" class="qs-taleem-scard" data-num="${topic.n}" style="background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff">
        <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
        ${libraryCopyCardBtn()}
        <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
        <div class="qs-taleem-kicker">${ur ? meta.nameUr + ' · موضوع ' + libraryUrNum(topic.n) : meta.name + ' &middot; Topic ' + topic.n}</div>
        <div class="qs-taleem-namebox"><span ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${libraryEscape(taleemTitle(topic))}</span></div>
        ${ur ? `<div class="qs-taleem-ur">${qaUrHtml(topic.qa_ur)}</div>` : `<div class="qs-taleem-qa">${qaHtml(topic.qa_en)}</div>`}
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
          ${libraryListenHtml('taleem', ur)}
          ${tbtn('libraryToggleTaleemPoints()', showPoints, '<span>' + (ur ? 'اہم نکات' : 'Main Points') + '</span>')}
        </div>
        ${showPoints ? `<div class="qs-taleem-panelbox">
          <div class="ph">${ur ? 'اہم نکات' : 'MAIN POINTS'}</div>
          ${ur
            ? `<ul class="ur" dir="rtl">${(topic.points_ur || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`
            : `<ul>${(topic.points_en || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`}
        </div>` : ''}
        ${LIBRARY_CARD_STRIP}
      </div>
    </div>`;
  }

  if (LibraryState.view === 'seerat' || LibraryState.view === 'seerat-grade' || LibraryState.view === 'seerat-topic') {
    // Majid 2026-12-26: Search + Select language toolbar on top, no
    // Translation button below; whole folder follows the language.
    const ur = LibraryState.seeratLang === 'ur';
    const seeratTitle = (t) => ur ? (t.arabic || t.title) : t.title;
    const seeratUnitUr = (g) => g.unit === 'STORIES' ? 'کہانیاں' : 'موضوعات';
    const seeratSearchText = (t) => (t.title + ' ' + (t.arabic || '') + ' ' + librarySeeratGradeMeta(t.grade).name).toLowerCase();
    const seeratStyle = `<style>
      .qs-seerat-wrap{max-width:816px;margin:0 auto;padding:24px 24px 40px;font-family:Georgia,'Times New Roman',serif;color:#14312d}
      .qs-seerat-top{margin-bottom:16px}
      .qs-seerat-title{font-family:Georgia,serif;font-size:28px;font-weight:700;color:#141F1E;margin-top:8px}
      .qs-seerat-hero{background:#0E4D45;color:#fff;border-radius:20px;padding:26px 28px;display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px}
      .qs-seerat-hero .ar{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:40px;line-height:1.4;color:#fff}
      .qs-seerat-pill{background:#fff;color:#0E4D45;font-family:Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:1px;padding:7px 14px;border-radius:999px;white-space:nowrap}
      .qs-seerat-grades{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;align-items:stretch;gap:14px}
      .qs-seerat-grade{background:#fff;border:1.5px solid #0E4D45;border-radius:16px;overflow:hidden;padding:0;cursor:pointer;text-align:left;font-family:inherit;display:flex;flex-direction:column;align-items:stretch;height:100%;box-sizing:border-box;vertical-align:top}
      .qs-seerat-grade .strip{flex:none;height:39px}
      .qs-seerat-grade .in{padding:16px;display:flex;flex-direction:column;flex:1;box-sizing:border-box}
      .qs-seerat-grade h3{font-size:22px;color:#0E4D45;line-height:1.25;margin:0}
      .qs-seerat-grade .ar2{font-family:'Scheherazade New','Noto Naskh Arabic',serif;font-size:22px;line-height:1.4;color:#7a6a2f;margin:4px 0;display:block;min-height:40px}
      .qs-seerat-count{white-space:nowrap;font-family:Arial,sans-serif;font-size:12px;font-weight:700;color:#0E4D45;background:#E3EFEA;display:inline-block;padding:4px 10px;border-radius:999px;margin-top:auto;align-self:flex-start}
      .qs-seerat-topics{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;align-items:stretch;gap:12px}
      .qs-seerat-topic{background:#fff;border:1px solid #E8E6DF;border-left:5px solid #0E4D45;border-radius:14px;padding:13px 15px;display:flex;gap:12px;align-items:center;cursor:pointer;text-align:left;font-family:inherit;width:100%;height:100%;box-sizing:border-box;vertical-align:top}
      .qs-seerat-topic .num{width:34px;height:34px;border-radius:50%;background:#0E4D45;color:#fff;font-family:Arial,sans-serif;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none;font-size:14px}
      .qs-seerat-topic b{font-size:16px;line-height:1.3;display:block;color:#14312d}
      .qs-seerat-topic.rtl{direction:rtl;text-align:right;border-left:1px solid #E8E6DF;border-right:5px solid #0E4D45}
      .qs-seerat-topic.rtl b{font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:1.9}
      .qs-seerat-topic.rtl span.lbl{letter-spacing:0;text-transform:none;font-size:13px}
      .qs-seerat-qbtn.rtl{direction:rtl;text-align:right}
      .qs-seerat-qbtn.rtl .chev{margin-left:0;margin-right:auto}
      .qs-seerat-qans.rtl{padding:0 52px 16px 16px;direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-seerat-topic span.lbl{font-family:Arial,sans-serif;font-size:11px;color:#6b7a76;letter-spacing:.6px;text-transform:uppercase}
      .qs-seerat-story{max-width:816px;margin:0 auto}
      .qs-seerat-scard{position:relative;border:1.5px solid #0E4D45;border-radius:16px;padding:28px;overflow:hidden;box-shadow:0 8px 28px rgba(20,31,30,.10);background:#fff;margin-top:14px}
      .qs-seerat-kicker{text-align:center;font-size:12px;font-weight:700;letter-spacing:.14em;color:#0E4D45;text-transform:uppercase}
      .qs-seerat-namebox{text-align:center;margin-top:8px}
      .qs-seerat-namebox span{display:inline-block;border:1.5px solid #0E4D45;border-radius:8px;padding:4px 16px;font-family:Georgia,serif;font-size:22px;font-weight:700;color:#0E4D45;background:rgba(255,255,255,.65);line-height:1.35}
      .qs-seerat-arname{text-align:center;font-size:26px;line-height:1.8;color:#0E4D45}
      .qs-seerat-picbig{border-radius:18px;overflow:hidden;margin-top:14px;box-shadow:0 10px 28px rgba(14,77,69,.22)}
      .qs-seerat-picbig svg{width:100%;display:block}
      .qs-seerat-en{font-family:Georgia,serif;font-size:16px;line-height:1.75;color:#1c2b28;margin-top:18px}
      .qs-seerat-en p{margin-bottom:13px}
      .qs-seerat-ur{direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:18px;line-height:2.05;color:#37473F;margin-top:12px}
      .qs-seerat-ur p{margin-bottom:12px}
      .qs-seerat-panelbox{background:#F4F7F5;border:1px solid #E8E6DF;border-radius:10px;padding:16px;margin-top:16px}
      .qs-seerat-panelbox .ph{text-align:center;font-size:11px;font-weight:700;letter-spacing:.12em;color:#0E4D45}
      .qs-seerat-panelbox p{font-family:Arial,sans-serif;font-size:14px;line-height:1.65;color:#37473F;margin-top:6px;text-align:center}
      .qs-seerat-panelbox .ur{direction:rtl;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-seerat-panelbox ul{margin:8px 0 0;padding-left:20px;list-style:disc;font-family:Arial,sans-serif;font-size:14.5px;line-height:1.7;color:#37473F}
      .qs-seerat-panelbox ul.ur{margin:10px 0 0;padding-right:20px;padding-left:0;text-align:right;list-style:disc;direction:rtl;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1}
      .qs-seerat-qhead{font-family:Georgia,serif;font-size:19px;font-weight:700;color:#0E4D45;margin:22px 0 10px}
      .qs-seerat-qitem{border:1px solid #E8E6DF;border-radius:14px;margin-bottom:10px;overflow:hidden;background:rgba(255,255,255,.8)}
      .qs-seerat-qbtn{width:100%;display:flex;align-items:center;gap:10px;text-align:left;background:#fff;border:0;padding:14px 16px;min-height:52px;font-family:Arial,sans-serif;font-size:15px;font-weight:600;color:#141F1E;cursor:pointer}
      .qs-seerat-qbtn .qn{flex:none;width:26px;height:26px;border-radius:50%;background:#E6F2EE;color:#0E4D45;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center}
      .qs-seerat-qbtn .chev{margin-left:auto;flex:none;color:#0E4D45;transition:transform .2s}
      .qs-seerat-qitem.open .chev{transform:rotate(180deg)}
      .qs-seerat-qans{display:none;padding:0 16px 16px 52px;font-family:Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#37473F}
      .qs-seerat-qitem.open .qs-seerat-qans{display:block}
      .qs-seerat-qans .ur{direction:rtl;text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;font-size:17px;line-height:2.1;margin-top:8px}
      @media(max-width:640px){
        .qs-seerat-wrap{padding:16px 16px 30px}
        .qs-seerat-hero{padding:18px;flex-direction:column;align-items:flex-start}
        .qs-seerat-hero .ar{font-size:32px;white-space:nowrap}
        .qs-seerat-topics{grid-template-columns:1fr;grid-auto-rows:auto}
        .qs-seerat-topic{min-height:76px}
      }
    </style>`;
    const seeratBack = (onclick) => `<button type="button" onclick="${onclick}" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center" style="flex:none"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>`;
    if (LibraryState.view === 'seerat') {
      return seeratStyle + `
      <div class="qs-seerat-wrap">
        <div class="qs-seerat-top">${seeratBack('libraryShowHome()')}<h1 class="qs-seerat-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? 'سیرت النبی ﷺ' : 'Seerat-un-Nabi'}</h1></div>
        ${libraryFolderToolbar('seerat')}
        <div class="qs-seerat-hero"><div><div class="ar">سیرت النبی ﷺ</div></div><div class="qs-seerat-pill">${ur ? libraryUrNum(35) + ' موضوعات' : '35 TOPICS'}</div></div>
        <div class="qs-seerat-grades" data-folder-groups="seerat" style="${String(LibraryState.seeratQuery || '').trim() ? 'display:none' : ''}">
          ${LIBRARY_SEERAT_GRADES.map(g => `
          <button type="button" onclick="libraryOpenSeeratGrade('${g.key}')" class="qs-seerat-grade">
            <span class="strip" style="display:block;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></span>
            <span class="in">${ur
              ? `<h3 dir="rtl" style="text-align:right;font-family:'Noto Naskh Arabic','Jameel Noori Nastaleeq',serif;line-height:1.9">${g.ar}</h3><span class="qs-seerat-count" style="align-self:flex-end">${libraryUrNum(g.count)} ${seeratUnitUr(g)}</span>`
              : `<h3>${g.name}</h3><span class="ar2">${g.ar}</span><span class="qs-seerat-count">${g.count} ${g.unit}</span>`}</span>
          </button>`).join('')}
        </div>
        <div class="qs-seerat-topics" data-folder-results="seerat" style="${String(LibraryState.seeratQuery || '').trim() ? '' : 'display:none'}">
          ${LIBRARY_SEERAT.map(t => `
          <button type="button" onclick="LibraryState.seeratGrade='${t.grade}';libraryOpenSeeratTopic(${t.n})" data-folder-card="seerat" data-num="${t.n}" data-search="${libraryEscape(seeratSearchText(t))}" style="${libraryCardMatches(LibraryState.seeratQuery, t.n, [seeratSearchText(t)]) ? '' : 'display:none'}" class="qs-seerat-topic${ur ? ' rtl' : ''}">
            <span class="num">${ur ? libraryUrNum(t.n) : t.n}</span>
            <span><span class="lbl">${ur ? librarySeeratGradeMeta(t.grade).ar + ' · ' + (t.grade === 'grade1' ? 'کہانی ' : 'موضوع ') + libraryUrNum(t.n) : librarySeeratGradeMeta(t.grade).name + ' &middot; ' + (t.grade === 'grade1' ? 'Story ' : 'Topic ') + t.n}</span><b>${libraryEscape(seeratTitle(t))}</b></span>
          </button>`).join('')}
        </div>
        ${libraryFolderEmpty('seerat')}
      </div>`;
    }
    const meta = librarySeeratGradeMeta(LibraryState.seeratGrade);
    const topics = librarySeeratTopics(LibraryState.seeratGrade);
    if (LibraryState.view === 'seerat-grade') {
      return seeratStyle + `
      <div class="qs-seerat-wrap">
        <div class="qs-seerat-top">${seeratBack('libraryShowSeerat()')}<h1 class="qs-seerat-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? meta.ar : meta.name}</h1></div>
        ${libraryFolderToolbar('seerat')}
        <div class="qs-seerat-hero"><div><div class="ar">سیرت النبی ﷺ</div></div><div class="qs-seerat-pill">${ur ? libraryUrNum(meta.count) + ' ' + seeratUnitUr(meta) : meta.count + ' ' + meta.unit}</div></div>
        <div class="qs-seerat-topics">
          ${topics.map(t => `
          <button type="button" onclick="libraryOpenSeeratTopic(${t.n})" data-folder-card="seerat" data-num="${t.n}" data-search="${libraryEscape(seeratSearchText(t))}" style="${libraryCardMatches(LibraryState.seeratQuery, t.n, [seeratSearchText(t)]) ? '' : 'display:none'}" class="qs-seerat-topic${ur ? ' rtl' : ''}">
            <span class="num">${ur ? libraryUrNum(t.n) : t.n}</span>
            <span><span class="lbl">${ur ? meta.ar + ' · ' + (meta.unit === 'STORIES' ? 'کہانی ' : 'موضوع ') + libraryUrNum(t.n) : meta.name + ' &middot; ' + (meta.unit === 'STORIES' ? 'Story' : 'Topic') + ' ' + t.n}</span><b>${libraryEscape(seeratTitle(t))}</b></span>
          </button>`).join('')}
        </div>
        ${libraryFolderEmpty('seerat')}
      </div>`;
    }
    const topic = topics.find(t => t.n === LibraryState.seeratTopic) || topics[0] || { n: 1, title: '', arabic: '', scene: 'dome', en: [], ur: [], lessonEn: '', lessonUr: '', pointsEn: [], pointsUr: [], questions: [] };
    const tkey = LibraryState.seeratGrade + '-' + topic.n;
    const showLesson = !!LibraryState.seeratShowLesson[tkey];
    const showPoints = !!LibraryState.seeratShowPoints[tkey];
    const paras = (list) => (list || []).map(x => `<p>${libraryEscape(x)}</p>`).join('');
    const tbtn = (onclick, on, inner) => `<button type="button" onclick="${onclick}" aria-pressed="${on ? 'true' : 'false'}" class="flex items-center gap-1.5 px-2 py-2.5 min-h-[44px] text-[14px] font-medium text-[#0E4D45] cursor-pointer bg-transparent border-0 ${on ? 'underline underline-offset-4 font-bold' : ''}">${inner}</button>`;
    return seeratStyle + `
    <div class="qs-seerat-wrap qs-seerat-story">
      <div class="qs-seerat-top">${seeratBack('libraryShowSeeratGrade()')}<h1 class="qs-seerat-title" ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2;text-align:right"' : ''}>${ur ? meta.ar : meta.name}</h1></div>
      ${libraryFolderToolbar('seerat')}
      <div data-library-card="seerat" data-bg="1" data-name="${libraryEscape(topic.title.toLowerCase())}" class="qs-seerat-scard" data-num="${topic.n}" style="background:linear-gradient(to right,rgba(255,255,255,1) 0%,rgba(255,255,255,.96) 42%,rgba(255,255,255,.55) 72%,rgba(255,255,255,0) 100%),url(${LIBRARY_CARD_BG}) top right/128px 142px repeat #fff">
        <div class="qs-taleem-topstrip" style="height:39px;margin:-28px -28px 16px;background:url(${LIBRARY_CARD_TOP}) top left/25px 39px repeat-x"></div>
        ${libraryCopyCardBtn()}
        <div class="text-center pb-4"><img src="${LIBRARY_CARD_LOGO_SRC}" alt="Quranic Skills" class="h-10 sm:h-11 mx-auto object-contain"></div>
        <div class="qs-seerat-kicker">${ur ? meta.ar + ' · ' + (meta.unit === 'STORIES' ? 'کہانی ' : 'موضوع ') + libraryUrNum(topic.n) : meta.name + ' &middot; ' + (meta.unit === 'STORIES' ? 'Story' : 'Topic') + ' ' + topic.n}</div>
        <div class="qs-seerat-namebox"><span ${ur ? 'dir="rtl" style="font-family:\'Jameel Noori Nastaleeq\',\'Noto Nastaliq Urdu\',serif;line-height:2"' : ''}>${libraryEscape(seeratTitle(topic))}</span></div>
        ${ur ? '' : `<div class="qs-seerat-arname" dir="rtl">${libraryEscape(topic.arabic)}</div>`}
        <div class="qs-seerat-picbig">${librarySeeratScene(topic.scene)}</div>
        ${ur ? `<div class="qs-seerat-ur">${paras(topic.ur)}</div>` : `<div class="qs-seerat-en">${paras(topic.en)}</div>`}
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-1 mt-4">
          ${libraryListenHtml('seerat', ur)}
          ${tbtn('libraryToggleSeeratLesson()', showLesson, '<span>' + (ur ? 'سبق' : 'Lesson') + '</span>')}
          ${tbtn('libraryToggleSeeratPoints()', showPoints, '<span>' + (ur ? 'اہم نکات' : 'Main Points') + '</span>')}
        </div>
        ${showLesson ? `<div class="qs-seerat-panelbox">
          <div class="ph">${ur ? 'سبق' : 'LESSON'}</div>
          ${ur ? `<p class="ur">${libraryEscape(topic.lessonUr)}</p>` : `<p>${libraryEscape(topic.lessonEn)}</p>`}
        </div>` : ''}
        ${showPoints ? `<div class="qs-seerat-panelbox">
          <div class="ph">${ur ? 'اہم نکات' : 'MAIN POINTS'}</div>
          ${ur
            ? `<ul class="ur" dir="rtl">${(topic.pointsUr || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`
            : `<ul>${(topic.pointsEn || []).map(t => `<li>${libraryEscape(t)}</li>`).join('')}</ul>`}
        </div>` : ''}
        <h2 class="qs-seerat-qhead" ${ur ? 'dir="rtl" style="text-align:right"' : ''}>${ur ? 'سوالات' : 'Questions'}</h2>
        ${(topic.questions || []).map((q, j) => {
          const open = !!LibraryState.seeratOpenQ[tkey + '-' + j];
          return `<div class="qs-seerat-qitem${open ? ' open' : ''}">
          <button type="button" class="qs-seerat-qbtn${ur ? ' rtl' : ''}" aria-expanded="${open ? 'true' : 'false'}" onclick="libraryToggleSeeratQ(${j})">
            <span class="qn">${ur ? libraryUrNum(j + 1) : j + 1}</span><span ${ur ? 'dir="rtl" style="font-family:\'Noto Naskh Arabic\',serif;font-size:17px;line-height:2"' : ''}>${libraryEscape(ur ? q.qUr : q.qEn)}</span>
            <svg class="chev" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div class="qs-seerat-qans${ur ? ' rtl' : ''}">${libraryEscape(ur ? q.aUr : q.aEn)}</div>
        </div>`;
        }).join('')}
        ${LIBRARY_CARD_STRIP}
      </div>
    </div>`;
  }

  if (LibraryState.view === 'mushaf' || LibraryState.view === 'qaida' || LibraryState.view === 'qaida2' || LibraryState.view === 'ahsanul') {
    const isQaida = LibraryState.view === 'qaida' || LibraryState.view === 'qaida2';
    const isQaida2 = LibraryState.view === 'qaida2';
    const isAhsanul = LibraryState.view === 'ahsanul';
    // Scroll Mushaf (Majid 2026-12-17, preview v2): printed pages stacked
    // vertically like a PDF reader, side bar with page box and zoom.
    // Page images: Taj 16-line print scan on archive.org. Page 1 is our
    // own cover, not the publisher cover. HTML is static (header/input
    // filled by libraryMushafScrollInit) so background re-renders never
    // reset the scroll position.
    if (isAhsanul ? !__ahsanulPagesHtml : isQaida2 ? !__qaida2PagesHtml : isQaida ? !__qaidaPagesHtml : !__mushafPagesHtml) {
    const JUZ_START = [2,21,39,57,75,93,110,129,147,165,182,201,219,236,255,273,291,309,327,344,363,381,399,417,435,453,471,489,509,529];
    const JUZ_NAMES = ['Alif Lam Mim','Sayaqul','Tilka ar-Rusul','Lan Tanalu','Wal Muhsanat','La Yuhibbullah','Wa Iza Samiu','Wa Lau Annana','Qal al-Mala','Wa Aalamu','Yaatazirun','Wa Ma Min Daabbah','Wa Ma Ubarri','Rubama','Subhanallazi','Qal Alam','Iqtaraba','Qad Aflaha','Wa Qalallazina','Amman Khalaqa','Utlu Ma Uhiya','Wa Man Yaqnut','Wa Maliya','Faman Azlam','Ilayhi Yuraddu','Ha Mim','Qal Fama Khatbukum','Qad Sami Allah','Tabarakallazi','Amma'];
    const SURAH_RUNS = [[2,1],[3,2],[47,3],[71,4],[98,5],[117,6],[137,7],[161,8],[170,9],[189,10],[201,11],[214,12],[226,13],[232,14],[237,15],[242,16],[255,17],[266,18],[276,19],[283,20],[291,21],[300,22],[309,23],[317,24],[326,25],[332,26],[341,27],[348,28],[359,29],[366,30],[372,31],[375,32],[378,33],[387,34],[393,35],[398,36],[403,37],[410,38],[414,39],[422,40],[431,41],[436,42],[442,43],[448,44],[450,45],[453,46],[458,47],[461,48],[465,49],[468,50],[470,51],[473,52],[475,53],[477,54],[480,55],[482,56],[486,57],[489,58],[493,59],[496,60],[499,61],[501,62],[502,63],[504,64],[506,65],[508,66],[509,67],[512,68],[514,69],[516,70],[518,71],[520,72],[522,73],[523,74],[525,75],[526,76],[528,77],[529,78],[531,79],[532,80],[533,81],[534,82],[535,83],[536,84],[537,85],[538,87],[539,88],[540,89],[541,90],[542,92],[543,95],[544,97],[545,99],[546,101],[547,105],[548,109],[549,113]];
    const SURAH_NAMES = ['Al-Fatihah','Al-Baqarah','Aal-e-Imran','An-Nisa','Al-Maidah','Al-Anam','Al-Araf','Al-Anfal','At-Taubah','Yunus','Hud','Yusuf','Ar-Rad','Ibrahim','Al-Hijr','An-Nahl','Al-Isra','Al-Kahf','Maryam','Ta-Ha','Al-Anbiya','Al-Hajj','Al-Muminun','An-Nur','Al-Furqan','Ash-Shuara','An-Naml','Al-Qasas','Al-Ankabut','Ar-Rum','Luqman','As-Sajdah','Al-Ahzab','Saba','Fatir','Ya-Sin','As-Saffat','Sad','Az-Zumar','Ghafir','Fussilat','Ash-Shura','Az-Zukhruf','Ad-Dukhan','Al-Jasiyah','Al-Ahqaf','Muhammad','Al-Fath','Al-Hujurat','Qaf','Az-Zariyat','At-Tur','An-Najm','Al-Qamar','Ar-Rahman','Al-Waqiah','Al-Hadid','Al-Mujadila','Al-Hashr','Al-Mumtahanah','As-Saff','Al-Jumuah','Al-Munafiqun','At-Taghabun','At-Talaq','At-Tahrim','Al-Mulk','Al-Qalam','Al-Haqqah','Al-Maarij','Nuh','Al-Jinn','Al-Muzzammil','Al-Muddassir','Al-Qiyamah','Al-Insan','Al-Mursalat','An-Naba','An-Naziat','Abasa','At-Takwir','Al-Infitar','Al-Mutaffifin','Al-Inshiqaq','Al-Buruj','At-Tariq','Al-Ala','Al-Ghashiyah','Al-Fajr','Al-Balad','Ash-Shams','Al-Lail','Ad-Duha','Ash-Sharh','At-Tin','Al-Alaq','Al-Qadr','Al-Bayyinah','Az-Zalzalah','Al-Adiyat','Al-Qariah','At-Takasur','Al-Asr','Al-Humazah','Al-Fil','Quraish','Al-Maun','Al-Kausar','Al-Kafirun','An-Nasr','Al-Masad','Al-Ikhlas','Al-Falaq','An-Nas'];
    const coverHtml = `
        <div class="flex flex-col items-center justify-center text-center px-6" style="height:100%;width:100%;background:linear-gradient(180deg,#F9F8F5,#fff)">
          <img src="${LIBRARY_LOGO_SRC}" alt="Quranic Skills" style="width:min(78vw,340px)" class="object-contain">
          <div class="mt-6 text-[#0E4D45] font-bold" style="font-family:Georgia,serif;font-size:22px">Al-Quran ul Kareem</div>
          <div class="mt-1 text-sm text-[#7A8684]">16 Lines Mushaf</div>
          <div class="mt-10 flex flex-col items-center gap-2 text-[15px] font-semibold text-[#141F1E]">
            <span class="flex items-center gap-2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0E4D45" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>www.quranicskills.com</span>
            <span class="flex items-center gap-2"><svg width="18" height="18" viewBox="0 0 24 24" fill="#0E4D45"><path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.48-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35M12.04 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.9 7c0 5.45-4.45 9.87-9.9 9.87m8.42-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.48-8.41"/></svg>+44 7438 622542</span>
          </div>
        </div>`;
      const headerFor = (pageNum) => {
        if (pageNum === 1) return '<b>Al-Quran ul Kareem</b> &nbsp;·&nbsp; Page 1';
        let juzNum = 1; JUZ_START.forEach((p, i) => { if (pageNum >= p) juzNum = i + 1; });
        let surahNum = 1; SURAH_RUNS.forEach(([p, n]) => { if (pageNum >= p) surahNum = n; });
        return '<b>Juz ' + juzNum + '<span class="hidden sm:inline"> · ' + JUZ_NAMES[juzNum - 1] + '</span></b> · Surah ' + SURAH_NAMES[surahNum - 1] + ' · Page ' + pageNum;
      };
      let pages = '';
      if (isQaida && !isQaida2) {
        // Qaida pages on Cloudflare R2 (w1080 first, w2160 sharp behind).
        // Page 4 is our cover (the PDF page was an oversized logo page).
        // Heights are the rendered page heights at width 720, so every
        // page keeps its true shape - posters and the certificate too.
        const QAIDA_H = [1002,720,717,1000,994,1000,995,1001,1003,998,1001,1000,994,1001,1000,1001,994,1001,1000,1000,1002,1003,998,1002,1000,1001,999,1001,484,745,720];
        const qaidaCover = coverHtml.replace('Al-Quran ul Kareem', 'Al Qaidah Noorania').replace('16 Lines Mushaf', 'Qaida Noorania')
          .replace('text-[15px]', 'text-[13px] sm:text-[15px]')
          .replaceAll('width="18" height="18"', 'width="15" height="15" class="sm:w-[18px] sm:h-[18px]"');
        for (let n = 1; n <= 31; n++) {
          const inner = n === 4 ? qaidaCover :
            '<div class="absolute inset-0 flex items-center justify-center text-sm text-[#7A8684]">Loading page ' + n + '…</div>' +
            '<img data-src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida/p' + n + '-1080.jpg' + '?v=4' + '" data-hi="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida/p' + n + '-2160.jpg' + '?v=4' + '" alt="Qaida Noorania page ' + n + '" draggable="false" decoding="async" class="absolute inset-0 block" style="width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none" onload="libraryMushafImgLoaded(this)" onerror="libraryMushafImgError(this)">';
          pages += '<div id="mushaf-page-' + n + '" data-page="' + n + '" data-header="<b>Qaida Noorania</b> &nbsp;·&nbsp; Page ' + n + '" class="relative bg-white" style="width:min(calc(94% * var(--mushaf-zoom,1)),var(--mushaf-w,820px));aspect-ratio:720/' + QAIDA_H[n - 1] + ';margin:0 auto 14px;box-shadow:0 4px 18px rgba(0,0,0,.15);overflow:hidden">' + inner + '</div>';
        }
        __qaidaPagesHtml = pages;
      } else if (isAhsanul) {
        // Ahsanul Qawaid pages on Cloudflare R2 under ahsanul-qawaid/
        // (w1080 first, w1440 sharp behind), Qamar Apps eBook pages
        // exactly as published, cover branding included. Page 2 is
        // the blank inside page; it stays so the book is complete.
        for (let n = 1; n <= 34; n++) {
          const inner =
            '<div class="absolute inset-0 flex items-center justify-center text-sm text-[#7A8684]">Loading page ' + n + '…</div>' +
            '<img data-src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/ahsanul-qawaid/p' + n + '-1080.jpg" data-hi="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/ahsanul-qawaid/p' + n + '-1440.jpg" alt="Ahsanul Qawaid page ' + n + '" draggable="false" decoding="async" class="absolute inset-0 block" style="width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none" onload="libraryMushafImgLoaded(this)" onerror="libraryMushafImgError(this)">';
          pages += '<div id="mushaf-page-' + n + '" data-page="' + n + '" data-header="<b>Ahsanul Qawaid</b> &nbsp;·&nbsp; Page ' + n + '" class="relative bg-white" style="width:min(calc(94% * var(--mushaf-zoom,1)),var(--mushaf-w,820px));aspect-ratio:1162/1684;margin:0 auto 14px;box-shadow:0 4px 18px rgba(0,0,0,.15);overflow:hidden">' + inner + '</div>';
        }
        __ahsanulPagesHtml = pages;
      } else if (isQaida2) {
        // Part 2 pages on Cloudflare R2 under qaida-english/ (w1080
        // first, w2160 sharp behind), full A4 pages exactly as printed,
        // border watermark included. Own resume/zoom/blur/marks.
        for (let n = 1; n <= 33; n++) {
          const inner =
            '<div class="absolute inset-0 flex items-center justify-center text-sm text-[#7A8684]">Loading page ' + n + '…</div>' +
            '<img data-src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida-english/p' + n + '-1080.jpg" data-hi="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/qaida-english/p' + n + '-2160.jpg" alt="Noorani Qaida with English Instructions page ' + n + '" draggable="false" decoding="async" class="absolute inset-0 block" style="width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none" onload="libraryMushafImgLoaded(this)" onerror="libraryMushafImgError(this)">';
          pages += '<div id="mushaf-page-' + n + '" data-page="' + n + '" data-header="<b>Noorani Qaida with English Instructions</b><br>Page ' + n + '" class="relative bg-white" style="width:min(calc(94% * var(--mushaf-zoom,1)),var(--mushaf-w,820px));aspect-ratio:595/842;margin:0 auto 14px;box-shadow:0 4px 18px rgba(0,0,0,.15);overflow:hidden">' + inner + '</div>';
        }
        __qaida2PagesHtml = pages;
      } else for (let n = 1; n <= 549; n++) {
        const inner = n === 1 ? coverHtml :
          '<div class="absolute inset-0 flex items-center justify-center text-sm text-[#7A8684]">Loading page ' + n + '…</div>' +
          '<img data-src="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/p' + n + '-512.jpg" data-fallback="https://ia600401.us.archive.org/BookReader/BookReaderImages.php?id=16-line-quran-with-large-font-size&itemPath=%2F23%2Fitems%2F16-line-quran-with-large-font-size&server=ia600401.us.archive.org&page=n' + n + '_w512.jpg" data-hi="https://pub-5711d473c42a4a849ad90a10490fd357.r2.dev/p' + n + '-720.jpg" data-hi-fallback="https://ia600401.us.archive.org/BookReader/BookReaderImages.php?id=16-line-quran-with-large-font-size&itemPath=%2F23%2Fitems%2F16-line-quran-with-large-font-size&server=ia600401.us.archive.org&page=n' + n + '_w720.jpg" alt="Mushaf page ' + n + '" draggable="false" decoding="async" class="absolute inset-0 block" style="width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none" onload="libraryMushafImgLoaded(this)" onerror="libraryMushafImgError(this)">';
        pages += '<div id="mushaf-page-' + n + '" data-page="' + n + '" data-header="' + headerFor(n).replace(/"/g, '&quot;') + '" class="relative bg-white" style="width:min(calc(94% * var(--mushaf-zoom,1)),var(--mushaf-w,820px));aspect-ratio:1221/1754;margin:0 auto 14px;box-shadow:0 4px 18px rgba(0,0,0,.15);overflow:hidden">' + inner + '</div>';
      }
      if (!isQaida && !isAhsanul) __mushafPagesHtml = pages;
    }
    const sideBtn = (onclick, label, path) => '<button type="button" onclick="' + onclick + '" title="' + label + '" aria-label="' + label + '" style="width:calc(44px/var(--bz,1));height:calc(44px/var(--bz,1));border:none;border-radius:calc(12px/var(--bz,1));background:transparent;color:#55625C;display:flex;align-items:center;justify-content:center;cursor:pointer"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg></button>';
    // Scroll chevrons, exactly like the Duas side panel (Majid
    // 2026-12-25: they were missing from the Mushaf side bar): a tap
    // turns one page, holding scrolls continuously up or down.
    const holdBtn = (dir, label, path) => '<button type="button" id="mushaf-scroll-' + (dir < 0 ? 'up' : 'down') + '" onpointerdown="libraryMushafHoldStart(' + dir + ',event)" onpointerup="libraryMushafHoldStop(true)" onpointerleave="libraryMushafHoldStop(false)" onpointercancel="libraryMushafHoldStop(false)" oncontextmenu="return false" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();libraryMushafPage(libraryReaderPage()+' + dir + ')}" title="' + label + '" aria-label="' + label + '" style="width:calc(44px/var(--bz,1));height:calc(44px/var(--bz,1));border:none;border-radius:calc(12px/var(--bz,1));background:transparent;color:#55625C;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg></button>';
    return `
    <div class="bg-white flex flex-col" style="position:fixed;inset:0;height:100dvh;width:100vw;z-index:30">
      <div class="relative flex items-center px-2" style="flex:none;z-index:60;background:#fff;padding-top:calc(2px + env(safe-area-inset-top));padding-bottom:2px;min-height:36px">
        <button type="button" onclick="${isQaida ? 'libraryShowQaidaFolders()' : 'libraryShowHome()'}" aria-label="Back" title="Back" class="absolute left-2 w-8 h-8 rounded-[9px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center" style="flex:none;z-index:2"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div id="mushaf-header-text" class="w-full text-center text-[13px] sm:text-[14px] leading-tight text-[#333] truncate" style="padding-left:44px;padding-right:44px${isQaida2 ? ';white-space:normal;line-height:1.3;overflow:visible;text-overflow:clip;font-size:12px;min-width:0;max-width:100%' : ''}"><b>${isAhsanul ? 'Ahsanul Qawaid' : isQaida2 ? 'Noorani Qaida with English Instructions' : isQaida ? 'Qaida Noorania' : 'Al-Quran ul Kareem'}</b></div>
        <div id="mushaf-top-scroll" class="mushaf-top-scroll" role="slider" aria-label="Move page left or right" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="${Math.round(libraryMushafPanRatio() * 100)}" tabindex="0" onpointerdown="libraryMushafPanStart(event)" onpointermove="libraryMushafPanMove(event)" onpointerup="libraryMushafPanEnd()" onpointercancel="libraryMushafPanEnd()" onkeydown="libraryMushafPanKey(event)"><div id="mushaf-top-scroll-thumb" class="mushaf-top-scroll-thumb"></div></div>
      </div>
      ${isAhsanul ? '<div style="flex:none;text-align:center;font-size:10.5px;line-height:1.35;color:#8A938E;background:#fff;padding:0 12px 4px">Ahsanul Qawaid by Qamar Apps · <a href="http://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" style="color:#0E4D45;text-decoration:underline">CC BY-SA 4.0</a> · pages resized</div>' : ''}
      <div class="flex" style="flex:1;min-height:0">
        <div id="mushaf-page-area" data-blurred="${libraryReaderBlurred() ? '1' : ''}" onscroll="libraryMushafScrolled()" style="position:relative;flex:1;min-width:0;overflow:auto;background:#F3F1EC;padding:12px 0 calc(12px + env(safe-area-inset-bottom));user-select:none">
          ${isAhsanul ? __ahsanulPagesHtml : isQaida2 ? __qaida2PagesHtml : isQaida ? __qaidaPagesHtml : __mushafPagesHtml}
        </div>
        <div id="mushaf-side-bar" style="--bz:${libraryPenFabZoom()};transform:${librarySideBarTransform()};position:relative;z-index:60;flex:none;width:clamp(calc(52px/var(--bz,1)),calc(14vw/var(--bz,1)),calc(60px/var(--bz,1)));background:#fff;border-left:1px solid #E8E6DF;display:flex;flex-direction:column;align-items:center;padding:calc(14px/var(--bz,1)) 0 calc(28px/var(--bz,1) + env(safe-area-inset-bottom));gap:calc(6px/var(--bz,1));overflow-y:auto">
          <div id="mushaf-editor-slot" style="margin-top:auto;display:flex;flex-direction:column;align-items:center"></div>
          <div id="mushaf-editor-divider" style="display:none;width:calc(28px/var(--bz,1));border-top:1px solid #ECE9E2;margin:calc(8px/var(--bz,1)) 0"></div>
          <style>#mushaf-page-input::-webkit-outer-spin-button,#mushaf-page-input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}#mushaf-page-area>div{transition:filter .25s ease}#mushaf-page-area[data-blurred="1"]>div{filter:blur(14px)}</style><input id="mushaf-page-input" type="number" min="1" max="${isAhsanul ? 34 : isQaida2 ? 33 : isQaida ? 31 : 549}" value="1" oninput="this.dataset.editing='1'" onblur="this.dataset.editing='';this.value=libraryReaderPage()" onchange="this.dataset.editing='';libraryMushafPage(this.value)" aria-label="Go to page" title="Go to page" style="width:clamp(calc(34px/var(--bz,1)),calc(10vw/var(--bz,1)),calc(44px/var(--bz,1)));text-align:center;padding:calc(7px/var(--bz,1)) 0;border:1px solid #E8E6DF;border-radius:calc(10px/var(--bz,1));font-size:clamp(calc(12px/var(--bz,1)),calc(3.6vw/var(--bz,1)),calc(14px/var(--bz,1)));background:#fff;box-sizing:border-box;-moz-appearance:textfield;appearance:textfield">
          <div style="color:#8A938E;font-size:calc(12px/var(--bz,1));margin-bottom:calc(6px/var(--bz,1));text-align:center;width:100%">${isAhsanul ? 34 : isQaida2 ? 33 : isQaida ? 31 : 549}</div>
          ${holdBtn(-1, 'Previous page (hold to scroll)', '<path d="M6 15l6-6 6 6"/>')}
          ${holdBtn(1, 'Next page (hold to scroll)', '<path d="M6 9l6 6 6-6"/>')}
          <div style="width:calc(28px/var(--bz,1));border-top:1px solid #ECE9E2;margin:calc(8px/var(--bz,1)) 0"></div>
          <button type="button" id="mushaf-eye-btn" onclick="libraryMushafToggleBlur()" title="${libraryReaderBlurred() ? 'Show page' : 'Hide page'}" aria-label="${libraryReaderBlurred() ? 'Show page' : 'Hide page'}" aria-pressed="${libraryReaderBlurred() ? 'true' : 'false'}" style="width:calc(44px/var(--bz,1));height:calc(44px/var(--bz,1));border:none;border-radius:calc(12px/var(--bz,1));background:${libraryReaderBlurred() ? '#0E4D45' : 'transparent'};color:${libraryReaderBlurred() ? '#fff' : '#55625C'};display:flex;align-items:center;justify-content:center;cursor:pointer"><svg width="20" height="20" style="width:calc(20px/var(--bz,1));height:calc(20px/var(--bz,1))" viewBox="0 0 24 24" fill="currentColor">${libraryReaderBlurred() ? LIBRARY_EYE_OFF : LIBRARY_EYE_OPEN}</svg></button>
          ${sideBtn('libraryMushafZoom(0.1)', 'Zoom in', '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M11 8v6M8 11h6"/>')}
          ${sideBtn('libraryMushafZoom(-0.1)', 'Zoom out', '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6"/>')}
        </div>
      </div>
      ${libraryPenButton(true)}
    </div>`;
  }

  if (LibraryState.view === 'juz') {
    const mapping = LIBRARY_JUZ[LibraryState.juz - 1];
    const rows = Object.entries(mapping).map(([n, range]) => {
      const s = LibraryState.data.surahs[Number(n) - 1];
      return `
      <button type="button" onclick="libraryOpenSurah(${s.n})" class="w-full bg-white border border-[#E8E6DF] hover:border-[#0E4D45] rounded-2xl p-4 text-left cursor-pointer transition-colors flex items-center justify-between gap-3">
        <span>
          <span class="block text-sm font-bold text-[#141F1E]">${s.n}. ${libraryEscape(s.en)}</span>
          <span class="block text-xs text-[#8A948F]">Ayahs ${libraryEscape(range)}</span>
        </span>
        <span dir="rtl" class="text-[22px] text-[#0E4D45]" style="font-family:${libraryFontFamily()}">${libraryEscape(s.ar.replace('سُورَةُ ', ''))}</span>
      </button>`;
    }).join('');
    return `
    <div class="p-4 sm:p-6">
      <div class="max-w-3xl mx-auto">
        <button type="button" onclick="libraryShowList()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1 class="text-xl font-bold text-[#141F1E] mt-2">Juz ${LibraryState.juz}</h1>
        <div class="flex flex-col gap-2.5 mt-4">${rows}</div>
        ${credit}
      </div>
    </div>`;
  }

  // Surah view
  const surah = LibraryState.data.surahs[LibraryState.surah - 1];
  const fullMode = LibraryState.nobleMode === 'full';
  // Only build the reading mode being shown: Al-Baqarah has 286 ayahs,
  // so building cards and the flowing page together would waste time
  // and memory on every audio highlight render.
  const ayahCards = fullMode ? '' : surah.ayahs.map((a, i) => {
    const words = libraryWordSpans(libraryAyahHtml(a), i);
    const showTr = !!LibraryState.openTranslation[i];
    const trHtml = !showTr ? '' : (LibraryState.lang === 'ur'
      ? `<div dir="rtl" class="text-center text-[17px] leading-[2.2] text-[#37473F] px-2 pb-4" style="font-family:'Noto Nastaliq Urdu',serif">${libraryEscape(a[2])}</div>`
      : `<div class="text-center text-sm text-[#5C6B66] px-2 pb-4">${libraryEscape(a[1])}</div>`);
    const showTafsir = !!LibraryState.openTafsir[i];
    const tafsirUr = LibraryState.lang === 'ur';
    const tafsirKey = (tafsirUr ? 'ur:' : 'en:') + surah.n;
    const tafsirText = LibraryState.tafsirCache[tafsirKey]
      ? LibraryState.tafsirCache[tafsirKey][surah.n + ':' + (i + 1)] : null;
    const tafsirBody = tafsirUr
      ? String(tafsirText || '').split(/\n+/).map(x => x.trim()).filter(Boolean)
          .map(x => '<p>' + libraryEscape(x) + '</p>').join('')
      : libraryTafsirHtml(tafsirText);
    const tafsirHtml = !showTafsir ? '' : `<div class="library-noble-tafsir" data-tafsir-ayah="${i + 1}"${tafsirUr ? ' dir="rtl" lang="ur" style="text-align:right;font-family:\'Noto Nastaliq Urdu\',serif;font-size:16px;line-height:2.2"' : ''}><h3>${tafsirUr ? 'تفسیر معارف القرآن' : "Tafsir Ma'arif al-Qur'an"}</h3>${LibraryState.tafsirLoading[tafsirKey + ':' + (i + 1)]
      ? '<p>' + (tafsirUr ? 'تفسیر لوڈ ہو رہی ہے…' : 'Loading tafsir…') + '</p>'
      : (tafsirText ? tafsirBody
        : '<p>' + (LibraryState.tafsirError[tafsirKey]
          ? (tafsirUr ? 'تفسیر لوڈ نہیں ہو سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔' : 'Tafsir could not be loaded. Check your internet connection and try again.')
            + '</p><button type="button" onclick="libraryRetryTafsir(' + i + ')" style="min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#0E4D45;color:#fff;font-weight:700;cursor:pointer">' + (tafsirUr ? 'دوبارہ کوشش کریں' : 'Retry') + '</button><p style="display:none">'
          : (tafsirUr ? 'اس آیت کی تفسیر موجود نہیں۔' : 'No tafsir text for this ayah.')) + '</p>')}</div>`;
    const actionBtn = (onclick, icon, label, extraCls) => `
      <button type="button" onclick="${onclick}" style="min-height:40px" class="flex items-center gap-1.5 px-2 rounded-full text-[12.5px] font-semibold cursor-pointer ${extraCls || 'text-[#8A948F]'}">${icon}<span>${label}</span></button>`;
    return `
    <div id="library-ayah-${i}" class="library-noble-ayah ${LibraryState.playing && LibraryState.playingKey === surah.n + ':' + (i + 1) ? 'playing' : ((LibraryState.rangeFrom || LibraryState.rangeTo) ? ((i + 1) >= (LibraryState.rangeFrom || 1) && (i + 1) <= (LibraryState.rangeTo || surah.ayahs.length) ? 'in-range' : 'out-range') : '')}">
      ${i === 0 ? libraryNobleHeaderHtml(surah) : ''}
      <div><span class="inline-block bg-[#E6F2EE] text-[#0E4D45] text-xs font-bold px-3.5 py-1 rounded-full">Ayah ${i + 1}</span></div>
      <div>
      <div dir="rtl" onclick="libraryPlayFrom(${i})" title="Tap to recite from here" class="library-noble-ayah-text text-center text-[#1B2A31] cursor-pointer" style="font-family:${libraryFontFamily()}">${words} ${libraryAyahMarkerHtml(i + 1)}</div>
      ${trHtml}
      ${tafsirHtml}
      <div class="library-noble-actions flex flex-wrap gap-x-5 gap-y-1 mt-2">
        ${actionBtn(`libraryListen(${i})`, LIBRARY_ICONS.listen, LibraryState.lang === 'ur' ? 'سنیں' : 'Listen')}
        ${actionBtn(`libraryToggleTranslation(${i})`, LIBRARY_ICONS.globe, LibraryState.lang === 'ur' ? 'ترجمہ' : 'Translation', showTr ? 'text-[#0E4D45] bg-[#E6F2EE]' : '')}
        ${actionBtn(`libraryToggleTafsir(${i})`, LIBRARY_ICONS.globe, LibraryState.lang === 'ur' ? 'تفسیر' : 'Tafsir', showTafsir ? 'text-[#0E4D45] bg-[#E6F2EE]' : '')}
      </div>
      </div>
    </div>`;
  }).join('');
  const fullTranslation = LibraryState.nobleTranslation;
  const fullSurahHtml = !fullMode ? '' : `
        <div class="library-noble-full-card">
      ${libraryNobleHeaderHtml(surah)}
      <div class="library-full-surah-flow" style="font-family:${libraryFontFamily()}">${surah.ayahs.map((a, i) => {
        const playing = LibraryState.playing && LibraryState.playingKey === surah.n + ':' + (i + 1);
        const inRange = !playing && (LibraryState.rangeFrom || LibraryState.rangeTo) && (i + 1) >= (LibraryState.rangeFrom || 1) && (i + 1) <= (LibraryState.rangeTo || surah.ayahs.length);
        const outRange = !playing && (LibraryState.rangeFrom || LibraryState.rangeTo) && !inRange;
        const words = libraryAyahHtml(a);
        return '<span id="library-ayah-' + i + '" data-full-ayah="' + (i + 1) + '" onclick="libraryPlayFrom(' + i + ')" title="Tap to recite from here" class="library-full-ayah' + (playing ? ' playing' : '') + (inRange ? ' in-range' : '') + (outRange ? ' out-range' : '') + '">' + words + libraryAyahMarkerHtml(i + 1) + '</span> ';
      }).join('')}</div>
      ${fullTranslation === 'off' ? '' : `<div class="library-full-trans"><h3>${fullTranslation === 'ur' ? 'ترجمہ' : 'Translation'}</h3>${surah.ayahs.map((a, i) => {
        const playing = LibraryState.playing && LibraryState.playingKey === surah.n + ':' + (i + 1);
        return '<div data-full-translation="' + (i + 1) + '" class="library-full-tline ' + fullTranslation + (playing ? ' playing' : '') + '"><span class="library-full-tnum">' + (i + 1) + '</span><span>' + libraryEscape(fullTranslation === 'ur' ? a[2] : a[1]) + '</span></div>';
      }).join('')}</div>`}
    </div>`;

  return `
  <div class="p-1 sm:p-6 bg-white min-h-screen">
    <div class="mx-auto" style="max-width:660px">
      <button type="button" onclick="libraryShowList()" aria-label="Back" title="Back" class="w-11 h-11 rounded-[14px] border border-[#E8E6DF] bg-white text-[#0E4D45] cursor-pointer flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      ${`<div class="text-center mt-4 mb-2" style="display:none">
        <div class="text-[11px] font-bold tracking-[0.14em] text-[#B7791F]">SURAH ${surah.n}</div>
        <div dir="rtl" class="text-[42px] leading-[1.7] text-[#0E4D45]" style="font-family:'Scheherazade New',serif">${libraryEscape(surah.ar)}</div>
        <div class="text-sm text-[#5C6B66]">${libraryEscape(surah.en)} · ${libraryEscape(surah.meaning)} · ${surah.ayahs.length} ayahs · ${libraryEscape(surah.rev)}</div>
        ${surah.n !== 1 && surah.n !== 9 ? `<div dir="rtl" class="text-[26px] leading-[2] text-[#1C2B27] mt-2" style="font-family:'Scheherazade New',serif">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : ''}
      </div>`}
      <div class="flex flex-wrap items-center justify-center gap-2 mt-3 mb-4">
        <div class="flex bg-[#EDEBE4] rounded-full p-1" role="tablist" aria-label="Reading mode">
          <button type="button" role="tab" aria-selected="${!fullMode}" onclick="librarySetNobleMode('ayahs')" class="border-0 rounded-full px-4 sm:px-[18px] min-h-[40px] text-sm font-bold cursor-pointer ${!fullMode ? 'bg-[#0E4D45] text-white' : 'bg-transparent text-[#55625C]'}">${LibraryState.lang === 'ur' ? 'آیات' : 'Ayahs'}</button>
          <button type="button" role="tab" aria-selected="${fullMode}" onclick="librarySetNobleMode('full')" class="border-0 rounded-full px-4 sm:px-[18px] min-h-[40px] text-sm font-bold cursor-pointer ${fullMode ? 'bg-[#0E4D45] text-white' : 'bg-transparent text-[#55625C]'}">${LibraryState.lang === 'ur' ? 'مکمل سورت' : 'Full Surah'}</button>
        </div>
        ${fullMode ? `<select aria-label="Translation" onchange="librarySetNobleTranslation(this.value)" class="min-h-[40px] border border-[#E8E6DF] bg-white rounded-lg px-2.5 text-sm font-semibold text-[#141F1E] cursor-pointer">
          <option value="en" ${fullTranslation === 'en' ? 'selected' : ''}>Translation: English</option>
          <option value="ur" ${fullTranslation === 'ur' ? 'selected' : ''}>Translation: Urdu</option>
          <option value="off" ${fullTranslation === 'off' ? 'selected' : ''}>Translation: Off</option>
        </select>` : ''}
      </div>
      <style>.library-player button{transition:transform .08s ease,opacity .08s ease;-webkit-tap-highlight-color:transparent}.library-player button:active{transform:scale(.94);opacity:.85}.library-player .library-share-btn{border-color:rgba(255,255,255,.35);color:#fff;background:transparent}.library-settings-sheet label{display:block;font-size:12px;color:#5C6B66;margin:10px 0 4px}.library-settings-sheet select{width:100%;height:40px;padding:0 10px;border:1px solid #E8E6DF;border-radius:8px;background:#fff;color:#141F1E;font-size:13px;cursor:pointer}
      @media(max-width:640px){.qs-player-wrap{left:8px!important;right:8px!important}.qs-player-bar{padding:7px 6px!important;gap:0!important}.qs-player-bar .qs-quran-seek,.qs-player-bar .qs-quran-stop,.qs-player-settings{width:40px!important;min-width:40px!important;height:44px!important}.qs-player-bar .qs-speed-cycle-quran{min-width:40px!important;height:40px!important;padding:0 2px!important}.qs-player-bar .qs-range-chip{min-width:40px!important;height:40px!important;padding:0 4px!important}}</style>
      <div class="library-player qs-player-wrap fixed z-50">
        ${LibraryState.playerSettingsOpen ? `<div class="library-settings-sheet absolute bottom-[72px] left-0 w-[300px] max-w-[calc(100vw-24px)] max-h-[65vh] overflow-y-auto bg-white text-[#141F1E] border border-[#E8E6DF] rounded-[18px] shadow-[0_12px_36px_rgba(20,31,30,0.18)] p-3.5"><b class="text-[15px]">${LibraryState.lang === 'ur' ? 'ترتیبات' : 'Settings'}</b><label>${LibraryState.lang === 'ur' ? 'قاری' : 'Reciter'}</label><select onchange="librarySetReciter(this.value)"><option value="ar.raadalkurdi" ${LibraryState.reciter === 'ar.raadalkurdi' ? 'selected' : ''}>Raad Al-Kurdi</option><option value="ar.husary" ${LibraryState.reciter === 'ar.husary' ? 'selected' : ''}>Al-Husary</option><option value="ar.minshawi" ${LibraryState.reciter === 'ar.minshawi' ? 'selected' : ''}>Al-Minshawi</option><option value="ar.alafasy" ${LibraryState.reciter === 'ar.alafasy' ? 'selected' : ''}>Alafasy</option><option value="ar.mahermuaiqly" ${LibraryState.reciter === 'ar.mahermuaiqly' ? 'selected' : ''}>Maher Al-Muaiqly</option></select><label>${LibraryState.lang === 'ur' ? 'رفتار' : 'Speed'}</label><button type="button" aria-label="Speed ${LibraryState.audioSpeed}x. Tap to change speed" title="Tap to change speed" onclick="libraryCycleAudioSpeed()" class="qs-speed-cycle qs-speed-cycle-sheet">${LibraryState.audioSpeed}x</button><label>${LibraryState.lang === 'ur' ? 'تکرار' : 'Repeat'}</label><select onchange="librarySetRepeat(this.value)">${[1, 3, 5, 10].map(n => `<option value="${n}" ${LibraryState.repeat === n ? 'selected' : ''}>${n} time${n > 1 ? 's' : ''}</option>`).join('')}</select><label>${LibraryState.lang === 'ur' ? 'ترجمہ' : 'Translation'}</label><select onchange="librarySetLang(this.value)"><option value="en" ${LibraryState.lang === 'en' ? 'selected' : ''}>${LibraryState.lang === 'ur' ? 'انگریزی' : 'English'}</option><option value="ur" ${LibraryState.lang === 'ur' ? 'selected' : ''}>${LibraryState.lang === 'ur' ? 'اردو' : 'Urdu'}</option></select><label>${LibraryState.lang === 'ur' ? 'فونٹ' : 'Font'}</label><select onchange="librarySetFont(this.value)"><option value="A" ${LibraryState.font === 'A' ? 'selected' : ''}>${LibraryState.lang === 'ur' ? 'ایپ فونٹ' : 'App font'}</option><option value="C" ${LibraryState.font === 'C' ? 'selected' : ''}>${LibraryState.lang === 'ur' ? 'مصحف فونٹ' : 'Mushaf font'}</option><option value="D" ${LibraryState.font === 'D' ? 'selected' : ''}>Digital Khatt V2</option></select><label>${LibraryState.lang === 'ur' ? 'تجوید' : 'Tajweed'}</label><select onchange="librarySetTajweed(this.value)"><option value="off" ${!LibraryState.tajweed ? 'selected' : ''}>Off</option><option value="on" ${LibraryState.tajweed ? 'selected' : ''}>On</option></select></div>` : ''}
        ${LibraryState.rangeOpen ? `<div class="library-settings-sheet qs-range-sheet absolute bottom-[72px] left-0 w-[270px] max-w-[calc(100vw-24px)] bg-white text-[#141F1E] border border-[#E8E6DF] rounded-[18px] shadow-[0_12px_36px_rgba(20,31,30,0.18)] p-3.5"><b class="text-[15px]">${LibraryState.lang === 'ur' ? 'آیات کی حد' : 'Ayah range'}</b><div class="flex items-end gap-2 mt-2"><label class="flex-1" style="margin:0">${LibraryState.lang === 'ur' ? 'سے' : 'From'}<input type="number" min="1" max="${surah.ayahs.length}" value="${LibraryState.rangeFrom || ''}" placeholder="1" title="From ayah" onchange="librarySetRange('from', this.value)" class="w-full h-11 px-2.5 mt-1 border border-[#E8E6DF] rounded-[10px] text-[14px] font-bold bg-white text-[#141F1E]"></label><span class="pb-3 text-[#5C6B66] font-bold">–</span><label class="flex-1" style="margin:0">${LibraryState.lang === 'ur' ? 'تک' : 'To'}<input type="number" min="1" max="${surah.ayahs.length}" value="${LibraryState.rangeTo || ''}" placeholder="${surah.ayahs.length}" title="To ayah" onchange="librarySetRange('to', this.value)" class="w-full h-11 px-2.5 mt-1 border border-[#E8E6DF] rounded-[10px] text-[14px] font-bold bg-white text-[#141F1E]"></label></div><div class="flex gap-2 mt-3"><button type="button" onclick="libraryClearRange()" class="flex-1 h-10 rounded-full border border-[#CFE0DA] bg-white text-[#0E4D45] text-[13px] font-bold cursor-pointer">${LibraryState.lang === 'ur' ? 'مکمل سورت' : 'Full Surah'}</button><button type="button" onclick="libraryToggleRange()" class="flex-1 h-10 rounded-full border-0 bg-[#0E4D45] text-white text-[13px] font-bold cursor-pointer">${LibraryState.lang === 'ur' ? 'ٹھیک ہے' : 'Done'}</button></div></div>` : ''}
        <div class="audit-noble-pill qs-player-bar ${LibraryState.playing ? 'audit-noble-pill-playing' : 'audit-noble-pill-idle'}">
          ${LibraryState.playing
            ? `<button type="button" onclick="libraryTogglePause()" class="qs-player-play" title="${LibraryState.paused ? 'Resume' : 'Pause'}">${LibraryState.paused ? '▶' : '❚❚'}</button>`
            : `<button type="button" onclick="libraryPlayAll()" class="qs-player-play" title="Play">▶</button>`}
          ${LibraryState.playing ? `
          <button type="button" aria-label="-10s" title="-10s" onclick="librarySeekQuran(-10)" onpointerdown="libraryHoldSpeedStart('quran')" onpointerup="libraryHoldSpeedEnd('quran')" onpointerleave="libraryHoldSpeedEnd('quran')" onpointercancel="libraryHoldSpeedEnd('quran')" class="qs-quran-seek">${librarySeekIcon(-10, 31)}</button>
          <button type="button" aria-label="+10s" title="+10s" onclick="librarySeekQuran(10)" onpointerdown="libraryHoldSpeedStart('quran')" onpointerup="libraryHoldSpeedEnd('quran')" onpointerleave="libraryHoldSpeedEnd('quran')" onpointercancel="libraryHoldSpeedEnd('quran')" class="qs-quran-seek">${librarySeekIcon(10, 31)}</button>
          <button type="button" aria-label="Speed ${LibraryState.audioSpeed}x. Tap to change speed" title="Tap to change speed" onclick="libraryCycleAudioSpeed()" class="qs-speed-cycle qs-speed-cycle-quran">${LibraryState.audioSpeed}x</button>
          <button type="button" aria-label="Stop" title="Stop" onclick="libraryStopAudio()" class="qs-quran-stop"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2.5"/></svg></button>` : ''}
          <button type="button" aria-label="Ayah range ${LibraryState.rangeFrom || 1} to ${LibraryState.rangeTo || surah.ayahs.length}. Tap to change" title="Ayah range" onclick="libraryToggleRange()" class="qs-range-chip"><span class="qs-range-word">${LibraryState.lang === 'ur' ? 'آیت' : 'Ayah'}</span><span>${LibraryState.rangeFrom || 1}–${LibraryState.rangeTo || surah.ayahs.length}</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          <button type="button" onclick="libraryTogglePlayerSettings()" title="Settings" aria-label="Settings" class="qs-player-settings"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg></button>
        </div>
        </div>
      </div>
      <style>
      .library-noble-scale{container-type:inline-size}.library-noble-page{background:#F9F8F5;border-radius:24px;padding:14px}.library-noble-head{margin:6px 0 18px}.library-noble-band{position:relative;width:100%}.library-noble-band>img{width:100%;display:block}.library-noble-cartouche{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:52%;height:80%;background:#E7F2E4;border:1.5px solid #7FA98A;display:flex;align-items:center;justify-content:center;clip-path:polygon(4% 0,96% 0,100% 50%,96% 100%,4% 100%,0 50%)}.library-noble-cartouche span{font-family:'Scheherazade New',serif;font-size:min(22px,3.85cqw);font-weight:700;color:#12241A;white-space:nowrap;line-height:1.3}.library-noble-bismillah{display:block;margin:26px auto 6px;width:min(46%,330px)}.library-noble-ayah{background:#fff;border:1px solid #E8E6DF;border-radius:20px;box-shadow:0 4px 18px rgba(14,77,69,.06);padding:18px 18px 14px;margin-bottom:14px;transition:background .3s,border-color .3s}.library-noble-ayah:last-child{margin-bottom:0}.library-noble-ayah.playing{background:#FFFBEB;border-color:#E9D9A6}.library-noble-ayah.in-range{background:#EAF4EF;border:2px solid #0E4D45;box-shadow:0 6px 22px rgba(14,77,69,.16)}.library-noble-ayah.out-range{opacity:.45}.library-noble-full-card{background:#fff;border:1px solid #E8E6DF;border-radius:20px;box-shadow:0 4px 18px rgba(14,77,69,.06);padding:18px}.library-noble-ayah-text{font-size:min(36px,5.5cqw);line-height:2}.library-noble-ayah-text [data-library-word]{padding-left:.0625em;padding-right:.0625em}.library-noble-tafsir{background:#F7FAF7;border:1px solid #E8E6DF;border-radius:14px;padding:14px 16px;margin:8px 0 4px;font-size:14.5px;line-height:1.75;color:#37473F}.library-noble-tafsir h3{margin:0 0 8px;color:#0E4D45;font-size:14px}.library-noble-tafsir p{margin:0 0 10px}
      .library-full-surah-flow{direction:rtl;text-align:justify;text-justify:inter-word;font-size:min(32px,4.7cqw);line-height:2.15;color:#1C2B27}
      .library-full-ayah{border-radius:8px;padding:2px 1px;transition:background .3s;cursor:pointer}
      .library-full-ayah.playing{background:#FBE9B7}
      .library-full-ayah.in-range{background:#DDEEE5;border-radius:8px;box-shadow:inset 0 0 0 1.5px #0E4D45}.library-full-ayah.out-range{opacity:.4}
      .library-full-marker{position:relative;display:inline-flex;align-items:center;justify-content:center;height:min(60px,10.5cqw);margin:0 min(4px,.62cqw);color:#C62828;font-size:min(28px,4.9cqw);font-weight:700;line-height:1;vertical-align:middle;font-family:'Scheherazade New',serif}.library-full-marker svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.library-full-marker>span{position:relative;z-index:1;padding-top:3px;letter-spacing:1px;text-shadow:0 0 3px #fff,0 0 3px #fff}
      .library-full-trans{margin-top:22px;border-top:1px solid #E8E6DF;padding-top:14px}
      .library-full-trans h3{margin:0 0 10px;color:#0E4D45;font-size:15px}
      .library-full-tline{display:flex;gap:10px;padding:7px 8px;border-radius:8px;font-size:15px;line-height:1.55;color:#37473F;transition:background .3s}
      .library-full-tline.playing{background:#FBE9B7}
      .library-full-tnum{flex:0 0 28px;height:28px;border-radius:50%;background:#E6F2EF;color:#0E4D45;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:13px}
      .library-full-tline.ur{direction:rtl;text-align:right;font-size:19px;line-height:2;font-family:'Noto Nastaliq Urdu',serif}
      .library-full-tline.ur .library-full-tnum{order:2}
      @media(max-width:640px){.library-noble-page{padding:6px;border-radius:20px}.library-noble-ayah{padding:12px 8px;border-radius:18px;margin-bottom:12px}.library-noble-full-card{padding:12px 8px;border-radius:18px}.library-noble-bismillah{width:46%;margin-top:14px}.library-noble-actions{flex-wrap:nowrap;gap:14px}.library-noble-actions button{white-space:nowrap}}
    </style>
      <div class="library-noble-scale"><div class="pb-28 library-noble-page">
          ${fullMode ? fullSurahHtml : '<div>' + ayahCards + '</div>'}
      </div></div>
      ${credit}
    </div>
  </div>`;
}
// ---------- Library Lesson window (preview v4, 2026-12-22) ----------
// While teaching from any Library folder the teacher updates the
// lesson in a SEPARATE small window: only the Library window is
// shared on Zoom, so the student sees the Mushaf (or Qaida, Duas,
// ...) and never the edit window. Selecting a student opens that
// student's latest lesson for editing; today's substitute students
// are listed too. Unsaved changes stay as a per-student draft
// (localStorage) until Save — closing and reopening continues
// exactly where the teacher left, and the student sees nothing
// until Save.
const LIBRARY_LESSON_DRAFT_KEY = 'qs-library-lesson-drafts-v1';
// Which student's unsaved draft was edited last, per owner. The
// draft structure (Majid 2026-12-24): edit a lesson, close with
// the cross without saving -> amber dot on the Lesson button;
// tap Lesson again -> the same student opens with the same edit
// exactly where it was left; close again without saving -> dot
// stays and reopening resumes again; Save clears the draft, the
// dot and this pointer.
const LIBRARY_LESSON_RESUME_KEY = 'qs-library-lesson-resume-v1';
function libraryLessonResumeMap() {
  try {
    const all = JSON.parse(localStorage.getItem(LIBRARY_LESSON_RESUME_KEY) || '{}');
    return (all && typeof all === 'object') ? all : {};
  } catch (e) { return {}; }
}
function libraryLessonSetResume(studentId) {
  const ownerId = libraryLessonDraftOwnerId();
  if (!ownerId) return;
  const all = libraryLessonResumeMap();
  if (studentId) all[ownerId] = studentId;
  else delete all[ownerId];
  libraryLessonDraftOwnerKeys(ownerId).forEach(k => { if (k !== ownerId) delete all[k]; });
  try { localStorage.setItem(LIBRARY_LESSON_RESUME_KEY, JSON.stringify(all)); } catch (e) {}
}
// Selecting a student is itself resume state (Majid 2026-12-25):
// on mobile he opens the lesson, goes to share the screen, and
// comes back - the same student must still be open, not a blank
// Select student. The pointer is set on selection, before any
// typing. That opened lesson is pending until Save, so the
// amber dot shows for it too - he checked on 2026-12-25 and the
// dot was missing while the lesson sat unsaved in the draft.
function libraryLessonSetResumeStudent(studentId) {
  if (studentId) {
    libraryLessonSetResume(studentId);
    libraryLessonSyncDot();
  }
}
window.libraryLessonSetResumeStudent = libraryLessonSetResumeStudent;
let libraryLessonWindowRef = null;

function libraryLessonCanUse() {
  if (LibraryState.shareMode) return false;
  return ['teacher', 'manager', 'admin'].includes(AppState.authRole);
}
function libraryLessonTeacher() {
  return (typeof getCurrentTeacher === 'function') ? getCurrentTeacher() : null;
}
// Admin opening the Library Lesson (Majid 2026-12-23) sees every
// student in the dropdown; a teacher (and the manager in his
// teacher hat) keeps seeing only his own students, as before.
// Admin previewing a teacher portal is that teacher, not admin.
function libraryLessonIsAdmin() {
  return AppState.authRole === 'admin' && AppState.currentRole === 'admin';
}
function libraryLessonDraftOwnerId() {
  if (libraryLessonIsAdmin()) {
    // Per signed-in admin, not one shared 'admin' bucket: another
    // admin on this device must never open or clear these drafts.
    try {
      const auth = (typeof getAuth === 'function') ? getAuth() : null;
      if (auth && auth.currentUser && auth.currentUser.uid) return 'admin:' + auth.currentUser.uid;
    } catch (e) {}
    return 'admin';
  }
  const teacher = libraryLessonTeacher();
  // Junaid's two hats are one person (group 3): manager record and
  // teacher record share one draft bucket, never two.
  return teacher ? (typeof canonicalTeacherId === 'function'
    ? canonicalTeacherId(teacher) : teacher.id) : null;
}
// Drafts saved before the per-admin owner existed live under the
// plain 'admin' key; that admin still reads and clears his own
// legacy bucket, and nobody else's.
function libraryLessonDraftOwnerKeys(ownerId) {
  if (!ownerId) return [];
  if (ownerId.indexOf('admin:') === 0) return [ownerId, 'admin'];
  // Legacy buckets under either hat's record id still read/clear.
  const ids = (typeof personTeacherIds === 'function')
    ? [...personTeacherIds(ownerId)] : [ownerId];
  return [...new Set([ownerId].concat(ids))];
}
function libraryLessonResumeFor(ownerId) {
  const map = libraryLessonResumeMap();
  for (const k of libraryLessonDraftOwnerKeys(ownerId)) {
    if (map[k]) return map[k];
  }
  return '';
}
function libraryLessonDrafts() {
  try {
    const all = JSON.parse(localStorage.getItem(LIBRARY_LESSON_DRAFT_KEY) || '{}');
    return (all && typeof all === 'object') ? all : {};
  } catch (e) { return {}; }
}
function libraryLessonTeacherDrafts() {
  const ownerId = libraryLessonDraftOwnerId();
  const all = libraryLessonDrafts();
  const out = {};
  // Legacy 'admin' drafts first, this admin's own on top.
  libraryLessonDraftOwnerKeys(ownerId).slice().reverse().forEach(k => {
    if (all[k] && typeof all[k] === 'object') Object.assign(out, all[k]);
  });
  return out;
}
function libraryLessonHasDraft() {
  const drafts = libraryLessonTeacherDrafts();
  const ownerId = libraryLessonDraftOwnerId();
  const resumeId = ownerId ? libraryLessonResumeFor(ownerId) : '';
  if (!Object.keys(drafts).length && !resumeId) return false;
  // Until the students are loaded there is no verified unsaved
  // draft to report, so the dot stays off instead of guessing from
  // raw storage keys. The button is rendered again with the data.
  if (!(AppState.students || []).length) return false;
  // An opened lesson that has not been saved yet is pending work,
  // even before the first edit: closing it (or going off to share
  // the screen) must leave the amber dot on the Lesson button
  // until Save clears the resume pointer (Majid 2026-12-25).
  if (resumeId && AppState.students.some(s => s.id === resumeId)) return true;
  if (!Object.keys(drafts).length) return false;
  // The dot means real unsaved work on a student this teacher can
  // open right now - nothing else. Raw storage keys alone kept the
  // amber dot on forever (Majid 2026-12-24: no lesson opened, dot
  // still there): drafts matching the saved lesson, blank drafts,
  // old untouched prefills, drafts of deleted students, and drafts
  // of students no longer in this teacher's list. Building the
  // window data prunes the stale ones from storage; only a draft
  // that survives that check lights the dot. This runs on every
  // check, not once, because lessons can finish loading after the
  // first render.
  try {
    return libraryLessonWindowData().students.some(s => !!s.draft);
  } catch (e) {
    return false;
  }
}
function libraryLessonSyncDot() {
  const dot = document.getElementById('library-lesson-draft-dot');
  if (dot) dot.style.display = libraryLessonHasDraft() ? 'block' : 'none';
}
// Round icon-only Lesson button, movable like the editor pen and
// smaller than before at 40px like the pen (Majid 2026-12-24):
// drag
// it anywhere, the place is remembered;
// a plain tap still opens the Lesson form.
let libraryLessonBtnDrag = null, libraryLessonBtnSuppressUntil = 0;
function libraryLessonBtnPos() {
  try {
    const p = JSON.parse(localStorage.getItem('qs-library-lesson-btn-pos-v2') || 'null');
    if (p && typeof p.x === 'number' && typeof p.y === 'number') return p;
  } catch (e) {}
  return null;
}
function libraryLessonBtnDown(e) {
  if (libraryLessonBtnDrag) return;
  const b = e.currentTarget, r = b.getBoundingClientRect();
  // Smooth touch drag (Majid 2026-12-24): the button follows the
  // finger through a compositor-only transform, updated in the same
  // pointermove - no left/top layout work and no animation-frame
  // wait, so it never trails behind the finger on mobile. The
  // bottom-anchored default switches to left/top at the exact same
  // place first, and the final place is committed on release.
  libraryLessonBtnDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, startX: r.left, startY: r.top, x: r.left, y: r.top, moved: false, el: b };
  b.classList.add('dragging');
  b.style.left = r.left + 'px';
  b.style.top = r.top + 'px';
  b.style.right = 'auto';
  b.style.bottom = 'auto';
  b.style.transform = 'translate3d(0,0,0)';
  try { b.setPointerCapture(e.pointerId); } catch (err) {}
}
window.libraryLessonBtnDown = libraryLessonBtnDown;
document.addEventListener('pointermove', e => {
  const d = libraryLessonBtnDrag;
  if (!d || e.pointerId !== d.id) return;
  // Latest coalesced point, so a fast finger is followed exactly.
  const pts = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
  const pt = pts.length ? pts[pts.length - 1] : e;
  if (Math.abs(pt.clientX - d.sx) + Math.abs(pt.clientY - d.sy) > 6) d.moved = true;
  d.x = Math.max(4, Math.min(innerWidth - 44, d.startX + (pt.clientX - d.sx)));
  d.y = Math.max(4, Math.min(innerHeight - 44, d.startY + (pt.clientY - d.sy)));
  d.el.style.transform = 'translate3d(' + (d.x - d.startX) + 'px,' + (d.y - d.startY) + 'px,0)';
}, { passive: true });
function libraryLessonBtnUp(e) {
  const d = libraryLessonBtnDrag;
  if (!d || (e && e.pointerId !== undefined && e.pointerId !== d.id)) return;
  d.el.style.left = d.x + 'px';
  d.el.style.top = d.y + 'px';
  d.el.style.transform = '';
  d.el.classList.remove('dragging');
  if (d.moved) {
    try { localStorage.setItem('qs-library-lesson-btn-pos-v2', JSON.stringify({ x: d.x, y: d.y })); } catch (err) {}
    libraryLessonBtnSuppressUntil = Date.now() + 350;
  }
  libraryLessonBtnDrag = null;
}
document.addEventListener('pointerup', libraryLessonBtnUp);
document.addEventListener('pointercancel', libraryLessonBtnUp);
function libraryLessonBtnClick() {
  if (Date.now() < libraryLessonBtnSuppressUntil) return;
  openLibraryLessonWindow();
}
window.libraryLessonBtnClick = libraryLessonBtnClick;
function libraryLessonButtonHtml() {
  if (!libraryLessonCanUse()) return '';
  const p = libraryLessonBtnPos();
  const style = p ? ' style="left:' + Math.max(4, Math.min(innerWidth - 44, p.x)) + 'px;top:' + Math.max(4, Math.min(innerHeight - 44, p.y)) + 'px;right:auto;bottom:auto"' : '';
  return '<button type="button" id="library-lesson-btn" class="library-lesson-btn" onclick="libraryLessonBtnClick()" onpointerdown="libraryLessonBtnDown(event)" title="Lesson" aria-label="Lesson"' + style + '>'
    + kpiFluentIcon('book')
    + '<span id="library-lesson-draft-dot" class="library-lesson-dot" title="Unsaved draft" style="display:'
    + (libraryLessonHasDraft() ? 'block' : 'none') + '"></span></button>';
}
// The Library view open now. This is NOT prefilled into a new lesson
// any more (Majid 2026-12-22: no page number / current lesson filled
// in beforehand when nothing has been added) - it is only kept to
// recognise an old untouched prefill draft and clear it.
function libraryLessonContext() {
  const v = LibraryState.view;
  if (v === 'mushaf') return { heading: 'Al-Quran ul Kareem', current: 'Page ' + LibraryState.mushafPage };
  if (v === 'qaida') return { heading: 'Qaidah Noorania', current: 'Page ' + LibraryState.qaidaPage };
  if (v === 'qaida2') return { heading: 'Noorani Qaida with English Instructions', current: 'Page ' + LibraryState.qaida2Page };
  if (v === 'ahsanul') return { heading: 'Ahsanul Qawaid', current: 'Page ' + LibraryState.ahsanulPage };
  if (v === 'qaida-folders') return { heading: 'Qaidah Noorania', current: '' };
  if (v === 'prophets') return { heading: 'Stories of the Prophets', current: '' };
  if (v === 'prophet-story') return { heading: 'Stories of the Prophets', current: 'Prophet ' + ((LIBRARY_PROPHETS[LibraryState.prophetStory] || {}).name || '') };
  if (v === 'taleem' || v === 'taleem-group') return { heading: 'Taleem-ul-Islam', current: v === 'taleem-group' ? libraryTaleemGroupMeta(LibraryState.taleemGroup).name : '' };
  if (v === 'taleem-topic') { const t = libraryTaleemTopics(LibraryState.taleemGroup).find(x => x.n === LibraryState.taleemTopic); return { heading: 'Taleem-ul-Islam', current: t ? t.title : '' }; }
  if (v === 'seerat' || v === 'seerat-grade') return { heading: 'Seerat-un-Nabi', current: v === 'seerat-grade' ? librarySeeratGradeMeta(LibraryState.seeratGrade).name : '' };
  if (v === 'seerat-topic') { const t = librarySeeratTopics(LibraryState.seeratGrade).find(x => x.n === LibraryState.seeratTopic); return { heading: 'Seerat-un-Nabi', current: t ? t.title : '' }; }
  if (v === 'surah') return { heading: 'Quran with Translation and Tafsir', current: LibraryState.surah ? 'Surah ' + LibraryState.surah : '' };
  if (v === 'juz') return { heading: 'Quran with Translation and Tafsir', current: LibraryState.juz ? 'Juz ' + LibraryState.juz : '' };
  if (v === 'list') return { heading: 'Quran with Translation and Tafsir', current: '' };
  if (v === 'kalimas') return { heading: "Kalima's Lesson", current: 'The Six Kalimas' };
  if (v === 'hadith') return { heading: 'Forty Hadith', current: '' };
  if (v === 'duas') return { heading: "Dua's Lesson", current: 'Daily Duas' };
  if (v === 'wudu') return { heading: 'Method of Wudu', current: LibraryState.wuduTab === 'women' ? 'Women' : 'Men' };
  if (v === 'salah') return { heading: 'Method of Salah', current: LibraryState.salahTab === 'women' ? 'Women' : 'Men' };
  return { heading: 'Library', current: '' };
}
const LIBRARY_LESSON_GENERIC = ['date', 'lesson date', 'day', 'attendance', 'status', 'rating', 'remarks', 'remark', 'note', 'teacher note', 'quick remarks'];
function libraryLessonRealSectionIndex(sections) {
  return (sections || []).findIndex(sec => {
    const h = String((sec && sec.heading) || '').trim().toLowerCase().replace(/[:.]+$/, '');
    return h && !LIBRARY_LESSON_GENERIC.includes(h);
  });
}
// The separate window shows the SAME full Edit Lesson form as the
// Lesson Logger (2026-12-22): Student, the whole Lesson Report with
// every heading/sub-heading, Stars, and More options (colours,
// weights, manual Quick Remarks, Teacher Note) — not a shortened
// form. Drafts therefore carry the full form state.
function libraryLessonDefaultStyle() {
  return {
    headingColor: LESSON_DEFAULT_HEADING_COLOR, bgColor: LESSON_DEFAULT_BG_COLOR,
    titleWeight: LESSON_DEFAULT_TITLE_WEIGHT, headingWeight: LESSON_DEFAULT_HEADING_WEIGHT,
    subheadingWeight: LESSON_DEFAULT_SUBHEADING_WEIGHT
  };
}
function libraryLessonCloneSections(sections) {
  return (sections || []).map(sec => ({
    kind: sec.kind || ((sec.lines || []).every(l => l && l.item != null) ? 'items'
      : ((sec.lines || []).every(l => l && l.text != null) ? 'text' : 'kv')),
    heading: String(sec.heading || ''),
    lines: (sec.lines || []).map(l => ({ ...l }))
  }));
}
function libraryLessonBlankFields() {
  return {
    sections: [{ kind: 'kv', heading: '', lines: [{ label: '', value: '', isNew: false }] }],
    stars: 0, remarks: '', note: '', style: libraryLessonDefaultStyle(),
    // The PKT date this lesson belongs to, stamped when the form
    // opens (group 3 midnight): saving after midnight still logs
    // the class date, not the next day.
    lessonDate: (typeof getPktTodayIso === 'function') ? getPktTodayIso() : ''
  };
}
function libraryLessonFieldsOf(lesson, context) {
  if (!lesson) return libraryLessonBlankFields();
  const sections = libraryLessonCloneSections(savedLessonToLoggerSections(lesson));
  if (!sections.length) sections.push({ kind: 'kv', heading: lessonDisplayTitle(lesson), lines: [{ label: 'Current Lesson', value: '', isNew: false }] });
  const rs = lesson.reportStyle || {};
  const d = libraryLessonDefaultStyle();
  return {
    sections,
    lessonDate: (typeof getPktTodayIso === 'function') ? getPktTodayIso() : (lesson.date || ''),
    stars: Number(lesson.rating) || 0,
    remarks: (lesson.tags || []).join(', '),
    note: lesson.teacherNote || '',
    style: {
      headingColor: rs.headingColor || d.headingColor, bgColor: rs.bgColor || d.bgColor,
      titleWeight: Number(rs.titleWeight) || d.titleWeight,
      headingWeight: Number(rs.headingWeight) || d.headingWeight,
      subheadingWeight: Number(rs.subheadingWeight) || d.subheadingWeight
    }
  };
}
// Drafts saved by the earlier short form (heading/current/previous)
// are carried into the full form, never lost.
function libraryLessonNormalizeDraft(draft, baseline) {
  if (!draft) return null;
  if (Array.isArray(draft.sections)) {
    return {
      sections: libraryLessonCloneSections(draft.sections),
      lessonDate: /^\d{4}-\d{2}-\d{2}$/.test(String(draft.lessonDate || ''))
        ? draft.lessonDate
        : (baseline && baseline.lessonDate) || '',
      stars: Number(draft.stars) || 0,
      remarks: String(draft.remarks || ''), note: String(draft.note || ''),
      style: { ...libraryLessonDefaultStyle(), ...(draft.style || {}) }
    };
  }
  const out = JSON.parse(JSON.stringify(baseline));
  const idx = libraryLessonRealSectionIndex(out.sections);
  if (idx >= 0) {
    const sec = out.sections[idx];
    if (draft.heading != null) sec.heading = String(draft.heading);
    const setLine = (label, value) => {
      if (value == null) return;
      const at = sec.lines.findIndex(l => new RegExp('^' + label, 'i').test(String((l && l.label) || '')));
      if (at >= 0) sec.lines[at].value = String(value);
      else sec.lines.push({ label: label + ' Lesson', value: String(value), isNew: false });
    };
    setLine('Current', draft.current);
    setLine('Previous', draft.previous);
  }
  if (draft.remarks != null) out.remarks = String(draft.remarks);
  if (draft.stars != null) out.stars = Number(draft.stars) || 0;
  return out;
}
// Two field sets are the same lesson when they would save the same
// thing: trimmed sections, remarks as a tag list, trimmed note. A
// draft differing only by spacing or empty lines is already saved.
function libraryLessonCanonicalFields(fields) {
  if (!fields) return '';
  const f = libraryLessonNormalizeDraft(fields, libraryLessonBlankFields()) || fields;
  // isNew flags are bookkeeping, but report style is part of what
  // Save writes: a colour-only change is unsaved work and must keep
  // the draft (and the amber dot) until it is saved.
  const sections = libraryLessonCollectSections(f.sections).map(sec => ({
    heading: sec.heading,
    lines: sec.lines.map(line => {
      // Saved lessons can carry bookkeeping fields on a line that
      // the form never writes; only lesson content decides whether
      // a draft is already saved.
      const out = {};
      ['label', 'value', 'text', 'item'].forEach(key => {
        if (line[key] != null) out[key] = line[key];
      });
      return out;
    })
  }));
  const remarks = [...new Set(String(f.remarks || '').split(/[,\n]+/)
    .map(x => x.trim()).filter(Boolean))].sort().join(', ');
  return JSON.stringify({
    sections,
    stars: Number(f.stars) || 0,
    // Saving with no remarks writes this default tag, so a draft
    // with blank remarks is the same lesson as that saved copy.
    remarks: remarks === 'MashaAllah Good' ? '' : remarks,
    note: String(f.note || '').trim(),
    style: { ...libraryLessonDefaultStyle(), ...(f.style || {}) }
  });
}
// An untouched prefill from the old form: one heading with only a
// Current Lesson line filled by the Library view, nothing typed by
// the teacher. It is not unsaved work, with or without a saved
// lesson behind it.
function libraryLessonIsOldPrefill(rawDraft, draft) {
  if (rawDraft && rawDraft.v === 2) return false;
  if (!draft || Number(draft.stars) || String(draft.remarks || '').trim() || String(draft.note || '').trim()) return false;
  if (rawDraft && !Array.isArray(rawDraft.sections)) {
    return !String(rawDraft.previous || '').trim()
      && !String(rawDraft.remarks || '').trim() && !(Number(rawDraft.stars) || 0);
  }
  const sections = libraryLessonCollectSections(draft.sections);
  if (sections.length !== 1 || sections[0].lines.length !== 1) return false;
  const line = sections[0].lines[0];
  if (!/^current lesson$/i.test(String(line.label || '').trim())) return false;
  // Only the exact Library-view prefill shape counts, so a real
  // one-line lesson typed by the teacher is never thrown away.
  const headings = ['Al-Quran ul Kareem', 'Qaidah Noorania', 'Quran with Translation and Tafsir',
    "Kalima's Lesson", 'Forty Hadith', "Dua's Lesson", 'Method of Wudu', 'Method of Salah',
    'Library', 'Mushaf', 'The Noble Quran', 'Qaida Noorania', 'Ahsanul Qawaid', 'Stories of the Prophets'];
  if (!headings.includes(sections[0].heading)) return false;
  return /^(Page|Surah|Juz) \d+$/.test(String(line.value || '').trim())
    || ['The Six Kalimas', 'Daily Duas', 'Men', 'Women', ''].concat(LIBRARY_PROPHETS.map(p => 'Prophet ' + p.name)).includes(String(line.value || '').trim());
}
function libraryLessonStudentEntry(student, type, meta, context, drafts) {
  const list = getStudentLessonList(student);
  const latest = list.length ? list[0] : (student.lastSabaq || null);
  const todayIso = getPktTodayIso();
  const sessionsToday = (typeof studentSessionsForDate === 'function')
    ? studentSessionsForDate(student, todayIso) : [];
  const lessonsToday = (typeof studentLessonsOnDate === 'function')
    ? studentLessonsOnDate(student, todayIso) : [];
  const nextSessionStart = (typeof lessonSessionStartFor === 'function')
    ? lessonSessionStartFor(student, todayIso) : null;
  // Another class today still has no lesson: this is a new entry for
  // that class, with a blank form and no rating.
  const isNewSession = !!(latest && latest.date === todayIso
    && sessionsToday.length > 1 && lessonsToday.length < sessionsToday.length);
  const baseline = isNewSession ? libraryLessonBlankFields() : libraryLessonFieldsOf(latest, context);
  if (!isNewSession && latest && latest.date !== todayIso) baseline.stars = 0;
  let dateLabel = '';
  if (latest) {
    const parts = lessonViewerDateParts(latest, 'Asia/Karachi');
    dateLabel = parts.weekday && parts.long ? parts.weekday + ', ' + parts.long : (latest.date || '');
  }
  const name = studentFullName(student);
  let draft = libraryLessonNormalizeDraft(drafts[student.id], baseline);
  if (draft) {
    const isPrefill = libraryLessonIsOldPrefill(drafts[student.id], draft);
    // Stars 0 means unset (the form cannot pick 0), so it never
    // makes a draft differ from the saved rating on its own.
    if (!Number(draft.stars)) draft.stars = Number(baseline.stars) || 0;
    const blank = libraryLessonBlankFields();
    blank.stars = Number(draft.stars) || 0;
    const draftKey = libraryLessonCanonicalFields(draft);
    // The form baseline is the newest history entry, but every save
    // path also mirrors the saved lesson into lastSabaq. A draft
    // matching that saved copy is stale even when the two disagree
    // about which lesson is newest.
    const savedKeys = [baseline];
    if (student.lastSabaq && student.lastSabaq !== latest) {
      savedKeys.push(libraryLessonFieldsOf(student.lastSabaq, context));
    }
    if (isPrefill
        || savedKeys.some(fields => draftKey === libraryLessonCanonicalFields(fields))
        || draftKey === libraryLessonCanonicalFields(blank)) draft = null;
  }
  return {
    id: student.id,
    name,
    label: name,
    type,
    canSave: true,
    meta: meta || '',
    latest: (latest && !isNewSession) ? { dateLabel } : null,
    sessionStart: nextSessionStart,
    isNewSession,
    baseline,
    draft
  };
}
function libraryLessonWindowData() {
  const isAdmin = libraryLessonIsAdmin();
  const teacher = isAdmin ? null : libraryLessonTeacher();
  const context = libraryLessonContext();
  const drafts = libraryLessonTeacherDrafts();
  const todayIso = getPktTodayIso();
  const substituteClasses = teacher ? getTeacherClassesForDate(teacher, todayIso).filter(c => c.slot && c.slot.substitutedFrom) : [];
  const substituteIds = new Set(substituteClasses.map(c => c.student.id));
  // Assigned students, students taught in any slot (the weekend
  // teacher's Library Lesson list), and today's covers only — cover
  // access expires with the substitution date.
  const myStudents = (teacher ? getLoggerStudents(teacher, todayIso) : []).filter(s => !substituteIds.has(s.id));
  const seenSub = new Set();
  const substitutes = [];
  substituteClasses.forEach(c => {
    if (seenSub.has(c.student.id)) return;
    seenSub.add(c.student.id);
    substitutes.push(libraryLessonStudentEntry(c.student, 'sub', 'Covering for ' + c.slot.substitutedFrom + ' · Today', context, drafts));
  });
  const mine = myStudents.map(s => libraryLessonStudentEntry(s, 'mine', '', context, drafts));
  // Admin: every student, name order so the long list is easy to scan.
  const all = isAdmin
    ? (AppState.students || []).slice()
        .sort((a, b) => studentFullName(a).localeCompare(studentFullName(b)))
        .map(s => libraryLessonStudentEntry(s, 'mine', '', context, drafts))
    : [];
  const students = isAdmin ? all : mine.concat(substitutes);
  // A student with an unsaved draft stays reachable even when he
  // is no longer in today's list (a substitute covered yesterday):
  // the draft must resume, never strand behind a blank form. The
  // same holds for a lesson only opened, not edited yet - its
  // amber dot must lead back to that same student.
  if (!isAdmin) {
    const listed = new Set(students.map(s => s.id));
    const pendingOwnerId = libraryLessonDraftOwnerId();
    const pendingResumeId = pendingOwnerId ? libraryLessonResumeFor(pendingOwnerId) : '';
    const pendingIds = new Set(Object.keys(drafts));
    // An unsaved draft stays reachable; a mere resume pointer does
    // not keep a student whose cover has expired. (pendingResumeId
    // is still used below to resume a listed student.)
    void pendingResumeId;
    pendingIds.forEach(id => {
      if (listed.has(id)) return;
      const st = (AppState.students || []).find(s => s.id === id);
      if (st) {
        const entry = libraryLessonStudentEntry(st, 'sub', 'Cover ended - draft kept, cannot save', context, drafts);
        entry.canSave = false;
        students.push(entry);
      }
    });
  }
  libraryLessonPruneStaleDrafts(students);
  // Resume structure: reopening the Lesson form lands on the
  // student whose unsaved draft was edited last, with that edit
  // in place. A draft from before this pointer existed still
  // resumes (first draft found). No draft -> blank Select student.
  const ownerId = libraryLessonDraftOwnerId();
  const resumeId = ownerId ? libraryLessonResumeFor(ownerId) : '';
  // The last student opened resumes - with his unsaved edit when
  // there is one, and as the selected student even before typing
  // (screen-share on mobile reloads the app; selection must
  // survive). Only when that student is gone does another
  // student's draft resume instead. Students not loaded yet must
  // never clear the pointer.
  const resumeStudent = students.find(s => s.id === resumeId) || null;
  const selected = resumeStudent || students.find(s => s.draft) || null;
  if (selected && selected.draft && selected.id !== resumeId) libraryLessonSetResume(selected.id);
  else if ((AppState.students || []).length && resumeId && !resumeStudent && !selected) libraryLessonSetResume('');
  return {
    todayLabel: getTodayDateLabelPKT(),
    context,
    students,
    groupLabel: isAdmin ? 'All Students' : 'My Students',
    selectedId: selected ? selected.id : ''
  };
}
// Drafts are kept per teacher + student in localStorage, so closing
// the window (or refreshing the Library) never loses unsaved work.
// A draft equal to the saved lesson is no draft at all.
function libraryLessonSetDraft(studentId, fields) {
  const ownerId = libraryLessonDraftOwnerId();
  if (!ownerId || !studentId || !fields) return;
  const data = libraryLessonWindowData();
  const entry = data.students.find(s => s.id === studentId);
  const clean = libraryLessonNormalizeDraft(fields, entry ? entry.baseline : libraryLessonFieldsOf(null, data.context));
  if (!clean.lessonDate) {
    const existingDraft = libraryLessonTeacherDrafts()[studentId];
    clean.lessonDate = (existingDraft && existingDraft.lessonDate)
      || (typeof getPktTodayIso === 'function' ? getPktTodayIso() : '');
  }
  const all = libraryLessonDrafts();
  if (!all[ownerId] || typeof all[ownerId] !== 'object') all[ownerId] = {};
  const isDraft = !(entry && libraryLessonCanonicalFields(clean) === libraryLessonCanonicalFields(entry.baseline));
  if (!isDraft) delete all[ownerId][studentId];
  // v:2 marks a draft typed in the current form, so a real
  // one-line lesson for a student with no saved lesson yet is
  // never mistaken for an old untouched Library prefill.
  else all[ownerId][studentId] = { ...clean, v: 2 };
  libraryLessonDraftOwnerKeys(ownerId).forEach(k => {
    if (k !== ownerId && all[k] && typeof all[k] === 'object') {
      delete all[k][studentId];
      if (!Object.keys(all[k]).length) delete all[k];
    }
  });
  if (!Object.keys(all[ownerId]).length) delete all[ownerId];
  try { localStorage.setItem(LIBRARY_LESSON_DRAFT_KEY, JSON.stringify(all)); } catch (e) {}
  // The last edited draft is the one reopening resumes. Editing
  // back to the saved lesson ends the draft and the dot, but the
  // student stays selected until Save, so reopening still lands
  // on him instead of a blank Select student.
  if (isDraft) libraryLessonSetResume(studentId);
  libraryLessonSyncDot();
}
// Remove stored drafts that are no longer unsaved work: the entry
// already treats them as no draft (matches the saved lesson, or an
// old untouched prefill), so keeping them only lit the amber dot.
function libraryLessonPruneStaleDrafts(entries) {
  const ownerId = libraryLessonDraftOwnerId();
  if (!ownerId || !entries) return;
  const all = libraryLessonDrafts();
  if (!all[ownerId] || typeof all[ownerId] !== 'object') return;
  let changed = false;
  entries.forEach(entry => {
    if (entry && !entry.draft && all[ownerId][entry.id]) {
      delete all[ownerId][entry.id];
      changed = true;
    }
  });
  // A draft for a student who no longer exists can never be opened
  // or saved, so it must not keep the dot on either.
  if ((AppState.students || []).length) {
    const known = new Set(AppState.students.map(s => s.id));
    Object.keys(all[ownerId]).forEach(id => {
      if (!known.has(id)) {
        delete all[ownerId][id];
        changed = true;
      }
    });
  }
  if (!changed) return;
  if (!Object.keys(all[ownerId]).length) delete all[ownerId];
  try { localStorage.setItem(LIBRARY_LESSON_DRAFT_KEY, JSON.stringify(all)); } catch (e) {}
}
function libraryLessonClearDraft(studentId) {
  // Group 5: clearing is per person. Saving my lesson must never
  // delete another teacher's unsaved draft for the same student
  // (the old code cleared every owner's draft and resume pointer).
  const ownerId = libraryLessonDraftOwnerId();
  if (!ownerId || !studentId) { libraryLessonSyncDot(); return; }
  const keys = libraryLessonDraftOwnerKeys(ownerId);
  const all = libraryLessonDrafts();
  let changed = false;
  keys.forEach(k => {
    if (all[k] && typeof all[k] === 'object' && all[k][studentId]) {
      delete all[k][studentId];
      changed = true;
      if (!Object.keys(all[k]).length) delete all[k];
    }
  });
  if (changed) {
    try { localStorage.setItem(LIBRARY_LESSON_DRAFT_KEY, JSON.stringify(all)); } catch (e) {}
  }
  const resume = libraryLessonResumeMap();
  let resumeChanged = false;
  keys.forEach(k => {
    if (resume[k] === studentId) { delete resume[k]; resumeChanged = true; }
  });
  if (resumeChanged) {
    try { localStorage.setItem(LIBRARY_LESSON_RESUME_KEY, JSON.stringify(resume)); } catch (e) {}
  }
  libraryLessonSyncDot();
}
// Same collection rules as the Lesson Logger: empty headings/lines
// drop out, Dua/Kalima lists save one item per line.
function libraryLessonCollectSections(sections) {
  return (sections || []).map(sec => {
    const heading = String(sec.heading || '').trim();
    const lines = (sec.lines || []).map(line => {
      if (sec.kind === 'text') {
        const text = String(line.text || '').trim();
        return text ? (line.isNew ? { text, isNew: true } : { text }) : null;
      }
      if (sec.kind === 'items') {
        const item = String(line.item || '').trim();
        return item ? (line.isNew ? { item, isNew: true } : { item }) : null;
      }
      const label = String(line.label || '').trim();
      let value = String(line.value || '').trim();
      if (lessonReportListSection(heading, label)) {
        value = value.split(/[\\n,]+/).map(s => s.trim()).filter(Boolean).join('\n');
      }
      if (!value) return null;
      const out = label ? { label, value } : { value };
      if (line.isNew) out.isNew = true;
      return out;
    }).filter(Boolean);
    return heading && lines.length ? { heading, lines } : null;
  }).filter(Boolean);
}
// Save from the separate window: the student's latest lesson becomes
// today's updated lesson with the full form exactly as edited. A
// student with no lesson gets a new one. Attendance already marked
// on the schedule card is kept; with no mark, a lesson saved in
// class counts as Present, as in the logger.
// Group 5 (26a): one save intent keeps one id (the lesson's
// loggedAt) across retries, persisted with the draft, so a slow-net
// retry updates the same entry instead of adding a duplicate. The
// entry is applied locally only after the cloud confirms; edits
// made while a save is in flight queue behind it or stay as draft.
const LIBRARY_LESSON_PENDING_SAVE_KEY = 'qs-library-lesson-pending-save-v1';
let libraryLessonSaveInFlight = {};
let libraryLessonSaveLate = {};
function libraryLessonPendingSaveMap() {
  try {
    const all = JSON.parse(localStorage.getItem(LIBRARY_LESSON_PENDING_SAVE_KEY) || '{}');
    return (all && typeof all === 'object') ? all : {};
  } catch (e) { return {}; }
}
function libraryLessonPendingSaveId(ownerId, student, dateIso, sessionStart) {
  const map = libraryLessonPendingSaveMap();
  const key = ownerId + '|' + student.id;
  const existing = map[key];
  if (existing && existing.date === dateIso
      && String(existing.sessionStart == null ? '' : existing.sessionStart) === String(sessionStart == null ? '' : sessionStart)
      && existing.id) return existing.id;
  let at = Date.now();
  const taken = new Set((student.sabaqHistory || []).map(h => h && h.loggedAt));
  if (student.lastSabaq) taken.add(student.lastSabaq.loggedAt);
  while (taken.has(new Date(at).toISOString())) at++;
  const id = new Date(at).toISOString();
  map[key] = { id, date: dateIso, sessionStart: sessionStart == null ? null : sessionStart };
  try { localStorage.setItem(LIBRARY_LESSON_PENDING_SAVE_KEY, JSON.stringify(map)); } catch (e) {}
  return id;
}
function libraryLessonClearPendingSave(ownerId, studentId) {
  const map = libraryLessonPendingSaveMap();
  if (delete map[ownerId + '|' + studentId]) {
    try { localStorage.setItem(LIBRARY_LESSON_PENDING_SAVE_KEY, JSON.stringify(map)); } catch (e) {}
  }
}
function libraryLessonUpsertEntry(student, entry, replaceKey) {
  if (!student.sabaqHistory) student.sabaqHistory = [];
  let at = student.sabaqHistory.findIndex(h => h && h.loggedAt && h.loggedAt === entry.loggedAt);
  if (at < 0 && replaceKey) at = student.sabaqHistory.findIndex(h => isSameSabaqLesson(h, replaceKey));
  if (at >= 0) student.sabaqHistory[at] = entry;
  else student.sabaqHistory.push(entry);
  if (!student.lastSabaq || String(entry.date) >= String(student.lastSabaq.date || '')
      || student.lastSabaq.loggedAt === entry.loggedAt) student.lastSabaq = entry;
}
async function libraryLessonSaveFromWindow(studentId, fields) {
  const inFlight = libraryLessonSaveInFlight[studentId];
  if (inFlight) {
    // A second save (double tap, or edits made during the first)
    // queues behind the first with its own fields, in order.
    return inFlight.catch(() => null).then(() => libraryLessonSaveFromWindow(studentId, fields));
  }
  const run = libraryLessonSaveFromWindowOnce(studentId, fields);
  libraryLessonSaveInFlight[studentId] = run;
  try { return await run; }
  finally { if (libraryLessonSaveInFlight[studentId] === run) delete libraryLessonSaveInFlight[studentId]; }
}
async function libraryLessonSaveFromWindowOnce(studentId, fields) {
  // A previous write that timed out here may still land in the
  // cloud. Wait for it before writing again, so an older copy can
  // never land after (and overwrite) the retry.
  if (libraryLessonSaveLate[studentId]) {
    const late = await Promise.race([
      libraryLessonSaveLate[studentId].then(v => ({ settled: true, ok: !!v }), () => ({ settled: true, ok: false })),
      new Promise(resolve => setTimeout(() => resolve({ settled: false }), 12000))
    ]);
    if (!late.settled) {
      libraryLessonSetDraft(studentId, fields);
      return { ok: false, error: 'The lesson is still saving on a slow connection. Your draft is kept - wait a moment and tap Save again.' };
    }
    delete libraryLessonSaveLate[studentId];
  }
  const teacher = libraryLessonIsAdmin() ? null : libraryLessonTeacher();
  const ownerId = libraryLessonDraftOwnerId();
  const student = (AppState.students || []).find(s => s.id === studentId);
  if ((!teacher && !libraryLessonIsAdmin()) || !student || !fields || !ownerId) return { ok: false, error: 'Student not found.' };
  const windowEntry = libraryLessonWindowData().students.find(s => s.id === studentId);
  if (!windowEntry) return { ok: false, error: 'This student is not assigned to you.' };
  const lessonDate = /^\d{4}-\d{2}-\d{2}$/.test(String(fields.lessonDate || ''))
      && fields.lessonDate <= getPktTodayIso()
    ? fields.lessonDate : getPktTodayIso();
  if (windowEntry.canSave === false) {
    // Midnight cover (group 3): a draft stamped with the cover date
    // still saves after midnight, while that cover was theirs.
    const coveredThatDay = teacher && typeof getActiveSubstitutions === 'function'
      && getActiveSubstitutions().some(sub => sub.studentId === studentId
        && sameTeacherPerson(sub.substituteTeacherId, teacher)
        && effectiveSubstitutionDate(sub) === lessonDate);
    if (!coveredThatDay) {
      return { ok: false, error: 'The cover for this student has ended, so this draft cannot be saved to them. The draft text stays here - copy it to the assigned teacher or admin.' };
    }
  }
  const sections = libraryLessonCollectSections(fields.sections);
  if (!sections.length) return { ok: false, error: 'Add a heading and lesson detail.' };
  const list = getStudentLessonList(student);
  const latest = list.length ? list[0] : (student.lastSabaq || null);
  const todayIso = lessonDate;
  const sessionStart = (typeof lessonSessionStartFor === 'function')
    ? lessonSessionStartFor(student, todayIso) : null;
  const marked = sessionStart !== null
    ? getAttendanceLogFor(student.id, todayIso, sessionStart)
    : getAttendanceLogFor(student.id, todayIso);
  const sessionsToday = (typeof studentSessionsForDate === 'function')
    ? studentSessionsForDate(student, todayIso) : [];
  const lessonsToday = (typeof studentLessonsOnDate === 'function')
    ? studentLessonsOnDate(student, todayIso) : [];
  const status = (marked && marked.status) || 'Present';
  const tags = String(fields.remarks || '').split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
  const style = { ...libraryLessonDefaultStyle(), ...(fields.style || {}) };
  const sameDayEdit = !!(latest && latest.date === todayIso
    && lessonsToday.length >= Math.max(1, sessionsToday.length));
  const saveId = sameDayEdit && latest.loggedAt
    ? latest.loggedAt
    : libraryLessonPendingSaveId(ownerId, student, todayIso,
        sameDayEdit ? (latest.scheduledStart == null ? sessionStart : latest.scheduledStart) : sessionStart);
  const entry = {
    date: todayIso,
    scheduledStart: sameDayEdit && latest.scheduledStart !== undefined && latest.scheduledStart !== null
      ? latest.scheduledStart : sessionStart,
    teacherId: teacher ? teacher.id : (sameDayEdit && latest.teacherId ? latest.teacherId : ''),
    loggedAt: saveId,
    type: (latest && latest.type) || 'Daily Sabaq',
    surah: '',
    status,
    rating: Number(fields.stars) || 0,
    tags,
    teacherNote: String(fields.note || '').trim(),
    sections
  };
  if (JSON.stringify(style) !== JSON.stringify(libraryLessonDefaultStyle())) entry.reportStyle = style;
  // Cloud first, on a clone: the live record (and its local cache)
  // changes only after the cloud confirms, so a failed save leaves
  // no half-applied lesson for a retry to duplicate.
  let savedOk = false;
  // Transaction merge (group 3): another device's lesson for this
  // student is never overwritten by this save.
  const write = Promise.resolve().then(() => (typeof dbSaveStudentLesson === 'function'
    ? dbSaveStudentLesson(student, entry, sameDayEdit ? sabaqLessonKey(latest) : null)
    : dbSaveStudent(student)));
  const raced = await Promise.race([
    write.then(v => ({ settled: true, ok: !!v }), () => ({ settled: true, ok: false })),
    new Promise(resolve => setTimeout(() => resolve({ settled: false }), 12000))
  ]);
  if (!raced.settled) libraryLessonSaveLate[studentId] = write;
  savedOk = raced.settled && raced.ok;
  if (!savedOk) {
    libraryLessonSetDraft(student.id, fields);
    return { ok: false, error: 'The lesson could not be saved to the cloud. Your draft is kept - check the connection and tap Save again.' };
  }
  // Confirmed: apply the same entry to the live record, preserving
  // any other change that landed while the save was in flight.
  const live = (AppState.students || []).find(s => s.id === studentId) || student;
  libraryLessonUpsertEntry(live, entry, sameDayEdit ? sabaqLessonKey(latest) : null);
  saveToStorage('lms_students', AppState.students);
  libraryLessonClearPendingSave(ownerId, student.id);
  if (!marked && typeof dbSaveAttendanceLog === 'function') {
    dbSaveAttendanceLog({
      // Deterministic id from the save id: a retry writes the same
      // attendance log, never a second one.
      id: 'LOG-LIB-' + String(saveId).replace(/[^A-Za-z0-9]/g, ''),
      studentId: student.id,
      studentName: studentFullName(student),
      teacherId: entry.teacherId || '', teacherName: teacher ? teacher.name : '',
      date: todayIso, scheduledStart: entry.scheduledStart, status,
      passed: (status === 'Present' || status === 'Late') && entry.rating >= 3,
      rating: entry.rating || 0, surah: '', timestamp: Date.now()
    });
  }
  // Edits made while this save was in flight live in the draft and
  // differ from what was just saved: keep them as the draft instead
  // of clearing them away with the saved copy.
  const draftNow = libraryLessonTeacherDrafts()[student.id];
  const draftKept = !!(draftNow
    && libraryLessonCanonicalFields(draftNow) !== libraryLessonCanonicalFields(fields));
  if (!draftKept) libraryLessonClearDraft(student.id);
  else libraryLessonSyncDot();
  showToastNotification('✓ Lesson saved for ' + studentFullName(student) + '.');
  return { ok: true, name: studentFullName(student), draftKept };
}
window.libraryLessonSetDraft = libraryLessonSetDraft;
window.libraryLessonClearDraft = libraryLessonClearDraft;
window.libraryLessonSaveFromWindow = libraryLessonSaveFromWindow;

function libraryLessonWindowHtml(data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Log Lesson</title><style>
*{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
body{background:#fff;color:#17302b;min-height:100vh;display:flex;flex-direction:column}
.p-head{padding:18px 22px 14px;display:flex;align-items:flex-start;justify-content:space-between;flex:none;cursor:grab;touch-action:none;user-select:none}
.p-head:active{cursor:grabbing}
.p-head h2{font-size:19px;font-weight:800;display:flex;align-items:center;gap:9px}
.dot{width:9px;height:9px;border-radius:50%;background:#d97706;flex:none;display:none}
.dot.on{display:block}
.p-head .sub{color:#7a8a85;font-size:13px;margin-top:3px}
.x{width:34px;height:34px;border-radius:50%;border:0;background:#f1f4f2;color:#40534e;font-size:16px;cursor:pointer;flex:none}
.p-body{padding:4px 22px 18px;overflow-y:auto;flex:1;min-height:0}
.student{display:flex;align-items:center;gap:12px;background:#f9f8f5;border:1px solid #e8e6df;border-radius:16px;padding:10px 14px;margin-bottom:14px}
.avatar{width:40px;height:40px;border-radius:50%;background:#0e4d45;color:#fff;display:grid;place-items:center;font-weight:800;font-size:16px;flex:none}
.student select{display:none}
.student-btn{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:transparent;font-size:15px;font-weight:700;color:#17302b;cursor:pointer;font-family:inherit;text-align:left;padding:2px 0}
.student-btn .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.student-btn .nm.ph{color:#9db0a9;font-weight:600}
.student-btn .chev{width:26px;height:26px;border-radius:50%;background:#fff;border:1px solid #e8e6df;display:grid;place-items:center;color:#0e4d45;flex:none;transition:transform .18s}
.student-btn .chev svg{width:13px;height:13px}
.student-btn.open .chev{transform:rotate(180deg)}
.student-list{position:fixed;background:#fff;border:1px solid #e8e6df;border-radius:20px;box-shadow:0 22px 48px rgba(18,42,37,.22);padding:8px;z-index:50;display:none;box-sizing:border-box}
.student-list.open{display:block}
.student-search{display:flex;align-items:center;gap:9px;background:#f9f8f5;border:1px solid #e8e6df;border-radius:14px;padding:0 13px;height:42px;margin-bottom:6px}
.student-search svg{width:16px;height:16px;color:#9db0a9;flex:none}
.student-search input{flex:1;min-width:0;border:0;background:transparent;outline:none;font-size:14px;font-family:inherit;color:#17302b}
.student-items{max-height:262px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#d8e2dd transparent}
.student-group{font-size:11px;font-weight:800;color:#9db0a9;padding:8px 10px 3px;letter-spacing:.04em;text-transform:uppercase}
.student-item{width:100%;display:flex;align-items:center;gap:11px;border:0;background:transparent;border-radius:14px;padding:8px 10px;cursor:pointer;font-family:inherit;text-align:left}
.student-item:hover{background:#f4f7f5}
.student-item .av{width:36px;height:36px;border-radius:50%;background:#0e4d45;color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;flex:none}
.student-item .av.soft{background:#e7efec;color:#0e4d45}
.student-item .nm{flex:1;min-width:0;font-size:14.5px;font-weight:700;color:#17302b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.student-item .tick{width:22px;height:22px;border-radius:50%;background:#0e4d45;color:#fff;display:none;place-items:center;flex:none}
.student-item .tick svg{width:12px;height:12px}
.student-item.sel{background:#eef5f2}
.student-item.sel .tick{display:grid}
.student-empty{padding:14px 10px;font-size:13px;color:#7a8a85;text-align:center}
.no-student .dim{opacity:.45;pointer-events:none}
.err{display:none;background:#FDECEA;border:1px solid #F3C2BE;border-radius:13px;padding:9px 13px;font-size:13px;color:#8A1F16;font-weight:700;margin-bottom:12px}
.err.on{display:block}
.sec{border:1px solid #e8e6df;border-radius:16px;padding:14px 16px 12px;margin-bottom:12px;position:relative;background:#fff}
.sec .del{position:absolute;top:10px;right:10px;width:28px;height:28px;border-radius:50%;border:0;background:transparent;color:#b3c0bb;font-size:15px;cursor:pointer}
.sec .del:hover{background:#f1f4f2;color:#40534e}
.heading{width:calc(100% - 34px);border:0;background:transparent;outline:none;resize:none;overflow:hidden;font-family:inherit;font-size:15px;font-weight:800;color:#0e4d45;line-height:1.4;padding:0;margin-bottom:4px}
.row{display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-top:1px solid #f0eee7}
.row:first-of-type{border-top:0}
.row textarea{border:0;background:transparent;font-size:14px;color:#17302b;outline:none;font-family:inherit;padding:2px 0;resize:none;overflow:hidden;line-height:1.5}
.row .lab{width:118px;flex:none;color:#7a8a85;font-weight:600;overflow-wrap:anywhere}
.row .colon{color:#b3c0bb;flex:none;padding-top:2px}
.row .val{flex:1;min-width:0;width:100%;font-weight:600;overflow-wrap:anywhere}
::placeholder{color:#b3c0bb;font-weight:500}
.linedel{flex:none;width:24px;height:24px;border:0;border-radius:50%;background:transparent;color:#b3c0bb;font-size:14px;cursor:pointer}
.linedel:hover{background:#f1f4f2;color:#40534e}
.addrow{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 14px}
.secadd{margin-top:8px}
.addbtn{border:1px dashed #c9d6d0;background:#fff;color:#0e4d45;border-radius:999px;padding:7px 14px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit}
.stars{display:flex;align-items:center;gap:4px;padding:2px 2px 14px}
.stars button{border:0;background:none;font-size:26px;line-height:1;color:#d8e2dd;cursor:pointer;padding:2px}
.stars button.on{color:#e8a33d}
details.more{border:1px solid #e8e6df;background:#f9f8f5;border-radius:16px;padding:14px 16px}
details.more summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700;color:#0e4d45}
details.more summary::-webkit-details-marker{display:none}
details.more .chev{color:#7a8a85}
.opt-body{padding-top:14px}
.opt-sec{background:#fff;border:1px solid #E8E6DF;border-radius:16px;padding:16px 18px;margin-bottom:12px}
.opt-sec:last-child{margin-bottom:0}
.opt-sec h5{margin:0 0 14px;font-size:11px;letter-spacing:.12em;color:#7A8A85;font-weight:800}
.opt-grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.opt-lbl{display:block;font-size:13px;font-weight:700;color:#40534E;margin-bottom:9px}
.swatches{display:flex;gap:10px}
.sw{width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.12);cursor:pointer;position:relative;padding:0;flex:none}
.sw.sel{box-shadow:0 0 0 2px #fff,0 0 0 4px #0E4D45}
.sw.sel::after{content:"✓";position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:15px;font-weight:800}
.sw.light.sel::after{color:#0E4D45}
.preview{border:1px solid #E8E6DF;border-radius:12px;padding:13px 16px;margin-top:14px}
.pv-t{font-size:17px}.pv-h{font-size:12px;letter-spacing:.08em;margin-top:6px}
.pv-s{font-size:13.5px;margin-top:4px;color:#40534E}.pv-s b{font-weight:600;color:#141F1E}
.wrow{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:12px;margin-bottom:10px}
.wrow:last-child{margin-bottom:0}.wrow .opt-lbl{margin:0}
.seg{display:flex;background:#F1F4F2;border-radius:999px;padding:3px;gap:2px}
.seg button{flex:1;border:0;background:transparent;border-radius:999px;padding:7px 2px;font-size:12.5px;color:#40534E;cursor:pointer;white-space:nowrap;font-family:inherit}
.seg button.sel{background:#0E4D45;color:#fff;font-weight:700}
.note-lbl{margin-top:14px}
input[type=text],textarea.note{width:100%;border:1px solid #D8E2DD;border-radius:12px;padding:11px 13px;font-size:14px;color:#17302B;background:#fff;outline:none;font-family:inherit}
textarea.note{height:74px;resize:none}
.p-foot{border-top:1px solid #e8e6df;padding:14px 22px;display:flex;justify-content:flex-end;gap:20px;align-items:center;background:#fff;flex:none}
.cancel{font-weight:700;color:#40534e;background:none;border:0;font-size:14px;cursor:pointer;font-family:inherit}
.save{background:#0e4d45;color:#fff;border:0;border-radius:999px;padding:12px 26px;font-weight:800;font-size:14.5px;cursor:pointer;font-family:inherit}
.save:active{transform:scale(.98)}.save:disabled{opacity:.45;cursor:default}
@media(max-width:520px){.p-head{padding:15px 16px 12px}.p-body{padding:2px 12px 14px}.p-foot{padding:12px 16px}.row{display:grid;grid-template-columns:1fr auto;grid-template-areas:"lab x" "val val";column-gap:8px;row-gap:1px;padding:8px 0}.row-nolab{grid-template-areas:"val x"}.row .lab{grid-area:lab;width:auto;min-width:0;font-size:12.5px}.row .colon{display:none}.row .val{grid-area:val;width:100%;font-size:14px;line-height:1.55}.linedel{grid-area:x}.sec{padding:12px 14px 10px}.opt-grid2{grid-template-columns:1fr}.wrow{grid-template-columns:78px 1fr}.seg button{font-size:11px}}
</style></head><body>
<div class="p-head" id="dragHead"><div><h2><span id="pTitle">Log Lesson</span><span class="dot" id="draftDot" title="Unsaved draft"></span></h2>
<div class="sub" id="pSub"></div></div>
<button class="x" id="closeBtn" aria-label="Close">×</button></div>
<div class="p-body" id="formBody">
<div class="student"><span class="avatar" id="studentAvatar">?</span><select id="student" aria-label="Student"></select><button type="button" class="student-btn" id="studentBtn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select student"><span class="nm ph" id="studentBtnName">Select student</span><span class="chev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></button></div>
<div class="student-list" id="studentList" role="listbox"><div class="student-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="text" id="studentSearch" placeholder="Search student…" aria-label="Search student"></div><div class="student-items" id="studentItems"></div></div>
<div class="dim">
<div class="err" id="errBox"></div>
<div id="sections"></div>
<div class="stars" id="stars"><button type="button" aria-label="1 star">★</button><button type="button" aria-label="2 stars">★</button><button type="button" aria-label="3 stars">★</button><button type="button" aria-label="4 stars">★</button><button type="button" aria-label="5 stars">★</button></div>
<details class="more" id="moreOptions">
<summary>More options <span class="chev">›</span></summary>
<div class="opt-body">
<div class="opt-sec"><h5>REPORT COLOURS</h5>
<div class="opt-grid2">
<div><div class="opt-lbl">Heading colour</div><div class="swatches" id="headingSwatches"></div></div>
<div><div class="opt-lbl">Lesson background</div><div class="swatches" id="bgSwatches"></div></div>
</div>
<div class="preview" id="optPreview" style="display:none"><div class="pv-t" id="pvTitle">Lesson</div><div class="pv-h" id="pvHeading"></div><div class="pv-s"><span id="pvSub"></span> &nbsp;<b id="pvValue"></b></div></div>
</div>
<div class="opt-sec"><h5>REPORT WEIGHTS</h5><div id="weightRows"></div></div>
<div class="opt-sec"><h5>REMARKS</h5>
<label class="opt-lbl" for="remarks">Quick Remarks</label>
<input type="text" id="remarks" placeholder="Write remarks… e.g. MashaAllah Good">
<label class="opt-lbl note-lbl" for="note">Teacher Note <span>(optional)</span></label>
<textarea class="note" id="note" placeholder="Write a note about this lesson…"></textarea>
</div>
</div>
</details>
</div>
</div>
<div class="p-foot"><button class="cancel" id="cancelBtn">Cancel</button>
<button class="save" id="saveBtn" disabled>Save Lesson</button></div>
<script>var DATA=${json};
var HOST=(window.opener&&window.opener.libraryLessonSetDraft)?window.opener:((window.parent&&window.parent!==window)?window.parent:null);
var $=function(id){return document.getElementById(id);};
var cur=null;
var HEADING_COLORS=["#0E4D45","#0d4d2e","#b26e12","#334E4B"];
var BG_COLORS=["#FFFFFF","#F9F8F5","#E8EFEE","#F7EFD8"];
var WEIGHTS=[[400,"Regular"],[500,"Medium"],[600,"Semi-bold"],[700,"Bold"],[800,"Extra Bold"]];
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function clone(o){return JSON.parse(JSON.stringify(o));}
function entry(){return DATA.students.find(function(s){return s.id===$("student").value;})||null;}
function blankFields(){return{sections:[{kind:"kv",heading:"",lines:[{label:"",value:"",isNew:false}]}],stars:0,remarks:"",note:"",style:{headingColor:"#0E4D45",bgColor:"#FFFFFF",titleWeight:800,headingWeight:800,subheadingWeight:400}};}
function grow(el){el.style.height="auto";var h=el.scrollHeight;if(h>0)el.style.height=(h+Math.max(0,el.offsetHeight-el.clientHeight))+"px";}
function growAll(){[].forEach.call(document.querySelectorAll("textarea[data-grow]"),grow);}
function renderSections(){
  var html=cur.sections.map(function(sec,i){
    var lines=sec.lines.map(function(line,j){
      var tail='<button type="button" class="linedel" data-action="remove-line" data-i="'+i+'" data-j="'+j+'" aria-label="Remove line">×</button>';
      if(sec.kind==="text"||sec.kind==="items"){
        var key=sec.kind==="text"?"text":"item";
        return '<div class="row row-nolab"><textarea rows="1" data-grow class="val" data-field="'+key+'" data-i="'+i+'" data-j="'+j+'" placeholder="'+(sec.kind==="text"?"What was taught":"One item")+'">'+esc(line[key]||"")+'</textarea>'+tail+'</div>';
      }
      return '<div class="row">'
        +'<textarea rows="1" data-grow class="lab" data-field="label" data-i="'+i+'" data-j="'+j+'" placeholder="Label">'+esc(line.label||"")+'</textarea>'
        +'<span class="colon">:</span>'
        +'<textarea rows="1" data-grow class="val" data-field="value" data-i="'+i+'" data-j="'+j+'" placeholder="Value">'+esc(line.value||"")+'</textarea>'
        +tail+'</div>';
    }).join("");
    return '<div class="sec"><button type="button" class="del" data-action="remove-section" data-i="'+i+'" aria-label="Remove section">×</button>'
      +'<textarea rows="1" data-grow class="heading" data-heading="'+i+'" placeholder="Heading">'+esc(sec.heading||"")+'</textarea>'
      +lines
      +'<div class="secadd"><button type="button" class="addbtn" data-action="add-line-sec" data-i="'+i+'">+ Sub-heading</button></div></div>';
  }).join("");
  $("sections").innerHTML=html+'<div class="addrow"><button type="button" class="addbtn" data-action="add-section">+ Heading</button></div>';
  growAll();requestAnimationFrame(growAll);setTimeout(growAll,120);
}
function setStars(n){
  cur.stars=n;
  [].forEach.call($("stars").querySelectorAll("button"),function(b,i){b.classList.toggle("on",i<n);});
}
function renderOptions(){
  $("headingSwatches").innerHTML=HEADING_COLORS.map(function(c){
    return '<button type="button" class="sw'+(cur.style.headingColor===c?" sel":"")+'" data-hcolor="'+c+'" style="background:'+c+'" aria-label="Heading colour"></button>';
  }).join("");
  $("bgSwatches").innerHTML=BG_COLORS.map(function(c){
    return '<button type="button" class="sw light'+(cur.style.bgColor===c?" sel":"")+'" data-bcolor="'+c+'" style="background:'+c+'" aria-label="Lesson background"></button>';
  }).join("");
  var rows=[["Title","titleWeight"],["Heading","headingWeight"],["Sub-heading","subheadingWeight"]];
  $("weightRows").innerHTML=rows.map(function(r){
    return '<div class="wrow"><div class="opt-lbl">'+r[0]+'</div><div class="seg">'
      +WEIGHTS.map(function(w){return '<button type="button" class="'+(cur.style[r[1]]===w[0]?"sel":"")+'" data-wlevel="'+r[1]+'" data-weight="'+w[0]+'">'+w[1]+'</button>';}).join("")
      +'</div></div>';
  }).join("");
  syncPreview();
}
function syncPreview(){
  var st=entry();
  var sec=cur.sections.find(function(s){return (s.heading||"").trim();});
  var line=sec?sec.lines.find(function(l){return ((l.label||"")+(l.value||"")+(l.text||"")+(l.item||"")).trim();}):null;
  $("pvTitle").textContent=st?st.name+" — Lesson":"Lesson";
  $("pvTitle").style.color=cur.style.headingColor;
  $("pvTitle").style.fontWeight=cur.style.titleWeight;
  $("pvHeading").textContent=sec?sec.heading.trim().toUpperCase():"";
  $("pvHeading").style.color=cur.style.headingColor;
  $("pvHeading").style.fontWeight=cur.style.headingWeight;
  $("pvSub").textContent=line&&line.label?line.label.trim():"";
  $("pvSub").style.fontWeight=cur.style.subheadingWeight;
  $("pvValue").textContent=line?String(line.value||line.text||line.item||"").trim():"";
  // No dummy sample: with nothing added there is no preview at all;
  // once the teacher adds a lesson, the preview shows only that.
  $("optPreview").style.display=(sec||line)?"":"none";
  $("optPreview").style.background=cur.style.bgColor;
}
function refreshDraft(){
  var st=entry();
  // The header dot belongs to the selected student only. With no
  // student selected it stays off, even when another student has
  // a real unsaved draft (Majid 2026-12-24).
  $("draftDot").classList.toggle("on",!!(st&&st.draft));
}
function draftKey(fields){
  var sections=(fields.sections||[]).map(function(sec){
    var lines=(sec.lines||[]).map(function(line){
      var out={};
      ["label","value","text","item"].forEach(function(key){
        var value=String(line[key]==null?"":line[key]).trim();
        if(key==="value"&&(/dua|kalima/i.test(String(sec.heading||""))||/^(duas|kalimas)$/i.test(String(line.label||"").trim()))){
          value=value.split(/[\\n,]+/).map(function(x){return x.trim();}).filter(Boolean).join("\\n");
        }
        if(value)out[key]=value;
      });
      return Object.keys(out).length?out:null;
    }).filter(Boolean);
    var heading=String(sec.heading||"").trim();
    return heading&&lines.length?{heading:heading,lines:lines}:null;
  }).filter(Boolean);
  var remarks=String(fields.remarks||"").split(/[,\\n]+/).map(function(x){return x.trim();}).filter(Boolean).sort().join(", ");
  return JSON.stringify({sections:sections,stars:Number(fields.stars)||0,
    remarks:remarks==="MashaAllah Good"?"":remarks,note:String(fields.note||"").trim(),
    style:fields.style||{}});
}
function markDraft(){
  var st=entry();if(!st||!cur)return;
  var current=clone(cur),baseline=clone(st.baseline);
  if(!Number(current.stars))current.stars=Number(baseline.stars)||0;
  st.draft=draftKey(current)===draftKey(baseline)?null:clone(cur);
  refreshDraft();
  try{
    // Always through SetDraft: an unchanged form deletes any
    // draft but keeps the selected student for reopening.
    // ClearDraft here also wiped the resume pointer, so closing
    // after only selecting a student reopened blank.
    if(HOST&&HOST.libraryLessonSetDraft)HOST.libraryLessonSetDraft(st.id,clone(cur));
  }catch(e){}
}
function flushDraft(){
  // Mobile screen-share switches apps and can reload the page:
  // whatever is on screen right now is the draft, even if the
  // last keystrokes never fired an input event (keyboard
  // composition). Sync the visible fields, then save the draft.
  try{
    if(!entry()||!cur)return;
    [].forEach.call(document.querySelectorAll("#sections textarea"),function(t){
      if(t.dataset.heading!=null&&cur.sections[Number(t.dataset.heading)])cur.sections[Number(t.dataset.heading)].heading=t.value;
      else if(t.dataset.field&&cur.sections[Number(t.dataset.i)]&&cur.sections[Number(t.dataset.i)].lines[Number(t.dataset.j)])cur.sections[Number(t.dataset.i)].lines[Number(t.dataset.j)][t.dataset.field]=t.value;
    });
    cur.remarks=$("remarks").value;cur.note=$("note").value;
    markDraft();
  }catch(e){}
}
window.__flushLessonDraft=flushDraft;
window.addEventListener("pagehide",flushDraft);
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")flushDraft();});
function syncStudentBtn(){
  var st=entry(),nm=$("studentBtnName");
  nm.textContent=st?st.label:"Select student";
  nm.classList.toggle("ph",!st);
}
function closeStudentList(){
  $("studentList").classList.remove("open");
  $("studentBtn").classList.remove("open");
  $("studentBtn").setAttribute("aria-expanded","false");
}
function renderStudentItems(filter){
  var html="",shown=0,idx=0;
  [[DATA.groupLabel||"My Students",DATA.students.filter(function(s){return s.type!=="sub";})],
   ["Substitute Students",DATA.students.filter(function(s){return s.type==="sub";})]].forEach(function(g){
    var inner=g[1].filter(function(s){return !filter||s.label.toLowerCase().indexOf(filter)!==-1;}).map(function(s){
      shown++;
      var sel=$("student").value===s.id;
      return '<button type="button" class="student-item'+(sel?" sel":"")+'" data-student="'+esc(s.id)+'" role="option" aria-selected="'+sel+'">'
        +'<span class="av'+(idx++%2===1?" soft":"")+'">'+esc((s.label||"?").trim().charAt(0).toUpperCase())+'</span>'
        +'<span class="nm">'+esc(s.label)+'</span>'
        +'<span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span></button>';
    }).join("");
    if(inner)html+='<div class="student-group">'+g[0]+"</div>"+inner;
  });
  $("studentItems").innerHTML=html||'<div class="student-empty">No match</div>';
  [].forEach.call($("studentItems").querySelectorAll("[data-student]"),function(b){
    b.onclick=function(e){
      e.stopPropagation();
      $("student").value=b.getAttribute("data-student");
      closeStudentList();
      loadStudent();
    };
  });
}
function positionStudentList(){
  var list=$("studentList"),r=$("studentBtn").closest(".student").getBoundingClientRect();
  var vw=window.innerWidth,vh=window.innerHeight,margin=8;
  var width=Math.min(r.width,vw-margin*2);
  list.style.width=width+"px";
  list.style.left=Math.min(Math.max(margin,r.left),vw-margin-width)+"px";
  var below=vh-r.bottom-margin-8,above=r.top-margin-8;
  var flip=below<240&&above>below;
  $("studentItems").style.maxHeight=Math.min(262,Math.max(120,(flip?above:below)-64))+"px";
  list.style.visibility="hidden";list.classList.add("open");
  var lh=list.offsetHeight;
  list.style.top=(flip?Math.max(margin,r.top-8-lh):Math.min(r.bottom+8,vh-margin-lh))+"px";
  list.style.visibility="";
}
$("studentBtn").onclick=function(e){
  e.stopPropagation();
  if($("studentList").classList.contains("open")){closeStudentList();return;}
  $("studentSearch").value="";
  renderStudentItems("");
  $("studentBtn").classList.add("open");
  $("studentBtn").setAttribute("aria-expanded","true");
  positionStudentList();
  if(window.innerWidth>640)$("studentSearch").focus();
};
$("studentList").addEventListener("click",function(e){e.stopPropagation();});
$("studentSearch").addEventListener("input",function(){
  renderStudentItems(this.value.trim().toLowerCase());
  positionStudentList();
});
document.addEventListener("click",closeStudentList);
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeStudentList();});
window.addEventListener("resize",function(){if($("studentList").classList.contains("open"))positionStudentList();});
function loadStudent(){
  var st=entry();
  syncStudentBtn();
  $("errBox").classList.remove("on");
  if(!st){
    cur=blankFields();
    $("formBody").classList.add("no-student");
    $("studentAvatar").textContent="?";
    $("pTitle").textContent="Log Lesson";
    document.title="Log Lesson";
    $("pSub").textContent=DATA.todayLabel;
    $("saveBtn").textContent="Save Lesson";
    $("saveBtn").disabled=true;
    $("remarks").value="";$("note").value="";
    renderSections();setStars(0);renderOptions();refreshDraft();
    return;
  }
  cur=clone(st.draft||st.baseline);
  try{if(HOST&&HOST.libraryLessonSetResumeStudent)HOST.libraryLessonSetResumeStudent(st.id);}catch(e){}
  $("formBody").classList.remove("no-student");
  $("studentAvatar").textContent=(st.name||"?").trim().charAt(0).toUpperCase()||"?";
  $("pTitle").textContent=st.latest?"Edit Lesson":"Log Lesson";
  document.title=st.latest?"Edit Lesson":"Log Lesson";
  $("pSub").textContent=st.latest?st.latest.dateLabel:DATA.todayLabel;
  $("saveBtn").textContent=st.canSave===false?"Cover ended":(st.latest?"Save Changes":"Save Lesson");
  $("saveBtn").disabled=st.canSave===false;
  if(st.canSave===false){$("errBox").textContent="The cover for this student has ended. This draft is kept for copying, but it cannot be saved to this student.";$("errBox").classList.add("on");}
  $("remarks").value=cur.remarks||"";
  $("note").value=cur.note||"";
  renderSections();setStars(Number(cur.stars)||0);renderOptions();refreshDraft();
}
$("sections").addEventListener("input",function(e){
  var t=e.target;if(!entry())return;
  if(t.dataset.heading!=null)cur.sections[Number(t.dataset.heading)].heading=t.value;
  else if(t.dataset.field)cur.sections[Number(t.dataset.i)].lines[Number(t.dataset.j)][t.dataset.field]=t.value;
  else return;
  grow(t);syncPreview();markDraft();
});
$("sections").addEventListener("click",function(e){
  if(!entry())return;
  var b=e.target.closest("[data-action]");if(!b)return;
  var i=Number(b.dataset.i),j=Number(b.dataset.j);
  var focusSec=-1;
  if(b.dataset.action==="add-section")cur.sections.push({kind:"kv",heading:"",lines:[{label:"",value:"",isNew:false}]});
  else if(b.dataset.action==="remove-section")cur.sections.splice(i,1);
  else if(b.dataset.action==="add-line-sec"){
    if(!cur.sections.length)cur.sections.push({kind:"kv",heading:"",lines:[]});
    // The button inside a heading adds the sub-heading to that same heading.
    focusSec=i;
    var sec=cur.sections[focusSec];
    sec.lines.push(sec.kind==="text"?{text:"",isNew:false}:sec.kind==="items"?{item:"",isNew:false}:{label:"",value:"",isNew:false});
  }
  else if(b.dataset.action==="remove-line")cur.sections[i].lines.splice(j,1);
  if(!cur.sections.length)cur.sections.push({kind:"kv",heading:"",lines:[{label:"",value:"",isNew:false}]});
  renderSections();syncPreview();markDraft();
  if(focusSec>=0){
    var secEl=document.querySelectorAll("#sections .sec")[focusSec];
    var rows=secEl?secEl.querySelectorAll(".row"):[];
    var firstField=rows.length?rows[rows.length-1].querySelector("textarea"):null;
    if(firstField)firstField.focus();
  }
});
$("stars").onclick=function(e){
  if(!entry())return;
  var btns=[].slice.call($("stars").querySelectorAll("button"));
  var at=btns.indexOf(e.target);if(at<0)return;
  setStars(at+1);markDraft();
};
$("remarks").addEventListener("input",function(){if(!entry())return;cur.remarks=this.value;markDraft();});
$("note").addEventListener("input",function(){if(!entry())return;cur.note=this.value;markDraft();});
document.addEventListener("click",function(e){
  if(!entry())return;
  var t=e.target;
  if(t.dataset.hcolor){cur.style.headingColor=t.dataset.hcolor;renderOptions();markDraft();}
  else if(t.dataset.bcolor){cur.style.bgColor=t.dataset.bcolor;renderOptions();markDraft();}
  else if(t.dataset.wlevel){cur.style[t.dataset.wlevel]=Number(t.dataset.weight);renderOptions();markDraft();}
});
$("student").onchange=loadStudent;
var closeWin=function(){flushDraft();if(window.frameElement&&HOST&&HOST.libraryLessonOverlayClose)HOST.libraryLessonOverlayClose();else window.close();};
$("closeBtn").onclick=closeWin;$("cancelBtn").onclick=closeWin;
var savingLesson=false;
function setSavingUI(on){
  savingLesson=on;
  [].forEach.call(document.querySelectorAll("#formBody input,#formBody textarea,#formBody button,#formBody select,#studentBtn,#closeBtn,#cancelBtn"),function(el){el.disabled=on;});
}
$("saveBtn").onclick=function(){
  if(savingLesson)return;
  var st=entry();if(!st||!cur)return;
  var has=cur.sections.some(function(sec){
    return (sec.heading||"").trim()&&sec.lines.some(function(l){return String(l.value||l.text||l.item||"").trim();});
  });
  if(!has){$("errBox").textContent="Add a heading and lesson detail.";$("errBox").classList.add("on");return;}
  var savedFields=clone(cur);
  setSavingUI(true);
  $("saveBtn").disabled=true;$("saveBtn").textContent="Saving...";
  var done=function(res){
    if(res&&res.ok){
      st.baseline=clone(savedFields);
      if(res.draftKept||JSON.stringify(cur)!==JSON.stringify(savedFields)){
        // Newer edits arrived during the save: they stay as draft.
        st.draft=clone(cur);markDraft();refreshDraft();
        setSavingUI(false);$("saveBtn").disabled=false;$("saveBtn").textContent="Save Changes";
        $("errBox").textContent="Lesson saved. Your newer edits are kept as a draft - tap Save Changes to save them too.";
        $("errBox").classList.add("on");
        return;
      }
      st.draft=null;refreshDraft();$("saveBtn").textContent="Saved ✓";setTimeout(closeWin,450);
    }
    else{setSavingUI(false);$("saveBtn").disabled=false;$("saveBtn").textContent="Save";$("errBox").textContent=(res&&res.error)||"Could not save. Your draft is kept - keep the Library window open and try again.";$("errBox").classList.add("on");}
  };
  try{
    var res=HOST&&HOST.libraryLessonSaveFromWindow?HOST.libraryLessonSaveFromWindow(st.id,clone(savedFields)):null;
    if(res&&typeof res.then==="function")res.then(done,function(){done(null);});
    else done(res);
  }catch(e){done(null);}
};
var dragging=false;
$("dragHead").addEventListener("pointerdown",function(e){
  if(e.target.closest("button"))return;
  dragging=true;
  try{if(HOST&&HOST.libraryLessonOverlayDragStart)HOST.libraryLessonOverlayDragStart(e.screenX,e.screenY);}catch(err){}
  e.preventDefault();
});
window.addEventListener("pointermove",function(e){
  if(!dragging)return;
  try{if(HOST&&HOST.libraryLessonOverlayDragMove)HOST.libraryLessonOverlayDragMove(e.screenX,e.screenY);}catch(err){}
});
window.addEventListener("pointerup",function(){
  if(!dragging)return;dragging=false;
  try{if(HOST&&HOST.libraryLessonOverlayDragEnd)HOST.libraryLessonOverlayDragEnd();}catch(err){}
});
(function init(){
  var mine=DATA.students.filter(function(s){return s.type!=="sub";});
  var subs=DATA.students.filter(function(s){return s.type==="sub";});
  var opts=function(list){return list.map(function(s){
    return '<option value="'+esc(s.id)+'">'+esc(s.label)+"</option>";
  }).join("");};
  $("student").innerHTML='<option value="">Select student</option>'
    +(mine.length?'<optgroup label="'+esc(DATA.groupLabel||"My Students")+'">'+opts(mine)+"</optgroup>":"")
    +(subs.length?'<optgroup label="Substitute Students">'+opts(subs)+"</optgroup>":"");
  // Resume: an unsaved draft reopens on its own student with the
  // edit in place; with no draft this stays blank Select student.
  $("student").value=(DATA.selectedId&&DATA.students.some(function(s){return s.id===DATA.selectedId;}))?DATA.selectedId:"";
  loadStudent();
})();
<\/script></body></html>`;
}


// Lesson panel resize from all four sides and corners (Majid
// 2026-12-22): the panel moves by its header and grows/shrinks by
// dragging any edge; the size and place are remembered.
// ---------- Library one screen + Lesson overlay ----------
// Majid 2026-12-22: the 2/3 split screens and the Left/Center/Right
// align option are removed - the Library is one screen again, so a
// second Mushaf can never open beside the first. Any saved split
// layout from the short-lived split build is cleared.
try { localStorage.removeItem('qs-library-layout-v1'); } catch (e) {}
// Lesson overlay over the Library (approved preview v3): the full
// Edit Lesson form in an iframe over the right side, so the teacher
// keeps teaching from the page underneath.
let libraryLessonOverlayDrag = null;
function libraryLessonOverlayApplyPos(overlay) {
  try {
    const pos = JSON.parse(localStorage.getItem('qs-lesson-clean-pos-library') || 'null');
    if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') return;
    const w = Math.min(innerWidth - 16, pos.w || 620);
    const h = Math.min(innerHeight - 16, pos.h || Math.max(420, innerHeight - 72));
    overlay.style.width = w + 'px';
    overlay.style.height = h + 'px';
    overlay.style.left = Math.max(4, Math.min(innerWidth - w - 4, pos.x)) + 'px';
    overlay.style.top = Math.max(4, Math.min(innerHeight - h - 4, pos.y)) + 'px';
    overlay.style.right = 'auto';
    overlay.style.bottom = 'auto';
    overlay.classList.add('positioned');
  } catch (e) {}
}
function libraryLessonOverlayDragStart(screenX, screenY) {
  const overlay = document.getElementById('library-lesson-overlay');
  if (!overlay) return;
  const r = overlay.getBoundingClientRect();
  libraryLessonOverlayDrag = { sx: screenX, sy: screenY, x: r.left, y: r.top, w: r.width, h: r.height };
  overlay.classList.add('positioned');
  overlay.style.width = r.width + 'px';
  overlay.style.height = r.height + 'px';
  overlay.style.left = r.left + 'px';
  overlay.style.top = r.top + 'px';
  overlay.style.right = 'auto';
  overlay.style.bottom = 'auto';
}
function libraryLessonOverlayDragMove(screenX, screenY) {
  const overlay = document.getElementById('library-lesson-overlay');
  if (!overlay || !libraryLessonOverlayDrag) return;
  const d = libraryLessonOverlayDrag;
  const x = Math.max(4, Math.min(innerWidth - d.w - 4, d.x + screenX - d.sx));
  const y = Math.max(4, Math.min(innerHeight - Math.min(d.h, innerHeight - 8) - 4, d.y + screenY - d.sy));
  overlay.style.left = x + 'px';
  overlay.style.top = y + 'px';
  d.cx = x; d.cy = y;
}
function libraryLessonOverlayDragEnd() {
  if (!libraryLessonOverlayDrag) return;
  const overlay = document.getElementById('library-lesson-overlay');
  if (overlay) {
    const r = overlay.getBoundingClientRect();
    try { localStorage.setItem('qs-lesson-clean-pos-library', JSON.stringify({ x: r.left, y: r.top, w: r.width, h: r.height })); } catch (e) {}
  }
  libraryLessonOverlayDrag = null;
}
window.libraryLessonOverlayDragStart = libraryLessonOverlayDragStart;
window.libraryLessonOverlayDragMove = libraryLessonOverlayDragMove;
window.libraryLessonOverlayDragEnd = libraryLessonOverlayDragEnd;
function libraryLessonOverlayClose() {
  const overlay = document.getElementById('library-lesson-overlay');
  const scrim = document.getElementById('library-lesson-scrim');
  // Closing by scrim tap or the Lesson button toggle must keep
  // the unsaved edit exactly like the cross does.
  try {
    const frame = overlay && overlay.querySelector('iframe');
    if (frame && frame.contentWindow && frame.contentWindow.__flushLessonDraft) frame.contentWindow.__flushLessonDraft();
  } catch (e) {}
  if (overlay) overlay.remove();
  if (scrim) scrim.remove();
  libraryLessonSyncDot();
}
window.libraryLessonOverlayClose = libraryLessonOverlayClose;
function libraryLessonOverlayOpen() {
  if (!libraryLessonCanUse()) return;
  if (document.getElementById('library-lesson-overlay')) { libraryLessonOverlayClose(); return; }
  const scrim = document.createElement('div');
  scrim.id = 'library-lesson-scrim';
  scrim.onclick = libraryLessonOverlayClose;
  const overlay = document.createElement('aside');
  overlay.id = 'library-lesson-overlay';
  overlay.className = 'library-lesson-overlay side-right';
  overlay.setAttribute('aria-label', 'Edit Lesson');
  const frame = document.createElement('iframe');
  frame.title = 'Edit Lesson';
  frame.srcdoc = libraryLessonWindowHtml(libraryLessonWindowData());
  overlay.appendChild(frame);
  lessonResizeAddHandles(overlay);
  document.body.appendChild(scrim);
  document.body.appendChild(overlay);
  libraryLessonOverlayApplyPos(overlay);
  requestAnimationFrame(() => { scrim.classList.add('open'); overlay.classList.add('open'); });
}
window.libraryLessonOverlayOpen = libraryLessonOverlayOpen;

function openLibraryLessonWindow() {
  libraryLessonOverlayOpen();
}
window.openLibraryLessonWindow = openLibraryLessonWindow;


// Library picture data (Duas/Wudu/Salah, about 3.4 MB of images) lives in
// library-data.js and loads only when one of those folders is opened, so
// the first LMS open does not download it. Added 2026-12-22 for speed.
let __libraryDataState = 'idle';
function libraryDataReady() { return __libraryDataState === 'ready'; }
function loadLibraryDataOnce() {
  if (__libraryDataState === 'loading' || __libraryDataState === 'ready') return;
  __libraryDataState = 'loading';
  const s = document.createElement('script');
  s.src = 'library-data.js?v=2ff610be52';
  const timer = setTimeout(function () {
    if (__libraryDataState === 'loading') { __libraryDataState = 'error'; if (typeof renderApp === 'function') renderApp(); }
  }, 25000);
  s.onload = function () {
    clearTimeout(timer);
    const d = window.__LIBRARY_DATA__ || {};
    LIBRARY_DUAS = d.LIBRARY_DUAS || [];
    LIBRARY_WUDU_MEN = d.LIBRARY_WUDU_MEN || [];
    LIBRARY_WUDU_WOMEN = d.LIBRARY_WUDU_WOMEN || [];
    LIBRARY_SALAH_MEN = d.LIBRARY_SALAH_MEN || [];
    LIBRARY_SALAH_WOMEN = d.LIBRARY_SALAH_WOMEN || [];
    __libraryDataState = LIBRARY_DUAS.length ? 'ready' : 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  s.onerror = function () {
    clearTimeout(timer);
    __libraryDataState = 'error';
    if (typeof renderApp === 'function') renderApp();
  };
  document.head.appendChild(s);
}
function libraryRetryLibraryData() {
  __libraryDataState = 'idle';
  loadLibraryDataOnce();
  if (typeof renderApp === 'function') renderApp();
}
window.libraryRetryLibraryData = libraryRetryLibraryData;
window.loadLibraryDataOnce = loadLibraryDataOnce;
window.libraryDataReady = libraryDataReady;

// Library-only fonts (Digital Khatt stylesheet alone is ~700 KB) load
// the first time the Library opens, not on every LMS open. The salary
// slip carries its own Barlow link, so Barlow is not loaded here either.
let _libraryFontsLoaded = false;
function ensureLibraryFonts() {
  if (_libraryFontsLoaded || typeof document === 'undefined') return;
  _libraryFontsLoaded = true;
  [
    'digital-khatt.css',
    'https://fonts.googleapis.com/css2?family=Scheherazade+New:wght@400;700&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap',
    'https://fonts.cdnfonts.com/css/jameel-noori-nastaleeq'
  ].forEach(function (href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  });
}
window.ensureLibraryFonts = ensureLibraryFonts;
function renderQuranLibraryView() {
  // Returning after leaving with paused audio: reopen the paused
  // view (the nav tap reset it to home) so Resume/Stop are visible.
  if (libraryAudioRestoreView && LibraryState.view === 'home'
      && ((LibraryState.playing && LibraryState.paused)
        || (typeof __libraryListen !== 'undefined' && __libraryListen.state === 'paused'))) {
    const r = libraryAudioRestoreView;
    libraryAudioRestoreView = null;
    LibraryState.view = r.view;
    if (r.surah) LibraryState.surah = r.surah;
    if (r.juz) LibraryState.juz = r.juz;
    LibraryState.prophetStory = r.prophetStory;
    LibraryState.taleemGroup = r.taleemGroup;
    LibraryState.taleemTopic = r.taleemTopic;
    LibraryState.seeratGrade = r.seeratGrade;
    LibraryState.seeratTopic = r.seeratTopic;
  }
  if (!LIBRARY_NOBLE_ENABLED && ['list', 'surah', 'juz'].includes(LibraryState.view)) LibraryState.view = 'home';
  ensureLibraryFonts();
  try { localStorage.removeItem('qs-library-layout-v1'); } catch (e) {}
  if (document.body) {
    delete document.body.dataset.libraryAlign;
    delete document.body.dataset.libraryLessonSide;
    delete document.body.dataset.libraryPanes;
  }
  const folderGate = (views, ready, state, load, retry, label) => {
    if (!views.includes(LibraryState.view) || ready()) return null;
    if (state() === 'idle') load();
    if (state() === 'error') {
      return '<div class="p-4 sm:p-6 bg-white min-h-screen"><div class="max-w-3xl mx-auto pt-16 text-center">'
        + '<p class="text-sm font-bold text-[#141F1E]">' + label + ' could not be loaded.</p>'
        + '<p class="text-xs text-[#5C6B66] mt-1">Please check your connection and try again.</p>'
        + '<button type="button" onclick="' + retry + '()" style="min-height:40px" class="mt-4 px-5 py-2.5 text-xs font-bold rounded-full bg-[#0E4D45] text-white cursor-pointer">Retry</button>'
        + '<button type="button" onclick="libraryShowHome()" style="min-height:40px" class="mt-4 ml-2 px-5 py-2.5 text-xs font-bold rounded-full border border-[#CFE0DA] bg-white text-[#0E4D45] cursor-pointer">Back</button>'
        + '</div></div>' + libraryLessonButtonHtml();
    }
    return '<div class="p-4 sm:p-6 bg-white min-h-screen"><div class="max-w-3xl mx-auto pt-16 text-center text-[#5C6B66] text-sm font-semibold">Loading\u2026</div></div>' + libraryLessonButtonHtml();
  };
  const gate = folderGate(['taleem', 'taleem-group', 'taleem-topic'], libraryTaleemReady, () => __taleemDataState, loadTaleemDataOnce, 'libraryRetryTaleemData', 'Taleem-ul-Islam')
    || folderGate(['seerat', 'seerat-grade', 'seerat-topic'], librarySeeratReady, () => __seeratDataState, loadSeeratDataOnce, 'libraryRetrySeeratData', 'Seerat-un-Nabi')
    || folderGate(['duas', 'wudu', 'salah'], libraryDataReady, () => __libraryDataState, loadLibraryDataOnce, 'libraryRetryLibraryData', 'This folder');
  if (gate) return gate;
  return renderQuranLibraryViewInner() + librarySidePanel() + libraryLessonButtonHtml();
}
window.renderQuranLibraryView = renderQuranLibraryView;
window.LibraryState = LibraryState;
window.loadQuranData = loadQuranData;

