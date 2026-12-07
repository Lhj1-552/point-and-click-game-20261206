// The renderer: one painted scene, drawn fresh every frame on a 1280x720
// logical canvas that scales to the window. Dusk sky, sea, the lighthouse,
// the cottage, Mara and Bram, the hotspot glow, the dialogue panel and the
// inventory strip — all drawn with canvas shapes, no image files.

import {
  DIALOGUE,
  FIELD,
  HOTSPOTS,
  INVENTORY_BAR,
  ITEM_KEY,
  ITEM_LANTERN,
  ITEM_LETTER,
  ITEM_OIL,
  ITEM_INFO,
  NPC,
  OBJECTIVES,
  PALETTE,
  PLAYER,
} from './config.js';
import { visibleText } from './dialogue.js';
import { slotRect } from './world.js';
import { puzzleStage } from './puzzles.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  // ---- sky, sea and ground -------------------------------------------------

  function drawSky(world) {
    const g = ctx.createLinearGradient(0, 0, 0, 400);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.6, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 400);
    // Stars, twinkling with the seeded phase.
    for (const star of world.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 0.7 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#f5edd8';
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;
    // A low moon over the sea.
    ctx.fillStyle = '#f2e7c8';
    ellipse(ctx, 205, 118, 34, 34);
    ctx.fillStyle = PALETTE.skyTop;
    ellipse(ctx, 218, 110, 30, 30);
  }

  function drawSea(world) {
    const g = ctx.createLinearGradient(0, 400, 0, 500);
    g.addColorStop(0, PALETTE.seaLight);
    g.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 400, FIELD.width, 100);
    // Moonlight on the water.
    ctx.fillStyle = 'rgba(242, 231, 200, 0.25)';
    for (let i = 0; i < 5; i += 1) {
      const w = 60 + i * 26;
      const y = 414 + i * 14;
      const shift = Math.sin(world.time * 0.8 + i) * 8;
      ctx.fillRect(205 - w / 2 + shift, y, w, 3);
    }
    // A small ship, far out, waiting for the light.
    ctx.fillStyle = '#141a26';
    const shipX = 760 + Math.sin(world.time * 0.1) * 6;
    ctx.fillRect(shipX, 428, 54, 8);
    ctx.fillRect(shipX + 22, 412, 5, 18);
    ctx.beginPath();
    ctx.moveTo(shipX + 27, 412);
    ctx.lineTo(shipX + 44, 426);
    ctx.lineTo(shipX + 27, 426);
    ctx.closePath();
    ctx.fill();
    // Wave lines, drifting with the seeded phase.
    ctx.strokeStyle = 'rgba(210, 230, 240, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const y = 452 + i * 11;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + world.time * 1.2 + i * 1.7) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawGround(world) {
    // Cliff-top grass.
    const g = ctx.createLinearGradient(0, 480, 0, 660);
    g.addColorStop(0, PALETTE.grass);
    g.addColorStop(0.55, '#5d5340');
    g.addColorStop(1, PALETTE.rockDark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 480, FIELD.width, 180);
    // The worn path Mara walks.
    ctx.fillStyle = PALETTE.path;
    ctx.beginPath();
    ctx.moveTo(0, 660);
    ctx.lineTo(0, 596);
    ctx.bezierCurveTo(400, 580, 800, 612, FIELD.width, 592);
    ctx.lineTo(FIELD.width, 660);
    ctx.closePath();
    ctx.fill();
    // Path stones.
    ctx.fillStyle = 'rgba(220, 205, 180, 0.35)';
    for (let i = 0; i < 14; i += 1) {
      const x = 40 + i * 90;
      const y = 616 + Math.sin(i * 2.3) * 10;
      ellipse(ctx, x, y, 16, 6);
    }
    // Rocks and grass tufts.
    ctx.fillStyle = PALETTE.rock;
    ellipse(ctx, 90, 560, 26, 14);
    ellipse(ctx, 1240, 545, 30, 16);
    ctx.strokeStyle = '#5d7346';
    ctx.lineWidth = 2;
    for (const [x, y] of [[140, 540], [560, 555], [880, 548], [1180, 560]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y - 12);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1, y - 14);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 5, y - 11);
      ctx.stroke();
    }
  }

  // ---- the lighthouse ------------------------------------------------------

  function drawLighthouse(world) {
    const lit = world.flags.lampLit;
    // The beam, sweeping when the lamp burns.
    if (lit) {
      const cx = 1120;
      const cy = 150;
      const angle = world.beamAngle;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const beam = ctx.createLinearGradient(0, 0, 620, 0);
      beam.addColorStop(0, 'rgba(255, 233, 168, 0.45)');
      beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(620, -70);
      ctx.lineTo(620, 70);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Tower, tapering, with a red band.
    ctx.fillStyle = PALETTE.tower;
    ctx.beginPath();
    ctx.moveTo(1078, 600);
    ctx.lineTo(1096, 170);
    ctx.lineTo(1144, 170);
    ctx.lineTo(1162, 600);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.towerBand;
    ctx.fillRect(1086, 330, 68, 26);
    ctx.fillRect(1090, 470, 60, 22);
    // Gallery rail.
    ctx.fillStyle = '#3a3230';
    ctx.fillRect(1088, 158, 64, 12);
    for (let i = 0; i < 6; i += 1) ctx.fillRect(1092 + i * 11, 138, 3, 20);
    // Lamp room: dark until lit, then warm and glowing.
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(1096, 100, 48, 58);
    ctx.fillStyle = lit ? PALETTE.lampLit : PALETTE.lampDark;
    ctx.fillRect(1102, 108, 36, 42);
    ctx.strokeStyle = '#2c3440';
    ctx.lineWidth = 3;
    ctx.strokeRect(1102, 108, 36, 42);
    ctx.beginPath();
    ctx.moveTo(1102, 118);
    ctx.lineTo(1138, 118);
    ctx.moveTo(1102, 138);
    ctx.lineTo(1138, 138);
    ctx.stroke();
    if (lit) {
      const glow = ctx.createRadialGradient(1120, 129, 4, 1120, 129, 90);
      glow.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
      glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(1030, 39, 180, 180);
    }
    // Cap and lightning rod.
    ctx.fillStyle = '#a03d2d';
    ctx.beginPath();
    ctx.moveTo(1092, 100);
    ctx.lineTo(1148, 100);
    ctx.lineTo(1120, 78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3230';
    ctx.fillRect(1118, 62, 4, 18);
    // The lighthouse door Bram waits beside.
    ctx.fillStyle = PALETTE.cottageDoor;
    roundRectPath(ctx, 1152, 540, 46, 60, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(1190, 568, 5, 5);
  }

  // ---- the cottage ----------------------------------------------------------

  function drawCottage(world) {
    const lit = true; // The cottage window is always warm.
    // Chimney with slow smoke.
    ctx.fillStyle = '#8a7a68';
    ctx.fillRect(392, 386, 26, 56);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    for (let i = 0; i < 4; i += 1) {
      const t = (world.time * 0.25 + i * 0.25) % 1;
      const r = 4 + t * 10;
      ctx.globalAlpha = 0.5 * (1 - t);
      ellipse(ctx, 405 + Math.sin(world.time + i) * 6 + t * 18, 380 - t * 46, r, r * 0.7);
    }
    ctx.globalAlpha = 1;
    // Walls and roof.
    ctx.fillStyle = PALETTE.cottageWall;
    ctx.fillRect(160, 440, 300, 160);
    ctx.fillStyle = PALETTE.cottageRoof;
    ctx.beginPath();
    ctx.moveTo(140, 444);
    ctx.lineTo(310, 372);
    ctx.lineTo(480, 444);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(180 + i * 58, 410 + Math.abs(i - 2) * -8, 4, 30);
    }
    // Window, warm with the kettle inside.
    ctx.fillStyle = '#3a2c20';
    ctx.fillRect(192, 448, 80, 74);
    ctx.fillStyle = lit ? PALETTE.windowGlow : '#2c3440';
    ctx.fillRect(198, 454, 68, 62);
    ctx.strokeStyle = '#3a2c20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(232, 454);
    ctx.lineTo(232, 516);
    ctx.moveTo(198, 485);
    ctx.lineTo(266, 485);
    ctx.stroke();
    // A cat asleep on the sill, in silhouette.
    ctx.fillStyle = '#2e2620';
    ellipse(ctx, 250, 512, 12, 7);
    ellipse(ctx, 240, 505, 6, 6);
    // Door, bolted, with the worn doormat before it.
    ctx.fillStyle = PALETTE.cottageDoor;
    roundRectPath(ctx, 296, 452, 88, 148, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(372, 522, 6, 6);
    ctx.fillStyle = '#8a6f4d';
    roundRectPath(ctx, 288, 576, 104, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#6b5638';
    ctx.lineWidth = 2;
    ctx.strokeRect(296, 582, 88, 16);
    // The sea-chest by the wall, locked until the key turns.
    const open = world.flags.chestOpen;
    ctx.fillStyle = '#6b4a2f';
    roundRectPath(ctx, 452, 528, 108, 72, 8);
    ctx.fill();
    ctx.fillStyle = '#54371f';
    ctx.fillRect(452, 528, 108, 22);
    ctx.fillStyle = open ? PALETTE.gold : '#2e2620';
    ctx.fillRect(500, 552, 12, 14);
    if (open) {
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath();
      ctx.moveTo(452, 528);
      ctx.lineTo(560, 528);
      ctx.lineTo(548, 500);
      ctx.lineTo(464, 500);
      ctx.closePath();
      ctx.fill();
    }
    // Rope coils and a bucket by the chest.
    ctx.strokeStyle = '#a08a68';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(440, 592, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(440, 592, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawSignpostAndGull(world) {
    // The weathered signpost.
    ctx.fillStyle = '#5d4a34';
    ctx.fillRect(620, 500, 8, 104);
    ctx.fillStyle = '#7a6248';
    ctx.fillRect(596, 506, 56, 20);
    ctx.fillRect(600, 532, 48, 16);
    ctx.fillStyle = '#2e2620';
    ctx.font = '11px ' + 'system-ui, sans-serif';
    ctx.fillText('HARROW', 600, 520);
    ctx.fillText('POINT', 604, 544);
    // A gull on the rock, and its friends circling out to sea.
    ctx.fillStyle = '#e8e4da';
    ellipse(ctx, 710, 552, 18, 10);
    ellipse(ctx, 696, 544, 8, 8);
    ctx.fillStyle = '#d88a3a';
    ctx.beginPath();
    ctx.moveTo(688, 544);
    ctx.lineTo(680, 547);
    ctx.lineTo(688, 549);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 228, 218, 0.8)';
    ctx.lineWidth = 2;
    for (const gull of world.gulls) {
      const gx = gull.x + Math.sin(world.time * gull.speed + gull.phase) * 40;
      const gy = gull.y + Math.cos(world.time * gull.speed * 0.8 + gull.phase) * 12;
      const flap = Math.sin(world.time * 6 + gull.phase) * 6;
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy - flap);
      ctx.quadraticCurveTo(gx, gy + 3, gx + 10, gy - flap);
      ctx.stroke();
    }
    // The rock the gull sits on.
    ctx.fillStyle = PALETTE.rock;
    ellipse(ctx, 710, 596, 46, 14);
  }

  // ---- people ----------------------------------------------------------------

  function drawMara(world) {
    const p = world.player;
    const bob = p.walking ? Math.abs(Math.sin(p.bob)) * 4 : Math.sin(world.time * 2) * 1.5;
    const x = p.x;
    const feet = FIELD.groundY;
    const hip = feet - 46 + bob;
    // Legs, stepping when she walks.
    ctx.strokeStyle = '#232a36';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const swing = p.walking ? Math.sin(p.bob) * 12 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 4, hip);
    ctx.lineTo(x - 6 + swing, feet);
    ctx.moveTo(x + 4, hip);
    ctx.lineTo(x + 6 - swing, feet);
    ctx.stroke();
    // Coat.
    ctx.fillStyle = PALETTE.playerCoat;
    ctx.beginPath();
    ctx.moveTo(x - 16, hip + 6);
    ctx.lineTo(x - 12, hip - 34);
    ctx.lineTo(x + 12, hip - 34);
    ctx.lineTo(x + 16, hip + 6);
    ctx.closePath();
    ctx.fill();
    // Arms, one holding her lantern low.
    ctx.strokeStyle = PALETTE.playerCoat;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 10, hip - 30);
    ctx.lineTo(x - 18, hip - 8);
    ctx.moveTo(x + 10, hip - 30);
    ctx.lineTo(x + 18 * p.facing, hip - 6);
    ctx.stroke();
    // Her lantern, glowing at her side.
    const lx = x + 20 * p.facing;
    const ly = hip - 2;
    ctx.fillStyle = '#2c3440';
    ctx.fillRect(lx - 5, ly - 8, 10, 14);
    ctx.fillStyle = PALETTE.windowGlow;
    ctx.fillRect(lx - 3, ly - 5, 6, 8);
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
    glow.addColorStop(0, 'rgba(255, 207, 125, 0.5)');
    glow.addColorStop(1, 'rgba(255, 207, 125, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 26, ly - 26, 52, 52);
    // Head, hair, and the red scarf she reads by.
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, x, hip - 44, 10, 11);
    ctx.fillStyle = '#3a2c22';
    ctx.beginPath();
    ctx.arc(x, hip - 47, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 10, hip - 48, 5, 16);
    ctx.fillStyle = PALETTE.playerScarf;
    ctx.fillRect(x - 9, hip - 36, 18, 6);
    ctx.beginPath();
    ctx.moveTo(x + 8 * p.facing, hip - 32);
    ctx.lineTo(x + 22 * p.facing + Math.sin(world.time * 3) * 3, hip - 22);
    ctx.lineTo(x + 8 * p.facing, hip - 26);
    ctx.closePath();
    ctx.fill();
  }

  function drawBram(world) {
    const x = NPC.x;
    const feet = NPC.y;
    const sway = Math.sin(world.time * 1.2) * 1.5;
    // Long blue coat and boots.
    ctx.fillStyle = PALETTE.npcCoat;
    ctx.beginPath();
    ctx.moveTo(x - 20, feet);
    ctx.lineTo(x - 16, feet - 62);
    ctx.lineTo(x + 16, feet - 62);
    ctx.lineTo(x + 20, feet);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#232a36';
    ctx.fillRect(x - 18, feet - 6, 14, 6);
    ctx.fillRect(x + 4, feet - 6, 14, 6);
    // Arms, one resting on his staff.
    ctx.strokeStyle = PALETTE.npcCoat;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, feet - 56);
    ctx.lineTo(x - 24, feet - 26);
    ctx.moveTo(x + 14, feet - 56);
    ctx.lineTo(x + 22, feet - 34);
    ctx.stroke();
    // His staff, planted in the path.
    ctx.strokeStyle = '#5d4a34';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 24, feet - 6);
    ctx.lineTo(x + 24, feet - 96);
    ctx.stroke();
    ctx.fillStyle = PALETTE.windowGlow;
    ellipse(ctx, x + 24, feet - 100, 5, 5);
    // Beard, face and wide-brim hat.
    ctx.fillStyle = PALETTE.npcBeard;
    ctx.beginPath();
    ctx.moveTo(x - 9, feet - 74);
    ctx.lineTo(x + 9, feet - 74);
    ctx.lineTo(x, feet - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, x, feet - 80, 10, 11);
    ctx.fillStyle = PALETTE.npcBeard;
    ctx.beginPath();
    ctx.arc(x, feet - 84, 10, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e4a6b';
    ctx.beginPath();
    ctx.ellipse(x, feet - 86 + sway * 0.2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 9, feet - 100, 18, 12);
  }

  // ---- hotspots, dialogue, inventory ------------------------------------------

  function drawHotspots(world) {
    const pulse = 0.5 + 0.5 * Math.sin(world.time * 2.4);
    for (const hotspot of HOTSPOTS) {
      const hovered = world.hover.hotspot === hotspot;
      ctx.strokeStyle = hovered ? PALETTE.gold : `rgba(242, 201, 76, ${0.25 + pulse * 0.3})`;
      ctx.lineWidth = hovered ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -world.time * 12;
      roundRectPath(ctx, hotspot.x - 4, hotspot.y - 4, hotspot.w + 8, hotspot.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      if (hovered) {
        // A hand icon above the hotspot, saying it can be used.
        const cx = hotspot.x + hotspot.w / 2;
        const cy = hotspot.y - 18;
        ctx.fillStyle = PALETTE.gold;
        ellipse(ctx, cx, cy, 11, 11);
        ctx.fillStyle = '#1b2340';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✋', cx, cy + 5);
        ctx.textAlign = 'left';
      }
    }
    // The hover label, following the mouse.
    const hovered = world.hover.hotspot;
    if (hovered) {
      ctx.font = '15px ' + 'system-ui, sans-serif';
      const label = hovered.label;
      const w = ctx.measureText(label).width + 20;
      let lx = Math.min(world.hover.x + 14, FIELD.width - w - 8);
      let ly = Math.max(world.hover.y - 34, 8);
      ctx.fillStyle = 'rgba(16, 18, 32, 0.92)';
      roundRectPath(ctx, lx, ly, w, 26, 6);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(label, lx + 10, ly + 18);
    }
  }

  function drawDialogue(world) {
    const d = world.dialogue;
    if (!d.active) return;
    ctx.fillStyle = PALETTE.panel;
    roundRectPath(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.width, DIALOGUE.height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '19px Georgia, serif';
    wrapText(visibleText(d), DIALOGUE.x + 22, DIALOGUE.y + 32, DIALOGUE.width - 44, 26);
    if (d.done) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(d.queue.length > 0 ? 'click to continue ▼' : 'click to close ✕', DIALOGUE.x + DIALOGUE.width - 150, DIALOGUE.y + DIALOGUE.height - 12);
    }
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let ly = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, ly);
        line = word;
        ly += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, ly);
  }

  function drawItemIcon(itemId, x, y, size) {
    const s = size / 48;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (itemId === ITEM_LANTERN) {
      ctx.fillStyle = '#2c3440';
      ctx.beginPath();
      ctx.arc(24, 12, 8, Math.PI, 0);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2c3440';
      ctx.fillStyle = '#3a4456';
      roundRectPath(ctx, 14, 14, 20, 26, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.windowGlow;
      roundRectPath(ctx, 18, 19, 12, 16, 3);
      ctx.fill();
    } else if (itemId === ITEM_LETTER) {
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(12, 8, 24, 30);
      ctx.fillStyle = '#c9b896';
      ctx.beginPath();
      ctx.moveTo(12, 8);
      ctx.lineTo(36, 8);
      ctx.lineTo(24, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a7a5c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(17, 28);
      ctx.lineTo(31, 28);
      ctx.moveTo(17, 33);
      ctx.lineTo(28, 33);
      ctx.stroke();
    } else if (itemId === ITEM_KEY) {
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(16, 16, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(23, 21);
      ctx.lineTo(38, 36);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(33, 31);
      ctx.lineTo(38, 26);
      ctx.moveTo(36, 34);
      ctx.lineTo(41, 29);
      ctx.stroke();
    } else if (itemId === ITEM_OIL) {
      ctx.fillStyle = '#7a6248';
      roundRectPath(ctx, 12, 18, 22, 22, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(30, 22);
      ctx.lineTo(40, 12);
      ctx.lineTo(44, 16);
      ctx.lineTo(34, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d4a34';
      ctx.fillRect(16, 12, 10, 8);
      ctx.fillStyle = PALETTE.windowGlow;
      ellipse(ctx, 42, 14, 3, 3);
    }
    ctx.restore();
  }

  function drawInventory(world) {
    ctx.fillStyle = 'rgba(12, 14, 26, 0.94)';
    ctx.fillRect(INVENTORY_BAR.x, INVENTORY_BAR.y, INVENTORY_BAR.width, INVENTORY_BAR.height);
    ctx.fillStyle = PALETTE.panelBorder;
    ctx.fillRect(0, INVENTORY_BAR.y, FIELD.width, 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('INVENTORY — click an item, then click where to use it', 24, INVENTORY_BAR.y + 36);
    for (let i = 0; i < 8; i += 1) {
      const r = slotRect(i);
      const itemId = world.inventory.items[i];
      const selected = itemId && world.inventory.selected === itemId;
      const hovered = world.hover.slot === i;
      ctx.fillStyle = selected ? 'rgba(242, 201, 76, 0.25)' : 'rgba(255, 255, 255, 0.06)';
      roundRectPath(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : hovered ? PALETTE.muted : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.stroke();
      if (itemId) drawItemIcon(itemId, r.x, r.y, r.w);
    }
    // The name of the item under the mouse.
    const hoveredSlot = world.hover.slot;
    if (hoveredSlot >= 0 && world.inventory.items[hoveredSlot]) {
      const itemId = world.inventory.items[hoveredSlot];
      ctx.fillStyle = PALETTE.text;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(ITEM_INFO[itemId].name, 1050, INVENTORY_BAR.y + 36);
    }
    // A selected item follows the mouse, so the player always sees what they hold.
    if (world.inventory.selected) {
      drawItemIcon(world.inventory.selected, world.hover.x - 20, world.hover.y - 20, 40);
    }
  }

  function drawObjective(world) {
    const stage = puzzleStage(world);
    ctx.fillStyle = 'rgba(16, 18, 32, 0.8)';
    roundRectPath(ctx, 20, 16, 460, 34, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('GOAL', 34, 38);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(OBJECTIVES[stage], 84, 38);
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(10, 12, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 150);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A POINT-AND-CLICK ADVENTURE', FIELD.width / 2, 52);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText("The Keeper's Light", FIELD.width / 2, 108);
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('The lamp is out, the ships are waiting, and the night is yours to fix.', FIELD.width / 2, 136);
    ctx.textAlign = 'left';
    const blink = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = blink;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click anywhere to begin', FIELD.width / 2, 176);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  function drawWin(world) {
    ctx.fillStyle = 'rgba(10, 12, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, 120);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The light is back.', FIELD.width / 2, 62);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Three ships turn for home. Click anywhere to play again.', FIELD.width / 2, 96);
    ctx.textAlign = 'left';
  }

  function draw(world, screen) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(world);
    drawSea(world);
    drawGround(world);
    drawCottage(world);
    drawLighthouse(world);
    drawSignpostAndGull(world);
    drawBram(world);
    drawMara(world);
    drawHotspots(world);
    drawObjective(world);
    drawInventory(world);
    drawDialogue(world);
    if (screen === SCREEN_TITLE) drawTitle(world);
    if (world.flags.won) drawWin(world);
  }

  return { draw, drawItemIcon };
}
