const GOALS_KEY = 'cosmic_terminal_goals_v1';

function loadGoals() {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function saveGoals(goals) {
  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
  } catch {
    // Ignore quota errors
  }
}

export function createGoalsController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('goals-view');
  let goals = loadGoals();

  function persist() {
    saveGoals(goals);
  }

  function render() {
    const totalMilestones = goals.reduce((acc, g) => acc + g.steps.length, 0);
    const doneMilestones = goals.reduce(
      (acc, g) => acc + g.steps.filter((s) => s.done).length,
      0
    );

    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="goals-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 07 // LONG-TERM MILESTONES</div>
              <h1>Goals</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="kpi-pill-inline">Milestones Done: <strong>${doneMilestones}/${totalMilestones}</strong></div>
          </div>
        </div>

        <form id="goals-create-form" class="goals-create-bar">
          <input id="goal-title-input" type="text" class="inspector-input" placeholder="New goal (e.g. Launch Cosmos App, Read 12 Books)..." required />
          <input id="goal-target-input" type="date" class="date-input" style="padding:8px 10px;border-radius:10px;background:#000;border:1px solid rgba(148,163,184,0.22)" />
          <button type="submit" class="primary-glow-btn" style="padding:9px 18px">+ Add Goal</button>
        </form>

        <div class="trackers-grid" id="goals-grid"></div>
      </div>
    `;

    container.querySelector('#goals-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#goals-create-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#goal-title-input').value.trim();
      if (!title) return;
      const targetDate = container.querySelector('#goal-target-input').value;
      goals.unshift({
        id: `goal-${Date.now().toString(36)}`,
        title,
        targetDate,
        steps: [],
      });
      persist();
      onNotify?.(`Added goal "${title}"`);
      render();
    });

    const grid = container.querySelector('#goals-grid');
    if (goals.length === 0) {
      grid.innerHTML = `
        <div class="empty-tracker-state">
          <h3>No Goals Yet</h3>
          <p>Create a long-term goal above and break it down into checkable milestones.</p>
        </div>
      `;
      return;
    }

    goals.forEach((goal) => {
      const doneCount = goal.steps.filter((s) => s.done).length;
      const pct = goal.steps.length > 0 ? Math.round((doneCount / goal.steps.length) * 100) : 0;

      const card = document.createElement('article');
      card.className = 'tracker-card';
      card.style.setProperty('--card-accent', '#6ee7b7');
      card.innerHTML = `
        <div class="card-head">
          <div class="card-title-wrap">
            <span class="card-planet-dot"></span>
            <div>
              <h3 class="card-title"></h3>
              <div class="card-meta-row">
                <span class="type-badge">${pct}% Complete</span>
                <span class="goal-text">${goal.targetDate ? `Target: ${goal.targetDate}` : 'Ongoing'}</span>
              </div>
            </div>
          </div>
          <button type="button" class="card-action-icon delete" title="Delete Goal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2m-1 0v14H9V6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>

        <div class="focus-progress-track">
          <div class="focus-progress-fill" style="width:${pct}%"></div>
        </div>

        <form class="focus-add-form">
          <input type="text" class="inspector-input" placeholder="Add milestone step..." required />
          <button type="submit" class="subtle-btn">+ Step</button>
        </form>

        <div class="focus-task-list" style="max-height:210px"></div>
      `;

      card.querySelector('.card-title').textContent = goal.title;
      card.querySelector('.delete').addEventListener('click', () => {
        goals = goals.filter((g) => g.id !== goal.id);
        persist();
        render();
      });

      card.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = card.querySelector('form input');
        const txt = input.value.trim();
        if (!txt) return;
        goal.steps.push({ id: `st-${Date.now().toString(36)}`, text: txt, done: false });
        persist();
        render();
      });

      const listEl = card.querySelector('.focus-task-list');
      if (goal.steps.length === 0) {
        listEl.innerHTML = `<div class="vault-empty-list" style="padding:10px">Add your first milestone step above.</div>`;
      } else {
        goal.steps.forEach((step) => {
          const row = document.createElement('div');
          row.className = `focus-task-row ${step.done ? 'done' : ''}`;
          row.innerHTML = `
            <button type="button" class="task-check ${step.done ? 'checked' : ''}">${step.done ? '✓' : ''}</button>
            <span class="task-text"></span>
            <button type="button" class="card-action-icon delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/></svg></button>
          `;
          row.querySelector('.task-text').textContent = step.text;
          row.querySelector('.task-check').addEventListener('click', () => {
            step.done = !step.done;
            persist();
            render();
          });
          row.querySelector('.delete').addEventListener('click', () => {
            goal.steps = goal.steps.filter((s) => s.id !== step.id);
            persist();
            render();
          });
          listEl.appendChild(row);
        });
      }

      grid.appendChild(card);
    });
  }

  return {
    open() {
      render();
    },
  };
}
