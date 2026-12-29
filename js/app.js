import { createCursorHalo } from './cursor-halo.js';
import { createCosmosEngine } from './cosmos.js';
import { createTrackerController } from './tracker.js';
import { createVaultController } from './vault.js';
import { createFocusController } from './focus.js';
import { createCalendarController } from './calendar.js';
import { createPlannerController } from './planner.js';
import { createJournalController } from './journal.js';
import { createGoalsController } from './goals.js';
import { createWebHubController } from './webhub.js';
import { createGardenController } from './garden.js';

const APP_BINDINGS_KEY = 'cosmic_terminal_app_bindings_v1';

const APP_PRESETS = [
  { id: 'chrome', name: 'Google Chrome' },
  { id: 'vscode', name: 'VS Code' },
  { id: 'terminal', name: 'Windows Terminal' },
  { id: 'explorer', name: 'File Explorer' },
  { id: 'spotify', name: 'Spotify' },
  { id: 'notepad', name: 'Notepad' },
  { id: 'calc', name: 'Calculator' },
  { id: 'edge', name: 'Microsoft Edge' },
  { id: 'custom', name: 'Custom .exe Path' },
];

function loadBindings() {
  try {
    const raw = localStorage.getItem(APP_BINDINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return {
    chrome: { appId: 'chrome', label: 'Google Chrome', url: '' },
  };
}

function saveBindings(bindings) {
  try {
    localStorage.setItem(APP_BINDINGS_KEY, JSON.stringify(bindings));
  } catch {
    // Ignore storage errors
  }
}

const cosmosCanvas = document.getElementById('cosmos-canvas');
const cursorCanvas = document.getElementById('cursor-canvas');
const labelsLayer = document.getElementById('planet-labels-layer');
const cosmosView = document.getElementById('cosmos-view');
const trackerView = document.getElementById('tracker-view');
const vaultView = document.getElementById('vault-view');
const focusView = document.getElementById('focus-view');
const calendarView = document.getElementById('calendar-view');
const plannerView = document.getElementById('planner-view');
const journalView = document.getElementById('journal-view');
const goalsView = document.getElementById('goals-view');
const webhubView = document.getElementById('webhub-view');
const gardenView = document.getElementById('garden-view');
const warpOverlay = document.getElementById('warp-overlay');

const navButtons = Array.from(document.querySelectorAll('.mode-switcher .mode-btn'));
const brandHomeBtn = document.getElementById('brand-home-btn');
const backToCosmosBtn = document.getElementById('back-to-cosmos-btn');
const resetCameraBtn = document.getElementById('reset-camera-btn');
const searchInput = document.getElementById('sphere-search');
const clockEl = document.getElementById('hud-clock');

const inspectorPanel = document.getElementById('node-inspector');
const inspectorBadge = document.getElementById('inspector-badge');
const inspectorOrb = document.getElementById('inspector-orb');
const inspectorTitle = document.getElementById('inspector-title');
const inspectorSubtitle = document.getElementById('inspector-subtitle');
const inspectorBody = document.getElementById('inspector-body');
const inspectorLinks = document.getElementById('inspector-links');
const inspectorClose = document.getElementById('inspector-close');

// Toast element
const toastEl = document.createElement('div');
toastEl.className = 'cosmic-toast';
document.body.appendChild(toastEl);
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2800);
}

let appBindings = loadBindings();
let activeView = 'cosmos';
let cosmosEngine = null;

function updateClock() {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
updateClock();
setInterval(updateClock, 1000);

async function launchAppBinding(binding) {
  try {
    showToast(`Launching ${binding.label || binding.appId}...`);
    const res = await fetch('/api/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: binding.appId === 'custom' ? undefined : binding.appId,
        customPath: binding.appId === 'custom' ? binding.customPath : undefined,
        url: binding.url || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast(data.error || 'Could not launch application.');
    } else {
      showToast(`Opened ${data.launched || binding.label}`);
    }
  } catch {
    // Graceful fallback when hosted statically (GitHub Pages / iPad)
    const fallbackUrl = binding.url || (binding.appId === 'chrome' ? 'https://www.google.com' : '');
    if (fallbackUrl) {
      window.open(fallbackUrl, '_blank', 'noopener');
      showToast(`Opened ${fallbackUrl} in new tab`);
    } else {
      showToast('Local .exe launcher needs desktop server.js (bind a URL for web/iPad).');
    }
  }
}

const cursorHalo = createCursorHalo(cursorCanvas);

const trackerController = createTrackerController({
  onDataChange() {
    cosmosEngine?.refreshTrackerBadge();
  },
});

const vaultController = createVaultController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const gardenController = createGardenController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const focusController = createFocusController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
  onSessionComplete: () => gardenController.growActiveSapling('Focus Session'),
});

const calendarController = createCalendarController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const plannerController = createPlannerController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const journalController = createJournalController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const goalsController = createGoalsController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const webhubController = createWebHubController({
  onBackToCosmos: () => switchView('cosmos'),
  onNotify: showToast,
});

const VIEW_MAP = {
  cosmos: cosmosView,
  tracker: trackerView,
  planner: plannerView,
  journal: journalView,
  vault: vaultView,
  focus: focusView,
  calendar: calendarView,
  goals: goalsView,
  webhub: webhubView,
  garden: gardenView,
};

function switchView(target) {
  if (!VIEW_MAP[target] || target === activeView) return;
  if (activeView === 'focus') focusController.close();

  activeView = target;
  inspectorPanel.classList.add('hidden');
  warpOverlay.classList.add('active');

  setTimeout(() => {
    Object.entries(VIEW_MAP).forEach(([key, el]) => {
      const isTarget = key === target;
      el.classList.toggle('active', isTarget);
      if (key !== 'cosmos') {
        el.setAttribute('aria-hidden', isTarget ? 'false' : 'true');
      }
    });

    navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === target);
    });

    const inModule = target !== 'cosmos';
    document.body.classList.toggle('tracker-active', target === 'tracker');
    document.body.classList.toggle('module-active', inModule);
    cosmosEngine?.setPaused(inModule);

    if (target === 'tracker') trackerController.render();
    else if (target === 'planner') plannerController.open();
    else if (target === 'journal') journalController.open();
    else if (target === 'vault') vaultController.open();
    else if (target === 'focus') focusController.open();
    else if (target === 'calendar') calendarController.open();
    else if (target === 'goals') goalsController.open();
    else if (target === 'webhub') webhubController.open();
    else if (target === 'garden') gardenController.open();

    setTimeout(() => {
      warpOverlay.classList.remove('active');
    }, 140);
  }, 180);
}

function openInspector(node) {
  const existingBinding = appBindings[node.id] || node.defaultApp || null;

  inspectorBadge.textContent = existingBinding
    ? 'APP LAUNCHER SPHERE'
    : node.badge || (node.isHub ? 'SPHERE NODE' : 'GALAXY NODE');
  inspectorOrb.style.background = `radial-gradient(circle at 32% 32%, #ffffff, ${node.color})`;
  inspectorOrb.style.color = node.color;
  inspectorTitle.textContent = node.label || 'Galaxy Sphere';
  inspectorSubtitle.textContent = existingBinding
    ? `Linked to ${existingBinding.label}`
    : node.subtitle || 'Connected constellation node';

  inspectorBody.innerHTML = '';

  const intro = document.createElement('p');
  intro.style.margin = '0';
  intro.textContent = existingBinding
    ? `Clicking this sphere launches ${existingBinding.label} directly on your PC. Customize its URL or switch the linked app below.`
    : node.isHub
      ? 'This sphere is open for a custom workspace module or can be bound directly to launch any desktop app / website.'
      : 'Part of the 3D golden-spiral galaxy. Drag any sphere or bind it to a desktop app below.';
  inspectorBody.appendChild(intro);

  const box = document.createElement('div');
  box.className = 'inspector-app-box';

  if (existingBinding) {
    const launchBtn = document.createElement('button');
    launchBtn.type = 'button';
    launchBtn.className = 'inspector-action-btn';
    launchBtn.textContent = `Launch ${existingBinding.label}`;
    launchBtn.addEventListener('click', () => launchAppBinding(existingBinding));
    box.appendChild(launchBtn);
  }

  const select = document.createElement('select');
  select.className = 'inspector-select';
  APP_PRESETS.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    if (existingBinding?.appId === p.id) opt.selected = true;
    select.appendChild(opt);
  });

  const customInput = document.createElement('input');
  customInput.type = 'text';
  customInput.className = 'inspector-input';
  customInput.placeholder = 'Full .exe path (e.g. C:\\Program Files\\...\\app.exe)';
  customInput.value = existingBinding?.customPath || '';
  customInput.style.display = select.value === 'custom' ? 'block' : 'none';

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'inspector-input';
  urlInput.placeholder = 'Optional URL to open (e.g. https://youtube.com)';
  urlInput.value = existingBinding?.url || '';

  select.addEventListener('change', () => {
    customInput.style.display = select.value === 'custom' ? 'block' : 'none';
  });

  const btnRow = document.createElement('div');
  btnRow.className = 'inspector-btn-row';

  const bindBtn = document.createElement('button');
  bindBtn.type = 'button';
  bindBtn.className = 'inspector-action-btn';
  bindBtn.textContent = existingBinding ? 'Update Link' : 'Bind App';
  bindBtn.addEventListener('click', () => {
    const chosen = APP_PRESETS.find((p) => p.id === select.value);
    const binding = {
      appId: select.value,
      label: chosen ? chosen.name : select.value,
      customPath: customInput.value.trim(),
      url: urlInput.value.trim(),
    };
    appBindings[node.id] = binding;
    saveBindings(appBindings);
    cosmosEngine?.refreshTrackerBadge();
    showToast(`Bound "${node.label || 'Sphere'}" -> ${binding.label}`);
    openInspector(node);
  });

  btnRow.appendChild(bindBtn);

  if (existingBinding) {
    const unbindBtn = document.createElement('button');
    unbindBtn.type = 'button';
    unbindBtn.className = 'subtle-btn danger';
    unbindBtn.textContent = 'Unbind';
    unbindBtn.addEventListener('click', () => {
      delete appBindings[node.id];
      saveBindings(appBindings);
      cosmosEngine?.refreshTrackerBadge();
      showToast('App link removed');
      openInspector(node);
    });
    btnRow.appendChild(unbindBtn);
  }

  box.append(select, customInput, urlInput, btnRow);
  inspectorBody.appendChild(box);

  const connected = cosmosEngine.getConnectedLabeledNodes(node.id);
  inspectorLinks.innerHTML = '';
  if (connected.length === 0) {
    inspectorLinks.innerHTML = `<span style="font-size:0.74rem;color:var(--text-muted)">Part of spiral arm web</span>`;
  } else {
    connected.forEach((neighbor) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'inspector-link-chip';
      chip.textContent = neighbor.label;
      chip.addEventListener('click', () => {
        if (VIEW_MAP[neighbor.id]) {
          switchView(neighbor.id);
        } else {
          const focused = cosmosEngine.focusNodeById(neighbor.id);
          if (focused) openInspector(focused);
        }
      });
      inspectorLinks.appendChild(chip);
    });
  }

  inspectorPanel.classList.remove('hidden');
}

cosmosEngine = createCosmosEngine({
  canvas: cosmosCanvas,
  labelsLayer,
  getTrackerSummary: () => trackerController.getSummary(),
  getAppBinding: (nodeId) => appBindings[nodeId] || null,
  onHoverChange(node) {
    cursorHalo.setHoverTint(node ? node.color : null);
  },
  onSelectNode(node) {
    if (VIEW_MAP[node.id]) {
      setTimeout(() => switchView(node.id), 340);
      return;
    }
    const bound = appBindings[node.id] || node.defaultApp;
    if (bound) {
      launchAppBinding(bound);
      openInspector(node);
      return;
    }
    if (node.isHub) {
      openInspector(node);
    }
  },
});

navButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});
brandHomeBtn.addEventListener('click', () => switchView('cosmos'));
backToCosmosBtn.addEventListener('click', () => switchView('cosmos'));
inspectorClose.addEventListener('click', () => inspectorPanel.classList.add('hidden'));

resetCameraBtn.addEventListener('click', () => {
  if (activeView !== 'cosmos') switchView('cosmos');
  cosmosEngine.resetCamera();
  inspectorPanel.classList.add('hidden');
});

searchInput.addEventListener('input', () => {
  cosmosEngine.setSearchQuery(searchInput.value);
});

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    cosmosEngine.focusFirstSearchMatch();
  } else if (e.key === 'Escape') {
    searchInput.value = '';
    cosmosEngine.setSearchQuery('');
    searchInput.blur();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === '/' && document.activeElement !== searchInput && activeView === 'cosmos') {
    e.preventDefault();
    searchInput.focus();
  } else if (e.key === 'Escape') {
    const modal = document.getElementById('tracker-modal');
    if (!modal.classList.contains('hidden')) {
      trackerController.closeModal();
    } else if (!inspectorPanel.classList.contains('hidden')) {
      inspectorPanel.classList.add('hidden');
    } else if (activeView !== 'cosmos') {
      switchView('cosmos');
    }
  }
});
