// Closes the mobile menu after a tap. In public/ because the site's CSP is
// `script-src 'self'` with no 'unsafe-inline' — inline scripts get blocked.
document.querySelectorAll('header details a').forEach(a => {
  a.addEventListener('click', () => a.closest('details')?.removeAttribute('open'));
});
