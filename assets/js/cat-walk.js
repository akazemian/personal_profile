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

  const walle = sprite('walle', 64);
  const ball = sprite('ball', 16);
  const r2 = sprite('r2d2', 24);
  const bee = sprite('b2emo', 24);
  const black = sprite('black', 18);
  const duck = sprite('microduck', 11);
  const duckLead = 82;
  const walkStride = 32.76;
  const pairEntry = duckLead + 16;
  const baymax = sprite('baymax', 24);
  const table = sprite('table', 8);
  const leftArm = sprite('left-arm', 12);
  const rightArm = sprite('right-arm', 12);
  const cat = sprite('gold', 6);
  const speed = 46;
  const crossing = 5.6; // seconds from trailing the cart to walking ahead
  const deck = 34;
  const cartWidth = 235;
  const compactWidth = 100 / .12; // street width in sprite units at the mobile scale
  let scale, width, start, gap, duration;
  let playing = !reducedMotion.matches;
  let intro = true;
  let lap = 0;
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
    const approach = (gap - 82) * run ** 2;
    const across = 42 * walk;
    // Land between the YAM bases, then walk to the edge.
    const flight = .13 * up + .87 * ease(up);
    const offset = -gap + approach + (cartWidth - 13) * flight + across + 62 * down;
    const lift = deck * (up - down) + 380 * up * (1 - up) + 66 * down * (1 - down);
    const angle = -19 * Math.sin(2 * Math.PI * up) - 10 * Math.sin(2 * Math.PI * down);
    const crouch = Math.sin(Math.PI * phase(t, 1.95, 2.17)) +
      Math.sin(Math.PI * phase(t, 3.2, 3.45)) + Math.sin(Math.PI * phase(t, crossing, crossing + .2));
    const feet = 1 - .135 * crouch;

    let pose = 0;
    if (t < 2.05) pose = step(distance + approach, 19.5, 4);
    else if (up > 0 && up < 1) pose = up < .6 ? 5 : 0;
    else if (walk > 0 && walk < 1) pose = step(across, 19.5, 4);
    else if (down > 0 && down < 1) pose = down < .6 ? 5 : 0;
    else if (t >= crossing) pose = step(distance, 19.5, 4);

    cat.pose(pose);
    cat.el.style.zIndex = up > .4 ? 1 : 0;
    cat.el.style.transform = `translate(${px(x + offset)}px, ${-px(lift)}px) rotate(${angle}deg) scaleY(${feet})`;
    // The near arm lifts first. Keep the far gripper up until the cat hops down.
    leftArm.pose(Math.round(11 * (ease(phase(t, 1.7, 2.55)) - ease(phase(t, 4.55, 5.4)))));
    rightArm.pose(Math.round(11 * (ease(phase(t, 2, 2.85)) - ease(phase(t, 5.2, 6.05)))));
  }

  // Use the pair's normal position as a clock, so pausing or looping
  // the street also freezes or resets the whole chase.
  function drawChase(x) {
    const mark = 82;
    const t = (x - mark) / speed;
    let catX = x, duckX = x + duckLead;
    let catY = 0, duckY = 0, tilt = 0;
    let catFrame = step(x + pairEntry, walkStride, 4);
    let duckFrame = step(x + pairEntry, 16, 8);

    // On page load they are at the right edge. Save the first leap until
    // they enter from the left and have a full street to run across.
    if (x < 0) intro = false;
    if (intro && elapsed < .65) {
      catX -= speed * elapsed;
      duckX = catX + duckLead;
      catFrame = 3 + Math.floor(elapsed * 6) % 2;
      duckFrame = 8 + Math.round(2 * Math.sin(Math.PI * elapsed / .65));
    } else if (intro) {
      catX -= speed * .65 * (1 - ease(phase(elapsed, .65, 1.6)));
      duckX = catX + duckLead;
      catFrame = step(catX, walkStride, 4);
      duckFrame = step(catX, 16, 8);
    } else if (t >= 0) {
      // Coil, twitch the tail, then spring forward with both paws out.
      const leap = phase(t, .55, 1.04);
      const dodge = phase(t, .86, 1.28);
      // A burst from the landing into a continuous gallop. Microduck
      // keeps a small lead, even as the cat closes in between bounds.
      const run = Math.max(0, t - 1.15);
      const stride = 74 * run + 38 * (1 - Math.exp(-1.6 * run));
      catX = mark - 5 * ease(phase(t, 0, .48)) + 57 * leap + stride;
      catY = 76 * leap * (1 - leap);
      duckX = mark + duckLead + 61 * dodge + stride + 11 * Math.sin(3 * run);
      duckY = 94 * dodge * (1 - dodge);
      tilt = -14 * Math.sin(Math.PI * dodge) + 10 * dodge;
      if (t < .55) catFrame = t < .14 ? 5 : 6 + Math.floor(t * 10) % 2;
      else if (t < 1.04) catFrame = leap < .25 ? 8 : leap < .63 ? 9 : 10;
      else if (t < 1.15) catFrame = 11;
      else catFrame = 12 + step(stride, 69.16, 6);
      duckFrame = t < .7 ? 8 : t < 1.28 ? 10 : step(duckX, 20, 8);
    }
    black.pose(catFrame);
    duck.pose(duckFrame);
    black.el.style.transform = `translate(${px(catX - 59.15)}px, ${-px(catY)}px)`;
    duck.el.style.transform = `translate(${px(duckX - 15.5)}px, ${-px(duckY)}px) rotate(${tilt}deg)`;
  }

  function draw() {
    const route = width + cartWidth;
    const t = elapsed;
    const distance = t * speed;
    // Once the cart clears the right edge, the cat can fall back behind it
    // offscreen. Use negative time for the walk into the next lap.
    const wrapped = start + distance >= width;
    const x = start + distance - (wrapped ? route : 0);
    cart.style.transform = `translateX(${px(x)}px)`;
    const rolling = x + cartWidth;
    // A full waddle advances 28 source pixels, scaled to the street.
    baymax.pose(step(rolling, 28 * 95 / 112, 24));
    table.pose(step(rolling, 30, 8));
    drawCat(x, rolling, wrapped ? t - duration : t);

    // Keep space ahead of the cart for the orange cat's landing.
    const free = width - start - cartWidth;
    const compact = free < 638;
    const spacing = compact ? (free - 496) / 5 : (free - 638) / 6;
    // Make room for the orange cat to land, then close up offscreen.
    const extra = compact ? Math.max(0, 76 - spacing) *
      (ease(phase(t, 1.6, crossing)) - ease(phase(t, duration - 7, duration))) : 0;
    const lead = (compact ? 70 : 146) + spacing + extra;
    const blueLead = compact ? lead : lead + 83 + spacing;
    const r2Lead = blueLead + (compact ? 92 : 67) + spacing;
    const beeLead = r2Lead + 88 + spacing;
    // The cat pauses to wave and crouch as B2EMO glides forward.
    const catLead = beeLead + 140 + spacing;
    const center = (offset, entry) => (rolling + offset + entry) % route - entry;
    // On small screens, alternate the two rolling robots after they exit.
    const pass = lap + Math.floor((start + distance + cartWidth + lead + 44) / route);
    const showWallE = !compact || pass % 2 === 0;
    walle.el.style.visibility = showWallE ? '' : 'hidden';
    ball.el.style.visibility = compact && showWallE ? 'hidden' : '';
    const wallX = center(lead, 44);
    walle.el.style.transform = `translateX(${px(wallX - 44)}px)`;
    // The lower tread travels 30 shoe lengths per animation cycle.
    walle.pose(step(wallX + 44, 30 * 4.5 * 88 / 128, 64));

    const blueX = center(blueLead, 44);
    ball.el.style.transform = `translateX(${px(blueX - 42.7)}px)`;
    ball.pose(step(blueX + 42.7, 99, 16));

    // Keep both bases on the street. Only the head and dome move in the frames.
    const r2X = center(r2Lead, 32.2);
    const beeX = center(beeLead, 45.5);
    r2.el.style.transform = `translateX(${px(r2X - 32.2)}px)`;
    bee.el.style.transform = `translateX(${px(beeX - 45.5)}px)`;
    r2.pose(step(r2X + 32.2, 156, 24));
    bee.pose(step(beeX + 45.5, 118, 24));

    // Wrap the pair together with the duck's beak just outside the left edge.
    drawChase(center(catLead, pairEntry));
  }

  function tick(time) {
    if (lastTime !== undefined) {
      elapsed += Math.min(time - lastTime, 100) / 1000;
      if (elapsed >= duration) {
        elapsed -= duration;
        lap++;
      }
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
    gap = Math.min(269, 95 + (width - compactWidth) * .16);
    const nextDuration = (width + cartWidth) / speed;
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
