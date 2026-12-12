(() => {
  const street = document.getElementById('city-street');
  const toggle = document.querySelector('.street-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cart = street.querySelector('.cart');

  function sprite(name, frames) {
    const el = street.querySelector('.' + name);
    el.style.backgroundSize = `${frames * 100}% 100%`;
    return {
      el,
      pose(index) {
        el.style.backgroundPositionX = `${100 * index / (frames - 1)}%`;
      }
    };
  }

  const ball = sprite('ball', 16);
  const r2 = sprite('r2d2', 24);
  const bee = sprite('b2emo', 24);
  const black = sprite('black', 5);
  const duck = sprite('microduck', 11);
  const duckLead = 45;
  const walker = sprite('biped', 8);
  const table = sprite('table', 8);
  const leftArm = sprite('left-arm', 12);
  const rightArm = sprite('right-arm', 12);
  const cat = sprite('gold', 6);
  const speed = 46;
  const crossing = 5.6; // seconds from trailing the cart to walking ahead
  const deck = 34;
  const cartWidth = 275;
  const compactWidth = 100 / .12; // street width in sprite units at the mobile scale
  let scale, width, start, gap, travel, duration;
  let playing = !reducedMotion.matches;
  let elapsed = 0;
  let lastTime;
  let request;

  const phase = (time, from, to) => Math.max(0, Math.min(1, (time - from) / (to - from)));
  const ease = t => t * t * (3 - 2 * t);
  const step = (distance, stride, frames) => Math.floor(distance * frames / stride) % frames;
  const px = x => Math.round(x * scale);

  function drawCat(x, distance, t) {
    // Positions are relative to the moving cart. Only the run on the ground
    // and the walk across the deck advance the paws against their surface.
    const run = phase(t, 1, 2.1);
    const up = phase(t, 2.15, 3.2);
    const walk = phase(t, 4, 4.95);
    const down = phase(t, 4.95, crossing);
    const approach = (gap - 73) * run ** 2;
    const across = 42 * walk;
    // Clear the tall walker, land between the YAM bases, then walk to the edge.
    const flight = .15 * up + .85 * ease(up);
    const offset = -gap + approach + 262 * flight + across + 67 * down;
    const lift = deck * (up - down) + 514 * up * (1 - up) + 66 * down * (1 - down);
    const angle = -19 * Math.sin(2 * Math.PI * up) - 10 * Math.sin(2 * Math.PI * down);
    const crouch = Math.sin(Math.PI * phase(t, 1.95, 2.17)) +
      Math.sin(Math.PI * phase(t, 3.2, 3.45)) + Math.sin(Math.PI * phase(t, crossing, crossing + .2));
    const feet = 1 - .135 * crouch;

    let pose = 0;
    if (t < 2.05) pose = step(distance + approach, 15, 4);
    else if (up > 0 && up < 1) pose = up < .6 ? 5 : 0;
    else if (walk > 0 && walk < 1) pose = step(across, 15, 4);
    else if (down > 0 && down < 1) pose = down < .6 ? 5 : 0;
    else if (t >= crossing) pose = step(distance, 15, 4);

    cat.pose(pose);
    cat.el.style.zIndex = up > .4 ? 1 : 0;
    cat.el.style.transform = `translate(${px(x + offset)}px, ${-px(lift)}px) rotate(${angle}deg) scaleY(${feet})`;
    // The near arm lifts first. Keep the far gripper up until the cat hops down.
    leftArm.pose(Math.round(11 * (ease(phase(t, 1.7, 2.55)) - ease(phase(t, 4.55, 5.4)))));
    rightArm.pose(Math.round(11 * (ease(phase(t, 2, 2.85)) - ease(phase(t, 5.2, 6.05)))));
  }

  function draw() {
    const route = width + cartWidth;
    const t = elapsed;
    const distance = t < crossing ? travel * t / crossing : travel + (t - crossing) * speed;
    // Once the cart clears the right edge, the cat can fall back behind it
    // offscreen. Use negative time for the walk into the next lap.
    const wrapped = start + distance >= width;
    const x = start + distance - (wrapped ? route : 0);
    cart.style.transform = `translateX(${px(x)}px)`;
    const rolling = x + cartWidth;
    walker.pose(step(rolling, 51, 8));
    table.pose(step(rolling, 30, 8));
    drawCat(x, rolling, wrapped ? t - duration : t);

    // On small screens the leaders open a gap for the landing, then
    // ease back to their original spacing while the cart re-enters.
    const free = width - start - cartWidth;
    const entry = duckLead + 11;
    // Leave room for each body, the cat's 30-unit pause and the duck's beak.
    const spacing = Math.max(0, (free - 456) / 5);
    const lead = 45 + spacing;
    const r2Lead = lead + 88 + spacing;
    const beeLead = r2Lead + 122 + spacing;
    const catLead = beeLead + 126 + spacing;
    const extra = Math.max(0, 135 - lead) * Math.min(t / crossing, 1, (route - distance) / (start + cartWidth));
    const center = (offset, entry) => (rolling + offset + extra + entry) % route - entry;
    const blueX = center(lead, 61);
    ball.el.style.transform = `translateX(${px(blueX - 61)}px)`;
    ball.pose(step(blueX + 61, 141, 16));

    // Keep both bases on the street. Only the head and dome move in the frames.
    const r2X = center(r2Lead, 46);
    const beeX = center(beeLead, 65);
    r2.el.style.transform = `translateX(${px(r2X - 46)}px)`;
    bee.el.style.transform = `translateX(${px(beeX - 65)}px)`;
    r2.pose(step(r2X + 46, 156, 24));
    bee.pose(step(beeX + 65, 118, 24));

    // Wrap the pair together with the duck's beak just outside the left edge.
    const blackX = center(catLead, entry);
    const wave = (blackX - width * .84) / 30;
    const pause = Math.max(0, 1 - Math.abs(wave - 1)) * 30;
    const waving = wave >= 0 && wave < 1;
    const pairX = blackX - pause;
    black.el.style.transform = `translateX(${px(pairX - 26)}px)`;
    duck.el.style.transform = `translateX(${px(pairX + duckLead - 11)}px)`;
    black.pose(waving ? 3 + Math.floor(wave * 4) % 2 : step(pairX + entry, 18, 4));
    duck.pose(waving ? 8 + Math.round(2 * Math.sin(Math.PI * wave)) : step(pairX + entry, 11, 8));
  }

  function tick(time) {
    if (lastTime !== undefined) {
      elapsed = (elapsed + Math.min(time - lastTime, 100) / 1000) % duration;
    }
    lastTime = time;
    draw();
    request = requestAnimationFrame(tick);
  }

  function measure() {
    scale = cart.getBoundingClientRect().width / cartWidth;
    if (!scale) return;
    width = street.clientWidth / scale;
    start = 102 + (width - compactWidth) * .29;
    gap = Math.min(260, 86 + (width - compactWidth) * .16);
    travel = Math.min(speed * crossing, width - start - 368);
    const nextDuration = crossing + (width + cartWidth - travel) / speed;
    if (elapsed > crossing) elapsed = crossing + (nextDuration - crossing) * phase(elapsed, crossing, duration);
    duration = nextDuration;
    draw();
  }

  function updatePlayback() {
    cancelAnimationFrame(request);
    lastTime = undefined;
    toggle.textContent = playing ? 'Pause animation' : 'Play animation';
    if (playing && !document.hidden) request = requestAnimationFrame(tick);
  }

  street.dataset.running = '';
  measure();
  toggle.hidden = false;
  toggle.addEventListener('click', () => { playing = !playing; updatePlayback(); });
  reducedMotion.addEventListener('change', () => { playing = !reducedMotion.matches; updatePlayback(); });
  document.addEventListener('visibilitychange', updatePlayback);
  new ResizeObserver(measure).observe(street);
  updatePlayback();
})();
