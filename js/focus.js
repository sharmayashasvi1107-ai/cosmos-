const FOCUS_KEY = 'cosmic_terminal_focus_v1';

function loadFocusState() {
  try {
    const raw = localStorage.getItem(FOCUS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lists: Array.isArray(parsed.lists) && parsed.lists.length ? parsed.lists : defaultLists(),
        activeListId: parsed.activeListId || 'list-today',
        pinnedTaskId: parsed.pinnedTaskId || null,
        sessionsCompleted: Number(parsed.sessionsCompleted) || 0,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    lists: defaultLists(),
    activeListId: 'list-today',
    pinnedTaskId: null,
    sessionsCompleted: 0,
  };
}

function defaultLists() {
  return [
    {
      id: 'list-today',
      name: 'Today',
      tasks: [
        { id: 't-1', text: 'Plan top 3 priorities', priority: 'High', done: false },
        { id: 't-2', text: '25m Deep Focus sprint', priority: 'Med', done: false },
      ],
    },
    {
      id: 'list-backlog',
      name: 'Backlog',
      tasks: [],
    },
  ];
}

function saveFocusState(state) {
  try {
    localStorage.setItem(FOCUS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function playBellChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.001, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.95);
    });
  } catch {
    // Ignore Web Audio restriction
  }
}

function formatTimerMs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function formatStopwatchMs(ms) {
  const totalCs = Math.floor(Math.max(0, ms) / 10);
  const cs = String(totalCs % 100).padStart(2, '0');
  const totalSec = Math.floor(totalCs / 100);
  const s = String(totalSec % 60).padStart(2, '0');
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  return `${m}:${s}.${cs}`;
}

export function createFocusController({ onBackToCosmos, onNotify, onSessionComplete }) {
  const container = document.getElementById('focus-view');
  const state = loadFocusState();

  let clockMode = 'timer'; // 'timer' | 'stopwatch'

  // Timer runtime state
  let timerDurationMs = 25 * 60 * 1000;
  let timerRemainingMs = timerDurationMs;
  let timerRunning = false;
  let timerEndAt = 0;

  // Stopwatch runtime state
  let swElapsedMs = 0;
  let swRunning = false;
  let swStartedAt = 0;
  let swLaps = [];

  let rafId = null;
  let isOpen = false;

  function persist() {
    saveFocusState(state);
  }

  function getActiveList() {
    let list = state.lists.find((l) => l.id === state.activeListId);
    if (!list) {
      list = state.lists[0];
      state.activeListId = list.id;
    }
    return list;
  }

  function getPinnedTask() {
    for (const l of state.lists) {
      const found = l.tasks.find((t) => t.id === state.pinnedTaskId);
      if (found) return found;
    }
    return null;
  }

  function updateLiveClockDom() {
    const readoutEl = container.querySelector('#focus-clock-readout');
    const ringEl = container.querySelector('#focus-ring-arc');
    const subEl = container.querySelector('#focus-clock-sub');
    if (!readoutEl) return;

    if (clockMode === 'timer') {
      if (timerRunning) {
        timerRemainingMs = Math.max(0, timerEndAt - performance.now());
        if (timerRemainingMs <= 0) {
          timerRunning = false;
          timerRemainingMs = 0;
          state.sessionsCompleted += 1;
          persist();
          playBellChime();
          onNotify?.('Focus timer complete!');
          onSessionComplete?.();
          render();
          return;
        }
      }
      readoutEl.textContent = formatTimerMs(timerRemainingMs);
      if (ringEl) {
        const circ = 2 * Math.PI * 102;
        const pct = timerDurationMs > 0 ? timerRemainingMs / timerDurationMs : 0;
        ringEl.setAttribute('stroke-dasharray', `${circ * pct} ${circ}`);
      }
      if (subEl) {
        const pinned = getPinnedTask();
        subEl.textContent = pinned ? `ACTIVE: ${pinned.text}` : `${Math.round(timerDurationMs / 60000)} MIN SESSION`;
      }
    } else {
      const elapsed = swRunning ? swElapsedMs + (performance.now() - swStartedAt) : swElapsedMs;
      readoutEl.textContent = formatStopwatchMs(elapsed);
      if (ringEl) {
        const circ = 2 * Math.PI * 102;
        const secCycle = ((elapsed / 1000) % 60) / 60;
        ringEl.setAttribute('stroke-dasharray', `${circ * secCycle} ${circ}`);
      }
      if (subEl) {
        subEl.textContent = swRunning ? 'STOPWATCH RUNNING' : 'STOPWATCH READY';
      }
    }
  }

  function startLoop() {
    if (rafId) return;
    const loop = () => {
      if (!isOpen && !timerRunning && !swRunning) {
        rafId = null;
        return;
      }
      if (isOpen) updateLiveClockDom();
      else if (timerRunning && performance.now() >= timerEndAt) {
        timerRunning = false;
        timerRemainingMs = 0;
        state.sessionsCompleted += 1;
        persist();
        playBellChime();
        onNotify?.('Focus timer complete!');
        onSessionComplete?.();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function render() {
    const activeList = getActiveList();
    const totalTasks = activeList.tasks.length;
    const doneTasks = activeList.tasks.filter((t) => t.done).length;
    const pctDone = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const circ = 2 * Math.PI * 102;
    const initialPct = clockMode === 'timer' ? (timerDurationMs > 0 ? timerRemainingMs / timerDurationMs : 0) : 0;

    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="focus-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 03 // EXECUTION ENGINE</div>
              <h1>Focus</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="kpi-pill-inline">Sessions Completed: <strong>${state.sessionsCompleted}</strong></div>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${clockMode === 'timer' ? 'active' : ''}" id="mode-timer-btn">Timer</button>
              <button type="button" class="filter-pill ${clockMode === 'stopwatch' ? 'active' : ''}" id="mode-sw-btn">Stopwatch</button>
            </div>
          </div>
        </div>

        <div class="focus-grid">
          <!-- Left: Timer / Stopwatch Orbit -->
          <div class="focus-clock-card">
            <div class="focus-ring-wrap">
              <svg class="focus-orbit-svg" viewBox="0 0 240 240">
                <circle cx="120" cy="120" r="102" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="7" />
                <circle
                  id="focus-ring-arc"
                  cx="120"
                  cy="120"
                  r="102"
                  fill="none"
                  stroke="#6ee7b7"
                  stroke-width="7"
                  stroke-linecap="round"
                  stroke-dasharray="${circ * initialPct} ${circ}"
                  transform="rotate(-90 120 120)"
                />
              </svg>
              <div class="focus-ring-center">
                <div class="focus-readout" id="focus-clock-readout">
                  ${clockMode === 'timer' ? formatTimerMs(timerRemainingMs) : formatStopwatchMs(swElapsedMs)}
                </div>
                <div class="focus-clock-sub" id="focus-clock-sub"></div>
              </div>
            </div>

            <div class="focus-controls-row">
              <button type="button" id="focus-start-pause" class="primary-glow-btn" style="border-color:rgba(110,231,183,0.55)">
                ${
                  (clockMode === 'timer' ? timerRunning : swRunning)
                    ? 'Pause'
                    : 'Start'
                }
              </button>
              ${
                clockMode === 'stopwatch'
                  ? `<button type="button" id="focus-lap-btn" class="subtle-btn">Lap</button>`
                  : ''
              }
              <button type="button" id="focus-reset-btn" class="subtle-btn">Reset</button>
            </div>

            ${
              clockMode === 'timer'
                ? `
              <div class="focus-presets">
                ${[5, 15, 25, 45, 60]
                  .map(
                    (m) =>
                      `<button type="button" class="filter-pill ${Math.round(timerDurationMs / 60000) === m ? 'active' : ''}" data-mins="${m}">${m}m</button>`
                  )
                  .join('')}
                <div class="custom-mins-wrap">
                  <input id="custom-mins-input" type="number" min="1" max="180" value="${Math.round(timerDurationMs / 60000)}" class="hours-direct-input" style="width:54px" />
                  <button type="button" id="set-custom-mins" class="step-pill-btn">Set</button>
                </div>
              </div>
            `
                : `
              <div class="focus-laps-box" id="focus-laps-box">
                ${
                  swLaps.length === 0
                    ? `<div class="vault-empty-list" style="padding:14px">Press "Lap" while running to record split times.</div>`
                    : swLaps
                        .map(
                          (lap, idx) => `
                        <div class="lap-row">
                          <span>Lap ${swLaps.length - idx}</span>
                          <span>+${formatStopwatchMs(lap.split)}</span>
                          <strong>${formatStopwatchMs(lap.total)}</strong>
                        </div>`
                        )
                        .join('')
                }
              </div>
            `
            }
          </div>

          <!-- Right: Task Lists -->
          <div class="focus-tasks-card">
            <div class="focus-lists-bar">
              <div class="focus-list-tabs" id="focus-list-tabs"></div>
              <button type="button" id="focus-new-list-btn" class="subtle-btn">+ New List</button>
            </div>

            <div class="focus-progress-row">
              <span>${doneTasks} of ${totalTasks} completed (${pctDone}%)</span>
              ${
                doneTasks > 0
                  ? `<button type="button" id="focus-clear-done" class="subtle-btn danger" style="padding:4px 10px;font-size:0.72rem">Clear Done</button>`
                  : ''
              }
            </div>
            <div class="focus-progress-track">
              <div class="focus-progress-fill" style="width:${pctDone}%"></div>
            </div>

            <form id="focus-add-task-form" class="focus-add-form">
              <input id="focus-task-input" type="text" class="inspector-input" placeholder="Add a task to ${activeList.name}..." required />
              <select id="focus-task-prio" class="inspector-select" style="width:auto">
                <option value="Med">Med</option>
                <option value="High">High</option>
                <option value="Low">Low</option>
              </select>
              <button type="submit" class="primary-glow-btn" style="padding:8px 16px">Add</button>
            </form>

            <div class="focus-task-list" id="focus-task-list"></div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#focus-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#mode-timer-btn').addEventListener('click', () => {
      clockMode = 'timer';
      render();
    });
    container.querySelector('#mode-sw-btn').addEventListener('click', () => {
      clockMode = 'stopwatch';
      render();
    });

    // Timer / Stopwatch buttons
    container.querySelector('#focus-start-pause').addEventListener('click', () => {
      if (clockMode === 'timer') {
        if (timerRunning) {
          timerRemainingMs = Math.max(0, timerEndAt - performance.now());
          timerRunning = false;
        } else {
          if (timerRemainingMs <= 0) timerRemainingMs = timerDurationMs;
          timerEndAt = performance.now() + timerRemainingMs;
          timerRunning = true;
          startLoop();
        }
      } else {
        if (swRunning) {
          swElapsedMs += performance.now() - swStartedAt;
          swRunning = false;
        } else {
          swStartedAt = performance.now();
          swRunning = true;
          startLoop();
        }
      }
      render();
    });

    container.querySelector('#focus-reset-btn').addEventListener('click', () => {
      if (clockMode === 'timer') {
        timerRunning = false;
        timerRemainingMs = timerDurationMs;
      } else {
        swRunning = false;
        swElapsedMs = 0;
        swLaps = [];
      }
      render();
    });

    container.querySelector('#focus-lap-btn')?.addEventListener('click', () => {
      if (!swRunning && swElapsedMs === 0) return;
      const total = swRunning ? swElapsedMs + (performance.now() - swStartedAt) : swElapsedMs;
      const prevTotal = swLaps[0]?.total || 0;
      swLaps.unshift({ split: total - prevTotal, total });
      render();
    });

    container.querySelectorAll('.focus-presets [data-mins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.mins);
        timerRunning = false;
        timerDurationMs = mins * 60 * 1000;
        timerRemainingMs = timerDurationMs;
        render();
      });
    });

    container.querySelector('#set-custom-mins')?.addEventListener('click', () => {
      const val = parseInt(container.querySelector('#custom-mins-input').value, 10);
      if (val >= 1 && val <= 180) {
        timerRunning = false;
        timerDurationMs = val * 60 * 1000;
        timerRemainingMs = timerDurationMs;
        render();
      }
    });

    // Lists tabs
    const tabsEl = container.querySelector('#focus-list-tabs');
    state.lists.forEach((l) => {
      const wrap = document.createElement('div');
      wrap.className = `list-tab-pill ${l.id === activeList.id ? 'active' : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-tab-btn';
      btn.textContent = `${l.name} (${l.tasks.filter((t) => !t.done).length})`;
      btn.addEventListener('click', () => {
        state.activeListId = l.id;
        persist();
        render();
      });
      wrap.appendChild(btn);

      if (state.lists.length > 1) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'list-tab-x';
        del.textContent = '×';
        del.title = 'Delete list';
        del.addEventListener('click', () => {
          state.lists = state.lists.filter((x) => x.id !== l.id);
          if (state.activeListId === l.id) state.activeListId = state.lists[0].id;
          persist();
          render();
        });
        wrap.appendChild(del);
      }

      tabsEl.appendChild(wrap);
    });

    container.querySelector('#focus-new-list-btn').addEventListener('click', () => {
      const name = prompt('New list name (e.g. Work, Study, Errands):');
      if (!name || !name.trim()) return;
      const created = {
        id: `list-${Date.now().toString(36)}`,
        name: name.trim().slice(0, 24),
        tasks: [],
      };
      state.lists.push(created);
      state.activeListId = created.id;
      persist();
      render();
    });

    container.querySelector('#focus-clear-done')?.addEventListener('click', () => {
      activeList.tasks = activeList.tasks.filter((t) => !t.done);
      persist();
      render();
    });

    container.querySelector('#focus-add-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#focus-task-input');
      const prio = container.querySelector('#focus-task-prio').value;
      const text = input.value.trim();
      if (!text) return;
      activeList.tasks.unshift({
        id: `t-${Date.now().toString(36)}`,
        text,
        priority: prio,
        done: false,
      });
      persist();
      render();
    });

    const taskListEl = container.querySelector('#focus-task-list');
    if (activeList.tasks.length === 0) {
      taskListEl.innerHTML = `<div class="vault-empty-list">No tasks in "${activeList.name}" yet.</div>`;
    } else {
      activeList.tasks.forEach((task) => {
        const row = document.createElement('div');
        row.className = `focus-task-row ${task.done ? 'done' : ''} ${state.pinnedTaskId === task.id ? 'pinned' : ''}`;

        const check = document.createElement('button');
        check.type = 'button';
        check.className = `task-check ${task.done ? 'checked' : ''}`;
        check.innerHTML = task.done ? '✓' : '';
        check.addEventListener('click', () => {
          task.done = !task.done;
          persist();
          render();
        });

        const txt = document.createElement('span');
        txt.className = 'task-text';
        txt.textContent = task.text;

        const prio = document.createElement('span');
        prio.className = `prio-badge prio-${(task.priority || 'Med').toLowerCase()}`;
        prio.textContent = task.priority || 'Med';

        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = `subtle-btn ${state.pinnedTaskId === task.id ? 'active-chip' : ''}`;
        pinBtn.style.padding = '4px 9px';
        pinBtn.style.fontSize = '0.7rem';
        pinBtn.textContent = state.pinnedTaskId === task.id ? 'Focused' : 'Focus';
        pinBtn.addEventListener('click', () => {
          state.pinnedTaskId = state.pinnedTaskId === task.id ? null : task.id;
          persist();
          render();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'card-action-icon delete';
        delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/></svg>`;
        delBtn.addEventListener('click', () => {
          activeList.tasks = activeList.tasks.filter((x) => x.id !== task.id);
          if (state.pinnedTaskId === task.id) state.pinnedTaskId = null;
          persist();
          render();
        });

        row.append(check, txt, prio, pinBtn, delBtn);
        taskListEl.appendChild(row);
      });
    }

    updateLiveClockDom();
  }

  return {
    open() {
      isOpen = true;
      render();
      startLoop();
    },
    close() {
      isOpen = false;
    },
  };
}
