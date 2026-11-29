// Screenshot scenes (?shot=cover|sambal|ko|title). Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot that walks toward its opponent and throws moves when in
// range, so the frame is what a real match looks like — and the same seed
// always gives the same frame.
import { STAGE } from './config.js';
import { makeWorld, stepWorld, PHASE } from './world.js';
import { FIGHTER_STATE } from './fighters.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

const STEP = 1 / 60;

/** No input at all. */
function emptyInput() {
  return {
    pressed: { left: false, right: false, jump: false, block: false, jab: false, sweep: false },
    held: { left: false, right: false, jump: false, block: false, jab: false, sweep: false },
  };
}

/**
 * Autopilot for one fighter: walk toward the opponent, jab when in jab
 * range, sweep when a little further out, uppercut when the opponent is
 * jumping, and fire Sambal Blast the moment the meter is full. `aggression`
 * 0..1 scales how often it attacks; `blocky` makes it hold block sometimes.
 */
function autopilot(world, fighter, opponent, aggression, blocky) {
  const input = emptyInput();
  const dx = opponent.x - fighter.x;
  const dist = Math.abs(dx);
  const dir = dx > 0 ? 1 : -1;
  const r = world.rng;

  if (blocky && r() < 0.12) {
    input.held.block = true;
    return input;
  }
  if (fighter.meter >= 100) {
    // Both attack keys together = Sambal Blast.
    input.pressed.jab = true;
    input.pressed.sweep = true;
    return input;
  }
  if (!opponent.onGround && dist < 130 && r() < 0.7) {
    input.held.jump = true;
    input.pressed.jab = true;
    return input;
  }
  if (dist < 110 && r() < aggression) {
    input.pressed.jab = true;
    return input;
  }
  if (dist < 170 && dist >= 110 && r() < aggression * 0.7) {
    input.pressed.sweep = true;
    return input;
  }
  // Walk in until jab range (jab reaches ~130 px from the fighter's centre).
  if (dist > 105) {
    if (dir > 0) input.held.right = true;
    else input.held.left = true;
  }
  if (r() < 0.03) input.pressed.jump = true;
  return input;
}

function stepMatch(world, seconds, p1Aggro, p2Aggro) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase === PHASE.FIGHT || world.phase === PHASE.INTRO) {
      const i1 = autopilot(world, world.p1, world.p2, p1Aggro, false);
      const i2 = autopilot(world, world.p2, world.p1, p2Aggro, i % 5 === 0);
      stepWorld(world, { p1: i1, p2: i2 }, STEP);
    } else {
      stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, STEP);
    }
  }
}

/** Start the fight from the title screen (as pressing Enter does). */
function beginFight(world) {
  world.phase = PHASE.INTRO;
  world.phaseTime = 0;
  world.banner = `RONDE ${world.round}`;
  world.bannerSub = 'Siap-siap… FIGHT!';
}

function forceMeter(world, side, value) {
  const f = side === 'p1' ? world.p1 : world.p2;
  f.meter = value;
}

/**
 * Stage the named scene on a fresh world and return the screen to draw.
 * cover — mid-fight, a jab landing with sparks and the range arc visible.
 * sambal — a Sambal Blast bottle mid-flight with both cooks in frame.
 * ko — the round just ended: K.O. banner, winner's victory pose, loser down.
 * title — the title screen with both cooks posed and the controls listed.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    world.phase = PHASE.TITLE;
    world.phaseTime = 0.5;
    return { screen: SCREEN_TITLE };
  }

  beginFight(world);
  // Fast-forward the intro so the fighters can act.
  for (let i = 0; i < 60 * 3 && world.phase === PHASE.INTRO; i += 1) {
    stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, STEP);
  }
  // The FIGHT! banner would cover the middle of the staged frame; the
  // round-end banners are set again by endRound when a round actually ends.
  world.banner = '';
  world.bannerSub = '';

  if (name === 'sambal') {
    // Space the cooks out so the bottle has a long, readable flight, fill
    // P1's meter, and throw at once: the frame catches the bottle mid-air.
    world.p1.x = 420;
    world.p2.x = 880;
    world.p1.y = STAGE.groundY;
    world.p2.y = STAGE.groundY;
    world.p1.facing = 1;
    world.p2.facing = -1;
    forceMeter(world, 'p1', 100);
    let thrown = false;
    for (let i = 0; i < 40 && !thrown; i += 1) {
      const i1 = emptyInput();
      i1.pressed.jab = true;
      i1.pressed.sweep = true;
      stepWorld(world, { p1: i1, p2: emptyInput() }, STEP);
      if (world.projectiles.length > 0) thrown = true;
      if (world.phase !== PHASE.FIGHT) break;
    }
    // Let the bottle fly a short way toward Mbak Sutil — still clearly
    // mid-flight, not yet landed.
    for (let i = 0; i < 10 && thrown; i += 1) {
      stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, STEP);
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'ko') {
    // Play aggressively until a round ends, then freeze on the K.O. frame.
    for (let i = 0; i < 60 * 90; i += 1) {
      const i1 = autopilot(world, world.p1, world.p2, 0.95, false);
      const i2 = autopilot(world, world.p2, world.p1, 0.15, true);
      stepWorld(world, { p1: i1, p2: i2 }, STEP);
      if (world.phase === PHASE.ROUND_END) break;
      if (world.phase === PHASE.MATCH_END) break;
    }
    if (world.phase !== PHASE.ROUND_END && world.phase !== PHASE.MATCH_END) {
      // Fallback: finish the loser off directly so the shot still shows a KO.
      const loser = world.p2;
      loser.health = 1;
      const i1 = emptyInput();
      i1.pressed.jab = true;
      for (let i = 0; i < 120 && world.phase !== PHASE.ROUND_END; i += 1) {
        world.p1.x = loser.x - 90;
        world.p1.facing = 1;
        stepWorld(world, { p1: i1, p2: emptyInput() }, STEP);
      }
    }
    return { screen: world.phase === PHASE.MATCH_END ? SCREEN_OVER : SCREEN_PLAY };
  }

  // cover (default): a lively mid-fight, then one clean staged jab so the
  // frame shows the hit sparks and the range arc with both cooks grounded.
  stepMatch(world, 4, 0.85, 0.7);
  if (world.phase === PHASE.FIGHT) {
    // Both cooks back on their feet, neutral, before the staged jab.
    for (const f of [world.p1, world.p2]) {
      f.state = FIGHTER_STATE.IDLE;
      f.stateTime = 0;
      f.move = null;
      f.y = STAGE.groundY;
      f.vy = 0;
      f.vx = 0;
      f.onGround = true;
    }
    world.particles = [];
    world.p1.x = world.p2.x - 100;
    world.p1.facing = 1;
    world.p2.facing = -1;
    let landed = false;
    for (let i = 0; i < 40 && !landed; i += 1) {
      const i1 = emptyInput();
      i1.pressed.jab = true;
      stepWorld(world, { p1: i1, p2: emptyInput() }, STEP);
      if (world.p2.flash > 0 || world.particles.length > 0) landed = true;
    }
    // One more step so the spark burst is fully out, then freeze the frame.
    stepWorld(world, { p1: emptyInput(), p2: emptyInput() }, STEP);
  }
  return { screen: SCREEN_PLAY };
}

export { makeWorld };
