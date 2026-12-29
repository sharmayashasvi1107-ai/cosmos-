const GARDEN_KEY = 'cosmic_terminal_garden_v1';

const FLOWER_SPECIES = [
  { id: 'lotus', name: 'Cosmic Lotus', rarity: 'Rare', color: '#c084fc', center: '#fde68a' },
  { id: 'sunflower', name: 'Golden Sunflower', rarity: 'Common', color: '#fbbf24', center: '#78350f' },
  { id: 'orchid', name: 'Moonlight Orchid', rarity: 'Epic', color: '#818cf8', center: '#f8fafc' },
  { id: 'rose', name: 'Starlight Rose', rarity: 'Rare', color: '#fb7185', center: '#fde68a' },
  { id: 'sakura', name: 'Sakura Blossom', rarity: 'Uncommon', color: '#f9a8d4', center: '#fef08a' },
  { id: 'lily', name: 'Bioluminescent Lily', rarity: 'Mythic', color: '#38bdf8', center: '#ffffff' },
  { id: 'tulip', name: 'Midnight Tulip', rarity: 'Uncommon', color: '#a78bfa', center: '#fde047' },
  { id: 'dahlia', name: 'Solar Dahlia', rarity: 'Epic', color: '#fb923c', center: '#fef08a' },
];

function loadGarden() {
  try {
    const raw = localStorage.getItem(GARDEN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.plots)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return {
    plots: Array.from({ length: 12 }, (_, idx) => ({
      id: idx,
      status: 'empty', // 'empty' | 'growing' | 'bloomed'
      stage: 0, // 0..4
      speciesId: null,
      plantedAt: null,
    })),
    activePlotId: null,
    lastSurprise: null,
  };
}

function saveGarden(state) {
  try {
    localStorage.setItem(GARDEN_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function renderPlantSvg(plot) {
  if (plot.status === 'empty') {
    return `<svg viewBox="0 0 100 100" class="garden-svg">
      <ellipse cx="50" cy="82" rx="34" ry="8" fill="rgba(148,163,184,0.12)" />
      <text x="50" y="54" text-anchor="middle" fill="rgba(148,163,184,0.35)" font-size="11" font-family="JetBrains Mono, monospace">EMPTY PLOT</text>
    </svg>`;
  }

  if (plot.status === 'growing') {
    const st = plot.stage;
    if (st <= 0) {
      return `<svg viewBox="0 0 100 100" class="garden-svg">
        <ellipse cx="50" cy="82" rx="32" ry="8" fill="rgba(110,231,183,0.14)" />
        <ellipse cx="50" cy="76" rx="6" ry="4" fill="#fde68a" />
      </svg>`;
    }
    if (st === 1) {
      return `<svg viewBox="0 0 100 100" class="garden-svg">
        <ellipse cx="50" cy="82" rx="32" ry="8" fill="rgba(110,231,183,0.16)" />
        <path d="M50 80 Q50 62 50 56" stroke="#34d399" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="43" cy="58" rx="7" ry="4" transform="rotate(-25 43 58)" fill="#6ee7b7"/>
        <ellipse cx="57" cy="58" rx="7" ry="4" transform="rotate(25 57 58)" fill="#6ee7b7"/>
      </svg>`;
    }
    if (st === 2) {
      return `<svg viewBox="0 0 100 100" class="garden-svg">
        <ellipse cx="50" cy="82" rx="32" ry="8" fill="rgba(110,231,183,0.18)" />
        <path d="M50 80 Q47 58 50 40" stroke="#34d399" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="41" cy="60" rx="9" ry="4.5" transform="rotate(-28 41 60)" fill="#34d399"/>
        <ellipse cx="59" cy="52" rx="9" ry="4.5" transform="rotate(28 59 52)" fill="#6ee7b7"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 100 100" class="garden-svg">
      <ellipse cx="50" cy="82" rx="32" ry="8" fill="rgba(110,231,183,0.22)" />
      <path d="M50 80 Q46 56 50 34" stroke="#34d399" stroke-width="3.8" fill="none" stroke-linecap="round"/>
      <ellipse cx="40" cy="62" rx="10" ry="5" transform="rotate(-28 40 62)" fill="#34d399"/>
      <ellipse cx="60" cy="54" rx="10" ry="5" transform="rotate(28 60 54)" fill="#6ee7b7"/>
      <circle cx="50" cy="30" r="8" fill="#c4b5fd" stroke="#fde68a" stroke-width="1.5"/>
    </svg>`;
  }

  // Bloomed surprise flower!
  const sp = FLOWER_SPECIES.find((f) => f.id === plot.speciesId) || FLOWER_SPECIES[0];
  const petals = [];
  for (let i = 0; i < 8; i++) {
    const ang = i * 45;
    petals.push(
      `<ellipse cx="50" cy="24" rx="8" ry="15" fill="${sp.color}" fill-opacity="0.9" transform="rotate(${ang} 50 36)" />`
    );
  }
  return `<svg viewBox="0 0 100 100" class="garden-svg">
    <ellipse cx="50" cy="82" rx="34" ry="8" fill="rgba(110,231,183,0.24)" />
    <path d="M50 82 Q47 60 50 38" stroke="#34d399" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="40" cy="64" rx="10" ry="5" transform="rotate(-25 40 64)" fill="#34d399"/>
    <ellipse cx="60" cy="58" rx="10" ry="5" transform="rotate(25 60 58)" fill="#6ee7b7"/>
    ${petals.join('')}
    <circle cx="50" cy="36" r="8.5" fill="${sp.center}" stroke="#ffffff" stroke-width="1.2"/>
  </svg>`;
}

export function createGardenController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('garden-view');
  let state = loadGarden();

  function persist() {
    saveGarden(state);
  }

  function plantMysterySapling(plotId = null) {
    let target =
      plotId !== null
        ? state.plots.find((p) => p.id === plotId)
        : state.plots.find((p) => p.status === 'empty');

    if (!target) {
      onNotify?.('All 12 plots are full! Clear a plot to plant a new sapling.');
      return;
    }

    const randomSpecies = FLOWER_SPECIES[Math.floor(Math.random() * FLOWER_SPECIES.length)];
    target.status = 'growing';
    target.stage = 1;
    target.speciesId = randomSpecies.id;
    target.plantedAt = Date.now();
    state.activePlotId = target.id;
    state.lastSurprise = null;
    persist();
    onNotify?.(`Planted a mystery sapling in Plot #${target.id + 1}!`);
    render();
  }

  function growActiveSapling(sourceLabel = 'Focus Session') {
    let active = state.plots.find((p) => p.id === state.activePlotId && p.status === 'growing');
    if (!active) {
      active = state.plots.find((p) => p.status === 'growing');
    }
    if (!active) {
      // Auto-plant a mystery sapling if none is growing
      const empty = state.plots.find((p) => p.status === 'empty');
      if (!empty) return;
      const randomSpecies = FLOWER_SPECIES[Math.floor(Math.random() * FLOWER_SPECIES.length)];
      empty.status = 'growing';
      empty.stage = 1;
      empty.speciesId = randomSpecies.id;
      empty.plantedAt = Date.now();
      state.activePlotId = empty.id;
      persist();
      onNotify?.(`Auto-planted a mystery sapling from your ${sourceLabel}!`);
      if (container.classList.contains('active')) render();
      return;
    }

    active.stage += 1;
    if (active.stage >= 4) {
      active.status = 'bloomed';
      active.stage = 4;
      const sp = FLOWER_SPECIES.find((f) => f.id === active.speciesId) || FLOWER_SPECIES[0];
      state.lastSurprise = sp;
      state.activePlotId = null;
      persist();
      onNotify?.(`Surprise Bloom! Your sapling grew into a ${sp.name} (${sp.rarity})!`);
    } else {
      persist();
      onNotify?.(`Sapling grew to stage ${active.stage}/4 from ${sourceLabel}!`);
    }
    if (container.classList.contains('active')) render();
  }

  function render() {
    const bloomedCount = state.plots.filter((p) => p.status === 'bloomed').length;
    const growingPlot = state.plots.find((p) => p.id === state.activePlotId && p.status === 'growing');
    const discoveredIds = new Set(
      state.plots.filter((p) => p.status === 'bloomed').map((p) => p.speciesId)
    );

    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="garden-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 09 // STUDY-POWERED BOTANICAL SANCTUARY</div>
              <h1>My Garden</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="kpi-pill-inline">Blooms: <strong>${bloomedCount}/12</strong> • Species: <strong>${discoveredIds.size}/${FLOWER_SPECIES.length}</strong></div>
            <button type="button" id="garden-plant-btn" class="primary-glow-btn" style="border-color:rgba(110,231,183,0.55)">+ Plant Mystery Sapling</button>
            <button type="button" id="garden-boost-btn" class="subtle-btn">Water / Study Boost</button>
          </div>
        </div>

        ${
          state.lastSurprise
            ? `<div class="garden-surprise-banner">
                <span>✦ SURPRISE BLOOM UNLOCKED:</span>
                <strong style="color:${state.lastSurprise.color}">${state.lastSurprise.name}</strong>
                <span class="type-badge">${state.lastSurprise.rarity}</span>
              </div>`
            : ''
        }

        <div class="garden-status-bar">
          ${
            growingPlot
              ? `<span>Active Sapling: <strong>Plot #${growingPlot.id + 1}</strong> (Stage ${growingPlot.stage}/4) — Complete Focus sessions or click Water to bloom!</span>`
              : `<span>No active sapling selected. Plant a mystery sapling or complete a Focus session to start growing!</span>`
          }
        </div>

        <div class="garden-land-grid" id="garden-land-grid"></div>
      </div>
    `;

    container.querySelector('#garden-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#garden-plant-btn').addEventListener('click', () => plantMysterySapling());
    container.querySelector('#garden-boost-btn').addEventListener('click', () => growActiveSapling('Study Boost'));

    const grid = container.querySelector('#garden-land-grid');
    state.plots.forEach((plot) => {
      const sp = plot.status === 'bloomed' ? FLOWER_SPECIES.find((f) => f.id === plot.speciesId) : null;
      const isSelected = state.activePlotId === plot.id;

      const card = document.createElement('div');
      card.className = `garden-plot-card ${isSelected ? 'active-plot' : ''} ${plot.status}`;
      card.innerHTML = `
        <div class="plot-head">
          <span class="plot-num">Plot #${plot.id + 1}</span>
          ${
            plot.status === 'bloomed' && sp
              ? `<span class="type-badge" style="color:${sp.color}">${sp.rarity}</span>`
              : plot.status === 'growing'
                ? `<span class="type-badge">Stage ${plot.stage}/4</span>`
                : ''
          }
        </div>
        <div class="plot-visual">${renderPlantSvg(plot)}</div>
        <div class="plot-foot">
          <span class="plot-name">${
            plot.status === 'bloomed' && sp
              ? sp.name
              : plot.status === 'growing'
                ? 'Mystery Sapling'
                : 'Tap to Plant'
          }</span>
          ${
            plot.status !== 'empty'
              ? `<button type="button" class="card-action-icon delete" title="Clear Plot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/></svg></button>`
              : ''
          }
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.delete')) return;
        if (plot.status === 'empty') {
          plantMysterySapling(plot.id);
        } else if (plot.status === 'growing') {
          state.activePlotId = plot.id;
          persist();
          render();
        }
      });

      card.querySelector('.delete')?.addEventListener('click', (e) => {
        e.stopPropagation();
        plot.status = 'empty';
        plot.stage = 0;
        plot.speciesId = null;
        if (state.activePlotId === plot.id) state.activePlotId = null;
        persist();
        render();
      });

      grid.appendChild(card);
    });
  }

  return {
    open() {
      render();
    },
    growActiveSapling,
  };
}
