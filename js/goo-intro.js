(() => {
  'use strict';
  const intro = document.getElementById('living-intro'), box = document.getElementById('living-morph');
  const a = document.getElementById('living-word-a'), b = document.getElementById('living-word-b');
  if (!intro || !box || !a || !b) return;
  try { if (sessionStorage.getItem('living-list:intro') === 'seen') return; } catch { /* private mode */ }
  const words = ['living lists', 'living notes', 'living monitors', 'living events'];
  const melt = 1.05, holdTime = 1.6;
  let current = 0, next = 0, time = 0, hold = holdTime, melting = false, last = performance.now(), raf = 0;
  intro.hidden = false; a.textContent = words[0];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const ease = (value) => value * value * (3 - 2 * value);
  const look = (node, amount) => { node.style.filter = amount >= 1 ? 'none' : `blur(${Math.min(8 / Math.max(amount, .001) - 8, 100).toFixed(2)}px)`; node.style.opacity = Math.pow(amount, .4).toFixed(3); };
  const finish = () => { cancelAnimationFrame(raf); intro.classList.add('leaving'); try { sessionStorage.setItem('living-list:intro', 'seen'); } catch { /* private mode */ } setTimeout(() => { intro.hidden = true; }, 420); };
  const go = (index) => { if (melting || index === current) return; next = index; time = 0; melting = true; a.textContent = words[current]; b.textContent = words[next]; box.classList.add('melting'); box.setAttribute('aria-label', `${words[next]} introduction`); };
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    if (melting) { time += dt / melt; if (time >= 1) { current = next; melting = false; hold = current === words.length - 1 ? 1.1 : holdTime; a.textContent = words[current]; b.textContent = ''; box.classList.remove('melting'); } }
    else if ((hold -= dt) <= 0) { if (current === words.length - 1) return finish(); go(current + 1); }
    if (melting) { const f = ease(clamp(time, 0, 1)); look(a, 1 - f); look(b, f); } else { look(a, 1); b.style.opacity = 0; }
    raf = requestAnimationFrame(frame);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(finish, 900); else raf = requestAnimationFrame(frame);
})();
