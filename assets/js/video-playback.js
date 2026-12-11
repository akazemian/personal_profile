const videos = document.querySelectorAll('video');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Start each video the first time it comes into view. Leave subsequent playback to its controls.
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      if (!reducedMotion.matches) entry.target.play().catch(() => {});
    }
  }
});

videos.forEach(video => observer.observe(video));
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) videos.forEach(video => video.pause());
});
