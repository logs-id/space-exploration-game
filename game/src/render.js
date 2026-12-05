// Everything on screen: the sector, the ship, and the HUD. The camera either
// shows the whole system (title / mission summary) or follows the ship.
import { REFUEL_RANGE, SCAN, STAR, VIEW, WORLD } from './config.js';
import { planetPosition } from './system.js';
import { missionClock, SCREEN_COMPLETE, SCREEN_PAUSED, SCREEN_STRANDED, SCREEN_TITLE } from './world.js';
import { shipSpeed } from './ship.js';

export const SCREEN_TITLE_VIEW = 'title';
export const SCREEN_PLAY_VIEW = 'play';

function fmtClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const camera = { x: STAR.x, y: STAR.y, zoom: 0.42, mode: 'overview' };

  function toScreen(wx, wy) {
    return {
      x: (wx - camera.x) * camera.zoom + VIEW.width / 2,
      y: (wy - camera.y) * camera.zoom + VIEW.height / 2,
    };
  }
  function toWorld(sx, sy) {
    return {
      x: (sx - VIEW.width / 2) / camera.zoom + camera.x,
      y: (sy - VIEW.height / 2) / camera.zoom + camera.y,
    };
  }

  function updateCamera(world) {
    const want = world.cameraMode || (world.screen === SCREEN_TITLE ? 'overview' : 'follow');
    if (want === 'overview') {
      camera.mode = 'overview';
      camera.zoom += (0.42 - camera.zoom) * 0.08;
      camera.x += (STAR.x - camera.x) * 0.08;
      camera.y += (STAR.y - camera.y) * 0.08;
    } else {
      camera.mode = 'follow';
      camera.zoom += (1 - camera.zoom) * 0.08;
      camera.x += (world.ship.x - camera.x) * 0.12;
      camera.y += (world.ship.y - camera.y) * 0.12;
    }
  }

  /** Jump the camera straight to its target (staged screenshots paint twice). */
  function snapCamera(world) {
    const want = world.cameraMode || (world.screen === SCREEN_TITLE ? 'overview' : 'follow');
    if (want === 'overview') {
      camera.mode = 'overview';
      camera.zoom = 0.42;
      camera.x = STAR.x;
      camera.y = STAR.y;
    } else {
      camera.mode = 'follow';
      camera.zoom = 1;
      camera.x = world.ship.x;
      camera.y = world.ship.y;
    }
  }

  function drawBackground(world) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const neb of world.system.nebulae) {
      const p = toScreen(neb.x, neb.y);
      const r = neb.r * camera.zoom;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(${neb.color},0.20)`);
      g.addColorStop(1, `rgba(${neb.color},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of world.system.stars) {
      const p = toScreen(s.x, s.y);
      if (p.x < -4 || p.x > VIEW.width + 4 || p.y < -4 || p.y > VIEW.height + 4) continue;
      const a = 0.35 + 0.35 * Math.sin(world.time * 1.5 + s.tw);
      ctx.fillStyle = `rgba(220,230,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.r * camera.zoom + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStarAndOrbits(world) {
    for (const planet of world.system.planets) {
      const c = toScreen(STAR.x, STAR.y);
      ctx.strokeStyle = 'rgba(160,180,220,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, planet.orbit * camera.zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
    const s = toScreen(STAR.x, STAR.y);
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, STAR.radius * camera.zoom * 2.4);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(0.4, 'rgba(255,170,60,0.18)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, STAR.radius * camera.zoom * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(s.x, s.y, STAR.radius * camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(s.x - STAR.radius * camera.zoom * 0.25, s.y - STAR.radius * camera.zoom * 0.25, STAR.radius * camera.zoom * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BIMA', s.x, s.y + STAR.radius * camera.zoom + 18);
  }

  function drawPlanet(world, planet) {
    const pos = planetPosition(planet, world.time);
    const p = toScreen(pos.x, pos.y);
    const r = Math.max(4, planet.size * camera.zoom);
    if (p.x < -80 || p.x > VIEW.width + 80 || p.y < -80 || p.y > VIEW.height + 80) return;
    // Atmosphere ring for the charted ones, dotted for the unknown.
    ctx.strokeStyle = planet.discovered ? 'rgba(120,220,255,0.75)' : 'rgba(160,180,220,0.35)';
    ctx.setLineDash(planet.discovered ? [] : [4, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Gas bands or craters, in the darker shade.
    ctx.fillStyle = planet.dark;
    if (planet.bands.length) {
      for (const b of planet.bands) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - r + b * 2 * r, r * 0.95, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const c of planet.craters) {
        const cx = p.x + Math.cos(c.a) * c.d * r;
        const cy = p.y + Math.sin(c.a) * c.d * r;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.5, c.r * r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Shade on the far side from the star.
    const shade = ctx.createRadialGradient(
      p.x - r * 0.4, p.y - r * 0.4, r * 0.2, p.x, p.y, r * 1.15,
    );
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    if (camera.zoom > 0.6) {
      ctx.fillStyle = planet.discovered ? '#cfe8ff' : '#9fb2cc';
      ctx.font = `${planet.discovered ? 'bold' : 'normal'} 13px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(planet.discovered ? planet.name : `${planet.name} ?`, p.x, p.y - r - 10);
    }
  }

  function drawStation(world) {
    const st = world.system.station;
    const p = toScreen(st.x, st.y);
    const r = Math.max(5, st.radius * camera.zoom);
    ctx.strokeStyle = 'rgba(140,220,255,0.5)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, REFUEL_RANGE * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2b3a55';
    ctx.strokeStyle = '#8cd8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8cd8ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STASIUN BIMA', p.x, p.y - r - 8);
  }

  function drawShip(world) {
    const ship = world.ship;
    const p = toScreen(ship.x, ship.y);
    const r = Math.max(6, 16 * camera.zoom);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flick = 0.7 + Math.random() * 0.5;
      ctx.fillStyle = 'rgba(255,180,80,0.9)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.45);
      ctx.lineTo(-r * (1.6 + flick), 0);
      ctx.lineTo(-r * 0.8, r * 0.45);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f2ff';
    ctx.strokeStyle = '#5da8d8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 1.3, 0);
    ctx.lineTo(-r * 0.9, -r * 0.85);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.9, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Velocity tick: drift you can see.
    const speed = shipSpeed(ship);
    if (speed > 30) {
      const ex = p.x + (ship.vx / speed) * r * 2.2;
      const ey = p.y + (ship.vy / speed) * r * 2.2;
      ctx.strokeStyle = 'rgba(200,230,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + (ship.vx / speed) * r * 1.4, p.y + (ship.vy / speed) * r * 1.4);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  }

  function drawNavLine(world) {
    if (world.selected == null) return;
    const planet = world.system.planets[world.selected];
    if (!planet) return;
    const pos = planetPosition(planet, world.time);
    const a = toScreen(world.ship.x, world.ship.y);
    const b = toScreen(pos.x, pos.y);
    ctx.strokeStyle = 'rgba(255,214,120,0.55)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const d = Math.hypot(pos.x - world.ship.x, pos.y - world.ship.y);
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${planet.name} · ${Math.round(d)} km`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 8);
  }

  function drawScan(world) {
    const scanner = world.scanner;
    if (!scanner.target) return;
    const pos = planetPosition(scanner.target, world.time);
    const p = toScreen(pos.x, pos.y);
    const r = Math.max(6, scanner.target.size * camera.zoom);
    const sweep = world.time * 2.4;
    ctx.strokeStyle = 'rgba(120,255,190,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 14 + Math.sin(sweep) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,255,190,0.5)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scanner.progress);
    ctx.stroke();
    ctx.fillStyle = '#7dffbe';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`MEMINDAI ${Math.round(scanner.progress * 100)}%`, p.x, p.y + r + 42);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8,14,28,0.78)';
    ctx.strokeStyle = 'rgba(120,160,220,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawHud(world) {
    const ship = world.ship;
    // Top-left: resources.
    panel(14, 12, 300, 96);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('KSV KESTREL', 28, 34);
    ctx.fillStyle = '#9fb2cc';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`MISI T+${missionClock(world)}`, 200, 34);
    // Fuel bar.
    ctx.fillStyle = '#22304a';
    ctx.beginPath();
    ctx.roundRect(28, 46, 180, 12, 6);
    ctx.fill();
    const fuelW = 180 * (ship.fuel / 100);
    ctx.fillStyle = ship.fuel < 25 ? '#ff6b5e' : '#ffb84d';
    if (fuelW > 0) {
      ctx.beginPath();
      ctx.roundRect(28, 46, fuelW, 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#e8f2ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`BAHAN BAKAR ${Math.round(ship.fuel)}`, 216, 56);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`⬡ Mineral ${ship.minerals}`, 28, 80);
    ctx.fillText(`◈ Kredit ${ship.credits}`, 150, 80);
    ctx.fillStyle = '#7dffbe';
    ctx.fillText(`★ Penemuan ${world.discoveries}/${world.system.planets.length}`, 28, 98);

    // Top-right: minimap.
    const mw = 210;
    const mh = 150;
    const mx = VIEW.width - mw - 14;
    const my = 12;
    panel(mx, my, mw, mh);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(mx + STAR.x * sx, my + STAR.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of world.system.planets) {
      const pos = planetPosition(planet, world.time);
      ctx.fillStyle = planet.discovered ? planet.color : 'rgba(160,180,220,0.7)';
      ctx.beginPath();
      ctx.arc(mx + pos.x * sx, my + pos.y * sy, planet.discovered ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (planet.discovered) {
        ctx.strokeStyle = 'rgba(125,255,190,0.8)';
        ctx.beginPath();
        ctx.arc(mx + pos.x * sx, my + pos.y * sy, 6.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#8cd8ff';
    ctx.fillRect(mx + world.system.station.x * sx - 2, my + world.system.station.y * sy - 2, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fb2cc';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PETA SEKTOR BIMA', mx + 8, my + mh - 8);

    // Bottom-left: discovery log.
    const lx = 14;
    const ly = VIEW.height - 24 - world.log.length * 20 - 30;
    panel(lx, ly, 430, world.log.length * 20 + 30);
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LOG PENEMUAN', lx + 14, ly + 18);
    ctx.font = '12px system-ui, sans-serif';
    world.log.forEach((entry, i) => {
      ctx.fillStyle = entry.kind === 'discover' ? '#7dffbe' : entry.kind === 'warn' ? '#ff9d8a' : '#c8d6ea';
      ctx.fillText(`T+${fmtClock(entry.t)}  ${entry.text}`, lx + 14, ly + 38 + i * 20);
    });

    // Bottom-right: speed + hint.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8f2ff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${Math.round(shipSpeed(ship) * 0.9)}`, VIEW.width - 78, VIEW.height - 34);
    ctx.fillStyle = '#9fb2cc';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('km/s', VIEW.width - 44, VIEW.height - 34);
    ctx.fillStyle = '#8a9bb5';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD / panah: terbang · Spasi: rem · E: pindai · Klik planet: navigasi', VIEW.width - 14, VIEW.height - 12);

    // Discovery banner.
    if (world.banner) {
      const bx = VIEW.width / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(8,14,28,0.85)';
      ctx.beginPath();
      ctx.roundRect(bx - 300, 122, 600, 62, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffd678';
      ctx.stroke();
      ctx.fillStyle = '#ffd678';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(world.banner.title, bx, 148);
      ctx.fillStyle = '#cfe8ff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(world.banner.sub, bx, 170);
    }

    // Scan result card (bottom-right, clear of the discovery log).
    const result = world.scanner.result;
    if (result) {
      const planet = result.planet;
      const cx = VIEW.width - 217;
      panel(cx - 210, VIEW.height - 168, 420, 84);
      ctx.textAlign = 'center';
      ctx.fillStyle = result.first ? '#7dffbe' : '#cfe8ff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(result.first ? `PENEMUAN: ${planet.name}` : `${planet.name} — sudah terpetakan`, cx, VIEW.height - 136);
      ctx.fillStyle = '#c8d6ea';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(`${planet.kind} · ${planet.blurb}`, cx, VIEW.height - 114);
      ctx.fillText(result.first ? `+${planet.value} mineral · +${planet.value * 2} kredit · +10 bahan bakar` : `Nilai ${planet.value} mineral`, cx, VIEW.height - 96);
    }

    // Low-fuel warning.
    if (world.ship.fuel < 25 && world.screen === 'play') {
      ctx.textAlign = 'center';
      ctx.fillStyle = world.time % 1 < 0.5 ? '#ff6b5e' : '#ffb84d';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('⚠ BAHAN BAKAR RENDAH — kembali ke Stasiun Bima untuk mengisi', VIEW.width / 2, 130);
    }
  }

  function overlay(title, lines, hint, titleColor = '#ffd678') {
    ctx.fillStyle = 'rgba(4,7,15,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(title, VIEW.width / 2, 250);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '18px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 296 + i * 30));
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(hint, VIEW.width / 2, 296 + lines.length * 30 + 26);
  }

  function draw(world, best) {
    updateCamera(world);
    drawBackground(world);
    drawStarAndOrbits(world);
    drawStation(world);
    for (const planet of world.system.planets) drawPlanet(world, planet);
    drawNavLine(world);
    drawShip(world);
    drawScan(world);
    if (world.screen === SCREEN_TITLE) {
      overlay('KESTREL', [
        'Survei Sektor Bima — tujuh planet menunggu dipetakan.',
        'Terbang dengan WASD / panah, rem dengan Spasi.',
        'Dekati planet, tahan E untuk memindai. Klik planet untuk navigasi.',
        'Bahan bakar habis jauh dari stasiun = misi berakhir.',
      ], 'TEKAN ENTER UNTUK BERANGKAT');
      if (best > 0) {
        ctx.fillStyle = '#9fb2cc';
        ctx.font = '14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Mineral terbaik sejauh ini: ${best}`, VIEW.width / 2, 470);
      }
      drawHud(world);
      return;
    }
    drawHud(world);
    if (world.screen === SCREEN_PAUSED) {
      overlay('JEDA', ['Misi ditahan.'], 'TEKAN P UNTUK LANJUT', '#cfe8ff');
    } else if (world.screen === SCREEN_COMPLETE) {
      overlay('MISI SELESAI', [
        `Semua ${world.system.planets.length} planet di Sektor Bima terpetakan.`,
        `Waktu misi ${missionClock(world)} · ${world.ship.minerals} mineral · ${world.ship.credits} kredit.`,
      ], 'TEKAN R UNTUK MISI BARU', '#7dffbe');
    } else if (world.screen === SCREEN_STRANDED) {
      overlay('TERDAMPAR', [
        'Bahan bakar habis dan Kestrel melayang tanpa daya.',
        `${world.discoveries} dari ${world.system.planets.length} planet sempat terpetakan · ${world.ship.minerals} mineral.`,
      ], 'TEKAN R UNTUK MISI BARU', '#ff8a7a');
    }
  }

  return { draw, toWorld, toScreen, camera, snapCamera };
}
