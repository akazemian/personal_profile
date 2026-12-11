(() => {
  const street = document.getElementById('city-street');
  const toggle = document.querySelector('.street-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const characters = [
    { name: 'ball', frames: 16, stride: 65 },
    { name: 'black', frames: 5, gait: 4, stride: 34, wave: [3, 4, 3, 4] },
    { name: 'treads', frames: 12, stride: 20 },
    { name: 'gold', frames: 6, gait: 4, stride: 23, wave: [4, 5, 4, 5] },
    { name: 'biped', frames: 8, stride: 26 }
  ];
  for (const character of characters) {
    character.el = street.querySelector(`.${character.name}`);
    character.el.style.backgroundSize = `${character.frames * 100}% 100%`;
    character.nativeWidth = character.wave ? 96 : 56;
  }

  const speed = 42; // CSS pixels per second along the street
  let playing = !reducedMotion.matches;
  let streetWidth = 0;
  let lap = 0;
  let lastTime;
  let request;

  function draw() {
    for (const c of characters) {
      const route = streetWidth + c.width;
      const progress = (lap + c.start) % 1;
      let distance = progress * route;
      let waveFrame;
      if (c.wave) {
        // On a narrow street, keep moving during the wave to leave the next citizen room.
        const waveLength = 30;
        const room = Math.max(0, streetWidth / characters.length - c.width - 8);
        const lag = Math.min(waveLength, room);
        const wavePhase = (distance - streetWidth * 0.85) / waveLength;
        if (wavePhase >= 0 && wavePhase < 1) {
          distance -= wavePhase * lag;
          waveFrame = c.wave[Math.floor(wavePhase * c.wave.length)];
        } else if (wavePhase >= 1 && wavePhase < 2) {
          distance -= (2 - wavePhase) * lag;
        }
      }
      const cycle = c.stride * c.width / c.nativeWidth;
      const gait = c.gait || c.frames;
      const frame = waveFrame ?? Math.floor(distance * gait / cycle) % gait;
      c.el.style.transform = `translateX(${Math.round(distance - c.width)}px)`;
      c.el.style.backgroundPositionX = `${100 * frame / (c.frames - 1)}%`;
    }
  }

  function tick(time) {
    if (lastTime !== undefined && streetWidth) {
      lap = (lap + Math.min(time - lastTime, 100) * speed / (1000 * (streetWidth + 76))) % 1;
    }
    lastTime = time;
    draw();
    request = requestAnimationFrame(tick);
  }

  function measure() {
    streetWidth = street.clientWidth;
    for (const [i, c] of characters.entries()) {
      c.width = c.el.getBoundingClientRect().width;
      // Begin with all five characters visible, equally spaced by their centers.
      c.start = ((i + 0.5) / characters.length * streetWidth + c.width / 2) / (streetWidth + c.width);
    }
    if (streetWidth) draw();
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
