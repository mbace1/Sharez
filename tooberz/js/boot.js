// Keep the loading and recovery UI independent of the physics/graphics imports.
import { logo } from './logo.js?v=25';
const status = document.getElementById('boot-status');
document.getElementById('boot-logo').innerHTML = logo();
const copy = document.getElementById('boot-copy');
const actions = document.getElementById('boot-actions');
const url = new URL(location.href);
url.searchParams.delete('lite');
url.searchParams.set('graphics', 'compatible');
document.getElementById('boot-lite').href = url.href;
document.getElementById('boot-retry').href = location.href;
const slow = setTimeout(() => {
  copy.textContent = 'Taking longer than expected. You can retry or load with Compatible 3D.';
  actions.hidden = false;
}, 8000);
try {
  await import('./main.js?v=25');
  status.hidden = true;
} catch (error) {
  console.warn('Tooberz could not start', error);
  const title = document.getElementById('boot-title');
  title.textContent = 'Could not load the river';
  copy.textContent = 'Retry when your connection is ready. Compatible 3D can help if your browser’s 3D driver won’t start.';
  actions.hidden = false;
} finally {
  clearTimeout(slow);
}
