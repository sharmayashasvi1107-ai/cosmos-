import {
  computeTrackerStats,
  formatShortDate,
  getLocalDateKey,
  getTrackerStartDate,
  loadTrackers,
  saveTrackers,
  shiftDateKey,
} from './store.js';
import { renderTrackerGraph } from './charts.js';

const CHART_ICONS = {
  area: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 17l5-5 4 3 9-9v13H3z" stroke-linejoin="round"/></svg>`,
  bar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19v-6m5 6V9m5 10v-8m5 8V5" stroke-linecap="round"/></svg>`,
  heatmap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="4" height="4" rx="1"/><rect x="10" y="4" width="4" height="4" rx="1"/><rect x="16" y="4" width="4" height="4" rx="1"/><rect x="4" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="16" y="10" width="4" height="4" rx="1"/><rect x="4" y="16" width="4" height="4" rx="1"/><rect x="10" y="16" width="4" height="4" rx="1"/><rect x="16" y="16" width="4" height="4" rx="1"/></svg>`,
  ring: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8" stroke-opacity="0.3"/><path d="M12 4a8 8 0 1 1-6.93 12" stroke-linecap="round"/></svg>`,
};

function formatSleepDuration(hoursFloat) {
  const totalMins = Math.round(Math.max(0, Math.min(12, hoursFloat)) * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function getSleepRestStatus(hoursFloat) {
  if (hoursFloat === 0) return { text: 'Drag the sun along the arc to log sleep', tone: 'neutral' };
  if (hoursFloat < 5.5) return { text: 'Sleep Deprived — Prioritize rest tonight', tone: 'warn' };
  if (hoursFloat < 7.0) return { text: 'Lightly Rested — Aim for 7.5h+ tonight', tone: 'mid' };
  if (hoursFloat <= 9.0) return { text: 'Well Rested — Optimal recovery!', tone: 'good' };
  return { text: 'Deeply Rested — Full recharge!', tone: 'good' };
}

function getMotivationBanner(tracker, val) {
  if (tracker.type === 'sleep') {
    const hrs = typeof val === 'number' ? val : 0;
    return getSleepRestStatus(hrs);
  }
  if (tracker.type === 'boolean') {
    if (val === true) return { text: 'Checked in! Consistency builds momentum.', tone: 'good' };
    if (val === false) return { text: 'Missed today — bounce back tomorrow.', tone: 'warn' };
    return { text: 'Tap Yes once completed today.', tone: 'neutral' };
  }

  const num = typeof val === 'number' ? val : 0;
  const goal = tracker.goal || 1;
  const unit = tracker.type === 'count' ? 'questions' : 'hrs';

  if (tracker.direction === 'less') {
    if (num === 0) return { text: 'Zero usage logged — pure focus mode!', tone: 'good' };
    if (num <= goal * 0.7) return { text: `Under limit (${num}/${goal} ${unit}) — stay mindful.`, tone: 'good' };
    if (num <= goal) return { text: `Near daily limit (${num}/${goal} ${unit}) — time to step away.`, tone: 'mid' };
    return { text: `Over limit (${num}/${goal} ${unit}) — put the phone down & reset!`, tone: 'warn' };
  }

  // 'more' (Study / CP / Push More)
  if (num === 0) return { text: `Start strong — even 15 mins or 1 step counts!`, tone: 'neutral' };
  if (num < goal) {
    const rem = (goal - num).toFixed(tracker.type === 'count' ? 0 : 1);
    return { text: `Keep pushing! Only ${rem} ${unit} left to hit your target.`, tone: 'mid' };
  }
  return { text: `Target crushed (${num}/${goal} ${unit})! Push further if you've got it!`, tone: 'good' };
}

function createSleepArcWidget(initialHours, accentColor, onCommit) {
  const wrap = document.createElement('div');
  wrap.className = 'sleep-arc-widget';

  const maxHours = 12;
  let currentHours = Math.max(0, Math.min(maxHours, initialHours || 0));

  const W = 280;
  const H = 160;
  const cx = 140;
  const cy = 128;
  const R = 92;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.classList.add('sleep-arc-svg');

  const defs = document.createElementNS(SVG_NS, 'defs');
  const grad = document.createElementNS(SVG_NS, 'linearGradient');
  grad.setAttribute('id', `sleep-grad-${Math.random().toString(36).slice(2, 7)}`);
  grad.setAttribute('x1', '0%');
  grad.setAttribute('y1', '100%');
  grad.setAttribute('x2', '100%');
  grad.setAttribute('y2', '0%');
  const s1 = document.createElementNS(SVG_NS, 'stop');
  s1.setAttribute('offset', '0%');
  s1.setAttribute('stop-color', '#818cf8');
  const s2 = document.createElementNS(SVG_NS, 'stop');
  s2.setAttribute('offset', '100%');
  s2.setAttribute('stop-color', '#fde68a');
  grad.append(s1, s2);
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Background track semicircle (180 deg from left (pi) to right (0))
  const track = document.createElementNS(SVG_NS, 'path');
  track.setAttribute('d', `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`);
  track.setAttribute('fill', 'none');
  track.setAttribute('stroke', 'rgba(148,163,184,0.16)');
  track.setAttribute('stroke-width', '16');
  track.setAttribute('stroke-linecap', 'round');

  const fillArc = document.createElementNS(SVG_NS, 'path');
  fillArc.setAttribute('fill', 'none');
  fillArc.setAttribute('stroke', `url(#${grad.id})`);
  fillArc.setAttribute('stroke-width', '16');
  fillArc.setAttribute('stroke-linecap', 'round');

  const handleGroup = document.createElementNS(SVG_NS, 'g');
  handleGroup.style.cursor = 'grab';
  const handleOuter = document.createElementNS(SVG_NS, 'circle');
  handleOuter.setAttribute('r', '11');
  handleOuter.setAttribute('fill', '#fde68a');
  handleOuter.setAttribute('stroke', '#000000');
  handleOuter.setAttribute('stroke-width', '2.5');
  handleGroup.appendChild(handleOuter);

  const timeText = document.createElementNS(SVG_NS, 'text');
  timeText.setAttribute('x', String(cx));
  timeText.setAttribute('y', String(cy - 22));
  timeText.setAttribute('text-anchor', 'middle');
  timeText.setAttribute('fill', '#f8fafc');
  timeText.setAttribute('font-size', '22');
  timeText.setAttribute('font-weight', '700');
  timeText.setAttribute('font-family', 'Space Grotesk, sans-serif');

  const subText = document.createElementNS(SVG_NS, 'text');
  subText.setAttribute('x', String(cx));
  subText.setAttribute('y', String(cy - 2));
  subText.setAttribute('text-anchor', 'middle');
  subText.setAttribute('fill', '#94a3b8');
  subText.setAttribute('font-size', '10');
  subText.setAttribute('font-family', 'JetBrains Mono, monospace');
  subText.textContent = 'ASLEEP';

  const moonLabel = document.createElementNS(SVG_NS, 'text');
  moonLabel.setAttribute('x', String(cx - R));
  moonLabel.setAttribute('y', String(cy + 24));
  moonLabel.setAttribute('text-anchor', 'middle');
  moonLabel.setAttribute('fill', '#c4b5fd');
  moonLabel.setAttribute('font-size', '11');
  moonLabel.textContent = '0h';

  const sunLabel = document.createElementNS(SVG_NS, 'text');
  sunLabel.setAttribute('x', String(cx + R));
  sunLabel.setAttribute('y', String(cy + 24));
  sunLabel.setAttribute('text-anchor', 'middle');
  sunLabel.setAttribute('fill', '#fde68a');
  sunLabel.setAttribute('font-size', '11');
  sunLabel.textContent = '12h';

  svg.append(track, fillArc, timeText, subText, moonLabel, sunLabel, handleGroup);
  wrap.appendChild(svg);

  function updateVisual(hrs) {
    const ratio = Math.max(0.001, Math.min(1, hrs / maxHours));
    const angle = Math.PI * (1 - ratio); // pi (left) -> 0 (right)
    const hx = cx + R * Math.cos(angle);
    const hy = cy - R * Math.sin(angle);

    if (hrs <= 0.05) {
      fillArc.setAttribute('d', '');
    } else {
      fillArc.setAttribute(
        'd',
        `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${hx.toFixed(2)} ${hy.toFixed(2)}`
      );
    }
    handleGroup.setAttribute('transform', `translate(${hx.toFixed(2)}, ${hy.toFixed(2)})`);
    timeText.textContent = formatSleepDuration(hrs);
  }

  updateVisual(currentHours);

  let dragging = false;

  function setFromPointer(e) {
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const dx = px - cx;
    const dy = cy - py; // positive upward
    let ang = Math.atan2(Math.max(0, dy), dx); // 0..pi
    ang = Math.max(0, Math.min(Math.PI, ang));
    const ratio = 1 - ang / Math.PI;
    // Snap to 15-minute (0.25h) increments
    currentHours = Math.round(ratio * maxHours * 4) / 4;
    updateVisual(currentHours);
  }

  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragging = true;
    svg.setPointerCapture(e.pointerId);
    setFromPointer(e);
  });

  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    e.preventDefault();
    setFromPointer(e);
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    onCommit(currentHours);
  }

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  return wrap;
}

export function createTrackerController({ onDataChange }) {
  let trackers = loadTrackers();
  let activeDateKey = getLocalDateKey();
  let filterType = 'all';
  let rangeDays = 14;

  const summaryGrid = document.getElementById('tracker-summary-grid');
  const trackersGrid = document.getElementById('trackers-grid');
  const dateInput = document.getElementById('active-date-input');
  const tooltipEl = document.getElementById('chart-tooltip');

  const modal = document.getElementById('tracker-modal');
  const modalTitle = document.getElementById('modal-title');
  const form = document.getElementById('tracker-form');
  const formId = document.getElementById('form-tracker-id');
  const formName = document.getElementById('form-tracker-name');
  const formStart = document.getElementById('form-tracker-start');
  const formGoal = document.getElementById('form-tracker-goal');
  const goalGroup = document.getElementById('goal-field-group');
  const goalLabel = goalGroup.querySelector('label');
  const directionGroup = document.getElementById('direction-field-group');
  const typeChoiceBtns = Array.from(document.querySelectorAll('#form-type-choice .seg-btn'));
  const dirChoiceBtns = Array.from(document.querySelectorAll('#form-direction-choice .seg-btn'));
  const chartChoiceBtns = Array.from(document.querySelectorAll('#form-chart-choice .chart-choice-btn'));
  const colorSwatches = Array.from(document.querySelectorAll('#form-color-choice .swatch'));

  let modalType = 'hours';
  let modalDirection = 'more';
  let modalChart = 'area';
  let modalColor = '#38bdf8';

  dateInput.value = activeDateKey;

  function persistAndRefresh() {
    saveTrackers(trackers);
    render();
    onDataChange?.();
  }

  function renderSummary() {
    let hoursLoggedToday = 0;
    let completedToday = 0;
    let bestStreakOverall = 0;
    let avgConsistency = 0;
    let startedCount = 0;

    trackers.forEach((t) => {
      const startKey = getTrackerStartDate(t);
      if (activeDateKey >= startKey) {
        startedCount++;
        const val = t.logs?.[activeDateKey];
        if (t.type === 'hours' || t.type === 'sleep') {
          const num = typeof val === 'number' ? val : 0;
          if (t.type === 'hours') hoursLoggedToday += num;
          const ok = t.direction === 'less' ? num <= (t.goal || 0) : num >= (t.goal || 1);
          if (ok && (t.direction === 'less' || num > 0)) completedToday++;
        } else if (t.type === 'count') {
          const num = typeof val === 'number' ? val : 0;
          if (num >= (t.goal || 1)) completedToday++;
        } else if (val === true) {
          completedToday++;
        }
      }
      const stats = computeTrackerStats(t, activeDateKey, rangeDays);
      if (stats.currentStreak > bestStreakOverall) bestStreakOverall = stats.currentStreak;
      if (stats.activeSpan > 0) avgConsistency += stats.completionRate;
    });

    const consistencyPct = startedCount > 0 ? Math.round(avgConsistency / startedCount) : 0;
    const dateLabel = activeDateKey === getLocalDateKey() ? 'Today' : formatShortDate(activeDateKey);

    summaryGrid.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Active Activities</div>
        <div class="kpi-value">${trackers.length}</div>
        <div class="kpi-sub">${
          trackers.length === 0
            ? 'Add an activity to start tracking'
            : `${completedToday} target${completedToday === 1 ? '' : 's'} hit on ${dateLabel}`
        }</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Hours Logged (${dateLabel})</div>
        <div class="kpi-value">${hoursLoggedToday.toFixed(hoursLoggedToday % 1 === 0 ? 0 : 1)}<span style="font-size:1rem;color:#94a3b8;font-weight:500"> hrs</span></div>
        <div class="kpi-sub">Across all hour-based activities</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Longest Active Streak</div>
        <div class="kpi-value">${bestStreakOverall}<span style="font-size:1rem;color:#94a3b8;font-weight:500"> days</span></div>
        <div class="kpi-sub">Consecutive daily check-ins</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Active Consistency</div>
        <div class="kpi-value">${consistencyPct}%</div>
        <div class="kpi-sub">Measured from each activity's start date</div>
      </div>
    `;
  }

  function renderCards() {
    trackersGrid.innerHTML = '';

    const visible = trackers.filter((t) => (filterType === 'all' ? true : t.type === filterType));

    if (visible.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-tracker-state';
      empty.innerHTML = `
        <h3>Your Tracker is Clear</h3>
        <p>Add Study hours, Sleep Arc, Social Media limits, CP Questions, or Yes/No habits.</p>
        <button type="button" class="primary-glow-btn" id="empty-create-btn">+ Add Activity</button>
      `;
      trackersGrid.appendChild(empty);
      empty.querySelector('#empty-create-btn')?.addEventListener('click', () => openModal());
      return;
    }

    visible.forEach((tracker) => {
      const startKey = getTrackerStartDate(tracker);
      const stats = computeTrackerStats(tracker, activeDateKey, rangeDays);

      function logForActiveDate(val) {
        if (!tracker.logs) tracker.logs = {};
        if (val === undefined) {
          delete tracker.logs[activeDateKey];
        } else {
          tracker.logs[activeDateKey] = val;
          if (activeDateKey < startKey) {
            tracker.startDate = activeDateKey;
          }
        }
        persistAndRefresh();
      }

      const card = document.createElement('article');
      card.className = 'tracker-card';
      card.style.setProperty('--card-accent', tracker.color);

      const typeLabel =
        tracker.type === 'sleep'
          ? 'Sleep Arc'
          : tracker.type === 'count'
            ? 'Questions'
            : tracker.type === 'boolean'
              ? 'Yes / No'
              : tracker.direction === 'less'
                ? 'Limit (Reduce)'
                : 'Hours / Day';

      const goalMeta =
        tracker.type === 'boolean'
          ? 'Daily Habit'
          : tracker.type === 'count'
            ? `Goal: ${tracker.goal || 1} Qs/day`
            : tracker.type === 'sleep'
              ? `Goal: ${tracker.goal || 8}h sleep`
              : tracker.direction === 'less'
                ? `Max: ${tracker.goal || 1}h/day`
                : `Goal: ${tracker.goal || 1}h/day`;

      const head = document.createElement('div');
      head.className = 'card-head';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'card-title-wrap';
      titleWrap.innerHTML = `
        <span class="card-planet-dot"></span>
        <div>
          <h3 class="card-title"></h3>
          <div class="card-meta-row">
            <span class="type-badge">${typeLabel}</span>
            <span class="goal-text">${goalMeta} • Started ${formatShortDate(startKey)}</span>
          </div>
        </div>
      `;
      titleWrap.querySelector('.card-title').textContent = tracker.name;

      const headControls = document.createElement('div');
      headControls.className = 'card-head-controls';

      const switcher = document.createElement('div');
      switcher.className = 'card-chart-switcher';
      ['area', 'bar', 'heatmap', 'ring'].forEach((chartMode) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `mini-chart-btn ${(tracker.chartType || 'area') === chartMode ? 'active' : ''}`;
        b.title = `Switch to ${chartMode} graph`;
        b.innerHTML = CHART_ICONS[chartMode];
        b.addEventListener('click', () => {
          tracker.chartType = chartMode;
          persistAndRefresh();
        });
        switcher.appendChild(b);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'card-action-icon';
      editBtn.title = 'Edit Activity';
      editBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      editBtn.addEventListener('click', () => openModal(tracker));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'card-action-icon delete';
      delBtn.title = 'Delete Activity';
      delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2m-1 0v14H9V6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      delBtn.addEventListener('click', () => {
        trackers = trackers.filter((x) => x.id !== tracker.id);
        persistAndRefresh();
      });

      headControls.append(switcher, editBtn, delBtn);
      head.append(titleWrap, headControls);

      const currentVal = tracker.logs?.[activeDateKey];
      const dateLabel = activeDateKey === getLocalDateKey() ? 'TODAY' : formatShortDate(activeDateKey).toUpperCase();

      // Check-in Widget
      const checkin = document.createElement('div');
      if (tracker.type === 'sleep') {
        checkin.className = 'card-checkin-row sleep-row';
        const sleepWidget = createSleepArcWidget(
          typeof currentVal === 'number' ? currentVal : 0,
          tracker.color,
          (hrs) => logForActiveDate(hrs)
        );
        checkin.appendChild(sleepWidget);
      } else {
        checkin.className = 'card-checkin-row';
        const labelCol = document.createElement('div');
        labelCol.className = 'checkin-label';

        if (tracker.type === 'hours') {
          const numVal = typeof currentVal === 'number' ? currentVal : 0;
          labelCol.innerHTML = `<span>LOG FOR ${dateLabel}</span><strong>${numVal.toFixed(numVal % 1 === 0 ? 0 : 2)} hrs</strong>`;

          const controls = document.createElement('div');
          controls.className = 'hours-control';

          const minusBtn = document.createElement('button');
          minusBtn.type = 'button';
          minusBtn.className = 'step-pill-btn';
          minusBtn.textContent = '-0.5';
          minusBtn.addEventListener('click', () => logForActiveDate(Math.max(0, Number((numVal - 0.5).toFixed(2)))));

          const input = document.createElement('input');
          input.type = 'number';
          input.className = 'hours-direct-input';
          input.min = '0';
          input.max = '24';
          input.step = '0.25';
          input.value = String(numVal);
          input.addEventListener('change', () => {
            const parsed = Math.max(0, Math.min(24, parseFloat(input.value) || 0));
            logForActiveDate(Number(parsed.toFixed(2)));
          });

          const plusBtn = document.createElement('button');
          plusBtn.type = 'button';
          plusBtn.className = 'step-pill-btn';
          plusBtn.textContent = '+0.5';
          plusBtn.addEventListener('click', () => logForActiveDate(Math.min(24, Number((numVal + 0.5).toFixed(2)))));

          const plusOneBtn = document.createElement('button');
          plusOneBtn.type = 'button';
          plusOneBtn.className = 'step-pill-btn';
          plusOneBtn.textContent = '+1h';
          plusOneBtn.addEventListener('click', () => logForActiveDate(Math.min(24, Number((numVal + 1).toFixed(2)))));

          controls.append(minusBtn, input, plusBtn, plusOneBtn);
          checkin.append(labelCol, controls);
        } else if (tracker.type === 'count') {
          const numVal = typeof currentVal === 'number' ? Math.round(currentVal) : 0;
          labelCol.innerHTML = `<span>SOLVED (${dateLabel})</span><strong>${numVal} Qs</strong>`;

          const controls = document.createElement('div');
          controls.className = 'hours-control';

          const minusBtn = document.createElement('button');
          minusBtn.type = 'button';
          minusBtn.className = 'step-pill-btn';
          minusBtn.textContent = '-1';
          minusBtn.addEventListener('click', () => logForActiveDate(Math.max(0, numVal - 1)));

          const input = document.createElement('input');
          input.type = 'number';
          input.className = 'hours-direct-input';
          input.min = '0';
          input.step = '1';
          input.value = String(numVal);
          input.addEventListener('change', () => {
            logForActiveDate(Math.max(0, Math.round(parseFloat(input.value) || 0)));
          });

          const plus1 = document.createElement('button');
          plus1.type = 'button';
          plus1.className = 'step-pill-btn';
          plus1.textContent = '+1';
          plus1.addEventListener('click', () => logForActiveDate(numVal + 1));

          const plus5 = document.createElement('button');
          plus5.type = 'button';
          plus5.className = 'step-pill-btn';
          plus5.textContent = '+5';
          plus5.addEventListener('click', () => logForActiveDate(numVal + 5));

          controls.append(minusBtn, input, plus1, plus5);
          checkin.append(labelCol, controls);
        } else {
          const stateText = currentVal === true ? 'Yes — Completed' : currentVal === false ? 'No — Missed' : 'Not Logged';
          labelCol.innerHTML = `<span>CHECK-IN (${dateLabel})</span><strong>${stateText}</strong>`;

          const boolGroup = document.createElement('div');
          boolGroup.className = 'bool-toggle-group';

          const yesBtn = document.createElement('button');
          yesBtn.type = 'button';
          yesBtn.className = `bool-btn yes ${currentVal === true ? 'active' : ''}`;
          yesBtn.textContent = 'Yes';
          yesBtn.addEventListener('click', () => logForActiveDate(currentVal === true ? undefined : true));

          const noBtn = document.createElement('button');
          noBtn.type = 'button';
          noBtn.className = `bool-btn no ${currentVal === false ? 'active' : ''}`;
          noBtn.textContent = 'No';
          noBtn.addEventListener('click', () => logForActiveDate(currentVal === false ? undefined : false));

          boolGroup.append(yesBtn, noBtn);
          checkin.append(labelCol, boolGroup);
        }
      }

      // Motivation / Rest Coaching Banner
      const bannerInfo = getMotivationBanner(tracker, currentVal);
      const bannerEl = document.createElement('div');
      bannerEl.className = `motivation-banner tone-${bannerInfo.tone}`;
      bannerEl.textContent = bannerInfo.text;

      const graphBox = document.createElement('div');
      graphBox.className = 'card-graph-box';
      renderTrackerGraph(graphBox, tracker, activeDateKey, rangeDays, tooltipEl);

      const statsRow = document.createElement('div');
      statsRow.className = 'card-stats-row';
      const spanLabel = stats.activeSpan === 1 ? 'Day 1' : `${stats.activeSpan}D`;
      if (tracker.type === 'hours' || tracker.type === 'sleep') {
        statsRow.innerHTML = `
          <div class="mini-stat">
            <div class="mini-stat-label">${spanLabel} Total</div>
            <div class="mini-stat-val">${stats.totalHours.toFixed(1)} hrs</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">Daily Avg</div>
            <div class="mini-stat-val">${stats.avgHours.toFixed(2)} hrs</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">Streak / Best</div>
            <div class="mini-stat-val">${stats.currentStreak}d / ${stats.bestStreak}d</div>
          </div>
        `;
      } else if (tracker.type === 'count') {
        statsRow.innerHTML = `
          <div class="mini-stat">
            <div class="mini-stat-label">${spanLabel} Total</div>
            <div class="mini-stat-val">${Math.round(stats.totalHours)} Qs</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">Daily Avg</div>
            <div class="mini-stat-val">${stats.avgHours.toFixed(1)} Qs</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">Streak / Best</div>
            <div class="mini-stat-val">${stats.currentStreak}d / ${stats.bestStreak}d</div>
          </div>
        `;
      } else {
        statsRow.innerHTML = `
          <div class="mini-stat">
            <div class="mini-stat-label">Current Streak</div>
            <div class="mini-stat-val">${stats.currentStreak} days</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">Best Streak</div>
            <div class="mini-stat-val">${stats.bestStreak} days</div>
          </div>
          <div class="mini-stat">
            <div class="mini-stat-label">${spanLabel} Rate</div>
            <div class="mini-stat-val">${stats.completionRate}%</div>
          </div>
        `;
      }

      card.append(head, checkin, bannerEl, graphBox, statsRow);
      trackersGrid.appendChild(card);
    });
  }

  function render() {
    renderSummary();
    renderCards();
  }

  function syncModalSelections() {
    typeChoiceBtns.forEach((b) => b.classList.toggle('active', b.dataset.value === modalType));
    dirChoiceBtns.forEach((b) => b.classList.toggle('active', b.dataset.value === modalDirection));
    chartChoiceBtns.forEach((b) => b.classList.toggle('active', b.dataset.value === modalChart));
    colorSwatches.forEach((b) => b.classList.toggle('active', b.dataset.color === modalColor));

    goalGroup.style.display = modalType === 'boolean' ? 'none' : 'flex';
    directionGroup.style.display = modalType === 'hours' ? 'flex' : 'none';

    if (modalType === 'count') {
      goalLabel.textContent = 'Daily Target (Questions)';
      formGoal.step = '1';
      formGoal.max = '500';
    } else if (modalType === 'sleep') {
      goalLabel.textContent = 'Target Sleep (Hours)';
      formGoal.step = '0.25';
      formGoal.max = '12';
      if (!formId.value) formGoal.value = '8';
    } else {
      goalLabel.textContent = modalDirection === 'less' ? 'Max Daily Limit (Hours)' : 'Daily Target (Hours)';
      formGoal.step = '0.25';
      formGoal.max = '24';
    }
  }

  function openModal(existing = null) {
    if (existing) {
      modalTitle.textContent = 'Edit Activity';
      formId.value = existing.id;
      formName.value = existing.name;
      formStart.value = getTrackerStartDate(existing);
      formGoal.value = String(existing.goal || 2);
      modalType = existing.type;
      modalDirection = existing.direction || 'more';
      modalChart = existing.chartType || 'area';
      modalColor = existing.color || '#38bdf8';
    } else {
      modalTitle.textContent = 'Add Activity';
      formId.value = '';
      formName.value = '';
      formStart.value = getLocalDateKey();
      formGoal.value = '2';
      modalType = 'hours';
      modalDirection = 'more';
      modalChart = 'area';
      modalColor = '#38bdf8';
    }
    syncModalSelections();
    modal.classList.remove('hidden');
    setTimeout(() => formName.focus(), 40);
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  typeChoiceBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      modalType = btn.dataset.value;
      syncModalSelections();
    })
  );
  dirChoiceBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      modalDirection = btn.dataset.value;
      syncModalSelections();
    })
  );
  chartChoiceBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      modalChart = btn.dataset.value;
      syncModalSelections();
    })
  );
  colorSwatches.forEach((btn) =>
    btn.addEventListener('click', () => {
      modalColor = btn.dataset.color;
      syncModalSelections();
    })
  );

  document.getElementById('new-tracker-btn').addEventListener('click', () => openModal());
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = formName.value.trim();
    if (!name) return;

    const startDate = formStart.value || getLocalDateKey();
    const goal =
      modalType === 'boolean'
        ? 1
        : modalType === 'count'
          ? Math.max(1, Math.round(parseFloat(formGoal.value) || 3))
          : Math.max(0.25, parseFloat(formGoal.value) || 1);
    const existingId = formId.value;

    if (existingId) {
      const target = trackers.find((t) => t.id === existingId);
      if (target) {
        target.name = name;
        target.startDate = startDate;
        target.type = modalType;
        target.direction = modalDirection;
        target.goal = goal;
        target.chartType = modalChart;
        target.color = modalColor;
      }
    } else {
      trackers.unshift({
        id: `trk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name,
        startDate,
        type: modalType,
        direction: modalDirection,
        goal,
        chartType: modalChart,
        color: modalColor,
        logs: {},
        createdAt: Date.now(),
      });
    }

    closeModal();
    persistAndRefresh();
  });

  dateInput.addEventListener('change', () => {
    if (dateInput.value) {
      activeDateKey = dateInput.value;
      render();
    }
  });
  document.getElementById('date-prev-btn').addEventListener('click', () => {
    activeDateKey = shiftDateKey(activeDateKey, -1);
    dateInput.value = activeDateKey;
    render();
  });
  document.getElementById('date-next-btn').addEventListener('click', () => {
    activeDateKey = shiftDateKey(activeDateKey, 1);
    dateInput.value = activeDateKey;
    render();
  });
  document.getElementById('date-today-btn').addEventListener('click', () => {
    activeDateKey = getLocalDateKey();
    dateInput.value = activeDateKey;
    render();
  });

  document.querySelectorAll('#tracker-filter-pills .filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#tracker-filter-pills .filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filterType = btn.dataset.filter;
      renderCards();
    });
  });

  document.querySelectorAll('#global-range-pills .range-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#global-range-pills .range-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      rangeDays = Number(btn.dataset.range) || 14;
      render();
    });
  });

  document.getElementById('export-data-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(trackers, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `void-os-activities-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const importInput = document.getElementById('import-file-input');
  document.getElementById('import-data-btn').addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        trackers = parsed.map((t) => ({ ...t, startDate: getTrackerStartDate(t) }));
        persistAndRefresh();
      }
    } catch {
      // Ignore malformed JSON
    } finally {
      importInput.value = '';
    }
  });

  document.getElementById('clear-data-btn').addEventListener('click', () => {
    if (trackers.length === 0) return;
    trackers = [];
    persistAndRefresh();
  });

  render();

  return {
    getSummary() {
      return { totalCount: trackers.length };
    },
    render,
    closeModal,
  };
}
