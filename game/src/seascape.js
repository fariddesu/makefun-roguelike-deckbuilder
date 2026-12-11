// Animated HTML5 Canvas 2D seascape renderer for combat: ocean swells, brigantine ship, enemy fleets,
// cannonball arcs, splashes, floating damage/block numbers, and golden card-targeting arrow.

export function createSeascapeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const projectiles = [];
  const particles = [];
  const floaters = [];
  let shakeTimer = 0;
  let shakeIntensity = 0;
  let playerRecoil = 0;
  let playerHitFlash = 0;
  let tideGlow = 0;

  // Compute screen positions of player ship and enemy fleet for both rendering and click hit-testing.
  function getLayout(width, height, enemies) {
    const horizonY = height * 0.34;
    const waterLineY = height * 0.51;
    const player = {
      x: width * 0.2,
      y: waterLineY - 10,
      radius: 90,
    };

    const count = enemies.length;
    const enemySlots = enemies.map((enemy, idx) => {
      let x = width * 0.72;
      let y = waterLineY - 12;
      if (count === 2) {
        x = idx === 0 ? width * 0.6 : width * 0.83;
        y = idx === 0 ? waterLineY - 8 : waterLineY - 16;
      } else if (count >= 3) {
        x = width * (0.55 + idx * 0.16);
        y = waterLineY - (idx % 2 === 0 ? 6 : 16);
      }
      if (enemy.isBoss) {
        x = width * 0.73;
        y = waterLineY - 6;
      }
      return { enemy, x, y, radius: enemy.isBoss ? 112 : 76 };
    });

    return { horizonY, waterLineY, player, enemySlots };
  }

  function clearEffects() {
    projectiles.length = 0;
    particles.length = 0;
    floaters.length = 0;
    shakeTimer = 0;
  }

  function spawnFloater(x, y, text, color = '#fff7ed', big = false) {
    floaters.push({
      x,
      y,
      vy: big ? -46 : -36,
      text,
      color,
      big,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  function spawnSplash(x, y, color = '#d9f2f0', count = 14) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * (0.1 + Math.random() * 0.8);
      const speed = 55 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 5,
        color,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
  }

  function spawnCannon(fromX, fromY, toX, toY) {
    projectiles.push({
      fromX,
      fromY,
      toX,
      toY,
      t: 0,
      duration: 0.28,
    });
    spawnSplash(fromX + 35, fromY - 10, '#fef3c7', 8);
  }

  function triggerShake(amount = 7) {
    shakeTimer = 0.22;
    shakeIntensity = Math.max(shakeIntensity, amount);
  }

  function handleCombatEvents(events, combat) {
    const layout = getLayout(canvas.width, canvas.height, combat.enemies);
    const slotMap = new Map(layout.enemySlots.map((s) => [s.enemy.uid, s]));

    for (const ev of events) {
      if (ev.kind === 'cannon') {
        const slot = slotMap.get(ev.targetUid);
        if (slot) {
          playerRecoil = 1;
          spawnCannon(layout.player.x + 48, layout.player.y - 26, slot.x, slot.y - 20);
        }
      } else if (ev.kind === 'damage') {
        const slot = slotMap.get(ev.targetUid);
        if (slot) {
          const text = ev.amount > 0 ? `-${ev.amount}!` : 'BLOCKED';
          const color = ev.amount > 0 ? '#ff6b4a' : '#7dd3fc';
          spawnFloater(slot.x + (Math.random() - 0.5) * 32, slot.y - 68, text, color, ev.amount >= 10);
          spawnSplash(slot.x, slot.y - 20, ev.amount > 0 ? '#ffb703' : '#7dd3fc', 16);
          if (ev.amount >= 8) triggerShake(8);
        }
      } else if (ev.kind === 'bilge_tick') {
        const slot = slotMap.get(ev.targetUid);
        if (slot) {
          spawnFloater(slot.x, slot.y - 75, `-${ev.amount} BILGE`, '#a3e635', false);
          spawnSplash(slot.x, slot.y - 10, '#84cc16', 10);
        }
      } else if (ev.kind === 'block' && ev.target === 'player') {
        spawnFloater(layout.player.x, layout.player.y - 82, `+${ev.amount} HULL`, '#5eead4', false);
      } else if (ev.kind === 'heal' && ev.amount > 0) {
        spawnFloater(layout.player.x, layout.player.y - 96, `+${ev.amount} HP`, '#86efac', false);
      } else if (ev.kind === 'player_hit') {
        playerHitFlash = 1;
        triggerShake(ev.amount > 0 ? 10 : 4);
        const label = ev.amount > 0 ? `-${ev.amount} HP` : `BLOCKED ${ev.blocked}`;
        spawnFloater(layout.player.x, layout.player.y - 74, label, ev.amount > 0 ? '#fb7185' : '#67e8f9', ev.amount >= 8);
        spawnSplash(layout.player.x, layout.player.y - 16, ev.amount > 0 ? '#fb7185' : '#67e8f9', 14);
      } else if (ev.kind === 'enemy_block') {
        const slot = slotMap.get(ev.targetUid);
        if (slot) spawnFloater(slot.x, slot.y - 54, `+${ev.amount} 🛡`, '#7dd3fc', false);
      } else if (ev.kind === 'tide') {
        tideGlow = 1;
        const txt = ev.delta > 0 ? `SURGE +${ev.delta}` : ev.delta < 0 ? `EBB ${ev.delta}` : 'TIDE SHIFT';
        spawnFloater(canvas.width * 0.45, canvas.height * 0.25, txt, ev.delta > 0 ? '#fbbf24' : '#38bdf8', true);
      } else if (ev.kind === 'enemy_death') {
        const slot = slotMap.get(ev.targetUid);
        if (slot) {
          spawnSplash(slot.x, slot.y, '#e0f2fe', 26);
          spawnFloater(slot.x, slot.y - 80, 'SUNK!', '#fde047', true);
          triggerShake(11);
        }
      }
    }
  }

  function update(dt, combat) {
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (playerRecoil > 0) playerRecoil = Math.max(0, playerRecoil - dt * 4.5);
    if (playerHitFlash > 0) playerHitFlash = Math.max(0, playerHitFlash - dt * 3.5);
    if (tideGlow > 0) tideGlow = Math.max(0, tideGlow - dt * 1.8);

    if (combat) {
      for (const foe of combat.enemies) {
        if (foe.hitFlash > 0) foe.hitFlash = Math.max(0, foe.hitFlash - dt * 3.5);
        if (foe.lungeOffset > 0) foe.lungeOffset = Math.max(0, foe.lungeOffset - dt * 4);
      }
    }

    for (let i = projectiles.length - 1; i >= 0; i -= 1) {
      projectiles[i].t += dt / projectiles[i].duration;
      if (projectiles[i].t >= 1) projectiles.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floaters.length - 1; i >= 0; i -= 1) {
      const f = floaters[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.96;
      if (f.life <= 0) floaters.splice(i, 1);
    }
  }

  function drawSkyAndIslands(w, h, horizonY, time, tide, isBoss) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (isBoss) {
      grad.addColorStop(0, '#131629');
      grad.addColorStop(0.55, '#3b1d36');
      grad.addColorStop(1, '#b54434');
    } else if (tide > 0) {
      grad.addColorStop(0, '#0f2942');
      grad.addColorStop(0.55, '#1d5b79');
      grad.addColorStop(1, '#e89f54');
    } else if (tide < 0) {
      grad.addColorStop(0, '#09192b');
      grad.addColorStop(0.58, '#14385c');
      grad.addColorStop(1, '#3b7ea1');
    } else {
      grad.addColorStop(0, '#0d2b3e');
      grad.addColorStop(0.6, '#1e6478');
      grad.addColorStop(1, '#c8a978');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY + 8);

    // Sun / Storm Moon halo
    const orbX = isBoss ? w * 0.56 : w * 0.48;
    const orbY = horizonY - 58;
    const orbGrad = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, 150);
    if (isBoss) {
      orbGrad.addColorStop(0, 'rgba(255, 198, 120, 0.92)');
      orbGrad.addColorStop(0.35, 'rgba(224, 90, 71, 0.35)');
      orbGrad.addColorStop(1, 'rgba(224, 90, 71, 0)');
    } else {
      orbGrad.addColorStop(0, 'rgba(255, 241, 194, 0.92)');
      orbGrad.addColorStop(0.35, 'rgba(245, 190, 100, 0.28)');
      orbGrad.addColorStop(1, 'rgba(245, 190, 100, 0)');
    }
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 150, 0, Math.PI * 2);
    ctx.fill();

    // Distant Salt Archipelago silhouettes
    ctx.fillStyle = isBoss ? '#22182d' : '#163c4d';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    ctx.lineTo(w * 0.08, horizonY - 34);
    ctx.lineTo(w * 0.16, horizonY - 18);
    ctx.lineTo(w * 0.24, horizonY - 46);
    ctx.lineTo(w * 0.34, horizonY - 12);
    ctx.lineTo(w * 0.44, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.62, horizonY + 4);
    ctx.lineTo(w * 0.72, horizonY - 30);
    ctx.lineTo(w * 0.81, horizonY - 58);
    ctx.lineTo(w * 0.91, horizonY - 22);
    ctx.lineTo(w, horizonY - 38);
    ctx.lineTo(w, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Distant lighthouse beacon on right crag
    const lhX = w * 0.81;
    const lhY = horizonY - 62;
    ctx.fillStyle = '#f4e7ce';
    ctx.fillRect(lhX - 3, lhY - 14, 6, 16);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(lhX, lhY - 16, 3.5 + Math.sin(time * 4) * 1, 0, Math.PI * 2);
    ctx.fill();

    // Sea gulls drifting across sky
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      const gx = ((w * (0.2 + i * 0.22) + time * (12 + i * 3)) % (w + 60)) - 30;
      const gy = horizonY - 110 - (i % 2) * 32 + Math.sin(time * 2 + i) * 5;
      const wing = Math.sin(time * 6 + i * 1.4) * 4;
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy + wing);
      ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 8, gy + wing);
      ctx.stroke();
    }
  }

  function drawOcean(w, h, horizonY, time, tide, isBoss) {
    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    if (isBoss) {
      seaGrad.addColorStop(0, '#2a223b');
      seaGrad.addColorStop(0.35, '#133148');
      seaGrad.addColorStop(1, '#071420');
    } else if (tide > 0) {
      seaGrad.addColorStop(0, '#1f6e86');
      seaGrad.addColorStop(0.4, '#11485f');
      seaGrad.addColorStop(1, '#072030');
    } else {
      seaGrad.addColorStop(0, '#154d69');
      seaGrad.addColorStop(0.45, '#0d344c');
      seaGrad.addColorStop(1, '#061826');
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Sun reflection shimmer strip
    ctx.fillStyle = isBoss ? 'rgba(251, 146, 60, 0.14)' : 'rgba(254, 240, 138, 0.14)';
    for (let i = 0; i < 7; i += 1) {
      const ry = horizonY + 12 + i * 24;
      const rw = 120 - i * 8 + Math.sin(time * 2.4 + i) * 20;
      ctx.fillRect(w * 0.48 - rw * 0.5, ry, rw, 4);
    }

    // Layered animated wave bands
    const waveSpeed = 1.4 + tide * 0.35;
    for (let band = 0; band < 5; band += 1) {
      const baseY = horizonY + 34 + band * 54;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 28) {
        const y = baseY + Math.sin(x * 0.014 + time * waveSpeed + band * 1.3) * (5 + band * 1.4);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = `rgba(6, 26, 38, ${0.14 + band * 0.06})`;
      ctx.fill();

      // Foam crest line
      ctx.strokeStyle = `rgba(186, 238, 240, ${0.18 + band * 0.05})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = baseY + Math.sin(x * 0.014 + time * waveSpeed + band * 1.3) * (5 + band * 1.4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawPlayerShip(x, y, time, block, statuses) {
    const bob = Math.sin(time * 2.2) * 5;
    const tilt = Math.sin(time * 1.6) * 0.032 - playerRecoil * 0.07;
    ctx.save();
    ctx.translate(x - playerRecoil * 14, y + bob);
    ctx.rotate(tilt);

    // Shield/Hull block aura
    if (block > 0) {
      const aura = ctx.createRadialGradient(0, -34, 24, 0, -34, 118);
      aura.addColorStop(0, 'rgba(94, 234, 212, 0.06)');
      aura.addColorStop(0.75, 'rgba(45, 212, 191, 0.25)');
      aura.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -34, 118, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(153, 246, 228, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -34, 96, -Math.PI * 0.85, Math.PI * 0.15);
      ctx.stroke();
    }

    // Wake foam beneath hull
    ctx.fillStyle = 'rgba(217, 242, 240, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-6, 22, 92, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Masts
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-24, -124);
    ctx.moveTo(22, -4);
    ctx.lineTo(22, -142);
    ctx.stroke();

    // Bowsprit
    ctx.strokeStyle = '#7c4d2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, -18);
    ctx.lineTo(116, -40);
    ctx.stroke();

    // Billowing Mainsail & Fore Sail
    const billow = 12 + Math.sin(time * 2.5) * 3;
    ctx.fillStyle = playerHitFlash > 0.2 ? '#fecdd3' : '#f7edd4';
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, -112);
    ctx.quadraticCurveTo(-22 + billow + 24, -74, -18, -32);
    ctx.lineTo(-48, -36);
    ctx.quadraticCurveTo(-36 + billow, -74, -42, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(24, -128);
    ctx.quadraticCurveTo(24 + billow + 30, -80, 28, -26);
    ctx.lineTo(-4, -30);
    ctx.quadraticCurveTo(10 + billow, -80, 4, -122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Teal Tidecraft Compass Emblem on Mainsail
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(16, -78, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(16, -92);
    ctx.lineTo(20, -78);
    ctx.lineTo(16, -64);
    ctx.lineTo(12, -78);
    ctx.closePath();
    ctx.fill();

    // Jib Sail
    ctx.fillStyle = '#efe0be';
    ctx.beginPath();
    ctx.moveTo(25, -124);
    ctx.lineTo(104, -36);
    ctx.quadraticCurveTo(64, -52, 46, -24);
    ctx.closePath();
    ctx.fill();

    // Pennant Flag (glows gold if Tailwind active)
    ctx.fillStyle = statuses.tailwind > 0 ? '#fbbf24' : '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(22, -142);
    ctx.lineTo(54, -136 + Math.sin(time * 7) * 3);
    ctx.lineTo(22, -128);
    ctx.closePath();
    ctx.fill();

    // Timber Hull
    ctx.fillStyle = playerHitFlash > 0.2 ? '#ef4444' : '#5e341c';
    ctx.beginPath();
    ctx.moveTo(-76, -24);
    ctx.lineTo(-66, 18);
    ctx.quadraticCurveTo(0, 28, 66, 16);
    ctx.lineTo(84, -22);
    ctx.lineTo(48, -14);
    ctx.lineTo(-46, -14);
    ctx.closePath();
    ctx.fill();

    // Brass trim stripe & gunports
    ctx.strokeStyle = '#e5b869';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-72, -12);
    ctx.quadraticCurveTo(0, -4, 78, -14);
    ctx.stroke();

    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = '#1f1812';
      ctx.fillRect(-34 + i * 28, -2, 12, 9);
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-34 + i * 28, -2, 12, 9);
    }

    // Stern brass lantern
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-74, -28, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEnemyEntity(slot, time, isSelected) {
    const { enemy, x, y } = slot;
    if (!enemy.alive) return;
    const bob = Math.sin(time * 2.4 + x * 0.02) * 6;
    const lunge = enemy.lungeOffset * -28;
    const scale = enemy.scale || 1;

    ctx.save();
    ctx.translate(x + lunge, y + bob);
    ctx.scale(scale, scale);

    // Selection targeting ring on water
    if (isSelected) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 22, 76, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Water wake
    ctx.fillStyle = 'rgba(204, 240, 245, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 68, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const flash = enemy.hitFlash > 0.15;

    if (enemy.sprite === 'sovereign') {
      // APEX BOSS: THE SALT SOVEREIGN — colossal dreadnought-leviathan
      const aura = ctx.createRadialGradient(0, -48, 20, 0, -48, 125);
      aura.addColorStop(0, 'rgba(251, 146, 60, 0.32)');
      aura.addColorStop(1, 'rgba(155, 34, 38, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -48, 125, 0, Math.PI * 2);
      ctx.fill();

      // Coral-spired crown masts
      ctx.fillStyle = flash ? '#fff' : '#3b1524';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-64, -16);
      ctx.lineTo(-42, -108);
      ctx.lineTo(-14, -76);
      ctx.lineTo(0, -126);
      ctx.lineTo(18, -78);
      ctx.lineTo(48, -106);
      ctx.lineTo(66, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tattered crimson sails
      ctx.fillStyle = flash ? '#fecaca' : '#9b2226';
      ctx.beginPath();
      ctx.moveTo(-36, -98);
      ctx.quadraticCurveTo(-56, -60, -32, -26);
      ctx.lineTo(-6, -26);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -112);
      ctx.quadraticCurveTo(-18, -66, 12, -26);
      ctx.lineTo(42, -26);
      ctx.closePath();
      ctx.fill();

      // Armored hull + leviathan jaws prow
      ctx.fillStyle = flash ? '#ef4444' : '#251520';
      ctx.beginPath();
      ctx.moveTo(-88, -18);
      ctx.lineTo(-68, 20);
      ctx.lineTo(68, 20);
      ctx.lineTo(84, -24);
      ctx.lineTo(44, -14);
      ctx.lineTo(-44, -14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glowing sovereign eyes / furnaces
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-44, -2, 6, 0, Math.PI * 2);
      ctx.arc(-18, 0, 5, 0, Math.PI * 2);
      ctx.arc(10, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.sprite === 'kraken') {
      // Brine Kraken: bulbous crimson-indigo mantle + curling tentacles
      ctx.strokeStyle = flash ? '#fff' : '#6d28d9';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      for (let t = -2; t <= 2; t += 1) {
        const wave = Math.sin(time * 4 + t) * 10;
        ctx.beginPath();
        ctx.moveTo(t * 20, 8);
        ctx.quadraticCurveTo(t * 32 + wave, -24, t * 26 - wave, -56 + Math.abs(t) * 8);
        ctx.stroke();
      }
      ctx.fillStyle = flash ? '#f43f5e' : '#4c1d95';
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -34, 38, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(-14, -26, 6, 0, Math.PI * 2);
      ctx.arc(10, -26, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.sprite === 'snapper') {
      // Salt Snapper giant armored reef crab
      ctx.fillStyle = flash ? '#fff' : '#b91c1c';
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -8, 44, 28, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Snapping claws
      const pinch = Math.sin(time * 5) * 6;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(-44, -26 + pinch * 0.4, 15, 0.3, Math.PI * 1.8);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(44, -24 - pinch * 0.4, 14, 0.4, Math.PI * 1.9);
      ctx.fill();
      // Eye stalks
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-14, -34, 5, 0, Math.PI * 2);
      ctx.arc(14, -34, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.sprite === 'siren') {
      // Reef Siren swirling vortex spirit
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -36, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = flash ? '#fff' : '#0f766e';
      ctx.beginPath();
      ctx.moveTo(0, -84);
      ctx.quadraticCurveTo(36, -42, 22, 16);
      ctx.lineTo(-22, 16);
      ctx.quadraticCurveTo(-36, -42, 0, -84);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-8, -52, 4, 0, Math.PI * 2);
      ctx.arc(8, -52, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Raider vessels: sloop, skiff, hulk, ironclad
      const isIron = enemy.sprite === 'ironclad';
      const isHulk = enemy.sprite === 'hulk';
      const isSkiff = enemy.sprite === 'skiff';

      // Mast & Sail
      if (!isIron) {
        ctx.strokeStyle = '#3f2a1d';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(0, -108);
        ctx.stroke();

        ctx.fillStyle = flash
          ? '#fff'
          : isHulk
            ? '#581c87'
            : isSkiff
              ? '#3f6212'
              : '#7f1d1d';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -98);
        ctx.quadraticCurveTo(-42, -62, -26, -24);
        ctx.lineTo(24, -24);
        ctx.quadraticCurveTo(10, -62, 18, -94);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Emblem on sail
        ctx.fillStyle = isSkiff ? '#bef264' : '#fef3c7';
        ctx.beginPath();
        ctx.arc(-6, -60, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ironclad smokestack + glowing furnace
        ctx.fillStyle = '#334155';
        ctx.fillRect(-16, -78, 22, 54);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-12, -40, 14, 10);
        // Steam plume
        ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.beginPath();
        ctx.arc(-2, -92 - Math.sin(time * 3) * 4, 16, 0, Math.PI * 2);
        ctx.arc(14, -106, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hull
      ctx.fillStyle = flash ? '#ef4444' : isIron ? '#334155' : isHulk ? '#3b2c35' : '#3a241a';
      ctx.beginPath();
      ctx.moveTo(-64, -16);
      ctx.lineTo(-48, 18);
      ctx.lineTo(48, 18);
      ctx.lineTo(62, -18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isIron ? '#94a3b8' : '#d9a441';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Enemy block shield ring
    if (enemy.block > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -34, 62, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTargetingArrow(aimState) {
    if (!aimState || !aimState.active) return;
    const { fromX, fromY, toX, toY } = aimState;
    const ctrlX = (fromX + toX) * 0.5;
    const ctrlY = Math.min(fromY, toY) - 110;

    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, toX, toY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Target reticle
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(toX, toY, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toX - 32, toY);
    ctx.lineTo(toX + 32, toY);
    ctx.moveTo(toX, toY - 32);
    ctx.lineTo(toX, toY + 32);
    ctx.stroke();
    ctx.restore();
  }

  function render(combat, time, aimState = null) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.save();

    if (shakeTimer > 0) {
      const mag = shakeIntensity * (shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    const enemies = combat ? combat.enemies : [];
    const tide = combat ? combat.tide : 0;
    const isBoss = combat ? combat.nodeType === 'boss' : false;
    const layout = getLayout(w, h, enemies);

    drawSkyAndIslands(w, h, layout.horizonY, time, tide, isBoss);
    drawOcean(w, h, layout.horizonY, time, tide, isBoss);

    if (combat) {
      drawPlayerShip(layout.player.x, layout.player.y, time, combat.playerBlock, combat.playerStatuses);
      for (const slot of layout.enemySlots) {
        drawEnemyEntity(slot, time, slot.enemy.uid === combat.selectedEnemyUid);
      }
    } else {
      // Title screen sailing backdrop
      drawPlayerShip(w * 0.5, h * 0.57, time, 0, { tailwind: 1 });
    }

    // Cannonballs in flight
    for (const proj of projectiles) {
      const t = proj.t;
      const x = proj.fromX + (proj.toX - proj.fromX) * t;
      const arc = Math.sin(t * Math.PI) * 95;
      const y = proj.fromY + (proj.toY - proj.fromY) * t - arc;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(x - 6, y + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawTargetingArrow(aimState);

    // Floating damage / block popups
    for (const f of floaters) {
      const alpha = Math.min(1, f.life / 0.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = f.big ? '900 30px Georgia, serif' : '800 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 18, 26, 0.92)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
    return layout;
  }

  return {
    render,
    update,
    getLayout,
    clearEffects,
    handleCombatEvents,
    spawnFloater,
    spawnCannon,
    spawnSplash,
  };
}
