const W = 420, H = 740;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');

const PHYS = {
  jumpVy: -14.2,
  gravity: 0.48,
  moveAccel: 0.86,
  maxVx: 7.2,
  friction: 0.86,
  size: 58,
  camLine: 0.44
};



const ASSETS = {
  jingliu: 'assets/jingliu.png',
  luocha: 'assets/luocha.png',
  foe0:'assets/monster1.png', foe1:'assets/monster2.png', foe2:'assets/roar.png'
};

const sprites = {};
const fallbackMonsters = [];

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { console.warn('加载失败:', src); resolve(null); };
    img.src = src;
  });
}

function makeFallbackMonster(index) {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 96;
  const g = c.getContext('2d');
  const colors = ['#2a2422', '#1e2a36'];
  const eyeColors = ['#ff8a5a', '#6ad4ff'];
  g.fillStyle = colors[index] || colors[0];
  g.beginPath();
  g.moveTo(16, 82);
  g.quadraticCurveTo(8, 48, 30, 32);
  g.lineTo(26, 12); g.lineTo(42, 26);
  g.quadraticCurveTo(56, 16, 72, 30);
  g.lineTo(88, 18); g.lineTo(80, 48);
  g.quadraticCurveTo(90, 66, 78, 82);
  g.closePath();
  g.fill();
  g.fillStyle = eyeColors[index] || eyeColors[0];
  g.beginPath();
  g.arc(40, 44, 4.5, 0, Math.PI * 2);
  g.arc(60, 44, 4.5, 0, Math.PI * 2);
  g.fill();
  return c;
}

function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function mixRGB(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t))
  ];
}
function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

async function preloadAll() {
  fallbackMonsters.push(makeFallbackMonster(0), makeFallbackMonster(1));
  for (const [key, src] of Object.entries(ASSETS)) {
    const img = await loadImage(src);
    if (img) sprites[key] = img;
  }
}

function getThemeColors() {
  if (G.char === 'jingliu') return { main: [120, 215, 255], sub: [200, 240, 255] };
  return { main: [245, 215, 120], sub: [140, 235, 185] };
}

function addLandParticles(x, y) {
  const cols = getThemeColors();
  for (let i = 0; i < 9; i++) {
    G.particles.push({
      x: x + rand(-16, 16),
      y: y + rand(-3, 3),
      vx: rand(-2.2, 2.2),
      vy: rand(-2.8, -0.5),
      life: rand(18, 34),
      maxLife: 34,
      size: rand(1.5, 3.4),
      color: i % 2 ? cols.main : cols.sub,
      shape: i % 3 === 0 ? 'diamond' : 'dot'
    });
  }
}

function addBreakParticles(x, y) {
  for (let i = 0; i < 16; i++) {
    G.particles.push({
      x: x + rand(-22, 22),
      y: y + rand(-4, 4),
      vx: rand(-3.2, 3.2),
      vy: rand(-4.5, -1),
      life: rand(20, 38),
      maxLife: 38,
      size: rand(2, 4.5),
      color: i % 2 ? [150, 130, 100] : [90, 80, 65],
      shape: i % 3 === 0 ? 'diamond' : 'dot'
    });
  }
}

function addHitParticles(x, y) {
  for (let i = 0; i < 14; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = rand(1.5, 4.5);
    G.particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 1,
      life: rand(16, 30),
      maxLife: 30,
      size: rand(2, 4),
      color: i % 2 ? [255, 150, 90] : [255, 210, 130],
      shape: 'dot'
    });
  }
}

function showFloatText(x, y, text, color) {
  G.floatTexts.push({ x, y, text, color, life: 48, maxLife: 48 });
}

function draw() {
  const heat = [0,1,0,0.2,0.8,0.6][zone()];
  ctx.save();
  if (G.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  drawBackground(heat);
  decor(); drawPlatforms(heat);
  drawPickups(); markers();
  drawMonsters(heat);
  drawParticles();
  drawPlayer(heat);
  drawFloatTexts(); overlay();
  ctx.restore();
}

function drawBackground(heat) {
  const topC = mixRGB([8, 18, 20], [30, 10, 12], heat);
  const midC = mixRGB([6, 13, 15], [22, 7, 9], heat);
  const botC = mixRGB([3, 7, 9], [13, 4, 5], heat);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgb(' + topC.join(',') + ')');
  grad.addColorStop(0.55, 'rgb(' + midC.join(',') + ')');
  grad.addColorStop(1, 'rgb(' + botC.join(',') + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const scroll = -G.camY;
  const lightC = mixRGB([100, 215, 185], [245, 145, 85], heat);

  ctx.save();
  const leftGrad = ctx.createLinearGradient(0, 0, 58, 0);
  leftGrad.addColorStop(0, rgba(mixRGB([26, 52, 46], [58, 30, 22], heat), 0.65));
  leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 58, H);

  const rightGrad = ctx.createLinearGradient(W, 0, W - 58, 0);
  rightGrad.addColorStop(0, rgba(mixRGB([26, 52, 46], [58, 30, 22], heat), 0.65));
  rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(W - 58, 0, 58, H);

  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  const jointOff = ((scroll * 0.22) % 96 + 96) % 96;
  for (let y = jointOff - 96; y < H + 96; y += 96) {
    ctx.beginPath();
    ctx.moveTo(0, y); ctx.lineTo(48, y);
    ctx.moveTo(W, y); ctx.lineTo(W - 48, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 5; i++) {
    const x = 76 + i * 68;
    ctx.fillStyle = rgba(mixRGB([40, 80, 72], [90, 50, 38], heat), 0.45);
    ctx.fillRect(x, 0, 10, H);
  }
  ctx.restore();

  const ringOff = ((scroll * 0.35) % 170 + 170) % 170;
  ctx.save();
  ctx.lineWidth = 1.5;
  for (let y = ringOff - 170; y < H + 170; y += 170) {
    ctx.strokeStyle = rgba(lightC, 0.12);
    ctx.beginPath();
    ctx.ellipse(W / 2, y, W * 0.49, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(W / 2, y + 10, W * 0.46, 24, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  const chainOff = scroll * 0.55;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const cx = 46 + i * 82 + Math.sin(i * 2.1) * 12;
    const period = 250;
    const cy = ((i * 91 + chainOff) % period + period) % period - 70;
    ctx.strokeStyle = 'rgba(24,42,38,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 70);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = rgba(mixRGB([62, 96, 86], [120, 74, 52], heat), 0.35);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy - k * 14, 3.2, 6.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 26; i++) {
    const seed = i * 137.13;
    const px = (Math.sin(seed) * 0.5 + 0.5) * W;
    const py = (((seed * 3.7 + scroll * (0.25 + (i % 3) * 0.12)) % (H + 80)) + H + 80) % (H + 80) - 40;
    const tw = 0.4 + 0.6 * Math.sin(G.frame * 0.03 + i);
    const r = 1 + (i % 3) * 0.6;
    ctx.fillStyle = rgba(lightC, 0.10 + 0.18 * tw);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawPlatforms(heat) {
  const topC = mixRGB([42, 78, 68], [86, 48, 36], heat);
  const botC = mixRGB([16, 32, 28], [36, 16, 12], heat);
  const glowC = mixRGB([106, 212, 184], [232, 154, 106], heat);

  for (let i = 0; i < G.platforms.length; i++) {
    const pl = G.platforms[i];
    const sy = pl.y - G.camY;
    if (sy < -50 || sy > H + 60) continue;

    if (pl.off || pl.broken) continue; if (pl.type === 'floor') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(pl.x + 6, sy + pl.h, pl.w - 12, 6);
      const pg = ctx.createLinearGradient(0, sy, 0, sy + pl.h);
      pg.addColorStop(0, 'rgb(' + topC.join(',') + ')');
      pg.addColorStop(0.45, 'rgb(' + botC.map((v, k) => Math.round(lerp(v, topC[k], 0.35))).join(',') + ')');
      pg.addColorStop(1, 'rgb(' + botC.join(',') + ')');
      ctx.fillStyle = pg;
      ctx.fillRect(pl.x, sy, pl.w, pl.h);
      ctx.fillStyle = 'rgb(' + glowC.join(',') + ')';
      ctx.fillRect(pl.x + 2, sy, pl.w - 4, 3);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      for (let bx = pl.x + 32; bx < pl.x + pl.w - 6; bx += 34) {
        ctx.beginPath();
        ctx.moveTo(bx, sy + 3);
        ctx.lineTo(bx, sy + pl.h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(pl.x + 4, sy + pl.h * 0.55);
      ctx.lineTo(pl.x + pl.w - 4, sy + pl.h * 0.55);
      ctx.stroke();
      const dotColor = rgba(glowC, 0.75);
      for (let k = 0; k < 7; k++) {
        const fx = pl.x + 18 + ((pl.seed * 97 + k * 43) % (pl.w - 36));
        ctx.fillStyle = dotColor;
        ctx.fillRect(fx, sy + 7, 5, 2);
        ctx.fillRect(fx + 1, sy + 11, 3, 2);
      }
      ctx.fillStyle = 'rgb(' + botC.join(',') + ')';
      ctx.fillRect(pl.x - 2, sy - 18, 7, 18);
      ctx.fillRect(pl.x + pl.w - 5, sy - 18, 7, 18);
      ctx.fillStyle = 'rgb(' + glowC.join(',') + ')';
      ctx.fillRect(pl.x - 2, sy - 20, 7, 3);
      ctx.fillRect(pl.x + pl.w - 5, sy - 20, 7, 3);
      ctx.strokeStyle = 'rgba(30,52,46,0.65)';
      ctx.lineWidth = 2;
      for (let c = 0; c < 2; c++) {
        const cx = c === 0 ? pl.x + 4 : pl.x + pl.w - 4;
        ctx.beginPath();
        ctx.moveTo(cx, sy + pl.h);
        ctx.lineTo(cx, sy + pl.h + 24);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, sy + pl.h + 27, 3.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const fragile = pl.type === 'fragile';
      const fTop = fragile ? mixRGB([60, 48, 40], [110, 60, 44], heat) : topC;
      const fBot = fragile ? mixRGB([24, 18, 14], [50, 24, 16], heat) : botC;
      const fGlow = fragile ? [210, 90, 60] : glowC;

      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(pl.x + 4, sy + pl.h, pl.w - 8, 4);

      const pg = ctx.createLinearGradient(0, sy, 0, sy + pl.h);
      pg.addColorStop(0, 'rgb(' + fTop.join(',') + ')');
      pg.addColorStop(0.5, 'rgb(' + fBot.map((v, k) => Math.round(lerp(v, fTop[k], 0.25))).join(',') + ')');
      pg.addColorStop(1, 'rgb(' + fBot.join(',') + ')');
      ctx.fillStyle = pg;
      ctx.fillRect(pl.x, sy, pl.w, pl.h);

      ctx.fillStyle = 'rgb(' + fGlow.join(',') + ')';
      ctx.fillRect(pl.x + 2, sy, pl.w - 4, 2);

      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      for (let k = 0; k < 2; k++) {
        const lx = pl.x + 8 + ((pl.seed * 80 + k * 23) % (pl.w - 18));
        ctx.beginPath();
        ctx.moveTo(lx, sy + 4);
        ctx.lineTo(lx + 3, sy + pl.h - 2);
        ctx.stroke();
      }

      if (fragile) {
        ctx.strokeStyle = 'rgba(200,80,50,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pl.x + 10, sy + 3);
        ctx.lineTo(pl.x + pl.w * 0.4, sy + pl.h - 3);
        ctx.moveTo(pl.x + pl.w * 0.6, sy + 3);
        ctx.lineTo(pl.x + pl.w - 10, sy + pl.h - 3);
        ctx.stroke();
      }

      if (pl.seed > 0.78 && !fragile) {
        ctx.strokeStyle = 'rgba(30,52,46,0.5)';
        ctx.lineWidth = 1.5;
        const cx = pl.x + pl.w * 0.75;
        ctx.beginPath();
        ctx.moveTo(cx, sy + pl.h);
        ctx.lineTo(cx, sy + pl.h + 13);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, sy + pl.h + 15, 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawPickups() {
  for (let i = 0; i < G.pickups.length; i++) {
    const pk = G.pickups[i];
    if(pk.pl.off) continue; const sy = pk.y - G.camY;
    if (sy < -40 || sy > H + 40) continue;
    const bob = Math.sin(G.frame * 0.07 + pk.phase) * 3;
    const cx = pk.x;
    const cy = sy + bob;

    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    glow.addColorStop(0, 'rgba(245,215,120,0.35)');
    glow.addColorStop(1, 'rgba(245,215,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = pk.pass ? '#55efbd' : '#f5d778';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.fillStyle = '#fff4c2';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();

    ctx.strokeStyle = 'rgba(245,215,120,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 15 + Math.sin(G.frame * 0.1 + pk.phase) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Local sprite coordinates. Mask the starfield only while drawing the supplied card.
function paintFoe(g,sp,kind,x,feet){
  g.save();
  g.translate(x,feet);
  if(kind===2){
    g.scale(.072,.072);g.translate(-500,-928);
    g.clip(new Path2D('M75 916L120 821 185 708 178 789 247 710 257 753 325 619 252 634 238 700 192 596 184 650 209 678 169 662 155 683 166 718 123 693 111 724 89 676 109 643 130 634 118 610 150 540 135 473 143 428 216 368 217 313 319 128 366 156 372 195 400 161 470 64 518 58 558 100 566 95 646 119 664 138 744 86 776 89 776 124 721 215 744 305 771 325 807 185 814 278 854 345 892 244 900 358 892 437 918 489 913 529 871 620 845 578 853 645 826 731 855 707 906 821 940 919 850 894 840 927 789 899 712 908 673 730 660 773 687 734 667 650 612 585 565 508 536 540 526 584 474 602 443 525 435 566 414 582 443 676 314 835 306 894 246 902 228 879 162 925 166 902Z M310 455L348 421 338 385 371 333 448 377 469 440 427 423Z M557 381L635 395 614 433 578 397Z M705 363L731 376 715 431 713 463 746 486 749 558 705 589 660 480Z'),'evenodd');
    g.drawImage(sp,0,0,1000,1000);
  }else if(kind===1){
    g.drawImage(sp,-37,-84,74,100);
  }else g.drawImage(sp,-22,-64,44,64);
  g.restore();
}
function drawMonsters(heat) {
  for (let i = 0; i < G.monsters.length; i++) {
    const m = G.monsters[i];
    const baseY = m.hoverY - G.camY;
    if (baseY < -110 || baseY > H + 120) continue;

    const gx = m.x + m.w / 2;
    const glow = ctx.createRadialGradient(gx, baseY, 2, gx, baseY, 34);
    glow.addColorStop(0, 'rgba(255,90,60,0.18)');
    glow.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, baseY, 34, 0, Math.PI * 2);
    ctx.fill();

    const sp = sprites["foe"+m.kind] || fallbackMonsters[m.kind%2];
    if (!sp) continue;

    const bob = Math.sin(G.frame * 0.09 + m.phase) * 2.2;
    ctx.save();
    if (m.dir > 0) {
      ctx.translate(gx, 0);
      ctx.scale(-1, 1);
      ctx.translate(-gx, 0);
    }
    paintFoe(ctx,sp,m.kind,gx,baseY+bob);
    ctx.restore();
  }
}

function drawPlayer(heat) {
  const p = G.player;
  const sp = sprites[G.char];
  const sy = p.y - G.camY;
  const centerX = p.x + p.w / 2;
  const centerY = sy + p.h / 2;
  const cols = getThemeColors();

  const glow = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, 46);
  glow.addColorStop(0, rgba(cols.main, 0.18));
  glow.addColorStop(1, rgba(cols.main, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 46, 0, Math.PI * 2);
  ctx.fill();

  if (sp) {
    ctx.save();
    ctx.globalAlpha = G.invuln > 0 ? (0.55 + 0.35 * Math.sin(G.frame * 0.9)) : 1;
    const stretch = 1 + clamp(-p.vy * 0.006, -0.07, 0.10);
    ctx.translate(centerX, centerY);
    ctx.rotate(p.vx * .016); ctx.scale(1, stretch);
    const box = 58;
    const ratio = sp.width / sp.height;
    let dw, dh;
    if (ratio > 1) { dw = box; dh = box / ratio; }
    else { dh = box; dw = box * ratio; }
    ctx.drawImage(sp, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#1e3a34';
    ctx.fillRect(centerX - 20, centerY - 26, 40, 52);
    ctx.strokeStyle = '#6ad4b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(centerX - 20, centerY - 26, 40, 52);
    ctx.fillStyle = '#b8e0d4';
    ctx.font = '18px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(G.char === 'jingliu' ? '镜' : '罗', centerX, centerY);
  }

  if (G.shield || G.field) {
    ctx.strokeStyle = 'rgba(245,215,120,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245,215,120,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 43, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (G.invuln > 0) {
    ctx.strokeStyle = 'rgba(255,190,120,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles() {
  for (let i = 0; i < G.particles.length; i++) {
    const pt = G.particles[i];
    const sy = pt.y - G.camY;
    if (sy < -20 || sy > H + 20) continue;
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = 'rgba(' + pt.color[0] + ',' + pt.color[1] + ',' + pt.color[2] + ',' + (a * 0.85) + ')';
    if (pt.shape === 'diamond') {
      ctx.save();
      ctx.translate(pt.x, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, sy, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFloatTexts() {
  ctx.save();
  ctx.font = '13px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < G.floatTexts.length; i++) {
    const ft = G.floatTexts[i];
    const sy = ft.y - G.camY;
    const a = Math.max(0, ft.life / ft.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, sy);
  }
  ctx.restore();
}



function label(s,x,y,color='#fff1bc',size=13){
  ctx.save();ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';
  ctx.lineWidth=3;ctx.strokeStyle='#051214';ctx.strokeText(s,x,y);
  ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore();
}
function line(x,y,u,v,c,w=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
}
function decor(){
  const color=['#aa84ff','#ff773f','#79dfff','#58efbf','#ffb559','#ffeabb'][zone()];
  ctx.fillStyle=color+'14';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(210,190);
  ctx.rotate(G.frame*.00065);
  for(let i=0;i<36;i++){
    ctx.rotate(Math.PI/18);
    line(0,142,0,i%3?149:160,color+'49',2);
    if(i%6===0)ctx.strokeRect(-7,116,14,14);
  }
  for(const r of [138,154,164]){
    ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.strokeStyle=color+'38';ctx.stroke();
  }
  ctx.restore();
  // Layer-specific scenery, kept behind the platforms.
  ctx.save();
  ctx.strokeStyle=color+'30';ctx.fillStyle=color+'24';
  for(let i=0;i<7;i++){
    const y=((i*156-G.camY*.38)%1092)-170;
    for(const side of [0,1]){
      const x=side?420:0,d=side?-1:1;
      switch(zone()){
        case 0:
          line(x,y,x+d*34,y+90,color+'30',5);
          line(x,y+90,x+d*34,y,color+'30',5);break;
        case 1:case 2:
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.lineTo(x+d*(23+10*Math.sin(i)),y+(zone()===1?-44:119));
          ctx.lineTo(x,y+68);ctx.fill();break;
        case 3:
          ctx.strokeRect(x+d*8,y,d*22,96);ctx.strokeRect(x+d*14,y+7,d*10,82);break;
        case 4:case 5:
          for(let j=0;j<3;j++)line(x,y+j*16,x+d*26,y+j*16-24,color+'44',5);
      }
    }
  }
  ctx.restore();
  if(G.power){
    ctx.fillStyle='#05082555';ctx.fillRect(0,0,W,H);
    ctx.beginPath();ctx.arc(330,165,39,0,7);ctx.fillStyle='#99d6ffbb';ctx.fill();
  }
  if(G.alert>=50&&G.light!=null){ctx.fillStyle='#ffda7340';ctx.fillRect(G.light-24,0,48,H)}
  if(G.record){
    const y=base-G.record*gap-G.camY;
    ctx.setLineDash([6,5]);line(0,y,W,y,'#e2c687aa');ctx.setLineDash([]);
    label('纪录 '+G.record,369,y-6);
  }
  if(G.mode!=='endless'){
    const y=base-100*gap-G.camY;
    if(y>-50){
      const g=ctx.createLinearGradient(0,y-240,0,y);
      g.addColorStop(0,'#fff4b800');g.addColorStop(1,'#fff4b8dd');
      ctx.fillStyle=g;ctx.fillRect(70,y-240,280,240);
      label('幽 囚 狱 门',210,y-65,'#fff6ce',22);
    }
  }
}
function markers(){
  for(const a of G.platforms){
    const y=a.y-G.camY,x=a.x+a.w/2;
    if(y<0||y>780||a.broken)continue;
    if(a.off){label('封',x,y+4,'#a886b3');continue}
    if(a.used)continue;
    const tags={chain:'锁链',ice:'冰',fire:'炽',lift:'↕',seal:'封印',wheel:'轮钥',bird:'机巧鸟'};
    const c={fire:'#ff9363',ice:'#8bdfff',bird:'#ffdf84',seal:'#d6a5ff',lift:'#ffe594',chain:'#cbced9',wheel:'#ffc861'}[a.type];
    if(!c)continue;
    line(a.x,y,a.x+a.w,y,c,3);
    if(a.type==='bird'||a.type==='wheel'){
      ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-32,12,0,7);ctx.stroke();
      const d=a.type==='bird'?13*Math.sin(G.frame*.13):0;
      for(let i of [-1,1])line(x+i*8,y-32,x+i*26,y-36+d,c,3);
    }
    if(a.type==='chain'){
      for(let j=0;j<5;j++){
        ctx.beginPath();ctx.ellipse(x,y-6-j*10,4,7,0,0,7);ctx.strokeStyle=c;ctx.stroke();
      }
    }
    if(a.warn){
      ctx.fillStyle=a.hot?'#ff542bc9':'#ff803255';ctx.fillRect(a.x,y-28,a.w,28);
      label('▲ ！ ▲',x,y-7,'#fff1ad');
    }
    label(tags[a.type],x,y+14,c);
  }
  for(const pk of G.pickups)if(pk.pass&&!pk.pl.off)label('令',pk.x,pk.y+5,'#abffdf');
  for(const m of G.monsters){
    const y=m.hoverY-G.camY,x=m.x+29,k=m.kind;
    if(y<-20||y>860)continue;
    label((k===2?'▲ 禁踩 ':k===1&&m.warning?'突袭！ ':'')+foes[k],x,y-68,k===2?'#ff9677':'#e5ddd2',12);
    if(k===2&&(m.warning||m.active)){
      const d=128,b=y+5;
      line(x-d,b,x+d,b,m.active?'#ff663e':'#ff724f99',m.active?9:2);
      label('！',x,b-5,'#ffad96');
    }
  }
  if(G.flight)label('机巧鸟',G.player.x+29,G.player.y-G.camY+68);
}
function overlay(){
  if(G.hold)label('锁链',G.player.x+29,G.player.y-G.camY-8);
  if(G.chase){
    const y=Math.min(H-10,G.wall-G.camY);
    ctx.fillStyle='#ff462d66';ctx.fillRect(0,y,W,H-y);
    line(0,y,W,y,'#ff8d67',4);
    label('▲　封 锁 线　▲',210,y-8,'#ff9c7a');
  }
}
