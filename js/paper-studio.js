import { formatShortDate, getLocalDateKey, parseDateKey, shiftDateKey } from './store.js';

export const PAPER_TEMPLATES = [
  { id: 'minimal-planner', name: 'Minimalist Planner' },
  { id: 'timeblock', name: 'Hourly Timeblock' },
  { id: 'bullet-journal', name: 'Bullet Journal' },
  { id: 'mood-gratitude', name: 'Mood & Gratitude' },
  { id: 'cornell', name: 'Cornell Notes' },
  { id: 'dotted', name: 'Dotted' },
  { id: 'grid', name: 'Grid' },
  { id: 'ruled', name: 'Ruled' },
  { id: 'plain', name: 'Plain Blank' },
  { id: 'fun-cosmic', name: 'Fun Cosmic' },
];

const INK_COLORS = [
  { hex: '#f8fafc', label: 'Starlight' },
  { hex: '#c4b5fd', label: 'Lavender' },
  { hex: '#7dd3fc', label: 'Ice Blue' },
  { hex: '#fde68a', label: 'Warm Gold' },
  { hex: '#fda4af', label: 'Rose' },
  { hex: '#6ee7b7', label: 'Mint' },
];

const PAGE_W = 1000;
const PAGE_H = 1280;

function loadStore(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function saveStore(storageKey, data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

function drawTemplateBackground(ctx, templateId, dateKey, eyebrowLabel, accentHex) {
  ctx.clearRect(0, 0, PAGE_W, PAGE_H);
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  const readable = parseDateKey(dateKey).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  ctx.fillStyle = accentHex || 'rgba(196, 181, 253, 0.88)';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(eyebrowLabel, 44, 44);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText(readable, 44, 76);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(44, 94);
  ctx.lineTo(PAGE_W - 44, 94);
  ctx.stroke();

  const topY = 114;

  if (templateId === 'dotted') {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
    const step = 28;
    for (let y = topY; y <= PAGE_H - 36; y += step) {
      for (let x = 44; x <= PAGE_W - 44; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (templateId === 'grid') {
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.14)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = 44; x <= PAGE_W - 44; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x, PAGE_H - 36);
      ctx.stroke();
    }
    for (let y = topY; y <= PAGE_H - 36; y += step) {
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
  } else if (templateId === 'ruled') {
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(106, topY);
    ctx.lineTo(106, PAGE_H - 36);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.17)';
    ctx.lineWidth = 1;
    for (let y = topY + 28; y <= PAGE_H - 36; y += 34) {
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
  } else if (templateId === 'minimal-planner') {
    const midX = 520;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(44, topY, midX - 64, 175);

    ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('TOP 3 PRIORITIES', 60, topY + 24);
    for (let i = 0; i < 3; i++) {
      const ly = topY + 62 + i * 44;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.strokeRect(60, ly - 14, 16, 16);
      ctx.beginPath();
      ctx.moveTo(88, ly + 2);
      ctx.lineTo(midX - 36, ly + 2);
      ctx.stroke();
    }

    const schedTop = topY + 200;
    ctx.fillStyle = 'rgba(196, 181, 253, 0.85)';
    ctx.fillText('TIMELINE (06:00 – 22:00)', 44, schedTop);
    for (let h = 6; h <= 22; h++) {
      const idx = h - 6;
      const y = schedTop + 26 + idx * 54;
      if (y > PAGE_H - 40) break;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(`${String(h).padStart(2, '0')}:00`, 44, y + 4);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.beginPath();
      ctx.moveTo(96, y + 6);
      ctx.lineTo(midX - 20, y + 6);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeRect(midX, topY, PAGE_W - 44 - midX, PAGE_H - 40 - topY);
    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('NOTES & THOUGHTS', midX + 18, topY + 24);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
    for (let y = topY + 56; y <= PAGE_H - 56; y += 34) {
      ctx.beginPath();
      ctx.moveTo(midX + 16, y);
      ctx.lineTo(PAGE_W - 60, y);
      ctx.stroke();
    }
  } else if (templateId === 'timeblock') {
    // Full-width 30-minute timeblock planner
    ctx.fillStyle = 'rgba(125, 211, 252, 0.82)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('HOURLY TIMEBLOCK', 44, topY + 14);
    ctx.fillText('FOCUS / DELIVERABLE', 150, topY + 14);

    for (let h = 6; h <= 23; h++) {
      const idx = h - 6;
      const y = topY + 34 + idx * 62;
      if (y > PAGE_H - 40) break;
      ctx.fillStyle = 'rgba(196, 181, 253, 0.72)';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(`${String(h).padStart(2, '0')}:00`, 44, y + 6);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.beginPath();
      ctx.moveTo(120, y + 10);
      ctx.lineTo(PAGE_W - 44, y + 10);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(120, y + 40);
      ctx.lineTo(PAGE_W - 44, y + 40);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (templateId === 'bullet-journal') {
    // Left habit/task checkboxes + subtle dot grid across rest of page
    ctx.fillStyle = 'rgba(110, 231, 183, 0.85)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('TASKS • EVENTS • NOTES', 44, topY + 14);

    for (let row = 0; row < 28; row++) {
      const y = topY + 42 + row * 39;
      if (y > PAGE_H - 44) break;
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
      ctx.beginPath();
      ctx.arc(54, y - 5, 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath();
      ctx.moveTo(74, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
  } else if (templateId === 'mood-gratitude') {
    // Top: Gratitude & Intention cards, Bottom: Ruled reflection space
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
    ctx.strokeRect(44, topY, 444, 210);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
    ctx.strokeRect(512, topY, 444, 210);

    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('GRATEFUL FOR TODAY', 62, topY + 24);
    ctx.fillStyle = 'rgba(196, 181, 253, 0.85)';
    ctx.fillText('INTENTION & MOOD', 530, topY + 24);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    for (let i = 0; i < 4; i++) {
      const ly = topY + 62 + i * 38;
      ctx.beginPath();
      ctx.moveTo(62, ly);
      ctx.lineTo(470, ly);
      ctx.moveTo(530, ly);
      ctx.lineTo(938, ly);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.fillText('FREEFORM JOURNAL', 44, topY + 248);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    for (let y = topY + 278; y <= PAGE_H - 44; y += 36) {
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
  } else if (templateId === 'cornell') {
    // Classic Cornell study / synthesis layout
    const cueX = 280;
    const sumY = PAGE_H - 220;
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cueX, topY);
    ctx.lineTo(cueX, sumY);
    ctx.moveTo(44, sumY);
    ctx.lineTo(PAGE_W - 44, sumY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(125, 211, 252, 0.82)';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('KEY CUES', 44, topY + 16);
    ctx.fillText('NOTES & DETAILS', cueX + 20, topY + 16);
    ctx.fillText('SUMMARY', 44, sumY + 24);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let y = topY + 46; y < sumY - 12; y += 34) {
      ctx.beginPath();
      ctx.moveTo(cueX + 20, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
    for (let y = sumY + 52; y < PAGE_H - 36; y += 34) {
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(PAGE_W - 44, y);
      ctx.stroke();
    }
  } else if (templateId === 'fun-cosmic') {
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(36, topY - 4, PAGE_W - 72, PAGE_H - topY - 32);
    ctx.setLineDash([]);

    const corners = [
      [PAGE_W - 75, 58],
      [PAGE_W - 108, 42],
      [72, PAGE_H - 64],
      [PAGE_W - 72, PAGE_H - 64],
    ];
    corners.forEach(([cx, cy], idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(253, 230, 138, 0.7)' : 'rgba(196, 181, 253, 0.7)';
      ctx.lineWidth = 1.4;
      const arm = 8;
      ctx.beginPath();
      ctx.moveTo(cx - arm, cy);
      ctx.lineTo(cx + arm, cy);
      ctx.moveTo(cx, cy - arm);
      ctx.lineTo(cx, cy + arm);
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText("✦ TODAY'S SPARK / DOODLE / CREATIVE SPACE", 58, topY + 26);

    ctx.fillStyle = 'rgba(196, 181, 253, 0.24)';
    for (let y = topY + 54; y <= PAGE_H - 60; y += 30) {
      for (let x = 62; x <= PAGE_W - 62; x += 30) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawStroke(ctx, stroke) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
  } else if (stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = stroke.color;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
  }

  if (pts.length === 1) {
    const p = pts[0];
    const r = Math.max(0.8, (stroke.baseWidth * (0.65 + p.p * 0.7)) / 2);
    ctx.fillStyle = stroke.tool === 'eraser' ? 'rgba(0,0,0,1)' : stroke.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const avgP = (p0.p + p1.p) * 0.5;
    const widthMult =
      stroke.tool === 'highlighter'
        ? 3.4
        : stroke.tool === 'eraser'
          ? 3.6
          : 0.65 + avgP * 0.8;

    ctx.lineWidth = Math.max(0.8, stroke.baseWidth * widthMult);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    if (i < pts.length - 1) {
      const p2 = pts[i + 1];
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
    } else {
      ctx.lineTo(p1.x, p1.y);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export function createPaperStudio({
  containerId,
  storageKey,
  title,
  eyebrow,
  defaultTemplate,
  accentColor,
  moodOptions = null,
  onBackToCosmos,
  onNotify,
}) {
  const container = document.getElementById(containerId);
  let pages = loadStore(storageKey);
  let activeDate = getLocalDateKey();
  let inputMode = 'draw';
  let tool = 'pen';
  let inkColor = '#f8fafc';
  let strokeSize = 3.2;
  let pencilOnly = false;
  let redoStack = [];

  function getOrCreatePage() {
    if (!pages[activeDate]) {
      pages[activeDate] = {
        template: defaultTemplate,
        mood: moodOptions ? moodOptions[0] : '',
        text: '',
        strokes: [],
      };
    }
    return pages[activeDate];
  }

  function persist() {
    saveStore(storageKey, pages);
  }

  function redrawInk(inkCanvas) {
    const ctx = inkCanvas.getContext('2d');
    ctx.clearRect(0, 0, PAGE_W, PAGE_H);
    const page = getOrCreatePage();
    for (const s of page.strokes) {
      drawStroke(ctx, s);
    }
  }

  function render() {
    const page = getOrCreatePage();
    const savedDates = Object.entries(pages)
      .filter(([, p]) => (p.strokes && p.strokes.length > 0) || (p.text && p.text.trim()))
      .map(([k]) => k)
      .sort((a, b) => b.localeCompare(a));

    container.innerHTML = `
      <div class="module-shell planner-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" data-role="back">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">${eyebrow}</div>
              <h1>${title}</h1>
            </div>
          </div>

          <div class="tracker-actions">
            ${
              moodOptions
                ? `<div class="filter-pills" data-role="moods">
                    ${moodOptions
                      .map(
                        (m) =>
                          `<button type="button" class="filter-pill ${page.mood === m ? 'active' : ''}" data-mood="${m}">${m}</button>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
            <div class="date-navigator">
              <button type="button" data-role="prev-day" class="date-step-btn" title="Previous Day">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <input type="date" data-role="date-input" class="date-input" value="${activeDate}" />
              <button type="button" data-role="today-btn" class="date-today-btn">Today</button>
              <button type="button" data-role="next-day" class="date-step-btn" title="Next Day">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </div>
        </div>

        <div class="planner-toolbar">
          <div class="planner-tool-group">
            <div class="filter-pills">
              <button type="button" class="filter-pill ${inputMode === 'draw' ? 'active' : ''}" data-role="input-draw">Write / Pencil</button>
              <button type="button" class="filter-pill ${inputMode === 'type' ? 'active' : ''}" data-role="input-type">Type Text</button>
            </div>

            <button type="button" data-role="pencil-only" class="subtle-btn ${pencilOnly ? 'active-chip' : ''}">
              ${pencilOnly ? 'Apple Pencil Only: ON' : 'Touch + Pencil'}
            </button>
          </div>

          <div class="planner-tool-group">
            <span class="toolbar-mini-label">Template:</span>
            <select data-role="template-select" class="inspector-select" style="width:auto">
              ${PAPER_TEMPLATES.map((t) => `<option value="${t.id}" ${page.template === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
            </select>

            ${
              savedDates.length > 0
                ? `<select data-role="archive-select" class="inspector-select" style="width:auto">
                    <option value="">Saved Days (${savedDates.length})</option>
                    ${savedDates.map((d) => `<option value="${d}" ${d === activeDate ? 'selected' : ''}>${formatShortDate(d)}</option>`).join('')}
                  </select>`
                : ''
            }
          </div>

          <div class="planner-tool-group">
            <div class="filter-pills">
              <button type="button" class="filter-pill ${tool === 'pen' ? 'active' : ''}" data-tool="pen">Pen</button>
              <button type="button" class="filter-pill ${tool === 'highlighter' ? 'active' : ''}" data-tool="highlighter">Highlight</button>
              <button type="button" class="filter-pill ${tool === 'eraser' ? 'active' : ''}" data-tool="eraser">Eraser</button>
            </div>

            <div class="filter-pills">
              <button type="button" class="filter-pill ${strokeSize === 2 ? 'active' : ''}" data-size="2">S</button>
              <button type="button" class="filter-pill ${strokeSize === 3.2 ? 'active' : ''}" data-size="3.2">M</button>
              <button type="button" class="filter-pill ${strokeSize === 6.5 ? 'active' : ''}" data-size="6.5">L</button>
            </div>

            <div class="color-swatches">
              ${INK_COLORS.map(
                (c) =>
                  `<button type="button" class="swatch ${c.hex === inkColor ? 'active' : ''}" data-ink="${c.hex}" style="--swatch:${c.hex};width:20px;height:20px" title="${c.label}"></button>`
              ).join('')}
            </div>
          </div>

          <div class="planner-tool-group">
            <button type="button" data-role="undo" class="subtle-btn">Undo</button>
            <button type="button" data-role="redo" class="subtle-btn">Redo</button>
            <button type="button" data-role="clear-ink" class="subtle-btn danger">Clear Ink</button>
            <button type="button" data-role="export-png" class="subtle-btn">Export PNG</button>
          </div>
        </div>

        <div class="planner-page-stage">
          <div class="planner-sheet" style="aspect-ratio: ${PAGE_W} / ${PAGE_H}">
            <canvas data-role="bg-canvas" width="${PAGE_W}" height="${PAGE_H}"></canvas>
            <textarea
              data-role="text-layer"
              class="${inputMode === 'type' ? 'editable' : ''}"
              placeholder="${inputMode === 'type' ? 'Type your entry here...' : ''}"
            ></textarea>
            <canvas
              data-role="ink-canvas"
              width="${PAGE_W}"
              height="${PAGE_H}"
              class="${inputMode === 'draw' ? 'drawing-active' : ''}"
            ></canvas>
          </div>
        </div>
      </div>
    `;

    const bgCanvas = container.querySelector('[data-role="bg-canvas"]');
    const inkCanvas = container.querySelector('[data-role="ink-canvas"]');
    const textLayer = container.querySelector('[data-role="text-layer"]');

    drawTemplateBackground(
      bgCanvas.getContext('2d'),
      page.template,
      activeDate,
      eyebrow,
      accentColor
    );
    redrawInk(inkCanvas);
    textLayer.value = page.text || '';

    textLayer.addEventListener('input', () => {
      page.text = textLayer.value;
      persist();
    });

    let activeStroke = null;
    const inkCtx = inkCanvas.getContext('2d');

    function getCanvasPoint(e) {
      const rect = inkCanvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * PAGE_W;
      const y = ((e.clientY - rect.top) / rect.height) * PAGE_H;
      const p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
      return { x, y, p };
    }

    inkCanvas.addEventListener('pointerdown', (e) => {
      if (inputMode !== 'draw') return;
      if (pencilOnly && e.pointerType === 'touch') return;
      e.preventDefault();
      inkCanvas.setPointerCapture(e.pointerId);
      activeStroke = {
        tool,
        color: inkColor,
        baseWidth: strokeSize,
        points: [getCanvasPoint(e)],
      };
      redoStack = [];
    });

    inkCanvas.addEventListener('pointermove', (e) => {
      if (!activeStroke) return;
      e.preventDefault();
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        activeStroke.points.push(getCanvasPoint(ev));
      }
      redrawInk(inkCanvas);
      drawStroke(inkCtx, activeStroke);
    });

    function finishStroke() {
      if (!activeStroke) return;
      page.strokes.push(activeStroke);
      activeStroke = null;
      persist();
      redrawInk(inkCanvas);
    }

    inkCanvas.addEventListener('pointerup', finishStroke);
    inkCanvas.addEventListener('pointercancel', finishStroke);

    container.querySelector('[data-role="back"]').addEventListener('click', onBackToCosmos);
    container.querySelectorAll('[data-mood]').forEach((b) => {
      b.addEventListener('click', () => {
        page.mood = b.dataset.mood;
        persist();
        render();
      });
    });

    container.querySelector('[data-role="date-input"]').addEventListener('change', (e) => {
      if (e.target.value) {
        activeDate = e.target.value;
        redoStack = [];
        render();
      }
    });
    container.querySelector('[data-role="prev-day"]').addEventListener('click', () => {
      activeDate = shiftDateKey(activeDate, -1);
      redoStack = [];
      render();
    });
    container.querySelector('[data-role="next-day"]').addEventListener('click', () => {
      activeDate = shiftDateKey(activeDate, 1);
      redoStack = [];
      render();
    });
    container.querySelector('[data-role="today-btn"]').addEventListener('click', () => {
      activeDate = getLocalDateKey();
      redoStack = [];
      render();
    });

    container.querySelector('[data-role="input-draw"]').addEventListener('click', () => {
      inputMode = 'draw';
      render();
    });
    container.querySelector('[data-role="input-type"]').addEventListener('click', () => {
      inputMode = 'type';
      render();
      setTimeout(() => container.querySelector('[data-role="text-layer"]')?.focus(), 40);
    });
    container.querySelector('[data-role="pencil-only"]').addEventListener('click', () => {
      pencilOnly = !pencilOnly;
      render();
    });
    container.querySelector('[data-role="template-select"]').addEventListener('change', (e) => {
      page.template = e.target.value;
      persist();
      drawTemplateBackground(
        bgCanvas.getContext('2d'),
        page.template,
        activeDate,
        eyebrow,
        accentColor
      );
    });
    container.querySelector('[data-role="archive-select"]')?.addEventListener('change', (e) => {
      if (e.target.value) {
        activeDate = e.target.value;
        redoStack = [];
        render();
      }
    });

    container.querySelectorAll('[data-tool]').forEach((b) => {
      b.addEventListener('click', () => {
        tool = b.dataset.tool;
        inputMode = 'draw';
        render();
      });
    });
    container.querySelectorAll('[data-size]').forEach((b) => {
      b.addEventListener('click', () => {
        strokeSize = Number(b.dataset.size);
        render();
      });
    });
    container.querySelectorAll('[data-ink]').forEach((b) => {
      b.addEventListener('click', () => {
        inkColor = b.dataset.ink;
        if (tool === 'eraser') tool = 'pen';
        inputMode = 'draw';
        render();
      });
    });

    container.querySelector('[data-role="undo"]').addEventListener('click', () => {
      if (page.strokes.length === 0) return;
      redoStack.push(page.strokes.pop());
      persist();
      redrawInk(inkCanvas);
    });
    container.querySelector('[data-role="redo"]').addEventListener('click', () => {
      if (redoStack.length === 0) return;
      page.strokes.push(redoStack.pop());
      persist();
      redrawInk(inkCanvas);
    });
    container.querySelector('[data-role="clear-ink"]').addEventListener('click', () => {
      if (page.strokes.length === 0) return;
      redoStack = [];
      page.strokes = [];
      persist();
      redrawInk(inkCanvas);
    });
    container.querySelector('[data-role="export-png"]').addEventListener('click', () => {
      const out = document.createElement('canvas');
      out.width = PAGE_W;
      out.height = PAGE_H;
      const octx = out.getContext('2d');
      octx.drawImage(bgCanvas, 0, 0);
      if (page.text && page.text.trim()) {
        octx.fillStyle = '#e2e8f0';
        octx.font = '18px "Inter", sans-serif';
        let ty = 148;
        for (const line of page.text.split('\n')) {
          octx.fillText(line, 56, ty);
          ty += 28;
        }
      }
      octx.drawImage(inkCanvas, 0, 0);
      const a = document.createElement('a');
      a.href = out.toDataURL('image/png');
      a.download = `void-os-${containerId}-${activeDate}.png`;
      a.click();
      onNotify?.('Exported page as PNG');
    });
  }

  return {
    open() {
      render();
    },
  };
}
