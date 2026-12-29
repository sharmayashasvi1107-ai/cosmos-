const WEBHUB_KEY = 'cosmic_terminal_webhub_v1';

const DEFAULT_SHORTCUTS = [
  { id: 'wh-github', name: 'GitHub', url: 'https://github.com/sharmayashasvi1107-ai/cosmos-', tag: 'Code', color: '#c4b5fd' },
  { id: 'wh-gmail', name: 'Gmail', url: 'https://mail.google.com', tag: 'Mail', color: '#fda4af' },
  { id: 'wh-notion', name: 'Notion', url: 'https://www.notion.so', tag: 'Docs', color: '#e2e8f0' },
  { id: 'wh-youtube', name: 'YouTube', url: 'https://www.youtube.com', tag: 'Media', color: '#fb7185' },
  { id: 'wh-spotify', name: 'Spotify Web', url: 'https://open.spotify.com', tag: 'Music', color: '#6ee7b7' },
  { id: 'wh-drive', name: 'Google Drive', url: 'https://drive.google.com', tag: 'Files', color: '#7dd3fc' },
];

function loadShortcuts() {
  try {
    const raw = localStorage.getItem(WEBHUB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_SHORTCUTS;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_SHORTCUTS;
}

function saveShortcuts(list) {
  try {
    localStorage.setItem(WEBHUB_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function createWebHubController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('webhub-view');
  let shortcuts = loadShortcuts();

  function persist() {
    saveShortcuts(shortcuts);
  }

  function render() {
    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="webhub-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 08 // IPAD & DESKTOP LAUNCHPAD</div>
              <h1>Apps &amp; Web Hub</h1>
            </div>
          </div>
        </div>

        <form id="webhub-add-form" class="goals-create-bar">
          <input id="wh-name" type="text" class="inspector-input" placeholder="App / Site Name (e.g. Figma, Coursera)..." required />
          <input id="wh-url" type="url" class="inspector-input" placeholder="https://..." required />
          <input id="wh-tag" type="text" class="inspector-input" placeholder="Tag (Study, Work...)" style="max-width:140px" />
          <button type="submit" class="primary-glow-btn" style="padding:9px 18px">+ Add App</button>
        </form>

        <div class="webhub-grid" id="webhub-grid"></div>
      </div>
    `;

    container.querySelector('#webhub-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#webhub-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#wh-name').value.trim();
      let url = container.querySelector('#wh-url').value.trim();
      const tag = container.querySelector('#wh-tag').value.trim() || 'App';
      if (!name || !url) return;
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

      shortcuts.unshift({
        id: `wh-${Date.now().toString(36)}`,
        name,
        url,
        tag,
        color: '#7dd3fc',
      });
      persist();
      onNotify?.(`Added "${name}" to Apps Hub`);
      render();
    });

    const grid = container.querySelector('#webhub-grid');
    shortcuts.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'webhub-card';
      card.style.setProperty('--card-accent', item.color || '#7dd3fc');
      card.innerHTML = `
        <div class="webhub-card-top">
          <span class="card-planet-dot"></span>
          <span class="type-badge">${item.tag || 'App'}</span>
          <button type="button" class="card-action-icon delete" title="Remove">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/></svg>
          </button>
        </div>
        <h3 class="webhub-name"></h3>
        <div class="webhub-url"></div>
        <button type="button" class="inspector-action-btn" style="margin-top:auto">Open App ↗</button>
      `;

      card.querySelector('.webhub-name').textContent = item.name;
      card.querySelector('.webhub-url').textContent = item.url.replace(/^https?:\/\//, '');
      card.querySelector('.inspector-action-btn').addEventListener('click', () => {
        window.open(item.url, '_blank', 'noopener');
      });
      card.querySelector('.delete').addEventListener('click', () => {
        shortcuts = shortcuts.filter((s) => s.id !== item.id);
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
  };
}
