export default function initPortfolioScroll(root) {
  if (!root) return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const panels = [...root.querySelectorAll('.pf-panel')];
  const coverTitle = panels[0]?.querySelector('.pf-word');
  if (!coverTitle) return () => {};

  root.setAttribute('data-animate', '');
  const moving = [...root.querySelectorAll('[data-speed]')];
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.setAttribute('data-in', '');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  root.querySelectorAll('[data-reveal]').forEach((element) => revealObserver.observe(element));

  let frame = 0;
  const update = () => {
    frame = 0;
    const viewportHeight = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - viewportHeight;
    root.style.setProperty('--progress', maxScroll > 0 ? window.scrollY / maxScroll : 0);

    const progress = Math.min(Math.max(window.scrollY / viewportHeight, 0), 1);
    coverTitle.style.transform = `translateY(${-progress * 22}%)`;

    moving.forEach((element) => {
      const box = element.parentElement.getBoundingClientRect();
      element.style.translate = `0 ${(box.top + box.height / 2 - viewportHeight / 2) * Number(element.dataset.speed)}px`;
    });
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const measure = () => {
    panels.forEach((panel) => {
      panel.style.setProperty('--stick', `${Math.min(0, window.innerHeight - panel.offsetHeight)}px`);
    });
    onScroll();
  };
  const resizeObserver = new ResizeObserver(measure);
  panels.forEach((panel) => resizeObserver.observe(panel));
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  measure();

  return () => {
    revealObserver.disconnect();
    resizeObserver.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', measure);
    root.removeAttribute('data-animate');
    root.style.removeProperty('--progress');
  };
}
