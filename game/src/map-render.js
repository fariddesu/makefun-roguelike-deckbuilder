// Nautical parchment chart renderer for the branching Salt Archipelago voyage map.
import { NODE_META } from './config.js';
import { getSelectableNodeIds } from './map.js';

export function createMapChartRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function getNodeCoords(node, w, h) {
    const padX = 112;
    const padTop = 44;
    const padBottom = 42;
    return {
      x: padX + node.x * (w - padX * 2),
      y: padTop + node.y * (h - padTop - padBottom),
    };
  }

  function drawCompassRose(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(72, 52, 32, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? r : r * 0.65;
      ctx.fillStyle = i === 0 ? '#9b2226' : i % 2 === 0 ? '#4a3420' : '#8b6d49';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - 0.18) * (len * 0.25), Math.sin(angle - 0.18) * (len * 0.25));
      ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
      ctx.lineTo(Math.cos(angle + 0.18) * (len * 0.25), Math.sin(angle + 0.18) * (len * 0.25));
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5c4028';
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -r - 8);
    ctx.fillText('S', 0, r + 16);
    ctx.restore();
  }

  function drawArchipelagoIslands(w, h) {
    const islands = [
      { x: w * 0.91, y: h * 0.22, rx: 56, ry: 28, rot: 0.25 },
      { x: w * 0.92, y: h * 0.62, rx: 52, ry: 26, rot: -0.22 },
      { x: w * 0.14, y: h * 0.46, rx: 38, ry: 18, rot: 0.18 },
      { x: w * 0.5, y: h * 0.08, rx: 108, ry: 24, rot: 0 },
    ];
    for (const isl of islands) {
      ctx.save();
      ctx.translate(isl.x, isl.y);
      ctx.rotate(isl.rot);
      ctx.fillStyle = 'rgba(31, 138, 140, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, 0, isl.rx + 14, isl.ry + 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(176, 148, 102, 0.38)';
      ctx.strokeStyle = 'rgba(92, 64, 40, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, isl.rx, isl.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function render(map, time, hoveredNodeId = null) {
    const w = canvas.width;
    const h = canvas.height;

    // Warm antique sea-chart parchment background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.68);
    bg.addColorStop(0, '#f5ead2');
    bg.addColorStop(0.68, '#e6d3ae');
    bg.addColorStop(1, '#c9ae7e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle nautical rhumb grid
    ctx.strokeStyle = 'rgba(92, 64, 40, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 80; x < w; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 60; y < h; y += 78) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    drawArchipelagoIslands(w, h);
    drawCompassRose(w - 92, h - 92, 42);

    // Chart border frame
    ctx.strokeStyle = 'rgba(72, 48, 28, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    const selectable = getSelectableNodeIds(map);

    // Draw shipping lanes between connected nodes
    for (const node of map.nodes.values()) {
      const from = getNodeCoords(node, w, h);
      for (const nextId of node.next) {
        const target = map.nodes.get(nextId);
        if (!target) continue;
        const to = getNodeCoords(target, w, h);
        const onVisitedTrail =
          node.visited &&
          target.visited &&
          map.visitedPath.indexOf(target.id) === map.visitedPath.indexOf(node.id) + 1;
        const isNextOption = node.id === map.currentNodeId && selectable.has(target.id);

        ctx.save();
        ctx.beginPath();
        const midX = (from.x + to.x) * 0.5;
        const midY = (from.y + to.y) * 0.5 - 8;
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(midX, midY, to.x, to.y);

        if (onVisitedTrail) {
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 4.5;
        } else if (isNextOption) {
          ctx.strokeStyle = '#0f766e';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([8, 6]);
        } else {
          ctx.strokeStyle = 'rgba(72, 52, 32, 0.34)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 6]);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Tier depth guide labels along left edge
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(72, 52, 32, 0.65)';
    ctx.textAlign = 'left';
    for (let r = 0; r < map.rows.length; r += 1) {
      const sample = map.rows[r][0];
      const pos = getNodeCoords(sample, w, h);
      ctx.fillText(`STOP ${r + 1}`, 28, pos.y + 4);
    }

    // Draw node medallions
    const hitList = [];
    for (const node of map.nodes.values()) {
      const pos = getNodeCoords(node, w, h);
      const meta = NODE_META[node.type];
      const isSelectable = selectable.has(node.id);
      const isCurrent = map.currentNodeId === node.id;
      const isHovered = hoveredNodeId === node.id;
      const radius = node.type === 'boss' ? 26 : isSelectable ? 21 : 18;

      hitList.push({ node, x: pos.x, y: pos.y, radius: radius + 10 });

      // Pulsing halo for selectable nodes
      if (isSelectable) {
        const pulse = 1 + Math.sin(time * 4.5) * 0.11;
        ctx.save();
        ctx.strokeStyle = isHovered ? '#d97706' : '#0f766e';
        ctx.lineWidth = isHovered ? 3.5 : 2.6;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius * 1.24 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Medallion body
      ctx.save();
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      if (isCurrent) {
        ctx.fillStyle = '#0f766e';
      } else if (node.cleared) {
        ctx.fillStyle = '#8b7355';
      } else if (isSelectable || node.type === 'boss') {
        ctx.fillStyle = meta.color;
      } else {
        ctx.fillStyle = '#e7d6b5';
      }
      ctx.fill();
      ctx.lineWidth = isHovered ? 4 : isCurrent || isSelectable ? 3 : 2;
      ctx.strokeStyle = isCurrent ? '#fde047' : node.type === 'boss' ? '#fde047' : '#3d2817';
      ctx.stroke();

      // Icon glyph
      ctx.font = node.type === 'boss' ? '800 22px system-ui, sans-serif' : '700 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isCurrent || isSelectable || node.cleared || node.type === 'boss' ? '#fffaf0' : '#3d2817';
      ctx.fillText(node.cleared && !isCurrent ? '✓' : meta.icon, pos.x, pos.y + 1);

      // Node short label neatly positioned beside (or right of Boss) so rows never collide
      ctx.font = node.type === 'boss' ? '800 13px Georgia, serif' : '700 11px system-ui, sans-serif';
      const caption = node.type === 'boss' ? 'BOSS: SALT SOVEREIGN' : meta.short.toUpperCase();
      const labelX = pos.x + radius + 10;
      const labelY = pos.y;
      const textW = ctx.measureText(caption).width;
      ctx.fillStyle = 'rgba(244, 232, 207, 0.88)';
      ctx.strokeStyle = 'rgba(92, 64, 40, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(labelX - 5, labelY - 9, textW + 10, 18, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = node.type === 'boss' ? '#7f1d1d' : '#2b1d12';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption, labelX, labelY + 0.5);
      ctx.restore();
    }

    return hitList;
  }

  return { render };
}
