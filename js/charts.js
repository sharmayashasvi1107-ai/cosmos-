import {
  formatShortDate,
  getActivityDateKeys,
  getTrackerStartDate,
  shiftDateKey,
} from './store.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function attachTooltip(el, tooltipEl, text) {
  el.addEventListener('mouseenter', (e) => {
    tooltipEl.textContent = text;
    tooltipEl.classList.remove('hidden');
    moveTooltip(e, tooltipEl);
  });
  el.addEventListener('mousemove', (e) => moveTooltip(e, tooltipEl));
  el.addEventListener('mouseleave', () => tooltipEl.classList.add('hidden'));
}

function moveTooltip(e, tooltipEl) {
  const pad = 12;
  const x = Math.min(window.innerWidth - 180, e.clientX + pad);
  const y = Math.max(12, e.clientY - 34);
  tooltipEl.style.left = `${x}px`;
  tooltipEl.style.top = `${y}px`;
}

function getSeriesValues(tracker, dateKeys) {
  return dateKeys.map((key) => {
    const raw = tracker.logs?.[key];
    if (tracker.type === 'hours' || tracker.type === 'sleep') {
      const val = typeof raw === 'number' && raw > 0 ? raw : 0;
      return {
        key,
        label: formatShortDate(key),
        value: val,
        display: `${val.toFixed(val % 1 === 0 ? 0 : 2)} hrs`,
      };
    }
    if (tracker.type === 'count') {
      const val = typeof raw === 'number' && raw > 0 ? Math.round(raw) : 0;
      return {
        key,
        label: formatShortDate(key),
        value: val,
        display: `${val} Qs`,
      };
    }
    const status = raw === true ? 1 : raw === false ? -1 : 0;
    return {
      key,
      label: formatShortDate(key),
      value: status === 1 ? 1 : 0,
      rawState: status,
      display: status === 1 ? 'Yes (Done)' : status === -1 ? 'No (Missed)' : 'Unlogged',
    };
  });
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(2)} ${p0.y.toFixed(2)}, ${cx.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

function renderAreaChart(container, tracker, dateKeys, tooltipEl) {
  const series = getSeriesValues(tracker, dateKeys);
  const W = 460;
  const H = 136;
  const padL = 12;
  const padR = 12;
  const padT = 14;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxVal =
    tracker.type === 'hours'
      ? Math.max(tracker.goal || 1, ...series.map((s) => s.value), 1) * 1.15
      : 1.15;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none' });
  const gradId = `area-grad-${tracker.id}-${Math.random().toString(36).slice(2, 7)}`;

  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
  grad.append(
    svgEl('stop', { offset: '0%', 'stop-color': tracker.color, 'stop-opacity': '0.45' }),
    svgEl('stop', { offset: '100%', 'stop-color': tracker.color, 'stop-opacity': '0.01' })
  );
  defs.appendChild(grad);
  svg.appendChild(defs);

  for (let g = 0; g <= 2; g++) {
    const gy = padT + (innerH * g) / 2;
    svg.appendChild(
      svgEl('line', {
        x1: padL,
        x2: W - padR,
        y1: gy,
        y2: gy,
        stroke: 'rgba(148,163,184,0.1)',
        'stroke-width': 1,
      })
    );
  }

  if (tracker.type === 'hours' && tracker.goal > 0) {
    const goalY = padT + innerH - (tracker.goal / maxVal) * innerH;
    svg.appendChild(
      svgEl('line', {
        x1: padL,
        x2: W - padR,
        y1: goalY,
        y2: goalY,
        stroke: tracker.color,
        'stroke-opacity': '0.35',
        'stroke-dasharray': '4 4',
        'stroke-width': 1,
      })
    );
  }

  const pts = series.map((s, idx) => {
    const x = padL + (series.length === 1 ? innerW / 2 : (idx / (series.length - 1)) * innerW);
    const y = padT + innerH - (s.value / maxVal) * innerH;
    return { x, y, ...s };
  });

  if (pts.length >= 2) {
    const linePath = buildSmoothPath(pts);
    const baseLineY = padT + innerH;
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${baseLineY} L ${pts[0].x.toFixed(2)} ${baseLineY} Z`;

    svg.appendChild(svgEl('path', { d: areaPath, fill: `url(#${gradId})` }));
    svg.appendChild(
      svgEl('path', {
        d: linePath,
        fill: 'none',
        stroke: tracker.color,
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      })
    );
  } else if (pts.length === 1) {
    // Day 1 crisp glowing baseline stem
    const p0 = pts[0];
    const baseLineY = padT + innerH;
    svg.appendChild(
      svgEl('line', {
        x1: p0.x,
        x2: p0.x,
        y1: p0.y,
        y2: baseLineY,
        stroke: tracker.color,
        'stroke-opacity': '0.45',
        'stroke-width': 2,
      })
    );
  }

  pts.forEach((p, idx) => {
    const dot = svgEl('circle', {
      cx: p.x,
      cy: p.y,
      r: pts.length === 1 ? 5 : p.value > 0 ? 3.4 : 2.2,
      fill: p.value > 0 ? '#ffffff' : 'rgba(148,163,184,0.45)',
      stroke: tracker.color,
      'stroke-width': p.value > 0 || pts.length === 1 ? 2 : 0,
    });

    const hit = svgEl('rect', {
      x: p.x - innerW / (series.length * 2),
      y: padT - 4,
      width: Math.max(20, innerW / series.length),
      height: innerH + 12,
      fill: 'transparent',
      style: 'cursor: crosshair',
    });

    attachTooltip(hit, tooltipEl, `${p.label} • ${p.display}`);
    svg.append(dot, hit);

    if (
      pts.length === 1 ||
      idx === 0 ||
      (pts.length > 2 && idx === Math.floor(pts.length / 2)) ||
      idx === pts.length - 1
    ) {
      const anchor =
        pts.length === 1
          ? 'middle'
          : idx === 0
            ? 'start'
            : idx === pts.length - 1
              ? 'end'
              : 'middle';
      const lbl = svgEl('text', {
        x: p.x,
        y: H - 4,
        'text-anchor': anchor,
        fill: 'rgba(148,163,184,0.65)',
        'font-size': '9.5',
        'font-family': 'JetBrains Mono, monospace',
      });
      lbl.textContent = pts.length === 1 ? `Day 1 • ${p.label}` : p.label;
      svg.appendChild(lbl);
    }
  });

  container.appendChild(svg);
}

function renderBarChart(container, tracker, dateKeys, tooltipEl) {
  const series = getSeriesValues(tracker, dateKeys);
  const W = 460;
  const H = 136;
  const padL = 12;
  const padR = 12;
  const padT = 14;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxVal =
    tracker.type === 'hours'
      ? Math.max(tracker.goal || 1, ...series.map((s) => s.value), 1) * 1.15
      : 1.1;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none' });

  if (tracker.type === 'hours' && tracker.goal > 0) {
    const goalY = padT + innerH - (tracker.goal / maxVal) * innerH;
    svg.appendChild(
      svgEl('line', {
        x1: padL,
        x2: W - padR,
        y1: goalY,
        y2: goalY,
        stroke: tracker.color,
        'stroke-opacity': '0.35',
        'stroke-dasharray': '4 4',
        'stroke-width': 1,
      })
    );
  }

  const slotW = innerW / series.length;
  const barW = Math.max(6, Math.min(34, slotW * 0.56));

  series.forEach((s, idx) => {
    const cx = padL + slotW * idx + slotW / 2;
    const barH = Math.max(s.value > 0 ? 6 : 3, (s.value / maxVal) * innerH);
    const x = cx - barW / 2;
    const y = padT + innerH - barH;

    let fill = tracker.color;
    let opacity = 0.88;
    if (tracker.type === 'boolean') {
      if (s.rawState === 1) {
        fill = tracker.color;
        opacity = 0.92;
      } else if (s.rawState === -1) {
        fill = '#fb7185';
        opacity = 0.35;
      } else {
        fill = 'rgba(148,163,184,0.22)';
        opacity = 0.4;
      }
    } else if (s.value === 0) {
      fill = 'rgba(148,163,184,0.22)';
      opacity = 0.45;
    }

    const bar = svgEl('rect', {
      x,
      y,
      width: barW,
      height: barH,
      rx: Math.min(5, barW / 2),
      fill,
      'fill-opacity': opacity,
      style: 'cursor: pointer',
    });

    attachTooltip(bar, tooltipEl, `${s.label} • ${s.display}`);
    svg.appendChild(bar);

    if (
      series.length === 1 ||
      idx === 0 ||
      (series.length > 2 && idx === Math.floor(series.length / 2)) ||
      idx === series.length - 1
    ) {
      const anchor =
        series.length === 1
          ? 'middle'
          : idx === 0
            ? 'start'
            : idx === series.length - 1
              ? 'end'
              : 'middle';
      const lbl = svgEl('text', {
        x: cx,
        y: H - 4,
        'text-anchor': anchor,
        fill: 'rgba(148,163,184,0.65)',
        'font-size': '9.5',
        'font-family': 'JetBrains Mono, monospace',
      });
      lbl.textContent = series.length === 1 ? `Day 1 • ${s.label}` : s.label;
      svg.appendChild(lbl);
    }
  });

  container.appendChild(svg);
}

function renderHeatmapChart(container, tracker, dateKeys, tooltipEl, activeDateKey) {
  // Forward 28-day matrix starting at activity's startDate (or sliding window if older than 28d)
  const startKey = getTrackerStartDate(tracker);
  const gridCount = Math.max(28, dateKeys.length);
  const windowStart = dateKeys.length >= gridCount ? dateKeys[0] : startKey;

  const gridKeys = [];
  let cursor = windowStart;
  for (let i = 0; i < gridCount; i++) {
    gridKeys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }

  const series = getSeriesValues(tracker, gridKeys);
  const cols = gridCount <= 28 ? 7 : 10;
  const rows = Math.ceil(series.length / cols);
  const W = 460;
  const H = 136;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });
  const cellGap = 8;
  const cellSize = Math.min(24, Math.floor((H - 20) / rows) - 4, Math.floor((W - 20) / cols) - cellGap);
  const totalGridW = cols * (cellSize + cellGap) - cellGap;
  const totalGridH = rows * (cellSize + cellGap) - cellGap;
  const startX = (W - totalGridW) / 2;
  const startY = (H - totalGridH) / 2;

  series.forEach((s, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (cellSize + cellGap);
    const y = startY + r * (cellSize + cellGap);
    const isFuture = s.key > activeDateKey;

    let fill = isFuture ? 'rgba(148,163,184,0.04)' : 'rgba(148,163,184,0.14)';
    let stroke = isFuture ? 'rgba(148,163,184,0.1)' : 'rgba(148,163,184,0.22)';
    let opacity = 1;

    if (!isFuture) {
      if (tracker.type === 'hours') {
        if (s.value > 0) {
          const ratio = tracker.goal > 0 ? Math.min(1, s.value / tracker.goal) : 0.75;
          fill = tracker.color;
          opacity = 0.3 + ratio * 0.7;
          stroke = tracker.color;
        }
      } else {
        if (s.rawState === 1) {
          fill = tracker.color;
          stroke = '#ffffff';
          opacity = 0.92;
        } else if (s.rawState === -1) {
          fill = '#fb7185';
          stroke = '#fb7185';
          opacity = 0.28;
        }
      }
    }

    const rect = svgEl('rect', {
      x,
      y,
      width: cellSize,
      height: cellSize,
      rx: Math.round(cellSize * 0.34),
      fill,
      'fill-opacity': opacity,
      stroke,
      'stroke-opacity': isFuture ? 0.3 : 0.5,
      'stroke-dasharray': isFuture ? '2 2' : 'none',
      'stroke-width': 1,
      style: 'cursor: pointer',
    });

    attachTooltip(
      rect,
      tooltipEl,
      isFuture ? `${s.label} • Upcoming` : `${s.label} • ${s.display}`
    );
    svg.appendChild(rect);
  });

  container.appendChild(svg);
}

function renderRingChart(container, tracker, dateKeys, tooltipEl, activeDateKey) {
  const series = getSeriesValues(tracker, dateKeys);
  const W = 460;
  const H = 136;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}` });

  const todayItem = series.find((s) => s.key === activeDateKey) || series[series.length - 1];
  let pct = 0;
  let centerMain = '0%';
  let centerSub = 'Period';

  if (tracker.type === 'hours') {
    const goal = tracker.goal || 1;
    pct = Math.min(1, todayItem.value / goal);
    centerMain = `${todayItem.value.toFixed(todayItem.value % 1 === 0 ? 0 : 1)}h`;
    centerSub = `of ${goal}h goal`;
  } else {
    const yesCount = series.filter((s) => s.rawState === 1).length;
    pct = series.length > 0 ? yesCount / series.length : 0;
    centerMain = `${Math.round(pct * 100)}%`;
    centerSub = `${yesCount}/${series.length} days`;
  }

  const cx = 105;
  const cy = H / 2;
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const dash = circ * pct;

  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r: radius,
      fill: 'none',
      stroke: 'rgba(148,163,184,0.14)',
      'stroke-width': 9,
    })
  );

  svg.appendChild(
    svgEl('circle', {
      cx,
      cy,
      r: radius,
      fill: 'none',
      stroke: tracker.color,
      'stroke-width': 9,
      'stroke-linecap': 'round',
      'stroke-dasharray': `${dash} ${circ}`,
      transform: `rotate(-90 ${cx} ${cy})`,
    })
  );

  const mainTxt = svgEl('text', {
    x: cx,
    y: cy - 2,
    'text-anchor': 'middle',
    fill: '#f8fafc',
    'font-size': '18',
    'font-weight': '700',
    'font-family': 'Space Grotesk, sans-serif',
  });
  mainTxt.textContent = centerMain;

  const subTxt = svgEl('text', {
    x: cx,
    y: cy + 15,
    'text-anchor': 'middle',
    fill: '#94a3b8',
    'font-size': '10',
    'font-family': 'JetBrains Mono, monospace',
  });
  subTxt.textContent = centerSub;

  svg.append(mainTxt, subTxt);

  const last7 = series.slice(-7);
  const stripStartX = 190;
  const stepX = 36;
  const stripY = H / 2 + 4;

  const stripTitle = svgEl('text', {
    x: stripStartX,
    y: 28,
    fill: '#94a3b8',
    'font-size': '10',
    'font-family': 'JetBrains Mono, monospace',
  });
  stripTitle.textContent = `RECENT DAYS (${last7.length})`;
  svg.appendChild(stripTitle);

  last7.forEach((d, idx) => {
    const x = stripStartX + idx * stepX + 12;
    const isActive = tracker.type === 'hours' ? d.value > 0 : d.rawState === 1;
    const orb = svgEl('circle', {
      cx: x,
      cy: stripY,
      r: isActive ? 10 : 7,
      fill: isActive ? tracker.color : 'rgba(148,163,184,0.14)',
      'fill-opacity': isActive ? 0.85 : 0.4,
      stroke: isActive ? '#ffffff' : 'rgba(148,163,184,0.22)',
      'stroke-width': isActive ? 1.2 : 1,
      style: 'cursor: pointer',
    });
    attachTooltip(orb, tooltipEl, `${d.label} • ${d.display}`);
    svg.appendChild(orb);

    const dayLbl = svgEl('text', {
      x,
      y: stripY + 26,
      'text-anchor': 'middle',
      fill: '#64748b',
      'font-size': '9',
      'font-family': 'JetBrains Mono, monospace',
    });
    dayLbl.textContent = d.label.split(' ')[1];
    svg.appendChild(dayLbl);
  });

  container.appendChild(svg);
}

export function renderTrackerGraph(container, tracker, activeDateKey, rangeDays, tooltipEl) {
  container.innerHTML = '';
  const dateKeys = getActivityDateKeys(tracker, activeDateKey, rangeDays);

  if (dateKeys.length === 0) {
    const startLabel = formatShortDate(getTrackerStartDate(tracker));
    container.innerHTML = `<div style="font-family:var(--font-mono);font-size:0.76rem;color:var(--text-muted)">Activity begins on ${startLabel}</div>`;
    return;
  }

  const style = tracker.chartType || 'area';

  if (style === 'bar') {
    renderBarChart(container, tracker, dateKeys, tooltipEl);
  } else if (style === 'heatmap') {
    renderHeatmapChart(container, tracker, dateKeys, tooltipEl, activeDateKey);
  } else if (style === 'ring') {
    renderRingChart(container, tracker, dateKeys, tooltipEl, activeDateKey);
  } else {
    renderAreaChart(container, tracker, dateKeys, tooltipEl);
  }
}
