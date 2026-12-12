// Keep the loading and recovery UI independent of the physics/graphics imports.
const status = document.getElementById('boot-status');
const copy = document.getElementById('boot-copy');
const actions = document.getElementById('boot-actions');
const url = new URL(location.href);
url.searchParams.set('lite', '1');
document.getElementById('boot-lite').href = url.href;
document.getElementById('boot-retry').href = location.href;
const slow = setTimeout(() => {
  copy.textContent = 'Taking longer than expected. You can retry or load with lightweight graphics.';
  actions.hidden = false;
}, 8000);
try {
  await import('./main.js?v=9');
  status.hidden = true;
} catch (error) {
  console.warn('Tooberz could not start', error);
  const title = document.getElementById('boot-title');
  title.textContent = 'Could not load the river';
  copy.textContent = 'Retry when your connection is ready. Lightweight graphics can help if 3D won’t start.';
  actions.hidden = false;
} finally {
  clearTimeout(slow);
}
