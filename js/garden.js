const GARDEN_KEY = 'cosmic_terminal_garden_v2';

const GRID_SIZE = 5; // 5x5 = 25 3D isometric plots

const SPECIES = [
  { id: 'sakura', name: 'Sakura Tree', rarity: 'Rare', type: 'tree', crown: '#f9a8d4', shade: '#db2777', trunk: '#5c3a21' },
  { id: 'pine', name: 'Cosmic Pine', rarity: 'Common', type: 'pine', crown: '#2dd4bf', shade: '#0f766e', trunk: '#4a321d' },
  { id: 'autumn', name: 'Golden Autumn Oak', rarity: 'Uncommon', type: 'tree', crown: '#fbbf24', shade: '#d97706', trunk: '#5c3a21' },
  { id: 'willow', name: 'Emerald Willow', rarity: 'Uncommon', type: 'tree', crown: '#4ade80', shade: '#15803d', trunk: '#4a321d' },
  { id: 'lotus', name: 'Moonlight Lotus', rarity: 'Epic', type: 'flower', crown: '#c084fc', shade: '#7e22ce', center: '#fde68a' },
  { id: 'sunflower', name: 'Golden Sunflower', rarity: 'Common', type: 'flower', crown: '#facc15', shade: '#ca8a04', center: '#78350f' },
  { id: 'rose', name: 'Starlight Rose', rarity: 'Rare', type: 'flower', crown: '#fb7185', shade: '#be123c', center: '#fde68a' },
  { id: 'lily', name: 'Crystal Lily', rarity: 'Mythic', type: 'flower', crown: '#38bdf8', shade: '#0369a1', center: '#ffffff' },
];

function loadGarden() {
  try {
    const raw = localStorage.getItem(GARDEN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.plots) && parsed.plots.length === GRID_SIZE * GRID_SIZE) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    plots: Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, idx) => ({
      id: idx,
      r: Math.floor(idx / GRID_SIZE),
      c: idx % GRID_SIZE,
      status: 'empty', // 'empty' | 'growing' | 'bloomed'
      stage: 0, // 0..4
      speciesId: null,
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

export function createGardenController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('garden-view');
  let state = loadGarden();
  let animRaf = null;

  function persist() {
    saveGarden(state);
  }

  function plantMysterySapling(plotId = null) {
    const target =
      plotId !== null
        ? state.plots.find((p) => p.id === plotId)
        : state.plots.find((p) => p.status === 'empty');

    if (!target) {
      onNotify?.('All 25 island plots are full! Tap a plot to clear or inspect.');
      return;
    }

    const sp = SPECIES[Math.floor(Math.random() * SPECIES.length)];
    target.status = 'growing';
    target.stage = 1;
    target.speciesId = sp.id;
    state.activePlotId = target.id;
    state.lastSurprise = null;
    persist();
    onNotify?.(`Planted mystery sapling on Tile (${target.r + 1}, ${target.c + 1})!`);
    render();
  }

  function growActiveSapling(sourceLabel = 'Focus Session') {
    let active = state.plots.find((p) => p.id === state.activePlotId && p.status === 'growing');
    if (!active) active = state.plots.find((p) => p.status === 'growing');

    if (!active) {
      const empty = state.plots.find((p) => p.status === 'empty');
      if (!empty) return;
      const sp = SPECIES[Math.floor(Math.random() * SPECIES.length)];
      empty.status = 'growing';
      empty.stage = 1;
      empty.speciesId = sp.id;
      state.activePlotId = empty.id;
      persist();
      onNotify?.(`Auto-planted a mystery sapling from ${sourceLabel}!`);
      if (container.classList.contains('active')) render();
      return;
    }

    active.stage += 1;
    if (active.stage >= 4) {
      active.status = 'bloomed';
      active.stage = 4;
      const sp = SPECIES.find((f) => f.id === active.speciesId) || SPECIES[0];
      state.lastSurprise = sp;
      state.activePlotId = null;
      persist();
      onNotify?.(`Surprise Bloom! Grew into a ${sp.name} (${sp.rarity})!`);
    } else {
      persist();
      onNotify?.(`Sapling grew to Stage ${active.stage}/4 from ${sourceLabel}!`);
    }
    if (container.classList.contains('active')) render();
  }

  function drawIsometricIsland(canvas, t) {
    const ctx = canvas.getContext('2d');
    const W = 860;
    const H = 560;
    const cx = W / 2;
    const topY = 148;
    const tileW = 68; // half-width = 34
    const tileH = 34; // half-height = 17
    const soilDepth = 42;

    ctx.clearRect(0, 0, W, H);

    function isoToScreen(r, c) {
      return {
        x: cx + (c - r) * (tileW / 2),
        y: topY + (c + r) * (tileH / 2),
      };
    }

    // Soft floating shadow beneath the 3D island
    const shadowGrad = ctx.createRadialGradient(cx, topY + GRID_SIZE * tileH + 55, 20, cx, topY + GRID_SIZE * tileH + 55, 260);
    shadowGrad.addColorStop(0, 'rgba(52, 211, 153, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, topY + GRID_SIZE * tileH + 55, 250, 75, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D Soil Skirt (Left & Right isometric cliff faces)
    const frontCorner = isoToScreen(GRID_SIZE, GRID_SIZE);
    const leftCorner = isoToScreen(GRID_SIZE, 0);
    const rightCorner = isoToScreen(0, GRID_SIZE);

    // Left soil face
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.moveTo(leftCorner.x, leftCorner.y);
    ctx.lineTo(frontCorner.x, frontCorner.y);
    ctx.lineTo(frontCorner.x, frontCorner.y + soilDepth);
    ctx.lineTo(leftCorner.x, leftCorner.y + soilDepth);
    ctx.closePath();
    ctx.fill();

    // Right soil face (darker shadow side)
    ctx.fillStyle = '#4a321d';
    ctx.beginPath();
    ctx.moveTo(frontCorner.x, frontCorner.y);
    ctx.lineTo(rightCorner.x, rightCorner.y);
    ctx.lineTo(rightCorner.x, rightCorner.y + soilDepth);
    ctx.lineTo(frontCorner.x, frontCorner.y + soilDepth);
    ctx.closePath();
    ctx.fill();

    // Grass overhang lip along soil edge
    ctx.strokeStyle = '#65b82c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftCorner.x, leftCorner.y + 2);
    ctx.lineTo(frontCorner.x, frontCorner.y + 2);
    ctx.lineTo(rightCorner.x, rightCorner.y + 2);
    ctx.stroke();

    // Draw 5x5 isometric grass tiles + 3D plants back-to-front (r + c order)
    const sortedPlots = [...state.plots].sort((a, b) => a.r + a.c - (b.r + b.c));

    for (const plot of sortedPlots) {
      const pTop = isoToScreen(plot.r, plot.c);
      const pRight = isoToScreen(plot.r, plot.c + 1);
      const pBot = isoToScreen(plot.r + 1, plot.c + 1);
      const pLeft = isoToScreen(plot.r + 1, plot.c);

      const isEven = (plot.r + plot.c) % 2 === 0;
      const isSelected = state.activePlotId === plot.id;

      ctx.fillStyle = isSelected
        ? '#9ae649'
        : isEven
          ? '#7ccf35'
          : '#6ec22a';
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = isSelected ? 2 : 0.8;
      ctx.stroke();

      // Center of tile for 3D plant
      const px = pTop.x;
      const py = pTop.y + tileH / 2;
      const sway = Math.sin(t * 1.8 + plot.id) * 1.6;

      if (plot.status === 'growing') {
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 9 + plot.stage * 2, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        if (plot.stage === 1) {
          // Cute 3D sprout
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px, py + 1);
          ctx.lineTo(px + sway * 0.4, py - 14);
          ctx.stroke();
          ctx.fillStyle = '#bef264';
          ctx.beginPath();
          ctx.ellipse(px - 6 + sway * 0.4, py - 14, 7, 4, -0.4, 0, Math.PI * 2);
          ctx.ellipse(px + 6 + sway * 0.4, py - 14, 7, 4, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (plot.stage === 2) {
          // Young 3D sapling
          ctx.strokeStyle = '#5c3a21';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(px, py + 2);
          ctx.lineTo(px + sway * 0.5, py - 22);
          ctx.stroke();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(px + sway * 0.5, py - 26, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#86efac';
          ctx.beginPath();
          ctx.arc(px - 4 + sway * 0.5, py - 30, 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Stage 3: Budding tree/flower
          ctx.strokeStyle = '#5c3a21';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(px, py + 2);
          ctx.lineTo(px + sway * 0.6, py - 28);
          ctx.stroke();
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(px + sway * 0.6, py - 34, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(px + sway * 0.6, py - 46, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (plot.status === 'bloomed') {
        const sp = SPECIES.find((s) => s.id === plot.speciesId) || SPECIES[0];
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 16, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (sp.type === 'pine') {
          // 3D Layered Pine Tree
          ctx.fillStyle = sp.trunk;
          ctx.fillRect(px - 3, py - 12, 6, 14);
          for (let tier = 0; tier < 3; tier++) {
            const ty = py - 10 - tier * 13;
            const tw = 20 - tier * 4.5;
            ctx.fillStyle = sp.shade;
            ctx.beginPath();
            ctx.moveTo(px + sway * (tier + 1) * 0.3, ty - 22);
            ctx.lineTo(px + tw, ty);
            ctx.lineTo(px - tw, ty);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = sp.crown;
            ctx.beginPath();
            ctx.moveTo(px + sway * (tier + 1) * 0.3, ty - 22);
            ctx.lineTo(px, ty);
            ctx.lineTo(px - tw, ty);
            ctx.closePath();
            ctx.fill();
          }
        } else if (sp.type === 'tree') {
          // 3D Shaded Canopy Tree (Sakura / Oak / Willow)
          ctx.fillStyle = sp.trunk;
          ctx.fillRect(px - 3.5, py - 24, 7, 26);

          ctx.fillStyle = sp.shade;
          ctx.beginPath();
          ctx.arc(px + 3 + sway, py - 36, 19, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = sp.crown;
          ctx.beginPath();
          ctx.arc(px - 3 + sway, py - 40, 17, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(px - 8 + sway, py - 45, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 3D Radiant Surprise Flower
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(px, py + 2);
          ctx.lineTo(px + sway, py - 26);
          ctx.stroke();

          const fx = px + sway;
          const fy = py - 30;
          for (let p = 0; p < 6; p++) {
            const ang = (p / 6) * Math.PI * 2;
            ctx.fillStyle = p % 2 === 0 ? sp.crown : sp.shade;
            ctx.beginPath();
            ctx.ellipse(fx + Math.cos(ang) * 9, fy + Math.sin(ang) * 7, 7, 5, ang, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = sp.center || '#fde68a';
          ctx.beginPath();
          ctx.arc(fx, fy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function render() {
    cancelAnimationFrame(animRaf);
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
              <div class="eyebrow-tag">SPHERE 09 // 3D FLOATING ACHIEVEMENT ISLAND</div>
              <h1>My Garden</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="kpi-pill-inline">Blooms: <strong>${bloomedCount}/25</strong> • Species: <strong>${discoveredIds.size}/${SPECIES.length}</strong></div>
            <button type="button" id="garden-plant-btn" class="primary-glow-btn" style="border-color:rgba(110,231,183,0.55)">+ Plant Mystery Sapling</button>
            <button type="button" id="garden-boost-btn" class="subtle-btn">Water / Study Boost</button>
          </div>
        </div>

        ${
          state.lastSurprise
            ? `<div class="garden-surprise-banner">
                <span>✦ SURPRISE BLOOM UNLOCKED:</span>
                <strong style="color:${state.lastSurprise.crown}">${state.lastSurprise.name}</strong>
                <span class="type-badge">${state.lastSurprise.rarity}</span>
              </div>`
            : ''
        }

        <div class="garden-status-bar">
          ${
            growingPlot
              ? `<span>Active Sapling: <strong>Tile (${growingPlot.r + 1}, ${growingPlot.c + 1})</strong> (Stage ${growingPlot.stage}/4) — Complete Focus sessions or click Water to bloom!</span>`
              : `<span>Tap any green tile on your 3D island to plant a mystery sapling, or complete a Focus session!</span>`
          }
        </div>

        <div class="garden-island-stage">
          <canvas id="garden-iso-canvas" width="860" height="560"></canvas>
        </div>
      </div>
    `;

    container.querySelector('#garden-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#garden-plant-btn').addEventListener('click', () => plantMysterySapling());
    container.querySelector('#garden-boost-btn').addEventListener('click', () => growActiveSapling('Study Boost'));

    const isoCanvas = container.querySelector('#garden-iso-canvas');
    isoCanvas.addEventListener('click', (e) => {
      const rect = isoCanvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 860;
      const my = ((e.clientY - rect.top) / rect.height) * 560;

      // Inverse isometric transform to find clicked (r, c) tile
      const dx = mx - 430;
      const dy = my - 148;
      const c = Math.floor((dx / 34 + dy / 17) / 2);
      const r = Math.floor((dy / 17 - dx / 34) / 2);

      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        const plot = state.plots[r * GRID_SIZE + c];
        if (plot.status === 'empty') {
          plantMysterySapling(plot.id);
        } else if (plot.status === 'growing') {
          state.activePlotId = plot.id;
          persist();
          onNotify?.(`Selected Tile (${r + 1}, ${c + 1}) — Stage ${plot.stage}/4`);
        } else {
          const sp = SPECIES.find((s) => s.id === plot.speciesId);
          onNotify?.(`${sp ? sp.name : 'Bloom'} (${sp ? sp.rarity : ''}) on Tile (${r + 1}, ${c + 1})`);
        }
      }
    });

    const loop = (now) => {
      if (!container.classList.contains('active')) return;
      drawIsometricIsland(isoCanvas, now * 0.001);
      animRaf = requestAnimationFrame(loop);
    };
    animRaf = requestAnimationFrame(loop);
  }

  return {
    open() {
      render();
    },
    growActiveSapling,
  };
}
