// Keep the loading and recovery UI independent of the physics/graphics imports.
import { logo } from './logo.js?v=56';
const status = document.getElementById('boot-status');
document.getElementById('boot-logo').innerHTML = logo();
// the ball is what the title is about: all of it at once, not one file after the other. Compatible 3D has none
const SCENE = ['./js/view.js?v=56', './js/ceilings.js?v=56', './vendor/three.module.min.js', './vendor/three.core.min.js?v=185', './js/post.js?v=56', './js/face.js?v=56', './js/gorge.js?v=56', './js/level-look.js?v=56', './js/look-kit.js?v=56', './js/rope-tree.js?v=56', './js/pool-look.js?v=56', './js/levels/vang-vieng-things.js?v=56', './js/weather.js?v=56', './js/whitewater.js?v=56', './js/last-view.js?v=56', './js/boss-view.js?v=56', './js/ghost-view.js?v=56', './js/pow.js?v=56', './js/leap-view.js?v=56', './js/toybox.js?v=56', './js/jet.js?v=56', './js/one-draw.js?v=56', './js/tour-box.js?v=56', './js/panes.js?v=56', './js/globe.js?v=56', './js/globe-scene.js?v=56', './js/globe-kit.js?v=56', './js/globe-ball.js?v=56', './js/globe-stops.js?v=56'];       // written by test/graph.mjs --write
if (!/graphics=compatible|lite=1/.test(location.search)) for (const href of SCENE) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }));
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
  await import('./main.js?v=56');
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
