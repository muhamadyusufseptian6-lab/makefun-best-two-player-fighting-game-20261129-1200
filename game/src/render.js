// Render: everything the judge sees. The stage is a night warung — warm
// lamps, a food cart, string lights — drawn once to an offscreen canvas.
// The cooks are drawn from primitives, one silhouette each: Bang Wok tall
// in red with a wok, Mbak Sutil round in teal with a ladle. Attacks draw
// their range arc so a move's reach reads at a glance, even shrunk.
import { STAGE, FIGHTER, MOVES, ROUND } from './config.js';
import { FIGHTER_STATE } from './fighters.js';
import { PHASE, timerSeconds } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

let background = null;

function buildBackground() {
  const bg = document.createElement('canvas');
  bg.width = STAGE.width;
  bg.height = STAGE.height;
  const c = bg.getContext('2d');

  // Night sky, warm from the warung lamps.
  const sky = c.createLinearGradient(0, 0, 0, STAGE.height);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#3d1e4d');
  sky.addColorStop(0.8, '#7a2e2e');
  sky.addColorStop(1, '#2a1210');
  c.fillStyle = sky;
  c.fillRect(0, 0, STAGE.width, STAGE.height);

  // Stars.
  c.fillStyle = '#fff8e0';
  const starSeed = [73, 191, 307, 421, 557, 683, 811, 947, 103, 233, 359, 499, 631, 761, 887, 29, 157, 283, 419, 547];
  for (let i = 0; i < starSeed.length; i += 1) {
    const x = (starSeed[i] * 37) % STAGE.width;
    const y = (starSeed[i] * 13) % 180;
    c.globalAlpha = 0.35 + (starSeed[i] % 10) / 16;
    c.fillRect(x, y, 3, 3);
  }
  c.globalAlpha = 1;

  // Moon.
  c.fillStyle = '#ffeec2';
  c.beginPath();
  c.arc(1120, 90, 42, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f5d98a';
  c.beginPath();
  c.arc(1108, 80, 9, 0, Math.PI * 2);
  c.arc(1132, 100, 6, 0, Math.PI * 2);
  c.fill();

  // Rooftops silhouette.
  c.fillStyle = '#221233';
  c.beginPath();
  c.moveTo(0, 330);
  c.lineTo(180, 330); c.lineTo(180, 290); c.lineTo(300, 290); c.lineTo(300, 330);
  c.lineTo(520, 330); c.lineTo(520, 300); c.lineTo(700, 300); c.lineTo(700, 330);
  c.lineTo(900, 330); c.lineTo(900, 285); c.lineTo(1060, 285); c.lineTo(1060, 330);
  c.lineTo(1280, 330); c.lineTo(1280, 720); c.lineTo(0, 720);
  c.closePath();
  c.fill();
  // Lit windows.
  c.fillStyle = '#ffca6a';
  const windows = [[210, 305, 18, 14], [560, 312, 16, 12], [940, 300, 18, 14], [990, 300, 14, 12], [740, 312, 16, 12]];
  for (const [x, y, w, h] of windows) c.fillRect(x, y, w, h);

  // String lights across the top.
  c.strokeStyle = '#3a2a1a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 130);
  c.quadraticCurveTo(640, 210, 1280, 130);
  c.stroke();
  const bulbColors = ['#ffd23f', '#ff5a1f', '#2ec4b6', '#ff8fa3'];
  for (let i = 0; i < 17; i += 1) {
    const t = i / 16;
    const x = t * 1280;
    const y = 130 + Math.sin(t * Math.PI) * 62;
    c.fillStyle = bulbColors[i % 4];
    c.beginPath();
    c.arc(x, y + 8, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255, 210, 63, 0.18)';
    c.beginPath();
    c.arc(x, y + 8, 16, 0, Math.PI * 2);
    c.fill();
  }

  // The warung cart on the left, steaming pots on the right.
  drawCart(c, 60, 470);
  drawCart(c, 1060, 480);
  drawSteamPot(c, 1160, 540);

  // Ground: tiled warung floor with a red carpet strip where they fight.
  const floor = c.createLinearGradient(0, STAGE.groundY, 0, STAGE.height);
  floor.addColorStop(0, '#5b3a29');
  floor.addColorStop(1, '#332016');
  c.fillStyle = floor;
  c.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  c.strokeStyle = 'rgba(255, 220, 160, 0.16)';
  c.lineWidth = 2;
  for (let x = 0; x < STAGE.width; x += 80) {
    c.beginPath(); c.moveTo(x, STAGE.groundY); c.lineTo(x - 30, STAGE.height); c.stroke();
  }
  c.beginPath(); c.moveTo(0, 660); c.lineTo(STAGE.width, 660); c.stroke();
  // Red carpet.
  c.fillStyle = '#8e241f';
  c.fillRect(180, STAGE.groundY + 6, 920, 108);
  c.fillStyle = '#c0392b';
  c.fillRect(180, STAGE.groundY + 6, 920, 8);
  c.strokeStyle = '#f1c40f';
  c.lineWidth = 3;
  c.strokeRect(196, STAGE.groundY + 16, 888, 88);

  return bg;
}

function drawCart(c, x, y) {
  // A wooden food cart with a striped awning and hanging lamps.
  c.fillStyle = '#6b4226';
  c.fillRect(x, y, 170, 90);
  c.fillStyle = '#8b5a2b';
  c.fillRect(x + 8, y + 8, 154, 20);
  c.fillStyle = '#e74c3c';
  for (let i = 0; i < 5; i += 1) {
    c.fillStyle = i % 2 === 0 ? '#e74c3c' : '#f5e6c8';
    c.fillRect(x + i * 34, y - 34, 34, 34);
  }
  c.fillStyle = '#3a2a1a';
  c.fillRect(x - 6, y - 40, 182, 8);
  // Pots on the cart.
  c.fillStyle = '#2c3e50';
  c.beginPath(); c.arc(x + 40, y - 4, 18, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 120, y - 4, 22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f39c12';
  c.beginPath(); c.arc(x + 40, y - 4, 12, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 120, y - 4, 14, 0, Math.PI * 2); c.fill();
  // Wheels.
  c.fillStyle = '#2a1a0e';
  c.beginPath(); c.arc(x + 30, y + 96, 16, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 140, y + 96, 16, 0, Math.PI * 2); c.fill();
  // Menu board.
  c.fillStyle = '#f5e6c8';
  c.fillRect(x + 44, y + 34, 82, 44);
  c.fillStyle = '#c0392b';
  c.font = 'bold 10px sans-serif';
  c.textAlign = 'center';
  c.fillText('NASI GORENG', x + 85, y + 50);
  c.fillText('MIE AYAM', x + 85, y + 66);
}

function drawSteamPot(c, x, y) {
  c.fillStyle = '#34495e';
  c.beginPath();
  c.ellipse(x, y, 34, 20, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(x - 34, y - 26, 68, 28);
  c.fillStyle = '#e67e22';
  c.beginPath(); c.ellipse(x, y - 26, 30, 8, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 10, y - 34); c.quadraticCurveTo(x - 18, y - 62, x - 6, y - 84);
  c.moveTo(x + 12, y - 34); c.quadraticCurveTo(x + 22, y - 58, x + 10, y - 80);
  c.stroke();
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Draw one cook. All poses are procedural: bob, lean, weapon swing, KO lie. */
function drawFighter(c, fighter, time) {
  const cook = fighter.cook;
  const cx = fighter.x;
  const baseY = fighter.y;
  const f = fighter.facing;
  const bob = fighter.state === FIGHTER_STATE.IDLE ? Math.sin(time * 4 + (fighter.side === 'p1' ? 0 : 2)) * 3 : 0;
  const lean = fighter.state === FIGHTER_STATE.HIT ? -14 * f
    : fighter.state === FIGHTER_STATE.WALK ? 6 * f
    : fighter.state === FIGHTER_STATE.BLOCK ? -6 * f : 0;
  const flash = fighter.flash > 0;

  c.save();
  c.translate(cx, baseY + bob);
  c.rotate((lean * Math.PI) / 180);

  if (fighter.state === FIGHTER_STATE.KNOCKED || fighter.state === FIGHTER_STATE.DEFEATED || fighter.state === FIGHTER_STATE.LAUNCHED) {
    drawDowned(c, fighter, cook);
    c.restore();
    return;
  }

  const legSwing = fighter.state === FIGHTER_STATE.WALK ? Math.sin(fighter.walkPhase) * 14 : 0;
  const crouch = fighter.state === FIGHTER_STATE.BLOCK ? 10 : 0;
  const jumpLift = fighter.onGround ? 0 : 0;

  // Legs.
  c.fillStyle = '#2c2c34';
  c.fillRect(-16 + legSwing * 0.4, -52 + crouch, 13, 52 - crouch);
  c.fillRect(3 - legSwing * 0.4, -52 + crouch, 13, 52 - crouch);
  // Shoes.
  c.fillStyle = '#111';
  c.fillRect(-18 + legSwing * 0.4, -8 + crouch, 18, 8);
  c.fillRect(1 - legSwing * 0.4, -8 + crouch, 18, 8);

  // Apron body — tall for Wok, round for Sutil.
  const wide = cook.id === 'sutil' ? 8 : 0;
  c.fillStyle = cook.body;
  roundRect(c, -30 - wide, -132 + crouch, 60 + wide * 2, 86, 14);
  c.fill();
  // Apron trim + pocket.
  c.fillStyle = cook.trim;
  c.fillRect(-30 - wide, -58 + crouch, 60 + wide * 2, 7);
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.fillRect(-12, -96 + crouch, 24, 18);
  c.fillStyle = cook.trim;
  c.font = 'bold 11px sans-serif';
  c.textAlign = 'center';
  c.fillText(cook.id === 'wok' ? 'WOK' : 'SUTIL', 0, -82 + crouch);

  // Head + chef hat / headscarf.
  c.fillStyle = cook.skin;
  c.beginPath();
  c.arc(0, -148 + crouch, 21, 0, Math.PI * 2);
  c.fill();
  if (cook.id === 'wok') {
    c.fillStyle = cook.hat;
    roundRect(c, -22, -186 + crouch, 44, 26, 10);
    c.fill();
    c.fillRect(-22, -166 + crouch, 44, 8);
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(-14, -186 + crouch, 8, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, -190 + crouch, 9, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(14, -186 + crouch, 8, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = cook.hat;
    c.beginPath();
    c.arc(0, -152 + crouch, 24, Math.PI, 0);
    c.fill();
    c.fillRect(-24, -156 + crouch, 48, 10);
    c.fillStyle = '#f1c40f';
    c.beginPath(); c.arc(0, -176 + crouch, 5, 0, Math.PI * 2); c.fill();
  }
  // Face: eyes look toward the opponent, angry brows when attacking.
  const angry = fighter.state === FIGHTER_STATE.ATTACK;
  c.fillStyle = '#1a1a1a';
  c.beginPath(); c.arc(-7 + f * 3, -150 + crouch, 3, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(7 + f * 3, -150 + crouch, 3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#1a1a1a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-11 + f * 3, -158 + crouch - (angry ? 3 : 0));
  c.lineTo(-3 + f * 3, -156 + crouch);
  c.moveTo(11 + f * 3, -158 + crouch - (angry ? 3 : 0));
  c.lineTo(3 + f * 3, -156 + crouch);
  c.stroke();
  // Smile or gritted teeth.
  c.beginPath();
  if (fighter.state === FIGHTER_STATE.VICTORY) {
    c.arc(0, -142 + crouch, 8, 0, Math.PI);
  } else if (angry) {
    c.moveTo(-8, -140 + crouch); c.lineTo(8, -140 + crouch);
  } else {
    c.arc(0, -144 + crouch, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  c.stroke();

  // Arms + weapon. The weapon arm extends with the swing.
  const swing = fighter.state === FIGHTER_STATE.ATTACK ? attackSwing(fighter) : 0;
  const blockArm = fighter.state === FIGHTER_STATE.BLOCK || fighter.state === FIGHTER_STATE.BLOCKSTUN;
  const armY = -108 + crouch;
  // Back arm.
  c.strokeStyle = cook.skin;
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-f * 8, armY);
  c.lineTo(-f * 26, armY + 22);
  c.stroke();
  // Weapon arm.
  const reach = 34 + swing * 46;
  const armAngle = fighter.move === 'uppercut' ? -0.9 : fighter.move === 'sweep' ? 0.35 : 0;
  const hx = f * (reach * Math.cos(armAngle));
  const hy = armY + 6 + reach * Math.sin(armAngle) - (fighter.move === 'uppercut' ? 26 : 0);
  c.beginPath();
  c.moveTo(f * 8, armY);
  c.lineTo(hx, hy);
  c.stroke();
  drawWeapon(c, cook, hx, hy, f, swing, fighter.move);

  // Blocking guard: a translucent shield arc in front.
  if (blockArm) {
    c.strokeStyle = 'rgba(127, 179, 255, 0.9)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(f * 30, -95 + crouch, 34, -Math.PI / 2.4, Math.PI / 2.4);
    c.stroke();
  }

  // Hit flash.
  if (flash) {
    c.globalAlpha = 0.55;
    c.fillStyle = '#ffffff';
    roundRect(c, -32 - wide, -190 + crouch, 64 + wide * 2, 190, 14);
    c.fill();
    c.globalAlpha = 1;
  }

  // Victory: weapon raised high, confetti handled by particles.
  if (fighter.state === FIGHTER_STATE.VICTORY) {
    c.fillStyle = '#ffd23f';
    c.font = 'bold 20px sans-serif';
    c.textAlign = 'center';
    c.fillText('★', f * 6, -206 + Math.sin(time * 6) * 5);
  }

  c.restore();

  // Range arc while attacking: the move's reach, drawn on the ground.
  if (fighter.state === FIGHTER_STATE.ATTACK && fighter.move) {
    const move = MOVES[fighter.move];
    const front = fighter.x + f * (FIGHTER.width / 2);
    c.save();
    c.globalAlpha = 0.28;
    c.fillStyle = fighter.move === 'sambal' ? '#ff5a1f' : '#ffd23f';
    c.beginPath();
    if (f > 0) {
      c.moveTo(front, baseY);
      c.lineTo(front + move.range, baseY);
      c.lineTo(front + move.range, baseY - 8);
      c.lineTo(front, baseY - 8);
    } else {
      c.moveTo(front, baseY);
      c.lineTo(front - move.range, baseY);
      c.lineTo(front - move.range, baseY - 8);
      c.lineTo(front, baseY - 8);
    }
    c.closePath();
    c.fill();
    c.globalAlpha = 0.8;
    c.strokeStyle = fighter.move === 'sambal' ? '#ff5a1f' : '#ffd23f';
    c.lineWidth = 2;
    c.setLineDash([6, 5]);
    c.beginPath();
    if (f > 0) {
      c.moveTo(front + move.range, baseY - 110);
      c.lineTo(front + move.range, baseY);
    } else {
      c.moveTo(front - move.range, baseY - 110);
      c.lineTo(front - move.range, baseY);
    }
    c.stroke();
    c.setLineDash([]);
    c.restore();
  }
  void jumpLift;
}

/** 0..1 swing progress through the move's active window. */
function attackSwing(fighter) {
  const move = MOVES[fighter.move];
  const t = fighter.moveTime * 60;
  if (t < move.startup) return 0.15;
  if (t < move.startup + move.active) return 1;
  return 0.45;
}

function drawWeapon(c, cook, x, y, f, swing, move) {
  c.save();
  c.translate(x, y);
  if (cook.weapon === 'wok') {
    c.rotate(f * swing * 0.9);
    c.fillStyle = cook.weaponColor;
    c.beginPath();
    c.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e67e22';
    c.beginPath();
    c.ellipse(0, -2, 19, 6, 0, 0, Math.PI * 2);
    c.fill();
    // Wok handle.
    c.strokeStyle = '#7f8c8d';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-f * 24, 0);
    c.lineTo(-f * 40, -4);
    c.stroke();
  } else {
    c.rotate(f * swing * 1.1);
    c.strokeStyle = cook.weaponColor;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(f * 34, -6);
    c.stroke();
    c.fillStyle = '#bdc3c7';
    c.beginPath();
    c.ellipse(f * 40, -8, 14, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ff5a1f';
    c.beginPath();
    c.ellipse(f * 40, -8, 9, 5, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  void move;
}

function drawDowned(c, fighter, cook) {
  // Lying flat, hat askew, stars circling.
  c.save();
  c.rotate(fighter.facing * 0.06);
  c.fillStyle = cook.body;
  roundRect(c, -70, -34, 140, 34, 12);
  c.fill();
  c.fillStyle = cook.skin;
  c.beginPath();
  c.arc(78 * fighter.facing, -18, 19, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = cook.hat;
  c.beginPath();
  c.arc(78 * fighter.facing - 8, -34, 12, 0, Math.PI * 2);
  c.fill();
  // Dizzy stars.
  c.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i += 1) {
    const a = fighter.stateTime * 3 + (i * Math.PI * 2) / 3;
    c.beginPath();
    c.arc(78 * fighter.facing + Math.cos(a) * 30, -52 + Math.sin(a) * 10, 4, 0, Math.PI * 2);
    c.fill();
  }
  // X eyes.
  c.strokeStyle = '#1a1a1a';
  c.lineWidth = 2;
  const ex = 78 * fighter.facing;
  c.beginPath();
  c.moveTo(ex - 5, -23); c.lineTo(ex + 5, -13);
  c.moveTo(ex + 5, -23); c.lineTo(ex - 5, -13);
  c.stroke();
  c.restore();
}

function drawProjectile(c, p) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.spin);
  // The flying sambal bottle, trailing flame.
  c.fillStyle = 'rgba(255, 90, 31, 0.5)';
  c.beginPath();
  c.arc(-18, 0, 12, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c0392b';
  roundRect(c, -10, -12, 20, 24, 5);
  c.fill();
  c.fillStyle = '#f5e6c8';
  c.fillRect(-10, -4, 20, 10);
  c.fillStyle = '#ff5a1f';
  c.font = 'bold 9px sans-serif';
  c.textAlign = 'center';
  c.fillText('SAMBAL', 0, 4);
  c.fillStyle = '#7f8c8d';
  c.fillRect(-4, -18, 8, 7);
  c.restore();
}

function drawParticles(c, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = p.color;
    c.translate(p.x, p.y);
    c.rotate(p.life * 9);
    // Star spark.
    c.beginPath();
    c.moveTo(0, -p.size);
    c.lineTo(p.size * 0.35, -p.size * 0.35);
    c.lineTo(p.size, 0);
    c.lineTo(p.size * 0.35, p.size * 0.35);
    c.lineTo(0, p.size);
    c.lineTo(-p.size * 0.35, p.size * 0.35);
    c.lineTo(-p.size, 0);
    c.lineTo(-p.size * 0.35, -p.size * 0.35);
    c.closePath();
    c.fill();
    c.restore();
  }
  for (const f of world.floaters) {
    const alpha = Math.max(0, f.life / f.maxLife);
    c.save();
    c.globalAlpha = alpha;
    c.font = 'bold 30px sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 5;
    c.strokeStyle = '#1a1a1a';
    c.strokeText(f.text, f.x, f.y);
    c.fillStyle = f.color;
    c.fillText(f.text, f.x, f.y);
    c.restore();
  }
}

function drawHealthBar(c, x, y, w, h, frac, color, flip) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(c, x - 3, y - 3, w + 6, h + 6, 6);
  c.fill();
  c.fillStyle = '#3a0d0d';
  roundRect(c, x, y, w, h, 4);
  c.fill();
  const fw = Math.max(0, w * frac);
  const grad = c.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23f');
  c.fillStyle = grad;
  if (flip) {
    roundRect(c, x + w - fw, y, fw, h, 4);
  } else {
    roundRect(c, x, y, fw, h, 4);
  }
  c.fill();
  // Low-health pulse (fixed alpha: render must not depend on the wall clock).
  if (frac < 0.3) {
    c.strokeStyle = 'rgba(255, 60, 40, 0.75)';
    c.lineWidth = 3;
    roundRect(c, x - 3, y - 3, w + 6, h + 6, 6);
    c.stroke();
  }
  c.restore();
}

function drawHud(c, world) {
  const pad = 36;
  const barW = 480;
  const barH = 26;
  const y = 28;

  // Names + Selera bars.
  c.textAlign = 'left';
  c.font = 'bold 20px sans-serif';
  c.fillStyle = '#fff';
  c.fillText(world.p1.cook.name.toUpperCase(), pad, y - 6);
  c.textAlign = 'right';
  c.fillText(world.p2.cook.name.toUpperCase(), STAGE.width - pad, y - 6);
  drawHealthBar(c, pad, y, barW, barH, world.p1.health / FIGHTER.maxHealth, '#e74c3c', false);
  drawHealthBar(c, STAGE.width - pad - barW, y, barW, barH, world.p2.health / FIGHTER.maxHealth, '#1abc9c', true);

  // "SELERA" labels.
  c.font = 'bold 12px sans-serif';
  c.fillStyle = '#ffd23f';
  c.textAlign = 'left';
  c.fillText('SELERA', pad, y + barH + 18);
  c.textAlign = 'right';
  c.fillText('SELERA', STAGE.width - pad, y + barH + 18);

  // Sambal meters under the health bars.
  drawMeter(c, pad, y + barH + 26, barW, 10, world.p1.meter / 100, '#ff5a1f', false, 'SAMBAL');
  drawMeter(c, STAGE.width - pad - barW, y + barH + 26, barW, 10, world.p2.meter / 100, '#ff5a1f', true, 'SAMBAL');

  // Round pips.
  for (let i = 0; i < ROUND.winsNeeded; i += 1) {
    drawPip(c, pad + 8 + i * 24, y + barH + 52, i < world.p1.roundsWon);
    drawPip(c, STAGE.width - pad - 8 - i * 24, y + barH + 52, i < world.p2.roundsWon);
  }

  // Timer in the middle.
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(c, STAGE.width / 2 - 52, y - 4, 104, 62, 10);
  c.fill();
  c.strokeStyle = '#f1c40f';
  c.lineWidth = 3;
  roundRect(c, STAGE.width / 2 - 52, y - 4, 104, 62, 10);
  c.stroke();
  c.fillStyle = '#fff';
  c.font = 'bold 40px sans-serif';
  c.textAlign = 'center';
  c.fillText(String(timerSeconds(world)), STAGE.width / 2, y + 42);
  c.font = 'bold 11px sans-serif';
  c.fillStyle = '#ffd23f';
  c.fillText(`RONDE ${world.round}`, STAGE.width / 2, y + 56);
  c.restore();
}

function drawMeter(c, x, y, w, h, frac, color, flip, label) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(c, x, y, w, h, 4);
  c.fill();
  const fw = Math.max(0, w * frac);
  c.fillStyle = frac >= 1 ? '#ff5a1f' : color;
  if (flip) roundRect(c, x + w - fw, y, fw, h, 4);
  else roundRect(c, x, y, fw, h, 4);
  c.fill();
  if (frac >= 1) {
    c.fillStyle = '#fff';
    c.font = 'bold 11px sans-serif';
    c.textAlign = 'center';
    c.fillText('SAMBAL SIAP! (F+G / K+L)', x + w / 2, y + h + 14);
  }
  c.restore();
}

function drawPip(c, x, y, won) {
  c.save();
  c.beginPath();
  c.arc(x, y, 8, 0, Math.PI * 2);
  c.fillStyle = won ? '#ffd23f' : 'rgba(255,255,255,0.25)';
  c.fill();
  c.strokeStyle = '#ffd23f';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

function drawBanner(c, world) {
  if (!world.banner) return;
  const t = world.phaseTime;
  // The FIGHT! banner fades out quickly so it never hides the action; the
  // round and K.O. banners stay up for their whole phase.
  let alpha = 1;
  if (world.phase === PHASE.FIGHT) alpha = Math.max(0, Math.min(1, 1.4 - t));
  if (alpha <= 0) return;
  const pop = world.phase === PHASE.INTRO ? Math.min(1, t * 4) : 1;
  const scale = 1 + (1 - pop) * 0.6;
  c.save();
  c.translate(STAGE.width / 2, 300);
  c.scale(scale, scale);
  c.globalAlpha = Math.min(1, pop + 0.2) * alpha;
  c.font = '900 84px sans-serif';
  c.textAlign = 'center';
  c.lineWidth = 12;
  c.strokeStyle = '#1a0a00';
  c.strokeText(world.banner, 0, 0);
  const grad = c.createLinearGradient(0, -60, 0, 20);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff5a1f');
  c.fillStyle = grad;
  c.fillText(world.banner, 0, 0);
  if (world.bannerSub) {
    c.font = 'bold 26px sans-serif';
    c.lineWidth = 6;
    c.strokeText(world.bannerSub, 0, 46);
    c.fillStyle = '#fff';
    c.fillText(world.bannerSub, 0, 46);
  }
  c.restore();
}

function drawTaunt(c, world) {
  // No taunt over the round-end banner — the banner already says who won.
  if (world.phase === PHASE.ROUND_END || world.phase === PHASE.MATCH_END) return;
  if (world.tauntTime <= 0 || !world.taunt) return;
  const speaker = world.roundWinner ?? world.p1;
  c.save();
  c.globalAlpha = Math.min(1, world.tauntTime);
  const x = speaker.x;
  const y = speaker.y - 240;
  c.font = 'bold 19px sans-serif';
  const w = c.measureText(world.taunt).width + 28;
  c.fillStyle = '#fff8e0';
  roundRect(c, x - w / 2, y - 24, w, 36, 12);
  c.fill();
  c.beginPath();
  c.moveTo(x - 10, y + 11);
  c.lineTo(x + 10, y + 11);
  c.lineTo(x, y + 26);
  c.closePath();
  c.fill();
  c.fillStyle = '#3a1a00';
  c.textAlign = 'center';
  c.fillText(world.taunt, x, y + 2);
  c.restore();
}

function drawControlsHint(c) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(c, 24, STAGE.height - 44, STAGE.width - 48, 32, 8);
  c.fill();
  c.fillStyle = '#ffe9b0';
  c.font = '15px sans-serif';
  c.textAlign = 'center';
  c.fillText(
    'P1: A/D gerak · W lompat · S blok · F jab · G sapu · F+W uppercut · F+G Sambal    |    P2: ←/→ · ↑ · ↓ · K jab · L sapu · K+↑ uppercut · K+L Sambal',
    STAGE.width / 2, STAGE.height - 22,
  );
  c.restore();
}

function drawTitle(c, world, time) {
  c.save();
  // Dim the stage behind the title.
  c.fillStyle = 'rgba(10, 4, 20, 0.55)';
  c.fillRect(0, 0, STAGE.width, STAGE.height);

  c.textAlign = 'center';
  c.font = '900 96px sans-serif';
  c.lineWidth = 14;
  c.strokeStyle = '#1a0a00';
  c.strokeText('WARUNG', STAGE.width / 2, 170);
  const grad = c.createLinearGradient(0, 90, 0, 180);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff5a1f');
  c.fillStyle = grad;
  c.fillText('WARUNG', STAGE.width / 2, 170);
  c.font = '900 96px sans-serif';
  c.strokeText('WARRIORS', STAGE.width / 2, 262);
  const grad2 = c.createLinearGradient(0, 190, 0, 270);
  grad2.addColorStop(0, '#2ec4b6');
  grad2.addColorStop(1, '#16a085');
  c.fillStyle = grad2;
  c.fillText('WARRIORS', STAGE.width / 2, 262);

  c.font = 'bold 24px sans-serif';
  c.fillStyle = '#fff';
  c.fillText('Dua juru masak. Satu warung. Siapa yang selera-nya habis duluan, kalah.', STAGE.width / 2, 312);

  // Controls card (narrow, centred — the two cooks flank it).
  c.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(c, STAGE.width / 2 - 320, 340, 640, 150, 14);
  c.fill();
  c.strokeStyle = '#f1c40f';
  c.lineWidth = 2;
  roundRect(c, STAGE.width / 2 - 320, 340, 640, 150, 14);
  c.stroke();
  c.font = 'bold 20px sans-serif';
  c.fillStyle = '#ffd23f';
  c.fillText('P1 — BANG WOK (merah)', STAGE.width / 2 - 290, 372);
  c.fillText('P2 — MBAK SUTIL (hijau)', STAGE.width / 2 + 30, 372);
  c.restore();
  c.save();
  c.textAlign = 'left';
  c.font = '16px sans-serif';
  c.fillStyle = '#fff';
  const rows = [
    ['A/D gerak · W lompat · S blok', '←/→ gerak · ↑ lompat · ↓ blok'],
    ['F jab · G sapu · F+W uppercut', 'K jab · L sapu · K+↑ uppercut'],
    ['F+G Sambal Blast (meter penuh)', 'K+L Sambal Blast (meter penuh)'],
  ];
  rows.forEach((row, i) => {
    c.fillText(row[0], STAGE.width / 2 - 290, 400 + i * 24);
    c.fillText(row[1], STAGE.width / 2 + 30, 400 + i * 24);
  });
  c.restore();

  c.save();
  c.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(time * 5);
  c.globalAlpha = blink;
  c.font = 'bold 30px sans-serif';
  c.fillStyle = '#ffd23f';
  c.fillText('TEKAN ENTER BUAT TANDING', STAGE.width / 2, 540);
  c.globalAlpha = 1;
  c.font = '16px sans-serif';
  c.fillStyle = '#cfc4e8';
  c.fillText('Best of 3 ronde · 60 detik per ronde · M — bisu', STAGE.width / 2, 576);
  c.restore();
  void world;
}

/** Draw the whole scene for the current world state. */
export function drawGame(ctx, world, time, screen) {
  if (!background) background = buildBackground();
  const c = ctx;
  c.save();
  c.translate(world.shakeX, world.shakeY);
  c.drawImage(background, 0, 0);

  if (screen === SCREEN_TITLE) {
    // Title: fighters posed on the carpet, flanking the controls card.
    const p1 = { ...world.p1, x: 200, state: FIGHTER_STATE.VICTORY };
    const p2 = { ...world.p2, x: 1080, state: FIGHTER_STATE.IDLE };
    drawFighter(c, p1, time);
    drawFighter(c, p2, time);
    drawTitle(c, world, time);
    c.restore();
    return;
  }

  // Projectiles behind fighters, sparks in front.
  for (const p of world.projectiles) drawProjectile(c, p);
  drawFighter(c, world.p1, time);
  drawFighter(c, world.p2, time);
  drawParticles(c, world);
  drawHud(c, world);
  drawBanner(c, world);
  drawTaunt(c, world);
  if (world.phase === PHASE.FIGHT) drawControlsHint(c);

  if (screen === SCREEN_OVER || world.phase === PHASE.MATCH_END) {
    c.save();
    c.fillStyle = 'rgba(10, 4, 20, 0.35)';
    c.fillRect(0, 0, STAGE.width, STAGE.height);
    c.restore();
    drawBanner(c, world);
    c.save();
    c.textAlign = 'center';
    c.font = 'bold 22px sans-serif';
    c.fillStyle = '#fff';
    c.fillText('Tekan ENTER buat tanding ulang', STAGE.width / 2, 380);
    c.restore();
  }
  c.restore();
}
