function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Subtle synaptic bio-luminescence aura around the cursor matching the neural palette.
 * No stars — purely an organic cobalt/violet field glow that brings nearby dendrites to life.
 */
export function createCursorHalo(canvas) {
  const ctx = canvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const cursor = {
    x: width * 0.5,
    y: height * 0.5,
    active: false,
    alpha: 0,
  };

  let hoverRgb = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function onPointerMove(e) {
    cursor.x = e.clientX;
    cursor.y = e.clientY;
    cursor.active = true;
  }

  function onPointerLeave() {
    cursor.active = false;
  }

  let rafId = null;

  function tick() {
    ctx.clearRect(0, 0, width, height);

    const targetAlpha = cursor.active ? 1 : 0;
    cursor.alpha += (targetAlpha - cursor.alpha) * 0.08;

    if (cursor.alpha > 0.01) {
      const r = 175;
      const baseRgb = hoverRgb || [129, 140, 248];
      const secRgb = hoverRgb || [192, 132, 252];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(cursor.x, cursor.y, 0, cursor.x, cursor.y, r);
      grad.addColorStop(0, `rgba(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}, ${0.095 * cursor.alpha})`);
      grad.addColorStop(0.45, `rgba(${secRgb[0]}, ${secRgb[1]}, ${secRgb[2]}, ${0.042 * cursor.alpha})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    rafId = requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave);
  rafId = requestAnimationFrame(tick);

  return {
    setHoverTint(colorHex) {
      hoverRgb = colorHex ? hexToRgb(colorHex) : null;
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}
