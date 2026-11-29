// World: the match itself. Owns both fighters, the round clock, the
// Sambal Blast projectiles, hit sparks, floating damage numbers and the
// hit-stop / screen-shake juice. Fixed-step: step(dt) advances exactly dt.
// Deterministic: every spark and taunt comes from the seeded RNG.
import { STAGE, ROUND, FIGHTER, MOVES, COOKS } from './config.js';
import { makeFighter, stepFighter, attackHitbox, takeHit, isBlocking, isVulnerable, FIGHTER_STATE } from './fighters.js';
import { makeRng, rngPick } from './rng.js';

export const PHASE = {
  TITLE: 'title',
  INTRO: 'intro', // "RONDE 1 — FIGHT!"
  FIGHT: 'fight',
  ROUND_END: 'round_end',
  MATCH_END: 'match_end',
};

const TAUNTS = [
  'Pedasnya nampol!',
  'Wajan panas, hati-hati!',
  'Sambalnya meledak!',
  'Lo kalah saos!',
  'Rasain ulekan gue!',
  'Kalah? Masak lagi gih!',
];

function fighterBody(fighter) {
  return {
    x: fighter.x - FIGHTER.width / 2,
    y: fighter.y - FIGHTER.height,
    w: FIGHTER.width,
    h: FIGHTER.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function makeWorld(seed) {
  const rng = makeRng(seed ?? 20261129);
  const world = {
    seed: seed ?? 20261129,
    rng,
    phase: PHASE.TITLE,
    phaseTime: 0,
    round: 1,
    timer: ROUND.timerSeconds,
    p1: makeFighter(COOKS[0], 'p1', STAGE.width / 2 - 220),
    p2: makeFighter(COOKS[1], 'p2', STAGE.width / 2 + 220),
    projectiles: [],
    particles: [],
    floaters: [],
    hitStop: 0,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    banner: '',
    bannerSub: '',
    roundWinner: null,
    matchWinner: null,
    taunt: '',
    tauntTime: 0,
    slowmo: 1,
    events: [],
  };
  return world;
}

export function resetMatch(world) {
  world.round = 1;
  world.timer = ROUND.timerSeconds;
  world.p1 = makeFighter(COOKS[0], 'p1', STAGE.width / 2 - 220);
  world.p2 = makeFighter(COOKS[1], 'p2', STAGE.width / 2 + 220);
  world.projectiles = [];
  world.particles = [];
  world.floaters = [];
  world.hitStop = 0;
  world.shake = 0;
  world.roundWinner = null;
  world.matchWinner = null;
  world.taunt = '';
  startRound(world);
}

function startRound(world) {
  world.phase = PHASE.INTRO;
  world.phaseTime = 0;
  world.timer = ROUND.timerSeconds;
  world.p1.x = STAGE.width / 2 - 220;
  world.p2.x = STAGE.width / 2 + 220;
  for (const f of [world.p1, world.p2]) {
    f.y = STAGE.groundY;
    f.vx = 0; f.vy = 0;
    f.health = FIGHTER.maxHealth;
    f.state = FIGHTER_STATE.IDLE;
    f.stateTime = 0;
    f.move = null;
    f.onGround = true;
    f.flash = 0;
  }
  world.projectiles = [];
  world.banner = `RONDE ${world.round}`;
  world.bannerSub = 'Siap-siap… FIGHT!';
  world.roundWinner = null;
}

function spawnSparks(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 120 + world.rng() * 380;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      life: 0.35 + world.rng() * 0.35,
      maxLife: 0.7,
      size: 3 + world.rng() * 6,
      color,
      gravity: 900,
    });
  }
}

function spawnFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function spawnProjectile(world, fighter) {
  const move = MOVES.sambal;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2 + 10);
  world.projectiles.push({
    x: front,
    y: fighter.y - 110,
    vx: fighter.facing * move.projectileSpeed,
    owner: fighter.side,
    damage: move.projectileDamage,
    life: 1.6,
    spin: 0,
  });
}

function resolveHit(world, attacker, victim, hitbox) {
  const move = MOVES[hitbox.move];
  const blocked = isBlocking(victim) && victim.facing === -attacker.facing;
  const result = takeHit(victim, hitbox.move, blocked, world.rng);
  const hx = victim.x - victim.facing * 20;
  const hy = victim.y - 110;
  if (blocked) {
    spawnSparks(world, hx, hy, '#7fb3ff', 8);
    world.events.push({ type: 'blocked', attacker, victim });
  } else {
    spawnSparks(world, hx, hy, move === MOVES.sambal ? '#ff5a1f' : '#ffd23f', 16);
    spawnFloater(world, victim.x, victim.y - 190, `-${result.damage}`, '#ffffff');
    attacker.meter = Math.min(100, attacker.meter + move.meterGain);
    world.hitStop = move.hitStop / 60;
    world.shake = move.shake;
    world.taunt = rngPick(world.rng, TAUNTS);
    world.tauntTime = 1.4;
    world.events.push({ type: 'hit', attacker, victim, move: hitbox.move });
    if (victim.health <= 0) endRound(world, attacker, victim);
  }
}

function endRound(world, winner, loser, label) {
  world.phase = PHASE.ROUND_END;
  world.phaseTime = 0;
  world.roundWinner = winner;
  winner.roundsWon += 1;
  winner.state = FIGHTER_STATE.VICTORY;
  winner.stateTime = 0;
  winner.vx = 0;
  loser.state = FIGHTER_STATE.DEFEATED;
  loser.stateTime = 0;
  loser.vx = 0;
  world.banner = label ?? 'K.O.!';
  world.bannerSub = `${winner.cook.name} menang ronde ${world.round}!`;
  world.shake = 14;
  world.slowmo = 0.35;
  world.events.push({ type: 'ko', winner, loser });
  spawnSparks(world, loser.x, loser.y - 90, '#ff5a1f', 30);
}

function endMatch(world) {
  world.phase = PHASE.MATCH_END;
  world.phaseTime = 0;
  world.matchWinner = world.p1.roundsWon > world.p2.roundsWon ? world.p1 : world.p2;
  world.banner = `${world.matchWinner.cook.name.toUpperCase()} JUARA!`;
  world.bannerSub = `${world.matchWinner.cook.taunt} — Tekan ENTER buat tanding ulang`;
  world.slowmo = 1;
  world.events.push({ type: 'match_end', winner: world.matchWinner });
}

function stepProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.spin += dt * 14;
    p.life -= dt;
    const victim = p.owner === 'p1' ? world.p2 : world.p1;
    const body = fighterBody(victim);
    if (isVulnerable(victim) && p.x > body.x - 14 && p.x < body.x + body.w + 14 &&
        p.y > body.y - 10 && p.y < body.y + body.h + 10) {
      const blocked = isBlocking(victim) && victim.facing === (p.owner === 'p1' ? -1 : 1);
      const result = takeHit(victim, 'sambal', blocked, world.rng);
      spawnSparks(world, p.x, p.y, '#ff5a1f', 22);
      spawnFloater(world, victim.x, victim.y - 190, `-${result.damage} SAMBAL!`, '#ff7a3d');
      world.hitStop = 8 / 60;
      world.shake = 9;
      p.life = 0;
      world.events.push({ type: 'hit', attacker: p.owner === 'p1' ? world.p1 : world.p2, victim, move: 'sambal' });
      if (victim.health <= 0) {
        endRound(world, p.owner === 'p1' ? world.p1 : world.p2, victim);
      }
    }
    if (p.x < -40 || p.x > STAGE.width + 40) p.life = 0;
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 46 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

/** One fixed step. `inputs` = { p1: { pressed, held }, p2: {...} }. */
export function stepWorld(world, inputs, dt) {
  world.events = [];
  world.phaseTime += dt;
  if (world.tauntTime > 0) world.tauntTime -= dt;

  if (world.phase === PHASE.TITLE) {
    // Attract mode: the two cooks idle and trade taunts behind the title.
    if (world.phaseTime > 3) {
      world.taunt = rngPick(world.rng, TAUNTS);
      world.tauntTime = 1.6;
      world.phaseTime = 0;
    }
    stepParticles(world, dt);
    return;
  }

  if (world.phase === PHASE.INTRO) {
    if (world.phaseTime >= ROUND.introSeconds) {
      world.phase = PHASE.FIGHT;
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
      world.events.push({ type: 'fight' });
    }
    stepParticles(world, dt);
    return;
  }

  if (world.phase === PHASE.ROUND_END) {
    if (world.slowmo < 1) world.slowmo = Math.min(1, world.slowmo + dt * 1.2);
    stepParticles(world, dt);
    if (world.phaseTime >= ROUND.roundEndSeconds) {
      if (world.roundWinner && world.roundWinner.roundsWon >= ROUND.winsNeeded) {
        endMatch(world);
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return;
  }

  if (world.phase === PHASE.MATCH_END) {
    stepParticles(world, dt);
    return;
  }

  // FIGHT phase.
  if (world.hitStop > 0) {
    world.hitStop -= dt;
    return; // hit-stop freezes the fighters, not the sparks
  }
  world.timer -= dt;
  if (world.timer <= 0) {
    world.timer = 0;
    const winner = world.p1.health >= world.p2.health ? world.p1 : world.p2;
    const loser = winner === world.p1 ? world.p2 : world.p1;
    endRound(world, winner, loser, 'WAKTU HABIS!');
    return;
  }

  const events = [];
  stepFighter(world.p1, inputs.p1, world.p2, dt, events, world.rng);
  stepFighter(world.p2, inputs.p2, world.p1, dt, events, world.rng);
  world.events.push(...events);

  // Sambal Blast: the bottle leaves the hand when the throw reaches its
  // active window, once per move.
  for (const fighter of [world.p1, world.p2]) {
    if (fighter.state === FIGHTER_STATE.ATTACK && fighter.move === 'sambal' &&
        !fighter.projectileSpawned && fighter.moveTime * 60 >= MOVES.sambal.startup) {
      fighter.projectileSpawned = true;
      spawnProjectile(world, fighter);
      world.events.push({ type: 'sambal', fighter });
    }
  }

  // Resolve attacks: each fighter's active hitbox against the other's body.
  for (const [attacker, victim] of [[world.p1, world.p2], [world.p2, world.p1]]) {
    if (attacker.hasHit) continue;
    const hitbox = attackHitbox(attacker);
    if (!hitbox) continue;
    if (isVulnerable(victim) && boxesOverlap(hitbox, fighterBody(victim))) {
      attacker.hasHit = true;
      resolveHit(world, attacker, victim, hitbox);
    }
  }

  stepProjectiles(world, dt);
  stepParticles(world, dt);

  // Screen shake decays; the render reads shakeX/shakeY.
  if (world.shake > 0) {
    world.shake = Math.max(0, world.shake - dt * 30);
    const mag = world.shake;
    world.shakeX = (world.rng() * 2 - 1) * mag;
    world.shakeY = (world.rng() * 2 - 1) * mag;
  } else {
    world.shakeX = 0;
    world.shakeY = 0;
  }
}

/** Timer shown as whole seconds, never below zero. */
export function timerSeconds(world) {
  return Math.max(0, Math.ceil(world.timer));
}
