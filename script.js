// ── Index all videos with flat position + back-refs ──────────────────────────
let _i = 0;
SECTIONS.forEach(sec => {
  sec.videos.forEach(v => {
    v._idx = _i++;
    v._section = sec.title;
    v._sec = sec;
  });
});
const ALL   = SECTIONS.flatMap(s => s.videos);
const TOTAL = ALL.length;

// ── State ─────────────────────────────────────────────────────────────────────
let cur = Math.min(parseInt(localStorage.getItem('rubik_step') || '0', 10), TOTAL - 1);
if (isNaN(cur) || cur < 0) cur = 0;

const collapsedSecs = new Set();
let drawerIsOpen = false;

// ── Storage helpers ───────────────────────────────────────────────────────────
const isDone   = i => localStorage.getItem('rubik_c_' + i) === '1';
const setDone  = (i, v) => v
  ? localStorage.setItem('rubik_c_' + i, '1')
  : localStorage.removeItem('rubik_c_' + i);
const doneCount = () => { let n = 0; for (let i = 0; i < TOTAL; i++) if (isDone(i)) n++; return n; };

// ── Build a section+video nav list into any container ────────────────────────
function buildNavList(container) {
  container.innerHTML = '';

  SECTIONS.forEach((sec, si) => {
    const vids      = sec.videos;
    const allDone   = vids.every(v => isDone(v._idx));
    const hasActive = vids.some(v => v._idx === cur);
    const collapsed = collapsedSecs.has(si);

    // Section header
    const hdr = document.createElement('div');
    hdr.className = 'sec-header' +
      (collapsed  ? ' collapsed' : '') +
      (allDone    ? ' done'      : '') +
      (hasActive  ? ' active'    : '');
    hdr.innerHTML =
      `<span class="sec-num">${String(si + 1).padStart(2, '0')}</span>` +
      `<span class="sec-label">${sec.title}</span>` +
      `<span class="sec-toggle">▾</span>`;
    hdr.addEventListener('click', () => {
      collapsedSecs.has(si) ? collapsedSecs.delete(si) : collapsedSecs.add(si);
      refreshNav();
    });

    // Video list
    const list = document.createElement('div');
    list.className = 'sec-vids' + (collapsed ? ' collapsed' : '');

    vids.forEach(v => {
      const active = v._idx === cur;
      const done   = isDone(v._idx);
      const row    = document.createElement('div');
      row.className = 'vid-row' + (active ? ' active' : '') + (done ? ' done' : '');
      row.innerHTML =
        `<span class="vid-dot"></span>` +
        `<span class="vid-name">${v.title}</span>` +
        `<span class="vid-num">${v._idx + 1}</span>`;
      row.addEventListener('click', () => {
        goTo(v._idx);
        if (drawerIsOpen) closeDrawer();
      });
      list.appendChild(row);
    });

    container.appendChild(hdr);
    container.appendChild(list);
  });
}

function buildSidebar() { buildNavList(document.getElementById('sidebar')); }
function buildDrawer()  { buildNavList(document.getElementById('drawerBody')); }

function refreshNav() {
  buildSidebar();
  if (drawerIsOpen) buildDrawer();
}

// ── Progress bar (segmented) ──────────────────────────────────────────────────
function updateProgress() {
  const n    = doneCount();
  const pct  = n / TOTAL;

  document.getElementById('progressText').textContent = n + ' / ' + TOTAL;

  // Segmented bar — one sliver per video
  const track = document.getElementById('progTrack');
  if (!track) return;
  track.innerHTML = '';
  const segW   = 100 / TOTAL;
  const gapFrac = 0.003; // fraction of total width used for gaps

  for (let i = 0; i < TOTAL; i++) {
    const seg = document.createElement('div');
    seg.className = 'prog-seg' + (i === cur ? ' current' : isDone(i) ? ' done' : '');
    seg.style.left  = (i * segW) + '%';
    seg.style.width = Math.max(0.2, segW - gapFrac * 100) + '%';
    track.appendChild(seg);
  }
}

// ── Section dots (desktop nav row) ───────────────────────────────────────────
function updateSecDots() {
  const el = document.getElementById('secDots');
  if (!el) return;
  el.innerHTML = '';
  SECTIONS.forEach((sec, si) => {
    const dot = document.createElement('div');
    const allDone   = sec.videos.every(v => isDone(v._idx));
    const hasActive = sec.videos.some(v => v._idx === cur);
    dot.className = 'sec-dot' + (hasActive ? ' current' : allDone ? ' done' : '');
    dot.title = sec.title;
    dot.addEventListener('click', () => goTo(sec.videos[0]._idx));
    el.appendChild(dot);
  });
}

// ── Reference card ────────────────────────────────────────────────────────────
function updateRefCard() {
  const card = document.getElementById('refCard');
  if (card) card.hidden = ALL[cur]._section !== 'Last Layer · Algorithms';
}

// ── Mobile bottom bar ─────────────────────────────────────────────────────────
function updateBotBar() {
  const nameEl = document.getElementById('bbSectionName');
  if (nameEl) nameEl.textContent = ALL[cur]._section;

  const bbPrev = document.getElementById('bbPrev');
  const bbNext = document.getElementById('bbNext');
  if (bbPrev) bbPrev.disabled = cur === 0;
  if (bbNext) bbNext.disabled = cur === TOTAL - 1;
}

// ── Drawer ────────────────────────────────────────────────────────────────────
function openDrawer() {
  drawerIsOpen = true;
  buildDrawer();
  document.getElementById('drawerOverlay').classList.add('open');
  document.getElementById('drawer').classList.add('open');
  requestAnimationFrame(() => {
    const active = document.querySelector('#drawerBody .vid-row.active');
    if (active) active.scrollIntoView({ block: 'center' });
  });
}

function closeDrawer() {
  drawerIsOpen = false;
  document.getElementById('drawerOverlay').classList.remove('open');
  document.getElementById('drawer').classList.remove('open');
}

// ── Core navigation ───────────────────────────────────────────────────────────
function goTo(idx) {
  if (idx < 0 || idx >= TOTAL) return;
  cur = idx;
  localStorage.setItem('rubik_step', idx);

  const v = ALL[idx];

  // Ensure active section is expanded
  SECTIONS.forEach((sec, si) => {
    if (sec.videos.includes(v)) collapsedSecs.delete(si);
  });

  // Fade iframe, swap src
  const frame = document.getElementById('videoFrame');
  frame.style.opacity = '0';
  setTimeout(() => {
    frame.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&modestbranding=1';
    frame.style.opacity = '1';
  }, 130);

  // Text labels
  document.getElementById('sectionLabel').textContent = v._section;
  document.getElementById('videoTitle').textContent   = v.title;
  document.getElementById('stepCounter').textContent  = 'Step ' + (idx + 1) + ' of ' + TOTAL;

  // Done checkbox
  document.getElementById('completeCheck').checked = isDone(idx);

  // Prev/Next buttons (desktop)
  document.getElementById('prevBtn').disabled = idx === 0;
  const nextBtn = document.getElementById('nextBtn');
  nextBtn.disabled = idx === TOTAL - 1;
  nextBtn.innerHTML = idx === TOTAL - 1
    ? '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7h10M7 2l5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> Done!'
    : 'Next <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 2L10 7L5 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // Update all panels
  refreshNav();
  updateProgress();
  updateSecDots();
  updateRefCard();
  updateBotBar();

  // Scroll active sidebar item into view
  requestAnimationFrame(() => {
    const active = document.querySelector('#sidebar .vid-row.active');
    if (active) active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

// ── Event listeners ───────────────────────────────────────────────────────────

// Desktop nav
document.getElementById('prevBtn').addEventListener('click', () => goTo(cur - 1));
document.getElementById('nextBtn').addEventListener('click', () => { setDone(cur, true); goTo(cur + 1); });

// Done checkbox
document.getElementById('completeCheck').addEventListener('change', e => {
  setDone(cur, e.target.checked);
  refreshNav();
  updateProgress();
  updateSecDots();
});

// Mobile bottom bar
document.getElementById('bbPrev')?.addEventListener('click', () => goTo(cur - 1));
document.getElementById('bbNext')?.addEventListener('click', () => { setDone(cur, true); goTo(cur + 1); });
document.getElementById('bbSections')?.addEventListener('click', openDrawer);

// Header menu button (all screen sizes)
document.getElementById('menuBtn')?.addEventListener('click', openDrawer);

// Drawer close
document.getElementById('drawerOverlay')?.addEventListener('click', closeDrawer);
document.getElementById('drawerClose')?.addEventListener('click', closeDrawer);

// Keyboard
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft')  goTo(cur - 1);
  if (e.key === 'ArrowRight') { setDone(cur, true); goTo(cur + 1); }
  if (e.key === 'Escape' && drawerIsOpen) closeDrawer();
});

// Touch swipe (horizontal) for mobile navigation
let _tx = 0, _ty = 0;
document.addEventListener('touchstart', e => {
  _tx = e.touches[0].clientX;
  _ty = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
  if (drawerIsOpen) return;
  const dx = e.changedTouches[0].clientX - _tx;
  const dy = e.changedTouches[0].clientY - _ty;
  // Only fire on clearly horizontal swipes (dx dominant, > 65px)
  if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
  if (dx < 0) { setDone(cur, true); goTo(cur + 1); }
  else          goTo(cur - 1);
}, { passive: true });

// ── Init ──────────────────────────────────────────────────────────────────────
goTo(cur);
