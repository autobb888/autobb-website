// Lazily injects the Cal.com iframe once it scrolls near the viewport.
// In public/ because the site's CSP is `script-src 'self'` with no
// 'unsafe-inline' — inline scripts get blocked.
const inject = root => {
  const iframe = document.createElement('iframe');
  iframe.src = root.dataset.calUrl;
  iframe.title = 'Book a call with Auto';
  iframe.loading = 'lazy';
  iframe.style.width = '100%';
  iframe.style.height = `${root.dataset.calHeight}px`;
  iframe.style.border = '0';
  root.replaceChildren(iframe);
};

const roots = document.querySelectorAll('.cal-embed-root');
if (roots.length) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        inject(entry.target);
        obs.unobserve(entry.target);
      }
    }, { rootMargin: '200px' });
    roots.forEach(r => observer.observe(r));
  } else {
    roots.forEach(inject);
  }
}
