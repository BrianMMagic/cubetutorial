// Flatten sections into a single indexed array
let _i = 0;
SECTIONS.forEach(section => {
  section.videos.forEach(video => {
    video._idx = _i++;
    video._section = section.title;
  });
});
const ALL = SECTIONS.flatMap(s => s.videos);
const TOTAL = ALL.length;

// ── State ────────────────────────────────────────
let cur = Math.min(
  parseInt(localStorage.getItem('rubik_step') || '0', 10),
  TOTAL - 1
);
if (isNaN(cur) || cur < 0) cur = 0;

const collapsedSecs = new Set();

function isDone(idx) { return localStorage.getItem('rubik_c_' + idx) === '1'; }
function setDone(idx, val) {
  val ? localStorage.setItem('rubik_c_' + idx, '1')
      : localStorage.removeItem('rubik_c_' + idx);
}
function doneCount() {
  let n = 0;
  for (let i = 0; i < TOTAL; i++) if (isDone(i)) n++;
  return n;
}

// ── Sidebar ──────────────────────────────────────
function buildSidebar() {
  const sb = document.getElementById('sidebar');
  sb.innerHTML = '';

  SECTIONS.forEach((sec, si) => {
    const vids = sec.videos;
    const allDone = vids.every(v => isDone(v._idx));
    const hasActive = vids.some(v => v._idx === cur);
    const isCollapsed = collapsedSecs.has(si);

    // Section header
    const hdr = document.createElement('div');
    hdr.className = 'sec-header' + (isCollapsed ? ' collapsed' : '') + (allDone ? ' done' : '');
    hdr.innerHTML =
      '<span class="sec-check">✓</span>' +
      '<span class="sec-name">' + sec.title + '</span>' +
      '<span class="sec-arrow">▾</span>';
    hdr.addEventListener('click', () => {
      collapsedSecs.has(si) ? collapsedSecs.delete(si) : collapsedSecs.add(si);
      buildSidebar();
    });

    // Video list
    const list = document.createElement('div');
    list.className = 'sec-videos' + (isCollapsed ? ' collapsed' : '');

    vids.forEach(v => {
      const done = isDone(v._idx);
      const active = v._idx === cur;
      const item = document.createElement('div');
      item.className = 'vid-item' + (active ? ' active' : '') + (done ? ' done' : '');
      item.innerHTML =
        '<span class="vid-icon">' + (active ? '▶' : done ? '✓' : '○') + '</span>' +
        '<span>' + v.title + '</span>';
      item.addEventListener('click', () => goTo(v._idx));
      list.appendChild(item);
    });

    sb.appendChild(hdr);
    sb.appendChild(list);
  });
}

// ── Progress bar ─────────────────────────────────
function updateProgress() {
  const n = doneCount();
  document.getElementById('progressFill').style.width = (n / TOTAL * 100) + '%';
  document.getElementById('progressText').textContent = n + ' / ' + TOTAL;
}

// ── Load video ───────────────────────────────────
function goTo(idx) {
  if (idx < 0 || idx >= TOTAL) return;
  cur = idx;
  localStorage.setItem('rubik_step', idx);

  const v = ALL[idx];

  // Ensure the section containing this video is expanded
  SECTIONS.forEach((sec, si) => {
    if (sec.videos.includes(v)) collapsedSecs.delete(si);
  });

  // iframe
  document.getElementById('videoFrame').src =
    'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&modestbranding=1';

  // Labels
  document.getElementById('sectionLabel').textContent = v._section;
  document.getElementById('videoTitle').textContent = v.title;
  document.getElementById('stepCounter').textContent = (idx + 1) + ' of ' + TOTAL;

  // Checkbox
  document.getElementById('completeCheck').checked = isDone(idx);

  // Buttons
  document.getElementById('prevBtn').disabled = idx === 0;
  document.getElementById('nextBtn').disabled = idx === TOTAL - 1;
  document.getElementById('nextBtn').textContent =
    idx === TOTAL - 1 ? '🎉 Done!' : 'Next →';

  buildSidebar();
  updateProgress();

  // Scroll active item into view
  requestAnimationFrame(() => {
    const active = document.querySelector('.vid-item.active');
    if (active) active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

// ── Event listeners ──────────────────────────────
document.getElementById('prevBtn').addEventListener('click', () => goTo(cur - 1));

document.getElementById('nextBtn').addEventListener('click', () => {
  setDone(cur, true);
  goTo(cur + 1);
});

document.getElementById('completeCheck').addEventListener('change', e => {
  setDone(cur, e.target.checked);
  buildSidebar();
  updateProgress();
});

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft')  goTo(cur - 1);
  if (e.key === 'ArrowRight') { setDone(cur, true); goTo(cur + 1); }
});

// ── Init ─────────────────────────────────────────
goTo(cur);
