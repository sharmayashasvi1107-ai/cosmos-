import { formatShortDate, getLocalDateKey, shiftDateKey } from './store.js';

const VAULT_KEY = 'cosmic_terminal_vault_v1';

async function hashPasscode(code) {
  const clean = String(code);
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(`void-os-vault:${clean}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if crypto.subtle is unavailable
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

function loadVaultState() {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        passHash: parsed.passHash || null,
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        journal: parsed.journal && typeof parsed.journal === 'object' ? parsed.journal : {},
      };
    }
  } catch {
    // Ignore storage errors
  }
  const today = getLocalDateKey();
  return {
    passHash: null,
    notes: [
      {
        id: 'note-welcome',
        title: 'Vault Quick Guide',
        tag: 'Important',
        pinned: true,
        content:
          'Welcome to your private Vault.\n\n• Store important notes, credentials reminders, or key thoughts here.\n• Switch to Personal Journal to write daily diary entries.\n• Click "Lock Vault" anytime to seal this sphere behind your passcode.',
        updatedAt: Date.now(),
      },
    ],
    journal: {
      [today]: {
        title: 'Day 01 in Void OS',
        mood: 'Focused',
        content: 'Started organizing my days inside the cosmic terminal.',
        updatedAt: Date.now(),
      },
    },
  };
}

function saveVaultState(state) {
  try {
    localStorage.setItem(VAULT_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

const MOODS = ['Calm', 'Focused', 'Energized', 'Reflective', 'Grateful', 'Tired'];
const NOTE_TAGS = ['Important', 'Personal', 'Work', 'Idea', 'Key'];

export function createVaultController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('vault-view');
  let state = loadVaultState();
  let isUnlocked = false;
  let activeTab = 'notes'; // 'notes' | 'journal'
  let selectedNoteId = state.notes[0]?.id || null;
  let noteSearch = '';
  let pinnedOnly = false;
  let activeJournalDate = getLocalDateKey();

  function persist() {
    saveVaultState(state);
  }

  function renderLockGate() {
    const hasPasscode = Boolean(state.passHash);
    container.innerHTML = `
      <div class="module-shell vault-lock-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="vault-lock-back">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 02 // ENCRYPTED MEMORY</div>
              <h1>Vault</h1>
            </div>
          </div>
        </div>

        <div class="vault-gate-card">
          <div class="vault-lock-sigil">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="4" y="11" width="16" height="9" rx="2.5" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke-linecap="round" />
              <circle cx="12" cy="15.5" r="1.2" fill="currentColor" />
            </svg>
          </div>
          <h2>${hasPasscode ? 'Vault is Locked' : 'Create Your Vault Passcode'}</h2>
          <p class="vault-gate-sub">
            ${
              hasPasscode
                ? 'Enter your passcode to unlock your important notes and personal journal.'
                : 'Set a passcode (at least 4 characters) to protect your private notes and diary entries.'
            }
          </p>

          <form id="vault-gate-form" class="vault-gate-form">
            <input
              id="vault-pass-input"
              type="password"
              autocomplete="off"
              placeholder="${hasPasscode ? 'Enter passcode...' : 'Create passcode (min 4 chars)...'}"
              required
            />
            ${
              hasPasscode
                ? ''
                : `<input id="vault-pass-confirm" type="password" autocomplete="off" placeholder="Confirm passcode..." required />`
            }
            <div id="vault-gate-error" class="vault-gate-error"></div>
            <button type="submit" class="primary-glow-btn" style="justify-content:center">
              ${hasPasscode ? 'Unlock Vault' : 'Lock & Enter Vault'}
            </button>
          </form>

          ${
            hasPasscode
              ? `<button type="button" id="vault-reset-btn" class="subtle-btn danger" style="margin-top:12px">Forgot passcode? Reset Vault</button>`
              : ''
          }
        </div>
      </div>
    `;

    container.querySelector('#vault-lock-back').addEventListener('click', onBackToCosmos);
    const passInput = container.querySelector('#vault-pass-input');
    const errEl = container.querySelector('#vault-gate-error');
    setTimeout(() => passInput?.focus(), 60);

    container.querySelector('#vault-gate-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = passInput.value;
      if (!hasPasscode) {
        const confirmVal = container.querySelector('#vault-pass-confirm').value;
        if (val.length < 4) {
          errEl.textContent = 'Passcode must be at least 4 characters.';
          return;
        }
        if (val !== confirmVal) {
          errEl.textContent = 'Passcodes do not match.';
          return;
        }
        state.passHash = await hashPasscode(val);
        persist();
        isUnlocked = true;
        onNotify?.('Vault passcode set and unlocked');
        render();
      } else {
        const hashed = await hashPasscode(val);
        if (hashed !== state.passHash) {
          errEl.textContent = 'Incorrect passcode. Try again.';
          passInput.value = '';
          passInput.focus();
          return;
        }
        isUnlocked = true;
        render();
      }
    });

    container.querySelector('#vault-reset-btn')?.addEventListener('click', () => {
      if (confirm('Resetting Vault will clear your passcode and existing locked notes/journal. Continue?')) {
        localStorage.removeItem(VAULT_KEY);
        state = loadVaultState();
        isUnlocked = false;
        render();
      }
    });
  }

  function renderNotesTab(body) {
    const filtered = state.notes
      .filter((n) => (pinnedOnly ? n.pinned : true))
      .filter((n) => {
        if (!noteSearch.trim()) return true;
        const q = noteSearch.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.tag || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

    if (!selectedNoteId || !state.notes.some((n) => n.id === selectedNoteId)) {
      selectedNoteId = filtered[0]?.id || state.notes[0]?.id || null;
    }
    const current = state.notes.find((n) => n.id === selectedNoteId) || null;

    body.innerHTML = `
      <div class="vault-split">
        <div class="vault-sidebar">
          <div class="vault-sidebar-top">
            <input id="vault-note-search" type="text" class="inspector-input" placeholder="Search notes..." value="${noteSearch.replace(/"/g, '&quot;')}" />
            <div class="vault-sidebar-actions">
              <button type="button" id="vault-pin-filter" class="subtle-btn ${pinnedOnly ? 'active-chip' : ''}">Pinned</button>
              <button type="button" id="vault-new-note" class="primary-glow-btn" style="padding:7px 14px;font-size:0.78rem">+ New Note</button>
            </div>
          </div>
          <div class="vault-list" id="vault-notes-list"></div>
        </div>

        <div class="vault-editor-pane" id="vault-note-editor"></div>
      </div>
    `;

    const listEl = body.querySelector('#vault-notes-list');
    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="vault-empty-list">No matching notes.</div>`;
    } else {
      filtered.forEach((n) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `vault-list-item ${n.id === current?.id ? 'active' : ''}`;
        const snippet = (n.content || '').replace(/\s+/g, ' ').slice(0, 62) || 'Empty note...';
        item.innerHTML = `
          <div class="vault-item-top">
            <span class="vault-item-title"></span>
            ${n.pinned ? '<span class="vault-pin-star">★</span>' : ''}
          </div>
          <div class="vault-item-snippet"></div>
          <div class="vault-item-meta">
            <span class="type-badge">${n.tag || 'Important'}</span>
            <span>${new Date(n.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          </div>
        `;
        item.querySelector('.vault-item-title').textContent = n.title || 'Untitled Note';
        item.querySelector('.vault-item-snippet').textContent = snippet;
        item.addEventListener('click', () => {
          selectedNoteId = n.id;
          render();
        });
        listEl.appendChild(item);
      });
    }

    const editorEl = body.querySelector('#vault-note-editor');
    if (!current) {
      editorEl.innerHTML = `<div class="vault-empty-editor">Create a new important note to begin.</div>`;
    } else {
      const words = (current.content || '').trim() ? current.content.trim().split(/\s+/).length : 0;
      editorEl.innerHTML = `
        <div class="vault-editor-head">
          <input id="note-title-input" type="text" class="vault-title-input" placeholder="Note title..." />
          <div class="vault-editor-tools">
            <select id="note-tag-select" class="inspector-select" style="width:auto">
              ${NOTE_TAGS.map((t) => `<option value="${t}" ${current.tag === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
            <button type="button" id="note-pin-btn" class="subtle-btn ${current.pinned ? 'active-chip' : ''}">
              ${current.pinned ? '★ Pinned' : '☆ Pin'}
            </button>
            <button type="button" id="note-delete-btn" class="subtle-btn danger">Delete</button>
          </div>
        </div>
        <textarea id="note-content-input" class="vault-textarea" placeholder="Write important notes, plans, reminders..."></textarea>
        <div class="vault-editor-foot">
          <span id="note-save-status">Saved locally</span>
          <span id="note-word-count">${words} words</span>
        </div>
      `;

      const titleIn = editorEl.querySelector('#note-title-input');
      const contentIn = editorEl.querySelector('#note-content-input');
      const statusEl = editorEl.querySelector('#note-save-status');
      const countEl = editorEl.querySelector('#note-word-count');
      titleIn.value = current.title || '';
      contentIn.value = current.content || '';

      titleIn.addEventListener('input', () => {
        current.title = titleIn.value;
        current.updatedAt = Date.now();
        persist();
        statusEl.textContent = 'Saved';
        const activeBtn = listEl.querySelector('.vault-list-item.active .vault-item-title');
        if (activeBtn) activeBtn.textContent = current.title || 'Untitled Note';
      });

      contentIn.addEventListener('input', () => {
        current.content = contentIn.value;
        current.updatedAt = Date.now();
        persist();
        statusEl.textContent = 'Saved';
        const w = current.content.trim() ? current.content.trim().split(/\s+/).length : 0;
        countEl.textContent = `${w} words`;
      });

      editorEl.querySelector('#note-tag-select').addEventListener('change', (e) => {
        current.tag = e.target.value;
        current.updatedAt = Date.now();
        persist();
        render();
      });

      editorEl.querySelector('#note-pin-btn').addEventListener('click', () => {
        current.pinned = !current.pinned;
        current.updatedAt = Date.now();
        persist();
        render();
      });

      editorEl.querySelector('#note-delete-btn').addEventListener('click', () => {
        state.notes = state.notes.filter((n) => n.id !== current.id);
        selectedNoteId = state.notes[0]?.id || null;
        persist();
        render();
      });
    }

    body.querySelector('#vault-note-search').addEventListener('input', (e) => {
      noteSearch = e.target.value;
      render();
      const s = container.querySelector('#vault-note-search');
      s?.focus();
      s?.setSelectionRange(noteSearch.length, noteSearch.length);
    });

    body.querySelector('#vault-pin-filter').addEventListener('click', () => {
      pinnedOnly = !pinnedOnly;
      render();
    });

    body.querySelector('#vault-new-note').addEventListener('click', () => {
      const created = {
        id: `note-${Date.now().toString(36)}`,
        title: 'New Important Note',
        tag: 'Important',
        pinned: false,
        content: '',
        updatedAt: Date.now(),
      };
      state.notes.unshift(created);
      selectedNoteId = created.id;
      persist();
      render();
    });
  }

  function renderJournalTab(body) {
    const entry = state.journal[activeJournalDate] || {
      title: '',
      mood: 'Calm',
      content: '',
      updatedAt: Date.now(),
    };

    const sortedDates = Object.keys(state.journal)
      .filter((k) => (state.journal[k].content || '').trim() || (state.journal[k].title || '').trim())
      .sort((a, b) => b.localeCompare(a));

    const words = (entry.content || '').trim() ? entry.content.trim().split(/\s+/).length : 0;

    body.innerHTML = `
      <div class="vault-split">
        <div class="vault-sidebar">
          <div class="vault-sidebar-top">
            <div class="date-navigator" style="width:100%;justify-content:space-between">
              <button type="button" id="j-prev-day" class="date-step-btn" title="Previous Day">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <input type="date" id="j-date-input" class="date-input" value="${activeJournalDate}" />
              <button type="button" id="j-next-day" class="date-step-btn" title="Next Day">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
            <button type="button" id="j-today-btn" class="subtle-btn" style="width:100%">Jump to Today</button>
          </div>
          <div class="inspector-section-label" style="padding:0 4px">Diary Archive (${sortedDates.length})</div>
          <div class="vault-list" id="j-archive-list"></div>
        </div>

        <div class="vault-editor-pane">
          <div class="vault-editor-head">
            <div>
              <div class="eyebrow-tag">DIARY ENTRY // ${formatShortDate(activeJournalDate).toUpperCase()}</div>
              <input id="j-title-input" type="text" class="vault-title-input" placeholder="Give today's entry a title..." />
            </div>
            <button type="button" id="j-delete-btn" class="subtle-btn danger">Clear Entry</button>
          </div>

          <div class="mood-strip" id="j-mood-strip">
            ${MOODS.map((m) => `<button type="button" class="filter-pill ${entry.mood === m ? 'active' : ''}" data-mood="${m}">${m}</button>`).join('')}
          </div>

          <textarea id="j-content-input" class="vault-textarea" placeholder="Write freely about your day, thoughts, wins, or reflections..."></textarea>

          <div class="vault-editor-foot">
            <span id="j-save-status">Private & saved locally</span>
            <span id="j-word-count">${words} words</span>
          </div>
        </div>
      </div>
    `;

    const archiveList = body.querySelector('#j-archive-list');
    if (sortedDates.length === 0) {
      archiveList.innerHTML = `<div class="vault-empty-list">No diary entries yet. Start writing for today!</div>`;
    } else {
      sortedDates.forEach((dk) => {
        const itemData = state.journal[dk];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `vault-list-item ${dk === activeJournalDate ? 'active' : ''}`;
        btn.innerHTML = `
          <div class="vault-item-top">
            <span class="vault-item-title">${formatShortDate(dk)}</span>
            <span class="type-badge">${itemData.mood || 'Calm'}</span>
          </div>
          <div class="vault-item-snippet"></div>
        `;
        btn.querySelector('.vault-item-snippet').textContent =
          itemData.title || (itemData.content || '').slice(0, 56);
        btn.addEventListener('click', () => {
          activeJournalDate = dk;
          render();
        });
        archiveList.appendChild(btn);
      });
    }

    const titleIn = body.querySelector('#j-title-input');
    const contentIn = body.querySelector('#j-content-input');
    const statusEl = body.querySelector('#j-save-status');
    const countEl = body.querySelector('#j-word-count');
    titleIn.value = entry.title || '';
    contentIn.value = entry.content || '';

    function commitJournal() {
      state.journal[activeJournalDate] = {
        ...entry,
        updatedAt: Date.now(),
      };
      persist();
      statusEl.textContent = 'Saved';
    }

    titleIn.addEventListener('input', () => {
      entry.title = titleIn.value;
      commitJournal();
    });

    contentIn.addEventListener('input', () => {
      entry.content = contentIn.value;
      commitJournal();
      const w = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;
      countEl.textContent = `${w} words`;
    });

    body.querySelectorAll('#j-mood-strip .filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        entry.mood = btn.dataset.mood;
        commitJournal();
        render();
      });
    });

    body.querySelector('#j-delete-btn').addEventListener('click', () => {
      delete state.journal[activeJournalDate];
      persist();
      render();
    });

    body.querySelector('#j-date-input').addEventListener('change', (e) => {
      if (e.target.value) {
        activeJournalDate = e.target.value;
        render();
      }
    });
    body.querySelector('#j-prev-day').addEventListener('click', () => {
      activeJournalDate = shiftDateKey(activeJournalDate, -1);
      render();
    });
    body.querySelector('#j-next-day').addEventListener('click', () => {
      activeJournalDate = shiftDateKey(activeJournalDate, 1);
      render();
    });
    body.querySelector('#j-today-btn').addEventListener('click', () => {
      activeJournalDate = getLocalDateKey();
      render();
    });
  }

  function render() {
    if (!isUnlocked) {
      renderLockGate();
      return;
    }

    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="vault-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 02 // UNLOCKED SANCTUARY</div>
              <h1>Vault</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="filter-pills">
              <button type="button" class="filter-pill ${activeTab === 'notes' ? 'active' : ''}" id="vault-tab-notes">Important Notes</button>
              <button type="button" class="filter-pill ${activeTab === 'journal' ? 'active' : ''}" id="vault-tab-journal">Personal Journal</button>
            </div>
            <button type="button" id="vault-change-pass" class="subtle-btn">Change Passcode</button>
            <button type="button" id="vault-lock-now" class="primary-glow-btn" style="padding:8px 16px">Lock Vault</button>
          </div>
        </div>

        <div id="vault-body"></div>
      </div>
    `;

    container.querySelector('#vault-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#vault-tab-notes').addEventListener('click', () => {
      activeTab = 'notes';
      render();
    });
    container.querySelector('#vault-tab-journal').addEventListener('click', () => {
      activeTab = 'journal';
      render();
    });
    container.querySelector('#vault-lock-now').addEventListener('click', () => {
      isUnlocked = false;
      onNotify?.('Vault locked');
      render();
    });
    container.querySelector('#vault-change-pass').addEventListener('click', async () => {
      const next = prompt('Enter new Vault passcode (min 4 characters):');
      if (!next || next.length < 4) {
        if (next !== null) onNotify?.('Passcode must be at least 4 characters');
        return;
      }
      state.passHash = await hashPasscode(next);
      persist();
      onNotify?.('Vault passcode updated');
    });

    const body = container.querySelector('#vault-body');
    if (activeTab === 'notes') {
      renderNotesTab(body);
    } else {
      renderJournalTab(body);
    }
  }

  return {
    open() {
      render();
    },
    lock() {
      isUnlocked = false;
    },
  };
}
