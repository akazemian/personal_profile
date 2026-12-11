const teaser = document.querySelector('.blog-teaser');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Start the preview on its first visit. The native controls handle playback after that.
const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    if (!reducedMotion.matches) teaser.play().catch(() => {});
    observer.disconnect();
  }
}, { threshold: 0.5 });

observer.observe(teaser);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) teaser.pause();
});
