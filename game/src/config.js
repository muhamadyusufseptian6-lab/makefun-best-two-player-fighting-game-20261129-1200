// Warung Warriors — TUNING: every number that shapes the fight lives here.
// Two street-food cooks duel on one screen. Health is "Selera" (appetite):
// whoever's Selera hits zero loses the round. Best of 3 rounds, 60 s timer.
export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 600,
  wallLeft: 60,
  wallRight: 1220,
};

export const ROUND = {
  bestOf: 3,
  winsNeeded: 2,
  timerSeconds: 60,
  introSeconds: 2.2,
  roundEndSeconds: 2.6,
  matchEndSeconds: 4.0,
};

export const FIGHTER = {
  width: 74,
  height: 150,
  walkSpeed: 340,
  jumpSpeed: 780,
  gravity: 2100,
  maxHealth: 100,
  pushApart: 8,
};

// A move: how far it reaches, how long it lasts, what it costs the victim.
// startup = frames before the hit lands, active = frames the hitbox is live,
// recovery = frames stuck after the swing, damage, knockback, range (px from
// the fighter's front edge), height band of the hitbox.
export const MOVES = {
  jab: {
    name: 'Jab Wajan',
    startup: 5, active: 4, recovery: 9,
    damage: 6, knockback: 120, range: 92, height: 96, yOffset: -118,
    meterGain: 8, hitStop: 3, shake: 3,
  },
  sweep: {
    name: 'Sapu Sutil',
    startup: 10, active: 5, recovery: 18,
    damage: 10, knockback: 260, range: 118, height: 52, yOffset: -52,
    meterGain: 12, hitStop: 5, shake: 5, knockdown: true,
  },
  uppercut: {
    name: 'Uppercut Ulek',
    startup: 8, active: 6, recovery: 22,
    damage: 14, knockback: 320, range: 84, height: 150, yOffset: -150,
    meterGain: 16, hitStop: 7, shake: 7, launches: true,
  },
  sambal: {
    name: 'Sambal Blast',
    startup: 12, active: 4, recovery: 26,
    damage: 16, knockback: 380, range: 70, height: 90, yOffset: -110,
    meterGain: 0, hitStop: 8, shake: 8, meterCost: 100,
    projectileSpeed: 620, projectileDamage: 16,
  },
};

export const BLOCK = {
  chipDamage: 1, // a blocked hit still nibbles 1 Selera
  pushback: 90,
};

export const HITSTUN = { jab: 14, sweep: 20, uppercut: 26, sambal: 30 };
export const BLOCKSTUN = 12;

// The two cooks. Silhouette + colour is the whole identity: Bang Wok is a
// tall red apron with a wok; Mbak Sutil is a round teal apron with a ladle.
export const COOKS = [
  {
    id: 'wok',
    name: 'Bang Wok',
    title: 'Raja Wajan Panas',
    body: '#c0392b',
    trim: '#f39c12',
    skin: '#f1c27d',
    hat: '#e74c3c',
    weapon: 'wok',
    weaponColor: '#2c3e50',
    taunt: 'Wajan gue lebih panas dari gosip tetangga!',
  },
  {
    id: 'sutil',
    name: 'Mbak Sutil',
    title: 'Ratu Sambal Ulek',
    body: '#16a085',
    trim: '#f1c40f',
    skin: '#e0ac69',
    hat: '#1abc9c',
    weapon: 'ladle',
    weaponColor: '#7f8c8d',
    taunt: 'Sambal gue bikin lidah lo nari dangdut!',
  },
];

// Keyboard map. P1: WASD + F/G. P2: arrows + K/L. Both share the same verbs.
export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', sweep: 'KeyG', uppercut: 'KeyF', special: 'KeyG',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', sweep: 'KeyL', uppercut: 'KeyK', special: 'KeyL',
  },
};

// How a move is picked from the two attack keys: jab alone, sweep alone,
// uppercut = jab while holding up (anti-air), special = both keys together
// while the Sambal meter is full.
export function pickMove(pressed, held, meterFull) {
  const jab = pressed.jab;
  const sweep = pressed.sweep;
  if (jab && sweep && meterFull) return 'sambal';
  if (jab && held.jump) return 'uppercut';
  if (jab) return 'jab';
  if (sweep) return 'sweep';
  return null;
}
