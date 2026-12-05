// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, complete and stranded.
//
// ?seed=N fixes the sector. ?shot=start|scan|discover|summary (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, startRun, stepWorld, SCREEN_COMPLETE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_STRANDED, SCREEN_TITLE, EVENT_DISCOVER, EVENT_STRANDED } from './world.js';
import { ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput, takeClick } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { planetPosition } from './system.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

world.best = readBest();

function restartRun() {
  resetWorld(world, createRandom(seed));
  world.best = readBest();
  world.cameraMode = null;
  startRun(world);
}

function onAction(action) {
  audio.unlock();
  if (action === ACTION_MUTE) {
    audio.setMuted(!audio.isMuted());
    return;
  }
  if (action === ACTION_START) {
    if (world.screen === SCREEN_TITLE) {
      audio.click();
      startRun(world);
    } else if (world.screen === SCREEN_COMPLETE || world.screen === SCREEN_STRANDED) {
      audio.click();
      restartRun();
    }
    return;
  }
  if (action === ACTION_PAUSE) {
    if (world.screen === SCREEN_PLAY) world.screen = SCREEN_PAUSED;
    else if (world.screen === SCREEN_PAUSED) world.screen = SCREEN_PLAY;
    return;
  }
  if (action === ACTION_RESTART) {
    if (world.screen !== SCREEN_TITLE) restartRun();
  }
}

const input = createInput(canvas, onAction);

function runShot(name) {
  const scene = stageShot(name, world, createRandom(seed));
  renderer.snapCamera(world);
  let painted = 0;
  function paint() {
    renderer.draw(world, world.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return scene;
}

if (shot) {
  try {
    runShot(shot);
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
  }
} else {
  let last = performance.now();
  let scanning = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    // Clicking a planet sets it as the nav target.
    const click = takeClick(input);
    if (click && world.screen === SCREEN_PLAY) {
      const w = renderer.toWorld(click.x, click.y);
      let best = null;
      let bestD = 90;
      world.system.planets.forEach((planet, i) => {
        const pos = planetPosition(planet, world.time);
        const d = Math.hypot(pos.x - w.x, pos.y - w.y);
        if (d < bestD) { bestD = d; best = i; }
      });
      world.selected = best;
      if (best !== null) audio.click();
    }

    let events = 0;
    if (world.screen === SCREEN_PLAY) {
      const steps = Math.ceil(elapsed / STEP);
      for (let i = 0; i < steps; i += 1) {
        events |= stepWorld(world, input, STEP);
      }
    }
    if (events & EVENT_DISCOVER) audio.discover();
    if (events & EVENT_STRANDED) audio.stranded();
    const scanActive = !!world.scanner.target;
    if (scanActive && !scanning) audio.scanStart();
    scanning = scanActive;
    audio.setThrust(world.screen === SCREEN_PLAY && input.thrust ? 1 : 0);

    if (world.screen === SCREEN_COMPLETE || world.screen === SCREEN_STRANDED) {
      saveBest(world.best);
    }
    status.textContent =
      world.screen === SCREEN_TITLE
        ? 'KESTREL: survei Sektor Bima. Tekan Enter untuk berangkat.'
        : `Misi T+${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')} — ${world.discoveries} dari ${world.system.planets.length} planet terpetakan, ${world.ship.minerals} mineral, bahan bakar ${Math.round(world.ship.fuel)}.`;
    renderer.draw(world, world.best);
  }
  requestAnimationFrame(frame);
}
