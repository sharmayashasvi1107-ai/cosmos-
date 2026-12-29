import { formatShortDate, getLocalDateKey, parseDateKey } from './store.js';

const CALENDAR_KEY = 'cosmic_terminal_calendar_v1';

const EVENT_CATEGORIES = ['Important', 'Birthday', 'Deadline', 'Reminder', 'Personal'];
const EVENT_COLORS = ['#38bdf8', '#fbbf24', '#c084fc', '#34d399', '#fb7185'];

function loadEvents() {
  try {
    const raw = localStorage.getItem(CALENDAR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage errors
  }
  const today = getLocalDateKey();
  return [
    {
      id: 'ev-sample-1',
      date: today,
      title: 'Void OS Setup Complete',
      category: 'Important',
      time: '',
      note: 'Click any date on the calendar to save birthdays, deadlines, or key dates.',
      color: '#c084fc',
      repeatYearly: false,
    },
  ];
}

function saveEvents(events) {
  try {
    localStorage.setItem(CALENDAR_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage errors
  }
}

function matchesDate(ev, dateKey) {
  if (ev.date === dateKey) return true;
  if (ev.repeatYearly) {
    return ev.date.slice(5) === dateKey.slice(5);
  }
  return false;
}

function getNextOccurrenceDays(ev, todayKey) {
  const today = parseDateKey(todayKey);
  if (!ev.repeatYearly) {
    const target = parseDateKey(ev.date);
    return Math.round((target - today) / 86400000);
  }
  const [, mm, dd] = ev.date.split('-').map(Number);
  let candidate = new Date(today.getFullYear(), mm - 1, dd);
  if (candidate < today) {
    candidate = new Date(today.getFullYear() + 1, mm - 1, dd);
  }
  return Math.round((candidate - today) / 86400000);
}

export function createCalendarController({ onBackToCosmos, onNotify }) {
  const container = document.getElementById('calendar-view');
  let events = loadEvents();

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth(); // 0..11
  let selectedDateKey = getLocalDateKey(now);
  let chosenColor = '#c084fc';

  function persist() {
    saveEvents(events);
  }

  function render() {
    const todayKey = getLocalDateKey();
    const monthDate = new Date(viewYear, viewMonth, 1);
    const monthTitle = monthDate.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const firstWeekday = monthDate.getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const dayEvents = events
      .filter((ev) => matchesDate(ev, selectedDateKey))
      .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

    const upcoming = events
      .map((ev) => ({ ev, days: getNextOccurrenceDays(ev, todayKey) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);

    const selectedDateObj = parseDateKey(selectedDateKey);
    const selectedReadable = selectedDateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    container.innerHTML = `
      <div class="module-shell">
        <div class="module-topbar">
          <div class="tracker-title-block">
            <button type="button" class="back-cosmos-btn" id="cal-back-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5m6-6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>Cosmos</span>
            </button>
            <div>
              <div class="eyebrow-tag">SPHERE 04 // TEMPORAL GRID</div>
              <h1>Calendar</h1>
            </div>
          </div>

          <div class="tracker-actions">
            <div class="date-navigator">
              <button type="button" id="cal-prev-month" class="date-step-btn" title="Previous Month">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <span class="cal-month-label">${monthTitle}</span>
              <button type="button" id="cal-today-btn" class="date-today-btn">Today</button>
              <button type="button" id="cal-next-month" class="date-step-btn" title="Next Month">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </div>
        </div>

        <div class="calendar-layout">
          <!-- Monthly Grid -->
          <div class="calendar-grid-card">
            <div class="cal-weekdays">
              <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
            </div>
            <div class="cal-days-grid" id="cal-days-grid"></div>
          </div>

          <!-- Selected Date + Save Important Date Panel -->
          <div class="calendar-side-col">
            <div class="calendar-side-card">
              <div class="eyebrow-tag">SELECTED DATE</div>
              <h2 class="cal-selected-heading">${selectedReadable}</h2>

              <div class="cal-events-list" id="cal-day-events"></div>

              <form id="cal-add-form" class="cal-add-form">
                <div class="inspector-section-label">Save Important Date</div>
                <input id="cal-ev-title" type="text" class="inspector-input" placeholder="e.g. Exam, Birthday, Project Launch..." required />
                <div class="cal-form-row">
                  <select id="cal-ev-cat" class="inspector-select">
                    ${EVENT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
                  </select>
                  <input id="cal-ev-time" type="time" class="inspector-input" style="color-scheme:dark" />
                </div>
                <input id="cal-ev-note" type="text" class="inspector-input" placeholder="Optional note..." />
                <div class="cal-form-foot">
                  <div class="color-swatches" id="cal-color-swatches">
                    ${EVENT_COLORS.map(
                      (c) =>
                        `<button type="button" class="swatch ${c === chosenColor ? 'active' : ''}" data-color="${c}" style="--swatch:${c};width:20px;height:20px"></button>`
                    ).join('')}
                  </div>
                  <label class="cal-repeat-label">
                    <input type="checkbox" id="cal-ev-yearly" />
                    <span>Repeat yearly</span>
                  </label>
                </div>
                <button type="submit" class="primary-glow-btn" style="justify-content:center;width:100%">Save on ${formatShortDate(selectedDateKey)}</button>
              </form>
            </div>

            <div class="calendar-side-card">
              <div class="inspector-section-label">Upcoming Important Dates</div>
              <div class="cal-upcoming-list" id="cal-upcoming-list"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Populate calendar day cells
    const gridEl = container.querySelector('#cal-days-grid');
    for (let b = 0; b < firstWeekday; b++) {
      const blank = document.createElement('div');
      blank.className = 'cal-day-cell empty';
      gridEl.appendChild(blank);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(viewMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      const key = `${viewYear}-${mm}-${dd}`;
      const cellEvents = events.filter((ev) => matchesDate(ev, key));

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `cal-day-cell ${key === todayKey ? 'today' : ''} ${key === selectedDateKey ? 'selected' : ''}`;

      const numSpan = document.createElement('span');
      numSpan.className = 'cal-day-num';
      numSpan.textContent = String(d);
      cell.appendChild(numSpan);

      if (cellEvents.length > 0) {
        const pillsWrap = document.createElement('div');
        pillsWrap.className = 'cal-cell-events';
        cellEvents.slice(0, 2).forEach((ev) => {
          const pill = document.createElement('span');
          pill.className = 'cal-mini-pill';
          pill.style.setProperty('--ev-color', ev.color || '#38bdf8');
          pill.textContent = ev.title;
          pillsWrap.appendChild(pill);
        });
        if (cellEvents.length > 2) {
          const more = document.createElement('span');
          more.className = 'cal-more-badge';
          more.textContent = `+${cellEvents.length - 2}`;
          pillsWrap.appendChild(more);
        }
        cell.appendChild(pillsWrap);
      }

      cell.addEventListener('click', () => {
        selectedDateKey = key;
        render();
      });

      gridEl.appendChild(cell);
    }

    // Selected day's saved events
    const dayEventsEl = container.querySelector('#cal-day-events');
    if (dayEvents.length === 0) {
      dayEventsEl.innerHTML = `<div class="vault-empty-list" style="padding:12px">No important dates saved for this day yet.</div>`;
    } else {
      dayEvents.forEach((ev) => {
        const item = document.createElement('div');
        item.className = 'cal-event-item';
        item.style.setProperty('--ev-color', ev.color || '#38bdf8');
        item.innerHTML = `
          <div class="cal-event-top">
            <span class="cal-event-dot"></span>
            <strong class="cal-event-title"></strong>
            <span class="type-badge">${ev.category}</span>
            ${ev.repeatYearly ? '<span class="type-badge">Yearly</span>' : ''}
            <button type="button" class="card-action-icon delete" title="Delete Event">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/></svg>
            </button>
          </div>
          ${ev.time || ev.note ? `<div class="cal-event-sub"></div>` : ''}
        `;
        item.querySelector('.cal-event-title').textContent = ev.title;
        const subEl = item.querySelector('.cal-event-sub');
        if (subEl) {
          subEl.textContent = [ev.time, ev.note].filter(Boolean).join(' • ');
        }
        item.querySelector('.delete').addEventListener('click', () => {
          events = events.filter((x) => x.id !== ev.id);
          persist();
          render();
        });
        dayEventsEl.appendChild(item);
      });
    }

    // Upcoming list
    const upEl = container.querySelector('#cal-upcoming-list');
    if (upcoming.length === 0) {
      upEl.innerHTML = `<div class="vault-empty-list" style="padding:10px">No upcoming saved dates.</div>`;
    } else {
      upcoming.forEach(({ ev, days }) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'cal-upcoming-row';
        const countdown = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days}d`;
        row.innerHTML = `
          <span class="cal-event-dot" style="background:${ev.color || '#38bdf8'};box-shadow:0 0 8px ${ev.color || '#38bdf8'}"></span>
          <span class="cal-upcoming-title"></span>
          <span class="cal-upcoming-date">${formatShortDate(ev.date)} • ${countdown}</span>
        `;
        row.querySelector('.cal-upcoming-title').textContent = ev.title;
        row.addEventListener('click', () => {
          const dt = parseDateKey(ev.date);
          viewYear = ev.repeatYearly ? new Date().getFullYear() : dt.getFullYear();
          viewMonth = dt.getMonth();
          selectedDateKey = ev.repeatYearly
            ? `${viewYear}-${ev.date.slice(5)}`
            : ev.date;
          render();
        });
        upEl.appendChild(row);
      });
    }

    // Navigation & form listeners
    container.querySelector('#cal-back-btn').addEventListener('click', onBackToCosmos);
    container.querySelector('#cal-prev-month').addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear -= 1;
      }
      render();
    });
    container.querySelector('#cal-next-month').addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear += 1;
      }
      render();
    });
    container.querySelector('#cal-today-btn').addEventListener('click', () => {
      const d = new Date();
      viewYear = d.getFullYear();
      viewMonth = d.getMonth();
      selectedDateKey = getLocalDateKey(d);
      render();
    });

    container.querySelectorAll('#cal-color-swatches .swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        chosenColor = sw.dataset.color;
        container.querySelectorAll('#cal-color-swatches .swatch').forEach((b) => b.classList.remove('active'));
        sw.classList.add('active');
      });
    });

    container.querySelector('#cal-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#cal-ev-title').value.trim();
      if (!title) return;
      const category = container.querySelector('#cal-ev-cat').value;
      const time = container.querySelector('#cal-ev-time').value;
      const note = container.querySelector('#cal-ev-note').value.trim();
      const repeatYearly = container.querySelector('#cal-ev-yearly').checked;

      events.push({
        id: `ev-${Date.now().toString(36)}`,
        date: selectedDateKey,
        title,
        category,
        time,
        note,
        color: chosenColor,
        repeatYearly,
      });
      persist();
      onNotify?.(`Saved "${title}" on ${formatShortDate(selectedDateKey)}`);
      render();
    });
  }

  return {
    open() {
      render();
    },
  };
}
