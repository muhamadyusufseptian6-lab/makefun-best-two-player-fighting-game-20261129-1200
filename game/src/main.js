// Warung Warriors — main loop. Fixed timestep (60 Hz) with a clamped
// accumulator, so the match plays the same on any machine. The canvas is
// scaled for devicePixelRatio; the game logic never reads the wall clock.
// ?shot=cover|sambal|ko|title stages one screenshot scene and draws a single
// frame (used by the screenshot script); without it, the game plays live.
import { STAGE, ROUND } from './config.js';
import { makeInput } from './input.js';
import { sfx } from './audio.js';
import { makeWorld, stepWorld, resetMatch, PHASE } from './world.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = makeInput();
input.attach();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261129) || 20261129;

const world = makeWorld(seed);
let screen = SCREEN_TITLE;
let time = 0;
let lastStatus = '';

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = STAGE.width * dpr;
  canvas.height = STAGE.height * dpr;
  canvas.style.width = `${STAGE.width}px`;
  canvas.style.height = `${STAGE.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function announce(text) {
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function describeWorld() {
  if (world.phase === PHASE.TITLE) return 'Warung Warriors: tekan Enter buat tanding. Bang Wok lawan Mbak Sutil.';
  if (world.phase === PHASE.MATCH_END) return `${world.banner} ${world.bannerSub}`;
  if (world.phase === PHASE.ROUND_END) return `${world.banner} ${world.bannerSub}`;
  return `Ronde ${world.round}. Selera Bang Wok ${Math.round(world.p1.health)}, Mbak Sutil ${Math.round(world.p2.health)}. ${Math.ceil(world.timer)} detik lagi.`;
}

function handleEvents() {
  for (const event of world.events) {
    if (event.type === 'hit') sfx.hit();
    else if (event.type === 'blocked') sfx.block();
    else if (event.type === 'jumped') sfx.jump();
    else if (event.type === 'swung' && event.move === 'sambal') sfx.sambal();
    else if (event.type === 'swung') sfx.swing();
    else if (event.type === 'sambal') sfx.sambal();
    else if (event.type === 'ko') sfx.ko();
    else if (event.type === 'fight') sfx.round();
    else if (event.type === 'match_end') sfx.win();
  }
}

function readInput(player) {
  return { pressed: input.pressed(player), held: input.held(player) };
}

function emptyInput() {
  return {
    pressed: { left: false, right: false, jump: false, block: false, jab: false, sweep: false },
    held: { left: false, right: false, jump: false, block: false, jab: false, sweep: false },
  };
}

function frame(dt) {
  time += dt;
  if (world.phase === PHASE.TITLE) {
    stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, dt);
    const pressed = input.pressed('p1');
    const pressed2 = input.pressed('p2');
    if (pressed.jab || pressed.sweep || pressed.jump || pressed2.jab || pressed2.sweep || pressed2.jump) {
      sfx.unlock();
      resetMatch(world);
      screen = SCREEN_PLAY;
    }
  } else if (world.phase === PHASE.MATCH_END) {
    stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, dt);
    const pressed = input.pressed('p1');
    const pressed2 = input.pressed('p2');
    if ((pressed.jab || pressed.jump || pressed2.jab || pressed2.jump) && world.phaseTime > 1) {
      resetMatch(world);
      screen = SCREEN_PLAY;
    }
  } else {
    const p1 = readInput('p1');
    const p2 = readInput('p2');
    stepWorld(world, { p1, p2 }, dt);
    handleEvents();
  }
  if (world.phase === PHASE.MATCH_END) screen = SCREEN_OVER;
  else if (world.phase === PHASE.TITLE) screen = SCREEN_TITLE;
  else screen = SCREEN_PLAY;
  drawGame(ctx, world, time, screen);
  announce(describeWorld());
  input.endFrame();
}

// Screenshot mode: stage the scene, draw exactly one frame, stop.
if (shotName) {
  resize();
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  time = 1.2;
  drawGame(ctx, world, time, screen);
  announce(describeWorld());
  document.title = `Warung Warriors — shot ${shotName}`;
} else {
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' && world.phase === PHASE.TITLE) {
      sfx.unlock();
      resetMatch(world);
    } else if (event.code === 'Enter' && world.phase === PHASE.MATCH_END && world.phaseTime > 1) {
      resetMatch(world);
    } else if (event.code === 'KeyM') {
      const muted = sfx.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
  });
  window.addEventListener('pointerdown', () => {
    sfx.unlock();
    if (world.phase === PHASE.TITLE) resetMatch(world);
    else if (world.phase === PHASE.MATCH_END && world.phaseTime > 1) resetMatch(world);
  });

  let last = performance.now();
  let accumulator = 0;
  function loop(now) {
    const frameTime = Math.min(now - last, 250);
    last = now;
    accumulator += frameTime / 1000;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      frame(STEP);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 5) accumulator = 0;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
