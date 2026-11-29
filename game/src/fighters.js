// Fighter: one cook's body, state machine and moves.
// States: idle, walk, jump, block, attack (with startup/active/recovery),
// hitstun, blockstun, knocked (down), launched, victory, defeated.
// A fighter faces its opponent automatically; attacks only hurt while their
// hitbox is active and the opponent is in range, in front, and in the band.
import { FIGHTER, MOVES, HITSTUN, BLOCKSTUN, BLOCK, STAGE, pickMove } from './config.js';

export const FIGHTER_STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', BLOCKSTUN: 'blockstun',
  KNOCKED: 'knocked', LAUNCHED: 'launched', VICTORY: 'victory', DEFEATED: 'defeated',
};

export function makeFighter(cook, side, x) {
  return {
    cook,
    side, // 'p1' | 'p2'
    x, y: STAGE.groundY,
    vx: 0, vy: 0,
    facing: side === 'p1' ? 1 : -1,
    health: FIGHTER.maxHealth,
    meter: 0, // Sambal meter 0..100
    roundsWon: 0,
    state: FIGHTER_STATE.IDLE,
    stateTime: 0, // seconds in current state
    move: null, // active move key
    moveTime: 0, // seconds into the move
    hasHit: false, // this swing already landed
    attackId: 0,
    stunFrames: 0,
    projectileSpawned: false, // this Sambal Blast already threw its bottle
    onGround: true,
    walkPhase: 0,
    flash: 0, // white flash timer after being hit
    koPose: 0,
  };
}

function moveDuration(move) {
  return (move.startup + move.active + move.recovery) / 60;
}

function movePhase(fighter) {
  const move = MOVES[fighter.move];
  const t = fighter.moveTime * 60;
  if (t < move.startup) return 'startup';
  if (t < move.startup + move.active) return 'active';
  return 'recovery';
}

/** The attack hitbox while the move is in its active window, else null.
 * Sambal Blast throws a bottle instead of swinging, so it has no melee box. */
export function attackHitbox(fighter) {
  if (fighter.state !== FIGHTER_STATE.ATTACK || !fighter.move) return null;
  if (fighter.move === 'sambal') return null;
  const move = MOVES[fighter.move];
  if (movePhase(fighter) !== 'active') return null;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2);
  const x0 = fighter.facing > 0 ? front : front - move.range;
  return {
    x: x0,
    y: fighter.y + move.yOffset,
    w: move.range,
    h: move.height,
    move: fighter.move,
    id: fighter.attackId,
  };
}

export function isBlocking(fighter) {
  return fighter.state === FIGHTER_STATE.BLOCK && fighter.onGround;
}

export function isVulnerable(fighter) {
  return fighter.state !== FIGHTER_STATE.DEFEATED &&
    fighter.state !== FIGHTER_STATE.VICTORY &&
    fighter.state !== FIGHTER_STATE.KNOCKED &&
    fighter.state !== FIGHTER_STATE.LAUNCHED;
}

export function startMove(fighter, moveKey) {
  const move = MOVES[moveKey];
  fighter.state = FIGHTER_STATE.ATTACK;
  fighter.stateTime = 0;
  fighter.move = moveKey;
  fighter.moveTime = 0;
  fighter.hasHit = false;
  fighter.attackId += 1;
  fighter.projectileSpawned = false;
  fighter.vx = 0;
  if (moveKey === 'sambal') fighter.meter = 0;
  return move;
}

export function takeHit(fighter, move, blocked, rng) {
  const def = MOVES[move];
  if (blocked) {
    fighter.health = Math.max(0, fighter.health - BLOCK.chipDamage);
    fighter.state = FIGHTER_STATE.BLOCKSTUN;
    fighter.stateTime = 0;
    fighter.stunFrames = BLOCKSTUN;
    fighter.vx = fighter.facing * -BLOCK.pushback;
    fighter.flash = 0.08;
    return { blocked: true, damage: BLOCK.chipDamage };
  }
  fighter.health = Math.max(0, fighter.health - def.damage);
  fighter.meter = Math.min(100, fighter.meter + 6);
  fighter.flash = 0.12;
  fighter.stunFrames = HITSTUN[move];
  if (def.knockdown) {
    fighter.state = FIGHTER_STATE.KNOCKED;
    fighter.vx = fighter.facing * -def.knockback * 0.7;
    fighter.vy = -260;
    fighter.onGround = false;
  } else if (def.launches) {
    fighter.state = FIGHTER_STATE.LAUNCHED;
    fighter.vx = fighter.facing * -def.knockback * 0.6;
    fighter.vy = -640;
    fighter.onGround = false;
  } else {
    fighter.state = FIGHTER_STATE.HIT;
    fighter.vx = fighter.facing * -def.knockback;
  }
  fighter.stateTime = 0;
  fighter.move = null;
  return { blocked: false, damage: def.damage };
}

/**
 * Step one fighter for `dt` seconds. `input` holds { pressed, held } verbs;
 * `opponent` is the other fighter (for facing + push-apart); `events` is an
 * array the world reads (jumped, swung, blocked-hit, landed-hit, ko...).
 * Returns nothing; mutates the fighter.
 */
export function stepFighter(fighter, input, opponent, dt, events, rng) {
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= dt;

  // Face the opponent while standing on the ground.
  if (fighter.onGround && fighter.state !== FIGHTER_STATE.KNOCKED &&
      fighter.state !== FIGHTER_STATE.LAUNCHED && fighter.state !== FIGHTER_STATE.DEFEATED) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  const held = input.held;
  const pressed = input.pressed;

  switch (fighter.state) {
    case FIGHTER_STATE.IDLE:
    case FIGHTER_STATE.WALK: {
      const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      if (dir !== 0) {
        fighter.state = FIGHTER_STATE.WALK;
        fighter.vx = dir * FIGHTER.walkSpeed;
        fighter.walkPhase += dt * 11;
      } else {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.vx = 0;
      }
      if (held.block) {
        fighter.state = FIGHTER_STATE.BLOCK;
        fighter.vx = 0;
        break;
      }
      if (pressed.jump && fighter.onGround) {
        fighter.vy = -FIGHTER.jumpSpeed;
        fighter.onGround = false;
        fighter.state = FIGHTER_STATE.JUMP;
        events.push({ type: 'jumped', fighter });
        break;
      }
      const moveKey = pickMove(pressed, held, fighter.meter >= 100);
      if (moveKey) {
        startMove(fighter, moveKey);
        events.push({ type: 'swung', fighter, move: moveKey });
      }
      break;
    }
    case FIGHTER_STATE.JUMP: {
      const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      fighter.vx = dir * FIGHTER.walkSpeed * 0.9;
      const moveKey = pickMove(pressed, held, fighter.meter >= 100);
      if (moveKey === 'jab') {
        startMove(fighter, 'jab');
        events.push({ type: 'swung', fighter, move: 'jab' });
      }
      break;
    }
    case FIGHTER_STATE.BLOCK: {
      fighter.vx = 0;
      if (!held.block) fighter.state = FIGHTER_STATE.IDLE;
      break;
    }
    case FIGHTER_STATE.ATTACK: {
      fighter.moveTime += dt;
      const move = MOVES[fighter.move];
      if (fighter.moveTime >= moveDuration(move)) {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.stateTime = 0;
        fighter.move = null;
      }
      break;
    }
    case FIGHTER_STATE.HIT: {
      if (fighter.stateTime * 60 >= (fighter.stunFrames ?? HITSTUN.jab) || fighter.stateTime > 0.5) {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.stateTime = 0;
      }
      break;
    }
    case FIGHTER_STATE.BLOCKSTUN: {
      if (fighter.stateTime * 60 >= (fighter.stunFrames ?? BLOCKSTUN)) {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.stateTime = 0;
      }
      break;
    }
    case FIGHTER_STATE.KNOCKED:
    case FIGHTER_STATE.LAUNCHED: {
      if (fighter.onGround && fighter.stateTime > 0.55) {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.stateTime = 0;
      }
      break;
    }
    case FIGHTER_STATE.VICTORY:
    case FIGHTER_STATE.DEFEATED: {
      fighter.vx = 0;
      break;
    }
    default:
      break;
  }

  // Gravity + ground.
  if (!fighter.onGround) {
    fighter.vy += 2100 * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= STAGE.groundY) {
      fighter.y = STAGE.groundY;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === FIGHTER_STATE.JUMP) {
        fighter.state = FIGHTER_STATE.IDLE;
        fighter.stateTime = 0;
      }
    }
  }

  // Horizontal motion + walls + friction on the ground.
  fighter.x += fighter.vx * dt;
  if (fighter.onGround && (fighter.state === FIGHTER_STATE.HIT || fighter.state === FIGHTER_STATE.BLOCKSTUN)) {
    fighter.vx *= Math.pow(0.0001, dt); // knockback decays fast
  }
  const half = FIGHTER.width / 2;
  fighter.x = Math.max(STAGE.wallLeft + half, Math.min(STAGE.wallRight - half, fighter.x));

  // The two cooks never overlap: push them apart.
  const minGap = FIGHTER.width * 0.86;
  if (Math.abs(fighter.x - opponent.x) < minGap && fighter.onGround && opponent.onGround) {
    const push = (minGap - Math.abs(fighter.x - opponent.x)) / 2;
    const dir = fighter.x >= opponent.x ? 1 : -1;
    fighter.x += dir * push;
    opponent.x -= dir * push;
  }
}
