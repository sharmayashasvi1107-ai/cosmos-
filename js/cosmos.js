const PHI = (1 + Math.sqrt(5)) / 2;
const INV_PHI = 1 / PHI;
const GOLDEN_ANGLE = Math.PI * 2 * (1 - INV_PHI);

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function mixWithWhite(rgb, amount) {
  return {
    r: Math.round(rgb.r + (255 - rgb.r) * amount),
    g: Math.round(rgb.g + (255 - rgb.g) * amount),
    b: Math.round(rgb.b + (255 - rgb.b) * amount),
  };
}

function evalQuadBezier(ax, ay, cx, cy, bx, by, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * ax + 2 * mt * t * cx + t * t * bx,
    y: mt * mt * ay + 2 * mt * t * cy + t * t * by,
  };
}

function evalQuadTangent(ax, ay, cx, cy, bx, by, t) {
  const tx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx);
  const ty = 2 * (1 - t) * (cy - ay) + 2 * t * (by - cy);
  const len = Math.max(0.0001, Math.hypot(tx, ty));
  return { x: tx / len, y: ty / len };
}

function normalizeAngle(a) {
  let ang = a % (Math.PI * 2);
  if (ang < 0) ang += Math.PI * 2;
  return ang;
}

function buildNeuralNetwork() {
  // Exact reference image palette: slate-indigo, amethyst-violet, periwinkle, warm golden nuclei
  const neuronPalettes = [
    { shell: '#818cf8', deep: '#312e81', nucleus: '#fde68a', glow: '#f59e0b' }, // Indigo + Gold
    { shell: '#a78bfa', deep: '#4c1d95', nucleus: '#fef08a', glow: '#fbbf24' }, // Amethyst + Gold
    { shell: '#93c5fd', deep: '#1e3a8a', nucleus: '#fde68a', glow: '#f59e0b' }, // Cobalt + Gold
    { shell: '#c084fc', deep: '#581c87', nucleus: '#fed7aa', glow: '#f472b6' }, // Orchid + Warm Peach
    { shell: '#a5b4fc', deep: '#2e1065', nucleus: '#fef3c7', glow: '#eab308' }, // Periwinkle + Amber
  ];

  const specklePalette = ['#ffffff', '#e0e7ff', '#fde68a', '#fbbf24', '#ddd6fe', '#fed7aa'];

  // 6 Functional Neurons spaced widely across 3D space using Golden Ratio (φ) distances
  // so no labels crowd each other and every neuron has clean breathing room
  const hubRadiusHero = 35;
  const hubRadiusSec = hubRadiusHero / Math.pow(PHI, 0.28); // ~30.6

  const hubDefs = [
    {
      id: 'tracker',
      label: 'Tracker',
      subtitle: 'Hours, Habits & Live Graphs',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusHero,
      color: '#818cf8',
      deepColor: '#312e81',
      nucleusColor: '#fde68a',
      pos: { x: 0, y: -20, z: 95 },
    },
    {
      id: 'vault',
      label: 'Vault',
      subtitle: 'Locked Notes & Personal Journal',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec,
      color: '#c084fc',
      deepColor: '#4c1d95',
      nucleusColor: '#fed7aa',
      pos: { x: 430, y: 185, z: 165 },
    },
    {
      id: 'focus',
      label: 'Focus',
      subtitle: 'Task Lists, Timer & Stopwatch',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec,
      color: '#93c5fd',
      deepColor: '#1e3a8a',
      nucleusColor: '#fde68a',
      pos: { x: -455, y: 165, z: 105 },
    },
    {
      id: 'calendar',
      label: 'Calendar',
      subtitle: 'Monthly Grid & Important Dates',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec,
      color: '#a78bfa',
      deepColor: '#3b0764',
      nucleusColor: '#fef08a',
      pos: { x: 445, y: -215, z: -115 },
    },
    {
      id: 'chrome',
      label: 'Chrome',
      subtitle: 'Launch Google Chrome',
      badge: 'APP NEURON',
      status: 'app',
      defaultApp: { appId: 'chrome', label: 'Google Chrome', url: '' },
      radius: hubRadiusSec * 0.94,
      color: '#7dd3fc',
      deepColor: '#1e3a8a',
      nucleusColor: '#fde68a',
      pos: { x: -415, y: -230, z: -140 },
    },
    {
      id: 'planner',
      label: 'Planner',
      subtitle: 'Day Planner, Templates & Pencil',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec * 0.96,
      color: '#f472b6',
      deepColor: '#581c87',
      nucleusColor: '#fde68a',
      pos: { x: 55, y: 315, z: -235 },
    },
    {
      id: 'journal',
      label: 'Journal',
      subtitle: 'Handwritten & Typed Daily Diary',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec * 0.94,
      color: '#fde047',
      deepColor: '#4c1d95',
      nucleusColor: '#fef08a',
      pos: { x: -245, y: -35, z: -325 },
    },
    {
      id: 'goals',
      label: 'Goals',
      subtitle: 'Milestones & Progress Bars',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec * 0.9,
      color: '#6ee7b7',
      deepColor: '#1e3a8a',
      nucleusColor: '#fde68a',
      pos: { x: 310, y: 30, z: 320 },
    },
    {
      id: 'webhub',
      label: 'Apps Hub',
      subtitle: 'Quick Launchers for iPad & PC',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec * 0.9,
      color: '#bae6fd',
      deepColor: '#312e81',
      nucleusColor: '#fde68a',
      pos: { x: -165, y: 295, z: 260 },
    },
    {
      id: 'garden',
      label: 'Garden',
      subtitle: 'Study-Powered Surprise Flowers',
      badge: 'ACTIVE NEURON',
      status: 'active',
      radius: hubRadiusSec * 0.94,
      color: '#34d399',
      deepColor: '#064e3b',
      nucleusColor: '#fde68a',
      pos: { x: 250, y: -260, z: 220 },
    },
  ];

  let seed = 9521;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const nodes = [];
  const edges = [];
  const edgeSet = new Set();

  /**
   * Builds crooked, biologically organic 3-level fractal dendritic arbors in 3D space
   * anchored at the neuron center.
   */
  function buildDendriteTree(originRadius, rootAngleTheta, rootAnglePhi, maxLen, depth) {
    const branches = [];

    function grow(sx, sy, sz, theta, phi, length, width, level) {
      // Subdivide single segment into 4 crooked jittered biological waypoints
      const steps = level === 0 ? 5 : 4;
      const pts = [{ x: sx, y: sy, z: sz }];
      let curX = sx;
      let curY = sy;
      let curZ = sz;
      let curTheta = theta;
      let curPhi = phi;

      for (let s = 1; s <= steps; s++) {
        curTheta += (rand() - 0.5) * (level === 0 ? 0.34 : 0.48);
        curPhi += (rand() - 0.5) * 0.28;
        const segLen = (length / steps) * (0.8 + rand() * 0.4);
        curX += Math.cos(curTheta) * Math.cos(curPhi) * segLen;
        curY += Math.sin(curPhi) * segLen;
        curZ += Math.sin(curTheta) * Math.cos(curPhi) * segLen;
        pts.push({ x: curX, y: curY, z: curZ });

        // Spawn child fork partway along branch using Golden Ratio (1 / φ) scaling
        if (level < 2 && s >= 2 && s < steps && rand() < (level === 0 ? 0.65 : 0.45)) {
          const forkSign = rand() > 0.5 ? 1 : -1;
          grow(
            curX,
            curY,
            curZ,
            curTheta + forkSign * (0.45 + rand() * 0.4),
            curPhi + (rand() - 0.5) * 0.38,
            length * INV_PHI,
            width * INV_PHI,
            level + 1
          );
        }
      }

      branches.push({
        pts,
        width,
        level,
        hasBouton: level >= 1 && rand() < 0.52,
        swayPhase: rand() * Math.PI * 2,
      });

      // Terminal Y-fork scaled by 1 / φ
      if (level < 2) {
        const split = 0.38 + rand() * 0.28;
        grow(
          curX,
          curY,
          curZ,
          curTheta + split,
          curPhi + (rand() - 0.5) * 0.32,
          length * INV_PHI,
          width * INV_PHI,
          level + 1
        );
        if (rand() < 0.72) {
          grow(
            curX,
            curY,
            curZ,
            curTheta - split,
            curPhi + (rand() - 0.5) * 0.32,
            length * INV_PHI * 0.92,
            width * INV_PHI * 0.92,
            level + 1
          );
        }
      }
    }

    const startDist = originRadius * 0.45;
    grow(
      Math.cos(rootAngleTheta) * Math.cos(rootAnglePhi) * startDist,
      Math.sin(rootAnglePhi) * startDist,
      Math.sin(rootAngleTheta) * Math.cos(rootAnglePhi) * startDist,
      rootAngleTheta,
      rootAnglePhi,
      maxLen,
      originRadius * 0.16,
      0
    );

    return {
      rootDir: {
        x: Math.cos(rootAngleTheta) * Math.cos(rootAnglePhi),
        y: Math.sin(rootAnglePhi),
        z: Math.sin(rootAngleTheta) * Math.cos(rootAnglePhi),
      },
      branches,
    };
  }

  function createNodeMeta(base, idx) {
    // Dense sparkling crystalline dust speckles embedded inside soma skin
    const speckleCount = base.isHub ? 42 : Math.max(8, Math.round(base.radius * 0.8));
    const speckles = [];
    for (let s = 0; s < speckleCount; s++) {
      const a = rand() * Math.PI * 2;
      const distNorm = Math.pow(rand(), 0.65) * 1.15;
      const isGold = rand() < 0.36;
      speckles.push({
        dx: Math.cos(a) * distNorm,
        dy: Math.sin(a) * distNorm,
        size: isGold ? 0.9 + rand() * 1.65 : 0.65 + rand() * 1.25,
        color: isGold
          ? rand() < 0.6
            ? '#fde68a'
            : '#fbbf24'
          : specklePalette[Math.floor(rand() * specklePalette.length)],
        phase: rand() * Math.PI * 2,
      });
    }

    // Clean Golden-Ratio dendrite count: richer arbors on hubs, airy sparse dendrites on background nodes
    const treeCount = base.isHub ? 4 : base.radius > 19 ? 3 : 2;
    const dendriteTrees = [];
    for (let d = 0; d < treeCount; d++) {
      const theta = d * GOLDEN_ANGLE + (rand() - 0.5) * 0.55;
      const phi = (rand() - 0.5) * Math.PI * 0.78;
      const len = base.radius * (PHI * 1.45 + rand() * 1.4);
      dendriteTrees.push(buildDendriteTree(base.radius, theta, phi, len, 0));
    }

    return {
      ...base,
      speckles,
      dendriteTrees,
      surge: 0,
      breathFreq: 0.75 + rand() * 0.75,
      breathPhase: idx * GOLDEN_ANGLE,
      driftPhase: idx * GOLDEN_ANGLE,
      driftSpeed: 0.22 + rand() * 0.22,
      driftAmp: 2.8 + rand() * 3.8,
      screenX: 0,
      screenY: 0,
      screenR: base.radius,
      depthScale: 1,
      rz: 0,
    };
  }

  hubDefs.forEach((h, i) => {
    nodes.push(
      createNodeMeta(
        {
          ...h,
          x: h.pos.x,
          y: h.pos.y,
          z: h.pos.z,
          baseX: h.pos.x,
          baseY: h.pos.y,
          baseZ: h.pos.z,
          isHub: true,
        },
        i
      )
    );
  });

  // 36 varied-scale neurons placed along a 3D Golden-Ratio (φ) spiral volume
  // with enforced minimum 3D separation so the network never clumps or crowds
  const networkCount = 36;
  const minSeparation = 235;

  for (let i = 0; i < networkCount; i++) {
    const step = (i + 1) / networkCount;
    let radialDist = 235 * Math.pow(PHI, step * 3.1); // ~240 up to ~1060 in smooth φ progression
    const u = 1 - step * 1.88 + (rand() - 0.5) * 0.25;
    const clampedU = Math.max(-0.92, Math.min(0.92, u));
    const rHoriz = Math.sqrt(Math.max(0, 1 - clampedU * clampedU));
    let theta = i * GOLDEN_ANGLE;

    let x = Math.cos(theta) * rHoriz * radialDist * 1.32;
    let y = clampedU * radialDist * 0.82;
    let z = Math.sin(theta) * rHoriz * radialDist * 1.1;

    // Enforce clean 3D breathing room between every neuron
    for (let attempt = 0; attempt < 10; attempt++) {
      const tooClose = nodes.some(
        (existing) => Math.hypot(existing.baseX - x, existing.baseY - y, existing.baseZ - z) < minSeparation
      );
      if (!tooClose) break;
      theta += GOLDEN_ANGLE * 0.4;
      radialDist += 68;
      x = Math.cos(theta) * rHoriz * radialDist * 1.32;
      y = clampedU * radialDist * 0.82;
      z = Math.sin(theta) * rHoriz * radialDist * 1.1;
    }

    const roll = rand();
    let rad;
    if (roll > 0.78) rad = heroRadiusToSec(22, rand);
    else if (roll > 0.36) rad = 14 + rand() * 6;
    else rad = 9.5 + rand() * 4;

    const pal = neuronPalettes[i % neuronPalettes.length];
    nodes.push(
      createNodeMeta(
        {
          id: `neuron-${i}`,
          label: null,
          isHub: false,
          x,
          y,
          z,
          baseX: x,
          baseY: y,
          baseZ: z,
          radius: rad,
          color: pal.shell,
          deepColor: pal.deep,
          nucleusColor: pal.nucleus,
        },
        hubDefs.length + i
      )
    );
  }

  function heroRadiusToSec(base, rFn) {
    return base + rFn() * 7;
  }

  function addEdge(aIdx, bIdx, waistWidth = 2.6) {
    const min = Math.min(aIdx, bIdx);
    const max = Math.max(aIdx, bIdx);
    if (min === max) return;
    const key = `${min}-${max}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);

    const na = nodes[min];
    const nb = nodes[max];
    const dx = nb.baseX - na.baseX;
    const dy = nb.baseY - na.baseY;
    const dz = nb.baseZ - na.baseZ;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));

    const px = -dz / dist;
    const py = (rand() - 0.5) * 1.05;
    const pz = dx / dist;
    const curveAmp = dist * (0.12 + rand() * 0.16) * (rand() > 0.5 ? 1 : -1);

    // Dense crystalline speckles along the tapered axon tube
    const dotCount = waistWidth > 2.8 ? 22 : 12;
    const axonDots = [];
    for (let k = 0; k < dotCount; k++) {
      const isGold = rand() < 0.32;
      axonDots.push({
        t: 0.06 + rand() * 0.88,
        offsetRatio: (rand() - 0.5) * 1.5,
        size: isGold ? 0.85 + rand() * 1.3 : 0.65 + rand() * 1.05,
        color: isGold ? '#fde68a' : rand() < 0.65 ? '#ffffff' : '#ddd6fe',
        phase: rand() * Math.PI * 2,
      });
    }

    edges.push({
      a: min,
      b: max,
      waistWidth,
      ctrlOffset: {
        x: px * curveAmp,
        y: py * curveAmp * 0.7,
        z: pz * curveAmp,
      },
      swayPhase: rand() * Math.PI * 2,
      axonDots,
      ax: 0,
      ay: 0,
      cx: 0,
      cy: 0,
      bx: 0,
      by: 0,
      avgRz: 0,
      avgScale: 1,
    });
  }

  // Connect functional neurons into central neural network
  for (let i = 0; i < hubDefs.length; i++) {
    for (let j = i + 1; j < hubDefs.length; j++) {
      if (i === 0 || j - i <= 2 || (i === 1 && j === hubDefs.length - 1)) {
        addEdge(i, j, 3.6);
      }
    }
  }

  // Radial & interior neural wiring:
  // Outer neurons connect inward toward interior neurons rather than tangentially around the rim,
  // preventing any circular "cage boundary" around the network!
  for (let i = 0; i < nodes.length; i++) {
    const ri = Math.hypot(nodes[i].baseX, nodes[i].baseY, nodes[i].baseZ);
    const isOuter = ri > 460;
    const candidates = [];

    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const rj = Math.hypot(nodes[j].baseX, nodes[j].baseY, nodes[j].baseZ);
      const d = Math.hypot(
        nodes[i].baseX - nodes[j].baseX,
        nodes[i].baseY - nodes[j].baseY,
        nodes[i].baseZ - nodes[j].baseZ
      );
      if (d > 540) continue;

      // For outer neurons, forbid tangential rim-to-rim chords; connect inward/radially instead
      if (isOuter && rj >= ri * 0.94) continue;
      candidates.push({ j, d });
    }

    candidates.sort((a, b) => a.d - b.d);
    const linkCount = nodes[i].isHub ? 4 : isOuter ? 2 : 3;
    for (let k = 0; k < Math.min(linkCount, candidates.length); k++) {
      const target = candidates[k].j;
      const w = nodes[i].isHub || nodes[target].isHub ? 3.1 : 2.1;
      addEdge(i, target, w);
    }
  }

  const adjacency = Array.from({ length: nodes.length }, () => []);
  edges.forEach((e, edgeIdx) => {
    adjacency[e.a].push({ edgeIdx, neighbor: e.b, reverse: false });
    adjacency[e.b].push({ edgeIdx, neighbor: e.a, reverse: true });
  });

  // Warm golden & lavender bokeh dust spores spread edge-to-edge
  const spores = [];
  for (let i = 0; i < 260; i++) {
    const rad = 70 + rand() * 1050;
    const theta = rand() * Math.PI * 2;
    const phi = (rand() - 0.5) * Math.PI;
    const isGold = rand() < 0.68;
    const isBokeh = rand() < 0.28;
    spores.push({
      x: Math.cos(theta) * Math.cos(phi) * rad * 1.2,
      y: Math.sin(phi) * rad * 0.85,
      z: Math.sin(theta) * Math.cos(phi) * rad,
      vx: (rand() - 0.5) * 5,
      vy: (rand() - 0.5) * 5,
      vz: (rand() - 0.5) * 5,
      size: isBokeh ? 3.2 + rand() * 3.8 : 0.9 + rand() * 1.8,
      isBokeh,
      color: isGold ? (rand() < 0.55 ? '#fde68a' : '#f59e0b') : '#c4b5fd',
      alpha: isBokeh ? 0.14 + rand() * 0.2 : 0.45 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    });
  }

  // Deep atmospheric smoky violet/indigo haze spread across wide canvas
  const bioFog = [
    { x: -160, y: -90, z: 60, r: 440, color: '#4338ca', alpha: 0.068 },
    { x: 240, y: 140, z: 120, r: 420, color: '#6d28d9', alpha: 0.062 },
    { x: -340, y: 200, z: -120, r: 400, color: '#312e81', alpha: 0.055 },
    { x: 360, y: -200, z: -150, r: 400, color: '#7e22ce', alpha: 0.052 },
  ];

  return { nodes, edges, adjacency, spores, bioFog };
}

export function createCosmosEngine({
  canvas,
  labelsLayer,
  onSelectNode,
  onHoverChange,
  getTrackerSummary,
  getAppBinding,
}) {
  const ctx = canvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const { nodes, edges, adjacency, spores, bioFog } = buildNeuralNetwork();

  const impulses = [];
  let nextAmbientPulseAt = performance.now() + 900;

  function fireImpulseFromNode(nodeIdx, generation = 0, excludeEdgeIdx = -1) {
    const node = nodes[nodeIdx];
    if (!node) return;
    node.surge = Math.max(node.surge, generation === 0 ? 1.0 : generation === 1 ? 0.65 : 0.35);

    const neighbors = adjacency[nodeIdx] || [];
    for (const link of neighbors) {
      if (link.edgeIdx === excludeEdgeIdx) continue;
      if (impulses.length > 220) impulses.shift();
      impulses.push({
        edgeIdx: link.edgeIdx,
        fromIdx: nodeIdx,
        toIdx: link.neighbor,
        reverse: link.reverse,
        progress: 0,
        speed: generation === 0 ? 1.38 + Math.random() * 0.25 : 1.15 + Math.random() * 0.22,
        generation,
        color: generation === 0 ? '#fffbeb' : '#fde68a',
        tailColor: generation === 0 ? '#fde047' : node.color,
        intensity: generation === 0 ? 1.0 : 0.58,
      });
    }
  }

  const camera = {
    rotY: -0.18,
    rotX: 0.16,
    targetRotY: -0.18,
    targetRotX: 0.16,
    velY: 0,
    velX: 0,
    panX: 0,
    panY: 0,
    targetPanX: 0,
    targetPanY: 0,
    zoom: 0.94,
    targetZoom: 0.94,
  };

  let hoveredIdx = -1;
  let selectedIdx = -1;
  let draggedNodeIdx = -1;
  let isRotatingGlobe = false;
  let isPanning = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = false;
  let searchQuery = '';
  let isPaused = false;

  const pillMap = new Map();
  nodes.forEach((node, idx) => {
    if (!node.label) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `planet-pill ${node.status === 'active' ? 'is-primary' : ''}`;
    btn.style.setProperty('--pill-color', node.color);
    btn.style.setProperty('--pill-glow', `${node.color}66`);

    const dot = document.createElement('span');
    dot.className = 'pill-dot';

    const title = document.createElement('span');
    title.className = 'pill-title';
    title.textContent = node.label;

    const tag = document.createElement('span');
    tag.className = 'pill-tag';
    if (node.id !== 'tracker') tag.style.display = 'none';

    btn.append(dot, title, tag);

    btn.addEventListener('mouseenter', () => {
      hoveredIdx = idx;
      onHoverChange?.(node);
    });
    btn.addEventListener('mouseleave', () => {
      if (hoveredIdx === idx) {
        hoveredIdx = -1;
        onHoverChange?.(null);
      }
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedIdx = idx;
      fireImpulseFromNode(idx, 0);
      onSelectNode?.(node);
    });

    labelsLayer.appendChild(btn);
    pillMap.set(idx, { el: btn, tagEl: tag });
  });

  function refreshLabelsAndBadges() {
    const trackerEntry = pillMap.get(0);
    if (trackerEntry && trackerEntry.tagEl && getTrackerSummary) {
      const summary = getTrackerSummary();
      trackerEntry.tagEl.textContent = `${summary.totalCount}`;
      trackerEntry.tagEl.style.display = summary.totalCount > 0 ? 'inline-block' : 'none';
    }
    pillMap.forEach((entry, idx) => {
      if (idx === 0) return;
      const n = nodes[idx];
      const binding = getAppBinding?.(n.id);
      if (binding) {
        entry.tagEl.textContent = 'APP';
        entry.tagEl.style.display = 'inline-block';
      } else {
        entry.tagEl.style.display = 'none';
      }
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z) {
    const cosY = Math.cos(camera.rotY);
    const sinY = Math.sin(camera.rotY);
    const cosX = Math.cos(camera.rotX);
    const sinX = Math.sin(camera.rotX);

    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;
    const ry = y * cosX - rz1 * sinX;
    const rz = y * sinX + rz1 * cosX;

    const perspective = 1050;
    const clampedRz = Math.min(perspective * 0.78, rz);
    const scale = (perspective / (perspective - clampedRz * 0.6)) * camera.zoom;

    return {
      sx: width * 0.5 + (rx + camera.panX) * scale,
      sy: height * 0.5 + (ry + camera.panY) * scale,
      scale,
      rz,
    };
  }

  function hitTestNode(clientX, clientY) {
    const sorted = nodes
      .map((n, idx) => ({ n, idx }))
      .sort((a, b) => (b.n.rz || 0) - (a.n.rz || 0));

    for (const { n, idx } of sorted) {
      const hitRadius = Math.max(n.screenR * 1.25 + (n.isHub ? 14 : 8), 14);
      const dist = Math.hypot(clientX - n.screenX, clientY - n.screenY);
      if (dist <= hitRadius) {
        return idx;
      }
    }
    return -1;
  }

  /**
   * Draws a sculpted, variable-width 3D tapered axon tube between two somas
   * with wide trumpet-like axon hillocks, wet specular highlight, and internal speckles.
   */
  function drawTaperedAxonTube(edge, focusIdx, activeSearch, searchMatches, t) {
    const na = nodes[edge.a];
    const nb = nodes[edge.b];

    const isFocused = focusIdx !== -1 && (edge.a === focusIdx || edge.b === focusIdx);
    const depthFactor = Math.max(0.25, Math.min(1.05, (edge.avgRz + 620) / 1150));

    let alpha = 0.85 * depthFactor;
    if (focusIdx !== -1) {
      alpha = isFocused ? 0.98 : 0.22;
    }
    if (activeSearch) {
      alpha = searchMatches.has(edge.a) || searchMatches.has(edge.b) ? 0.95 : 0.2;
    }

    const steps = 14;
    const leftPts = [];
    const rightPts = [];
    const rootHalfA = na.screenR * 0.42;
    const rootHalfB = nb.screenR * 0.42;
    const waistHalf = Math.max(1.2, edge.waistWidth * edge.avgScale * 0.52);

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const pt = evalQuadBezier(edge.ax, edge.ay, edge.cx, edge.cy, edge.bx, edge.by, u);
      const tan = evalQuadTangent(edge.ax, edge.ay, edge.cx, edge.cy, edge.bx, edge.by, u);
      const nx = -tan.y;
      const ny = tan.x;

      // Hyperbolic trumpet flare at both soma junctions tapering to slender axon waist
      const flareA = Math.pow(1 - u, 3.2) * (rootHalfA - waistHalf);
      const flareB = Math.pow(u, 3.2) * (rootHalfB - waistHalf);
      const hw = waistHalf + Math.max(0, flareA) + Math.max(0, flareB);

      leftPts.push({ x: pt.x + nx * hw, y: pt.y + ny * hw, hw });
      rightPts.push({ x: pt.x - nx * hw, y: pt.y - ny * hw, hw });
    }

    const rgbA = hexToRgb(na.color);
    const rgbB = hexToRgb(nb.color);
    const deepA = hexToRgb(na.deepColor || '#1e1b4b');
    const deepB = hexToRgb(nb.deepColor || '#3b0764');

    // Construct closed tapered tube polygon
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();

    // Dark translucent violet-indigo cellular body fill
    const bodyGrad = ctx.createLinearGradient(edge.ax, edge.ay, edge.bx, edge.by);
    bodyGrad.addColorStop(0, `rgba(${rgbA.r}, ${rgbA.g}, ${rgbA.b}, ${0.68 * alpha})`);
    bodyGrad.addColorStop(0.25, `rgba(${deepA.r}, ${deepA.g}, ${deepA.b}, ${0.86 * alpha})`);
    bodyGrad.addColorStop(0.5, `rgba(18, 16, 44, ${0.9 * alpha})`);
    bodyGrad.addColorStop(0.75, `rgba(${deepB.r}, ${deepB.g}, ${deepB.b}, ${0.86 * alpha})`);
    bodyGrad.addColorStop(1, `rgba(${rgbB.r}, ${rgbB.g}, ${rgbB.b}, ${0.68 * alpha})`);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip to tube and draw glittering crystalline speckles inside the axon skin
    ctx.save();
    ctx.clip();
    for (const dot of edge.axonDots) {
      const pt = evalQuadBezier(edge.ax, edge.ay, edge.cx, edge.cy, edge.bx, edge.by, dot.t);
      const tan = evalQuadTangent(edge.ax, edge.ay, edge.cx, edge.cy, edge.bx, edge.by, dot.t);
      const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + dot.phase);
      const dRgb = hexToRgb(dot.color);
      const s = dot.size * Math.min(1.25, Math.max(0.6, edge.avgScale));
      const sx = pt.x - tan.y * dot.offsetRatio * edge.avgScale * 1.4;
      const sy = pt.y + tan.x * dot.offsetRatio * edge.avgScale * 1.4;
      ctx.fillStyle = `rgba(${dRgb.r}, ${dRgb.g}, ${dRgb.b}, ${(alpha * tw * 0.92).toFixed(3)})`;
      ctx.fillRect(sx - s * 0.5, sy - s * 0.5, s, s);
    }
    ctx.restore();

    // 3D Wet-membrane specular highlight ridge along the upper tube edge
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    ctx.strokeStyle = `rgba(224, 231, 255, ${(isFocused ? 0.88 : 0.52) * alpha})`;
    ctx.lineWidth = Math.max(0.8, 1.35 * edge.avgScale);
    ctx.stroke();

    // Shadowed opposite membrane edge for 3D cylindrical depth
    ctx.beginPath();
    ctx.moveTo(rightPts[0].x, rightPts[0].y);
    for (let i = 1; i < rightPts.length; i++) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.strokeStyle = `rgba(129, 140, 248, ${0.28 * alpha})`;
    ctx.lineWidth = Math.max(0.6, 0.9 * edge.avgScale);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Builds a sculpted concave multipolar star polygon around (sx, sy)
   * whose arms flare seamlessly into every outgoing axon & primary dendrite angle.
   */
  function traceConcaveNeuronSoma(sx, sy, r, strandAngles, t, breathPhase) {
    // Merge & deduplicate close angles so valleys stay well-formed
    const sorted = [...strandAngles].map(normalizeAngle).sort((a, b) => a - b);
    const angles = [];
    for (const a of sorted) {
      if (angles.length === 0 || a - angles[angles.length - 1] > 0.36) {
        angles.push(a);
      }
    }
    if (angles.length > 1 && Math.PI * 2 - angles[angles.length - 1] + angles[0] < 0.36) {
      angles.pop();
    }
    // Fallback if isolated
    while (angles.length < 4) {
      angles.push((angles.length * Math.PI) / 2);
    }

    const anchors = [];
    for (let i = 0; i < angles.length; i++) {
      const a0 = angles[i];
      const a1 = i === angles.length - 1 ? angles[0] + Math.PI * 2 : angles[i + 1];
      const gap = a1 - a0;

      // Wide trumpet arm pointing out along strand a0
      const armReach = r * (1.72 + 0.08 * Math.sin(t * 1.2 + breathPhase + i));
      const rootSpread = Math.min(0.22, gap * 0.24);
      anchors.push({
        x: sx + Math.cos(a0 - rootSpread) * (r * 1.25),
        y: sy + Math.sin(a0 - rootSpread) * (r * 1.25),
      });
      anchors.push({
        x: sx + Math.cos(a0) * armReach,
        y: sy + Math.sin(a0) * armReach,
      });
      anchors.push({
        x: sx + Math.cos(a0 + rootSpread) * (r * 1.25),
        y: sy + Math.sin(a0 + rootSpread) * (r * 1.25),
      });

      // Deep concave valley between strand a0 and strand a1
      const midA = a0 + gap * 0.5;
      const valleyDepth = r * (gap > 1.2 ? 0.56 : 0.72);
      anchors.push({
        x: sx + Math.cos(midA) * valleyDepth,
        y: sy + Math.sin(midA) * valleyDepth,
      });
    }

    ctx.beginPath();
    const len = anchors.length;
    const startX = (anchors[len - 1].x + anchors[0].x) * 0.5;
    const startY = (anchors[len - 1].y + anchors[0].y) * 0.5;
    ctx.moveTo(startX, startY);
    for (let i = 0; i < len; i++) {
      const p = anchors[i];
      const next = anchors[(i + 1) % len];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + next.x) * 0.5, (p.y + next.y) * 0.5);
    }
    ctx.closePath();
  }

  function drawNeuron(node, nodeIdx, alphaScale, t) {
    const {
      screenX: x,
      screenY: y,
      screenR: baseR,
      color,
      deepColor,
      nucleusColor,
      isHub,
      speckles,
      dendriteTrees,
      breathFreq,
      breathPhase,
      surge,
    } = node;

    const rgb = hexToRgb(color);
    const deepRgb = hexToRgb(deepColor || '#312e81');
    const nucRgb = hexToRgb(nucleusColor || '#fde68a');
    const bright = mixWithWhite(rgb, 0.68);
    const isHighlighted = node._highlighted;

    const breath = 1 + 0.04 * Math.sin(t * breathFreq + breathPhase) + surge * 0.16;
    const r = baseR * breath;

    // Distant background bokeh neurons (like blurred background cells in reference photo)
    const isBokehFar = node.rz < -290 && !isHub && !isHighlighted;
    if (isBokehFar) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bokehR = r * 2.5;
      const bg = ctx.createRadialGradient(x, y, 0, x, y, bokehR);
      bg.addColorStop(0, `rgba(${nucRgb.r}, ${nucRgb.g}, ${nucRgb.b}, ${0.52 * alphaScale})`);
      bg.addColorStop(0.32, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.26 * alphaScale})`);
      bg.addColorStop(0.68, `rgba(${deepRgb.r}, ${deepRgb.g}, ${deepRgb.b}, ${0.14 * alphaScale})`);
      bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, y, bokehR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Collect 2D angles of all joined axon strands + dendritic tree roots for concave star sculpting
    const strandAngles = [];
    const links = adjacency[nodeIdx] || [];
    for (const l of links) {
      const e = edges[l.edgeIdx];
      const target = nodes[l.neighbor];
      if (!e || !target) continue;
      // Tangent angle leaving this neuron along the curved axon
      const ang = Math.atan2(e.cy - y, e.cx - x);
      strandAngles.push(ang);
    }

    // 1. Draw crooked 3-level fractal dendritic trees and gather their root angles
    ctx.save();
    for (const tree of dendriteTrees) {
      const rootProj = project(
        node.x + tree.rootDir.x * 40,
        node.y + tree.rootDir.y * 40,
        node.z + tree.rootDir.z * 40
      );
      strandAngles.push(Math.atan2(rootProj.sy - y, rootProj.sx - x));

      for (const br of tree.branches) {
        const sway = Math.sin(t * 0.95 + br.swayPhase) * (1.8 + br.level * 1.4) * node.depthScale;
        ctx.beginPath();
        let lastPt = null;
        for (let pIdx = 0; pIdx < br.pts.length; pIdx++) {
          const pt = br.pts[pIdx];
          const proj = project(node.x + pt.x, node.y + pt.y, node.z + pt.z);
          const px = proj.sx + sway * (pIdx / br.pts.length);
          const py = proj.sy - sway * 0.45 * (pIdx / br.pts.length);
          if (pIdx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
          lastPt = { x: px, y: py };
        }

        const brAlpha = (br.level === 0 ? 0.78 : br.level === 1 ? 0.54 : 0.34) * alphaScale;
        ctx.strokeStyle =
          br.level === 0
            ? `rgba(${bright.r}, ${bright.g}, ${bright.b}, ${brAlpha})`
            : `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${brAlpha})`;
        ctx.lineWidth = Math.max(0.45, br.width * node.depthScale);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Tiny warm gold synaptic bouton at twig tips
        if (br.hasBouton && lastPt) {
          ctx.fillStyle = `rgba(253, 230, 138, ${(0.75 * alphaScale).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(lastPt.x, lastPt.y, Math.max(0.8, 1.45 * node.depthScale), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // 2. Soft atmospheric indigo-violet aura around soma
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = r * (2.3 + surge * 1.5 + (isHighlighted ? 0.55 : 0));
    const aura = ctx.createRadialGradient(x, y, r * 0.25, x, y, auraR);
    aura.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(0.24 + surge * 0.4) * alphaScale})`);
    aura.addColorStop(0.5, `rgba(${deepRgb.r}, ${deepRgb.g}, ${deepRgb.b}, ${0.14 * alphaScale})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Sculpted Concave Multipolar Neuron Soma
    ctx.save();
    traceConcaveNeuronSoma(x, y, r, strandAngles, t, breathPhase);

    // Rich 3D cellular gradient: bright lavender rim -> deep cosmic violet-indigo interior
    const bodyGrad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.08, x, y, r * 1.75);
    bodyGrad.addColorStop(0, `rgba(${bright.r}, ${bright.g}, ${bright.b}, ${0.95 * alphaScale})`);
    bodyGrad.addColorStop(0.42, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.8 * alphaScale})`);
    bodyGrad.addColorStop(0.82, `rgba(${deepRgb.r}, ${deepRgb.g}, ${deepRgb.b}, ${0.94 * alphaScale})`);
    bodyGrad.addColorStop(1, `rgba(${bright.r}, ${bright.g}, ${bright.b}, ${0.92 * alphaScale})`);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Wet translucent membrane rim edge
    ctx.strokeStyle = `rgba(224, 231, 255, ${(0.78 + surge * 0.22 + (isHighlighted ? 0.2 : 0)) * alphaScale})`;
    ctx.lineWidth = isHub ? 1.55 : 1.05;
    ctx.stroke();

    // Clip inside exact concave star soma for warm golden nucleus + crystalline sparkles
    ctx.clip();

    // Warm Golden Glowing Nucleus inside soma (signature look of the reference image!)
    const nucR = r * (0.82 + surge * 0.38);
    const nucGrad = ctx.createRadialGradient(x, y, 0, x, y, nucR);
    nucGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.98 + surge * 0.02) * alphaScale})`);
    nucGrad.addColorStop(0.28, `rgba(${nucRgb.r}, ${nucRgb.g}, ${nucRgb.b}, ${0.96 * alphaScale})`);
    nucGrad.addColorStop(0.62, `rgba(245, 158, 11, ${0.52 * alphaScale})`);
    nucGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nucGrad;
    ctx.beginPath();
    ctx.arc(x, y, nucR, 0, Math.PI * 2);
    ctx.fill();

    // Dense crystalline white & gold sparkles across the cell membrane
    for (const sp of speckles) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.5 + sp.phase);
      const sRgb = hexToRgb(sp.color);
      const sx = x + sp.dx * r * 1.1;
      const sy = y + sp.dy * r * 1.1;
      const sz = sp.size * Math.min(1.25, Math.max(0.55, node.depthScale));
      ctx.fillStyle = `rgba(${sRgb.r}, ${sRgb.g}, ${sRgb.b}, ${(tw * 0.95 * alphaScale).toFixed(3)})`;
      ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
    }

    ctx.restore();

    // Depolarization shockwave ring on click
    if (surge > 0.05) {
      const ringR = r * (1.45 + (1 - surge) * 2.7);
      ctx.beginPath();
      ctx.arc(x, y, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(253, 230, 138, ${(surge * 0.72 * alphaScale).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  function drawImpulsePacket(imp) {
    const e = edges[imp.edgeIdx];
    if (!e) return;
    const pHead = imp.reverse ? 1 - imp.progress : imp.progress;
    const pTail = imp.reverse ? Math.min(1, pHead + 0.24) : Math.max(0, pHead - 0.24);
    const head = evalQuadBezier(e.ax, e.ay, e.cx, e.cy, e.bx, e.by, pHead);

    const steps = 8;
    const tailRgb = hexToRgb(imp.tailColor || '#fbbf24');
    const headRgb = hexToRgb(imp.color || '#ffffff');

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < steps; s++) {
      const t0 = pTail + ((pHead - pTail) * s) / steps;
      const t1 = pTail + ((pHead - pTail) * (s + 1)) / steps;
      const pt0 = evalQuadBezier(e.ax, e.ay, e.cx, e.cy, e.bx, e.by, t0);
      const pt1 = evalQuadBezier(e.ax, e.ay, e.cx, e.cy, e.bx, e.by, t1);
      const ratio = (s + 1) / steps;

      ctx.strokeStyle = `rgba(${Math.round(tailRgb.r + (headRgb.r - tailRgb.r) * ratio)}, ${Math.round(
        tailRgb.g + (headRgb.g - tailRgb.g) * ratio
      )}, ${Math.round(tailRgb.b + (headRgb.b - tailRgb.b) * ratio)}, ${(ratio * 0.96 * imp.intensity).toFixed(3)})`;
      ctx.lineWidth = (1.6 + ratio * 3.4) * imp.intensity;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt0.x, pt0.y);
      ctx.lineTo(pt1.x, pt1.y);
      ctx.stroke();
    }

    const flareR = 13 * imp.intensity;
    const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, flareR);
    g.addColorStop(0, `rgba(255, 255, 255, ${imp.intensity})`);
    g.addColorStop(0.32, `rgba(${tailRgb.r}, ${tailRgb.g}, ${tailRgb.b}, ${0.78 * imp.intensity})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(head.x, head.y, flareR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let lastTime = performance.now();
  let rafId = null;

  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    if (!isPaused) {
      if (!isRotatingGlobe) {
        if (Math.abs(camera.velY) > 0.0001 || Math.abs(camera.velX) > 0.0001) {
          camera.targetRotY += camera.velY;
          camera.targetRotX = Math.max(-1.4, Math.min(1.4, camera.targetRotX + camera.velX));
          camera.velY *= 0.93;
          camera.velX *= 0.93;
        } else if (hoveredIdx === -1 && draggedNodeIdx === -1) {
          camera.targetRotY += 0.014 * dt;
        }
      }

      camera.rotY += (camera.targetRotY - camera.rotY) * 0.14;
      camera.rotX += (camera.targetRotX - camera.rotX) * 0.14;
      camera.panX += (camera.targetPanX - camera.panX) * 0.12;
      camera.panY += (camera.targetPanY - camera.panY) * 0.12;
      camera.zoom += (camera.targetZoom - camera.zoom) * 0.12;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // 1. Subtle deep smoky violet/indigo atmospheric haze
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const fog of bioFog) {
        const p = project(fog.x, fog.y, fog.z);
        const fr = fog.r * p.scale;
        const rgb = hexToRgb(fog.color);
        const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, fr);
        g.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${fog.alpha})`);
        g.addColorStop(0.55, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${fog.alpha * 0.35})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Project neurons
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.surge > 0) n.surge = Math.max(0, n.surge - dt * 1.45);
        if (i !== draggedNodeIdx) {
          n.x = n.baseX + Math.sin(t * n.driftSpeed + n.driftPhase) * n.driftAmp;
          n.y = n.baseY + Math.cos(t * n.driftSpeed * INV_PHI + n.driftPhase) * n.driftAmp * INV_PHI;
          n.z = n.baseZ + Math.sin(t * n.driftSpeed * 0.72 + n.driftPhase) * n.driftAmp * INV_PHI;
        }
        const p = project(n.x, n.y, n.z);
        n.screenX = p.sx;
        n.screenY = p.sy;
        n.depthScale = p.scale;
        n.rz = p.rz;
        n.screenR = Math.max(4, n.radius * p.scale);
      }

      // 3. Project curved axon Bezier controls
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const na = nodes[e.a];
        const nb = nodes[e.b];
        const sway = Math.sin(t * 0.85 + e.swayPhase) * 12;
        const midX = (na.x + nb.x) * 0.5 + e.ctrlOffset.x + sway;
        const midY = (na.y + nb.y) * 0.5 + e.ctrlOffset.y + sway * 0.55;
        const midZ = (na.z + nb.z) * 0.5 + e.ctrlOffset.z;
        const cp = project(midX, midY, midZ);
        e.ax = na.screenX;
        e.ay = na.screenY;
        e.cx = cp.sx;
        e.cy = cp.sy;
        e.bx = nb.screenX;
        e.by = nb.screenY;
        e.avgRz = (na.rz + nb.rz) * 0.5;
        e.avgScale = (na.depthScale + nb.depthScale) * 0.5;
      }

      const activeSearch = searchQuery.trim().toLowerCase();
      const searchMatches = new Set();
      if (activeSearch) {
        nodes.forEach((n, idx) => {
          if (n.label && n.label.toLowerCase().includes(activeSearch)) {
            searchMatches.add(idx);
          }
        });
      }

      const focusIdx = hoveredIdx !== -1 ? hoveredIdx : selectedIdx;
      const connectedSet = new Set();
      if (focusIdx !== -1) {
        connectedSet.add(focusIdx);
        edges.forEach((e) => {
          if (e.a === focusIdx) connectedSet.add(e.b);
          if (e.b === focusIdx) connectedSet.add(e.a);
        });
      }

      nodes.forEach((n, idx) => {
        if (activeSearch) {
          n._highlighted = searchMatches.has(idx);
        } else if (focusIdx !== -1) {
          n._highlighted = connectedSet.has(idx);
        } else {
          n._highlighted = false;
        }
      });

      // 4. Draw sculpted tapered axon tubes back-to-front
      const sortedEdges = edges
        .map((e, idx) => ({ e, idx }))
        .sort((a, b) => a.e.avgRz - b.e.avgRz);

      for (const { e } of sortedEdges) {
        drawTaperedAxonTube(e, focusIdx, activeSearch, searchMatches, t);
      }

      // 5. Spontaneous subtle synaptic activity + active click impulses
      if (now >= nextAmbientPulseAt) {
        const randIdx = Math.floor(Math.random() * nodes.length);
        const links = adjacency[randIdx];
        if (links && links.length > 0) {
          const link = links[Math.floor(Math.random() * links.length)];
          impulses.push({
            edgeIdx: link.edgeIdx,
            fromIdx: randIdx,
            toIdx: link.neighbor,
            reverse: link.reverse,
            progress: 0,
            speed: 0.95 + Math.random() * 0.35,
            generation: 2,
            color: '#fffbeb',
            tailColor: '#fbbf24',
            intensity: 0.62,
          });
        }
        nextAmbientPulseAt = now + 650 + Math.random() * 900;
      }

      for (let i = impulses.length - 1; i >= 0; i--) {
        const imp = impulses[i];
        imp.progress += imp.speed * dt;
        if (imp.progress >= 1) {
          if (imp.generation === 0) {
            fireImpulseFromNode(imp.toIdx, 1, imp.edgeIdx);
          } else if (imp.generation === 1) {
            nodes[imp.toIdx].surge = Math.max(nodes[imp.toIdx].surge, 0.35);
          }
          impulses.splice(i, 1);
          continue;
        }
        drawImpulsePacket(imp);
      }

      // 6. Draw sculpted multipolar neurons back-to-front
      const drawOrder = nodes
        .map((n, idx) => ({ n, idx }))
        .sort((a, b) => a.n.rz - b.n.rz);

      for (const { n, idx } of drawOrder) {
        const depthFade = Math.max(0.4, Math.min(1, (n.rz + 680) / 1050));
        let alphaScale = depthFade;
        if (activeSearch) {
          alphaScale = searchMatches.has(idx) ? 1 : 0.22;
        } else if (focusIdx !== -1 && !connectedSet.has(idx)) {
          alphaScale = 0.36;
        }
        drawNeuron(n, idx, alphaScale, t);
      }

      // 7. Floating warm gold & lavender bokeh spores
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < spores.length; i++) {
        const sp = spores[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        if (Math.hypot(sp.x, sp.y, sp.z) > 1250) {
          sp.x *= -0.85;
          sp.y *= -0.85;
          sp.z *= -0.85;
        }
        const p = project(sp.x, sp.y, sp.z);
        if (p.sx < -16 || p.sx > width + 16 || p.sy < -16 || p.sy > height + 16) continue;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 1.9 + sp.phase);
        const rgb = hexToRgb(sp.color);
        const sr = sp.size * Math.min(1.4, Math.max(0.65, p.scale));
        const glowR = sp.isBokeh ? sr * 3.1 : sr * 2.2;
        const g = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, glowR);
        g.addColorStop(0, `rgba(${sp.isBokeh ? rgb.r : 255}, ${sp.isBokeh ? rgb.g : 255}, ${sp.isBokeh ? rgb.b : 255}, ${(sp.alpha * twinkle).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(sp.alpha * twinkle * 0.55).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 8. Sync capsule labels
      pillMap.forEach((entry, idx) => {
        const n = nodes[idx];
        const el = entry.el;
        const yOffset = n.screenR * 1.45 + 10;
        el.style.left = `${n.screenX}px`;
        el.style.top = `${n.screenY - yOffset}px`;
        el.style.zIndex = String(Math.round(n.rz + 1200));

        const depthOpacity = Math.max(0.42, Math.min(1, (n.rz + 560) / 860));
        const isHighlighted =
          hoveredIdx === idx ||
          selectedIdx === idx ||
          (activeSearch && searchMatches.has(idx));
        const isDimmed =
          (activeSearch && !searchMatches.has(idx)) ||
          (!activeSearch && focusIdx !== -1 && !connectedSet.has(idx));

        el.style.opacity = isDimmed ? '0.2' : String(depthOpacity);
        el.classList.toggle('highlighted', Boolean(isHighlighted));
      });
    }

    rafId = requestAnimationFrame(render);
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    dragMoved = false;

    const hitIdx = hitTestNode(e.clientX, e.clientY);
    if (hitIdx !== -1 && e.button === 0 && !e.shiftKey) {
      draggedNodeIdx = hitIdx;
      canvas.style.cursor = 'grabbing';
    } else if (e.button === 2 || e.shiftKey) {
      isPanning = true;
      canvas.style.cursor = 'move';
    } else {
      isRotatingGlobe = true;
      camera.velX = 0;
      camera.velY = 0;
      canvas.style.cursor = 'grabbing';
    }
  });

  window.addEventListener('pointermove', (e) => {
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (draggedNodeIdx !== -1) {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 14) {
        dragMoved = true;
      }
      if (dragMoved) {
        const node = nodes[draggedNodeIdx];
        const scale = node.depthScale || 1;
        const cosY = Math.cos(camera.rotY);
        const sinY = Math.sin(camera.rotY);
        const cosX = Math.cos(camera.rotX);
        const sinX = Math.sin(camera.rotX);
        const wx = dx / scale;
        const wy = dy / scale;
        node.baseX += wx * cosY + wy * sinX * sinY;
        node.baseY += wy * cosX;
        node.baseZ += -wx * sinY + wy * sinX * cosY;
        node.x = node.baseX;
        node.y = node.baseY;
        node.z = node.baseZ;
      }
      return;
    }

    if (isRotatingGlobe) {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 10) {
        dragMoved = true;
      }
      const dRotY = dx * 0.0056;
      const dRotX = dy * 0.005;
      camera.targetRotY += dRotY;
      camera.targetRotX = Math.max(-1.4, Math.min(1.4, camera.targetRotX + dRotX));
      camera.velY = dRotY * 0.72;
      camera.velX = dRotX * 0.72;
      return;
    }

    if (isPanning) {
      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 4) {
        dragMoved = true;
      }
      camera.targetPanX += dx / camera.zoom;
      camera.targetPanY += dy / camera.zoom;
      return;
    }

    const hitIdx = hitTestNode(e.clientX, e.clientY);
    if (hitIdx !== hoveredIdx) {
      hoveredIdx = hitIdx;
      if (hitIdx !== -1) {
        canvas.style.cursor = 'pointer';
        onHoverChange?.(nodes[hitIdx]);
      } else {
        canvas.style.cursor = 'grab';
        onHoverChange?.(null);
      }
    }
  });

  window.addEventListener('pointerup', () => {
    if (draggedNodeIdx !== -1 && !dragMoved) {
      const clickedNode = nodes[draggedNodeIdx];
      selectedIdx = draggedNodeIdx;
      fireImpulseFromNode(draggedNodeIdx, 0);
      onSelectNode?.(clickedNode);
    } else if (isRotatingGlobe && !dragMoved) {
      selectedIdx = -1;
    }
    draggedNodeIdx = -1;
    isRotatingGlobe = false;
    isPanning = false;
    canvas.style.cursor = hoveredIdx !== -1 ? 'pointer' : 'grab';
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      camera.targetZoom = Math.min(2.5, Math.max(0.35, camera.targetZoom * factor));
    },
    { passive: false }
  );

  resize();
  window.addEventListener('resize', resize);
  refreshLabelsAndBadges();
  rafId = requestAnimationFrame(render);

  function rotateGlobeToNode(n) {
    const targetYaw = -Math.atan2(n.baseX, n.baseZ);
    const horiz = Math.hypot(n.baseX, n.baseZ);
    const targetPitch = Math.max(-1.2, Math.min(1.2, Math.atan2(n.baseY, horiz)));
    camera.targetRotY = targetYaw;
    camera.targetRotX = targetPitch;
    camera.targetPanX = 0;
    camera.targetPanY = 0;
    camera.velX = 0;
    camera.velY = 0;
  }

  return {
    setPaused(paused) {
      isPaused = paused;
      labelsLayer.style.display = paused ? 'none' : 'block';
    },
    setSearchQuery(q) {
      searchQuery = q || '';
    },
    focusFirstSearchMatch() {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return;
      const idx = nodes.findIndex((n) => n.label && n.label.toLowerCase().includes(q));
      if (idx !== -1) {
        const n = nodes[idx];
        rotateGlobeToNode(n);
        camera.targetZoom = 1.15;
        selectedIdx = idx;
        fireImpulseFromNode(idx, 0);
        onSelectNode?.(n);
      }
    },
    focusNodeById(id) {
      const idx = nodes.findIndex((n) => n.id === id);
      if (idx === -1) return null;
      const n = nodes[idx];
      rotateGlobeToNode(n);
      selectedIdx = idx;
      fireImpulseFromNode(idx, 0);
      return n;
    },
    getConnectedLabeledNodes(nodeId) {
      const idx = nodes.findIndex((n) => n.id === nodeId);
      if (idx === -1) return [];
      const result = [];
      edges.forEach((e) => {
        const otherIdx = e.a === idx ? e.b : e.b === idx ? e.a : -1;
        if (otherIdx !== -1 && nodes[otherIdx].label) {
          result.push(nodes[otherIdx]);
        }
      });
      return result;
    },
    resetCamera() {
      camera.targetRotY = -0.18;
      camera.targetRotX = 0.16;
      camera.targetPanX = 0;
      camera.targetPanY = 0;
      camera.targetZoom = 0.94;
      camera.velX = 0;
      camera.velY = 0;
      selectedIdx = -1;
    },
    refreshTrackerBadge: refreshLabelsAndBadges,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
