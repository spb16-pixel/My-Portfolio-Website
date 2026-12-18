(() => {
  const headings = [...document.querySelectorAll('h2.section-title')]
    .filter(h => ['Workflows', 'Contacts'].includes(h.textContent.trim()));
  if (!headings.length) return;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  ctx.fontKerning = 'none';
  const measure = ch => {
    const m = ctx.measureText(ch);
    return { left: m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, width: m.width };
  };
  const labels = headings.map(h => h.textContent.trim());
  const apply = () => {
    headings.forEach((h, i) => {
      const cs = getComputedStyle(h);
      const size = parseFloat(cs.fontSize);
      ctx.font = [cs.fontStyle, cs.fontWeight, cs.fontSize, cs.fontFamily].join(' ');
      const n = measure('n'), t = measure('t');
      // Keep the n–t spacing as the reference; ensure a visible gap at small sizes.
      const gap = 0.5 * Math.max(size * .038, n.width - n.right - t.left + size * .018);
      const metrics = Array.from(labels[i], measure);
      if (!metrics.every(m => Number.isFinite(m.left + m.right + m.width))) return;
      const word = document.createElement('span');
      word.setAttribute('aria-hidden', 'true');
      word.style.cssText = 'letter-spacing:0;font-kerning:none;font-variant-ligatures:none;white-space:nowrap;display:inline-block';
      Array.from(labels[i]).forEach((ch, j) => {
        const glyph = document.createElement('span');
        glyph.style.display = 'inline-block';
        glyph.textContent = ch;
        if (j) {
          const prev = metrics[j - 1];
          glyph.style.marginInlineStart = (gap - prev.width + prev.right + metrics[j].left).toFixed(3) + 'px';
        }
        word.append(glyph);
      });
      h.setAttribute('aria-label', labels[i]);
      h.replaceChildren(word);
    });
  };
  apply();
  let pending = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(apply);
  }, {passive:true});
})();