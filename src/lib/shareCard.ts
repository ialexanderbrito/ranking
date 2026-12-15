import { PODIUM_META } from '@/data/decks';
import type { AffinityBadge, MatchAward } from '@/lib/gameEngine';
import type { SharePayload } from '@/lib/sharePayload';
import { encodeSharePayload } from '@/lib/sharePayload';
import type { RoomState } from '@/types/game';

const PRODUCTION_ORIGIN = 'https://jogo-ranking.vercel.app';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawTrapezoid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  insetRatio = 0.1,
) {
  const inset = width * insetRatio;
  ctx.beginPath();
  ctx.moveTo(x + inset, y);
  ctx.lineTo(x + width - inset, y);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

export function renderResultCardCanvas(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): HTMLCanvasElement {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Pastel party radial canvas background
  const grad = ctx.createRadialGradient(
    width / 2,
    300,
    80,
    width / 2,
    height / 2,
    1020,
  );
  grad.addColorStop(0, '#FFF9F2');
  grad.addColorStop(0.55, '#FDEAF1');
  grad.addColorStop(1, '#F9D4E4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft sunburst rays behind hero
  ctx.save();
  ctx.translate(width / 2, 260);
  const rayCount = 18;
  for (let i = 0; i < rayCount; i++) {
    const startAngle = (i * 2 * Math.PI) / rayCount;
    const endAngle = startAngle + Math.PI / rayCount / 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 950, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.fill();
  }
  ctx.restore();

  // 3. Subtle halftone gold dots in corners
  ctx.fillStyle = 'rgba(240, 178, 86, 0.30)';
  for (let gx = 32; gx < 250; gx += 22) {
    for (let gy = 48; gy < 240; gy += 22) {
      if (gx + gy < 280) {
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (let gx = width - 240; gx < width - 20; gx += 22) {
    for (let gy = height - 220; gy < height - 20; gy += 22) {
      if (width - gx + (height - gy) < 270) {
        ctx.beginPath();
        ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Top 5-color podium stripe
  const stripeW = width / PODIUM_META.length;
  PODIUM_META.forEach((slot, idx) => {
    ctx.fillStyle = slot.bg;
    ctx.fillRect(idx * stripeW, 0, stripeW + 1, 20);
  });

  // 5. Tilted Official-Style Brand Logo
  ctx.save();
  ctx.translate(width / 2, 118);
  ctx.rotate(-0.045);
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';

  // "O JOGO DO"
  ctx.font = 'italic 700 28px Fredoka, system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#0F3554';
  ctx.strokeText('O JOGO DO', -120, -44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('O JOGO DO', -120, -44);

  // "RANKING" outer navy stroke
  ctx.font = 'italic 700 84px Fredoka, system-ui, sans-serif';
  ctx.lineWidth = 24;
  ctx.strokeStyle = '#0F3554';
  ctx.strokeText('RANKING', 0, 26);

  // "RANKING" rainbow stroke
  const rainbow = ctx.createLinearGradient(-220, -10, 220, 30);
  rainbow.addColorStop(0, '#5EC4E8');
  rainbow.addColorStop(0.3, '#B8D959');
  rainbow.addColorStop(0.58, '#FACB3D');
  rainbow.addColorStop(0.82, '#F06EAA');
  rainbow.addColorStop(1, '#5EC4E8');
  ctx.lineWidth = 12;
  ctx.strokeStyle = rainbow;
  ctx.strokeText('RANKING', 0, 26);

  // "RANKING" white fill
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('RANKING', 0, 26);
  ctx.restore();

  // 6. Secret Magenta Callout Ribbon with Affinity Title
  ctx.save();
  ctx.translate(width / 2, 224);
  ctx.rotate(-0.018);
  const ribbonW = 680;
  const ribbonH = 68;
  ctx.fillStyle = '#0F3554';
  drawRoundedRect(ctx, -ribbonW / 2, -ribbonH / 2 + 7, ribbonW, ribbonH, 24);
  ctx.fill();

  const ribbonGrad = ctx.createLinearGradient(-ribbonW / 2, 0, ribbonW / 2, 0);
  ribbonGrad.addColorStop(0, '#C83EA3');
  ribbonGrad.addColorStop(0.55, '#9B2C99');
  ribbonGrad.addColorStop(1, '#7F1F86');
  ctx.fillStyle = ribbonGrad;
  drawRoundedRect(ctx, -ribbonW / 2, -ribbonH / 2, ribbonW, ribbonH, 24);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#0F3554';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 36px Fredoka, system-ui, sans-serif';
  ctx.fillText(affinity.title.toUpperCase(), 0, 12);
  ctx.restore();

  // Subtitle below ribbon
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1D4E78';
  ctx.font = '700 24px Nunito, system-ui, sans-serif';
  ctx.fillText(truncateText(affinity.subtitle, 62), width / 2, 294);

  // 7. Main Tactile White Tabletop Card
  const cardX = 64;
  const cardY = 324;
  const cardW = width - 128;
  const cardH = 918;

  ctx.fillStyle = '#0F3554';
  drawRoundedRect(ctx, cardX, cardY + 12, cardW, cardH, 42);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#0F3554';
  ctx.stroke();

  // Match Meta Strip inside top of card
  const modeLabel =
    room.config.scoringMode === 'coop' ? 'Cooperativo' : 'Competitivo';
  const metaPills = [
    `${room.players.length} jogadores`,
    `${room.history.length} ${room.history.length === 1 ? 'rodada' : 'rodadas'}`,
    modeLabel,
  ];
  const pillStripY = cardY + 36;
  ctx.font = '800 21px Nunito, system-ui, sans-serif';
  const totalMetaW = metaPills.reduce(
    (sum, p) => sum + ctx.measureText(p).width + 44,
    (metaPills.length - 1) * 14,
  );
  let pillX = width / 2 - totalMetaW / 2;
  metaPills.forEach((pill, i) => {
    const pw = ctx.measureText(pill).width + 44;
    const pillBgs = ['#FDE3F0', '#DFF5FD', '#FEF5D1'];
    ctx.fillStyle = pillBgs[i % pillBgs.length];
    drawRoundedRect(ctx, pillX, pillStripY, pw, 40, 20);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0F3554';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F3554';
    ctx.fillText(pill, pillX + pw / 2, pillStripY + 27);
    pillX += pw + 14;
  });

  // 8. VISUAL PODIUM SECTION
  let cursorY = cardY + 114;

  if (room.config.scoringMode === 'coop') {
    const pct =
      room.teamMaxScore > 0
        ? Math.round((room.teamScore / room.teamMaxScore) * 100)
        : 0;

    // Coop Score Hero Box with mini 5-stepped podium
    const heroX = cardX + 44;
    const heroW = cardW - 88;
    const heroH = 264;

    ctx.fillStyle = '#FFF8EA';
    drawRoundedRect(ctx, heroX, cursorY, heroW, heroH, 30);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0F3554';
    ctx.stroke();

    // Big %
    ctx.textAlign = 'center';
    ctx.fillStyle = '#C94483';
    ctx.font = '700 104px Fredoka, system-ui, sans-serif';
    ctx.fillText(`${pct}%`, width / 2, cursorY + 106);

    ctx.fillStyle = '#0F3554';
    ctx.font = '800 26px Nunito, system-ui, sans-serif';
    ctx.fillText(
      `${room.teamScore} de ${room.teamMaxScore} posições acertadas juntos`,
      width / 2,
      cursorY + 148,
    );

    // 5 stepped trapezoid podium pillars inside bottom of box
    const podiumOrder = [
      { rank: '4º', bg: '#F48C42', text: '#FFFFFF', h: 40 },
      { rank: '2º', bg: '#B8D959', text: '#0F3554', h: 64 },
      { rank: '1º', bg: '#F06EAA', text: '#FFFFFF', h: 82 },
      { rank: '3º', bg: '#5EC4E8', text: '#0F3554', h: 52 },
      { rank: '5º', bg: '#FACB3D', text: '#0F3554', h: 32 },
    ];
    const pGap = 14;
    const pTotalW = 520;
    const pW = (pTotalW - pGap * 4) / 5;
    const pStartX = width / 2 - pTotalW / 2;
    const pBaseY = cursorY + heroH - 10;

    podiumOrder.forEach((pillar, idx) => {
      const px = pStartX + idx * (pW + pGap);
      const py = pBaseY - pillar.h;
      ctx.fillStyle = pillar.bg;
      drawTrapezoid(ctx, px, py, pW, pillar.h, 0.12);
      ctx.fill();

      ctx.fillStyle = pillar.text;
      ctx.font = '700 22px Fredoka, system-ui, sans-serif';
      ctx.fillText(pillar.rank, px + pW / 2, py + 26);
    });

    // Base bar
    ctx.fillStyle = '#0F3554';
    drawRoundedRect(ctx, pStartX - 18, pBaseY - 4, pTotalW + 36, 10, 5);
    ctx.fill();

    cursorY += heroH + 26;

    // Player avatars strip
    const shownPlayers = room.players.slice(0, 8);
    const avSize = 52;
    const avGap = 14;
    const stripW =
      shownPlayers.length * avSize + (shownPlayers.length - 1) * avGap;
    let avX = width / 2 - stripW / 2;
    shownPlayers.forEach((p) => {
      ctx.fillStyle = p.avatarColor;
      drawRoundedRect(ctx, avX, cursorY, avSize, avSize, 16);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0F3554';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        p.avatarEmoji || p.name.slice(0, 1).toUpperCase(),
        avX + avSize / 2,
        cursorY + 35,
      );
      avX += avSize + avGap;
    });
    cursorY += avSize + 28;
  } else {
    // Competitive Visual Stepped Podium (2º, 1º, 3º)
    const topPlayers = [...room.players].sort((a, b) => b.score - a.score);
    const podiumSlots = [
      {
        player: topPlayers[1],
        rank: '2º',
        bg: '#B8D959',
        text: '#0F3554',
        h: 120,
      },
      {
        player: topPlayers[0],
        rank: '1º',
        bg: '#F06EAA',
        text: '#FFFFFF',
        h: 162,
      },
      {
        player: topPlayers[2],
        rank: '3º',
        bg: '#5EC4E8',
        text: '#0F3554',
        h: 94,
      },
    ].filter((s) => Boolean(s.player));

    const stageX = cardX + 44;
    const stageW = cardW - 88;
    const stageH = 320;

    ctx.fillStyle = '#FFF8EA';
    drawRoundedRect(ctx, stageX, cursorY, stageW, stageH, 30);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0F3554';
    ctx.stroke();

    const baseY = cursorY + stageH - 18;
    const colW = 220;
    const colGap = 24;
    const groupW =
      podiumSlots.length * colW + (podiumSlots.length - 1) * colGap;
    const startX = width / 2 - groupW / 2;

    podiumSlots.forEach((slot, idx) => {
      const p = slot.player!;
      const px = startX + idx * (colW + colGap);
      const py = baseY - slot.h;

      // Avatar standing on podium
      const avS = 68;
      const avX = px + colW / 2 - avS / 2;
      const avY = py - avS - 46;

      ctx.fillStyle = '#0F3554';
      drawRoundedRect(ctx, avX, avY + 5, avS, avS, 20);
      ctx.fill();

      ctx.fillStyle = p.avatarColor;
      drawRoundedRect(ctx, avX, avY, avS, avS, 20);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0F3554';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 32px Fredoka, system-ui, sans-serif';
      ctx.fillText(
        p.avatarEmoji || p.name.slice(0, 1).toUpperCase(),
        avX + avS / 2,
        avY + 45,
      );

      // Crown for 1st
      if (slot.rank === '1º') {
        ctx.font = '700 28px system-ui, sans-serif';
        ctx.fillText('👑', avX + avS / 2, avY - 8);
      }

      // Player Name
      ctx.fillStyle = '#0F3554';
      ctx.font = '800 23px Nunito, system-ui, sans-serif';
      ctx.fillText(truncateText(p.name, 13), px + colW / 2, py - 14);

      // Trapezoid Pillar
      ctx.fillStyle = slot.bg;
      drawTrapezoid(ctx, px, py, colW, slot.h, 0.08);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0F3554';
      ctx.stroke();

      ctx.fillStyle = slot.text;
      ctx.font = '700 38px Fredoka, system-ui, sans-serif';
      ctx.fillText(slot.rank, px + colW / 2, py + 48);

      ctx.font = '800 24px Nunito, system-ui, sans-serif';
      ctx.fillText(`${p.score} pts`, px + colW / 2, py + 82);
    });

    // Base line
    ctx.fillStyle = '#0F3554';
    drawRoundedRect(ctx, stageX + 36, baseY - 4, stageW - 72, 10, 5);
    ctx.fill();

    cursorY += stageH + 26;
  }

  // 9. HIGHLIGHTS / AWARDS GRID (3 cards side-by-side)
  if (awards.length > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1D4E78';
    ctx.font = '800 20px Nunito, system-ui, sans-serif';
    ctx.fillText('DESTAQUES DA PARTIDA', width / 2, cursorY + 6);
    cursorY += 24;

    const shownAwards = awards.slice(0, 3);
    const awGap = 16;
    const awTotalW = cardW - 88;
    const awW =
      (awTotalW - awGap * (shownAwards.length - 1)) / shownAwards.length;
    const awH = 148;
    const awStartX = cardX + 44;

    shownAwards.forEach((award, idx) => {
      const ax = awStartX + idx * (awW + awGap);
      ctx.fillStyle = '#0F3554';
      drawRoundedRect(ctx, ax, cursorY + 5, awW, awH, 24);
      ctx.fill();

      ctx.fillStyle = award.softBg;
      drawRoundedRect(ctx, ax, cursorY, awW, awH, 24);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0F3554';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = award.accent;
      ctx.font = '800 17px Nunito, system-ui, sans-serif';
      ctx.fillText(award.label.toUpperCase(), ax + awW / 2, cursorY + 34);

      ctx.fillStyle = '#0F3554';
      ctx.font = '700 24px Fredoka, system-ui, sans-serif';
      ctx.fillText(truncateText(award.winner, 18), ax + awW / 2, cursorY + 78);

      ctx.fillStyle = '#1D4E78';
      ctx.font = '700 17px Nunito, system-ui, sans-serif';
      ctx.fillText(truncateText(award.detail, 26), ax + awW / 2, cursorY + 114);
    });

    cursorY += awH + 28;
  }

  // 10. MEMORABLE ROUND RECAP (Best / Last Round 1º vs 5º)
  if (room.history.length > 0) {
    const featuredRound =
      [...room.history].sort((a, b) => b.hits - a.hits)[0] ??
      room.history[room.history.length - 1];
    const topCard = featuredRound.cards.find(
      (c) => c.id === featuredRound.secretOrder[0],
    );
    const bottomCard = featuredRound.cards.find(
      (c) => c.id === featuredRound.secretOrder[4],
    );

    const recX = cardX + 44;
    const recW = cardW - 88;
    const recH = 148;

    ctx.fillStyle = '#FFF8F9';
    drawRoundedRect(ctx, recX, cursorY, recW, recH, 24);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(15, 53, 84, 0.18)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#C94483';
    ctx.font = '800 18px Nunito, system-ui, sans-serif';
    ctx.fillText(
      `RODADA MEMORÁVEL • ${featuredRound.rankerName.toUpperCase()} (${featuredRound.hits}/5 ACERTOS)`,
      recX + 26,
      cursorY + 36,
    );

    // 1º Ama pill
    ctx.fillStyle = '#F06EAA';
    drawRoundedRect(ctx, recX + 26, cursorY + 54, 96, 32, 10);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0F3554';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px Fredoka, system-ui, sans-serif';
    ctx.fillText('1º AMA', recX + 74, cursorY + 76);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F3554';
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.fillText(
      truncateText(topCard?.text ?? '', 44),
      recX + 136,
      cursorY + 78,
    );

    // 5º Odeia pill
    ctx.fillStyle = '#FACB3D';
    drawRoundedRect(ctx, recX + 26, cursorY + 98, 96, 32, 10);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0F3554';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F3554';
    ctx.font = '700 17px Fredoka, system-ui, sans-serif';
    ctx.fillText('5º ODEIA', recX + 74, cursorY + 120);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0F3554';
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.fillText(
      truncateText(bottomCard?.text ?? '', 44),
      recX + 136,
      cursorY + 122,
    );
  }

  // 11. Branded Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F3554';
  ctx.font = '800 24px Nunito, system-ui, sans-serif';
  const hostUrl =
    typeof window !== 'undefined' ? window.location.host : 'ojogodoranking';
  ctx.fillText(
    `Jogue com sua galera • ${hostUrl} • Sala ${room.code}`,
    width / 2,
    height - 46,
  );

  return canvas;
}

export function buildDynamicShareUrl(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): string {
  const isCoop = room.config.scoringMode === 'coop';
  const pct =
    room.teamMaxScore > 0
      ? Math.round((room.teamScore / room.teamMaxScore) * 100)
      : 0;

  const sortedPlayers = isCoop
    ? room.players.slice(0, 6)
    : [...room.players].sort((a, b) => b.score - a.score).slice(0, 3);

  const payload: SharePayload = {
    m: isCoop ? 'c' : 'v',
    t: isCoop ? affinity.title : 'Pódio Final!',
    s: isCoop
      ? affinity.subtitle
      : 'Quem melhor leu a mente da galera nessa partida?',
    pct,
    sc: room.teamScore,
    mx: room.teamMaxScore,
    r: Math.max(1, room.history.length),
    pc: room.players.length,
    top: sortedPlayers.map((p) => ({
      n: p.name.slice(0, 16),
      c: p.avatarColor,
      ...(isCoop ? {} : { p: p.score }),
    })),
    ...(awards[0]
      ? {
          aw: {
            l: awards[0].label.slice(0, 28),
            w: awards[0].winner.slice(0, 28),
          },
        }
      : {}),
  };

  const encoded = encodeSharePayload(payload);
  const origin =
    typeof window !== 'undefined' &&
    window.location.origin.startsWith('https://')
      ? window.location.origin
      : PRODUCTION_ORIGIN;

  return `${origin}/s/${encoded}`;
}

export function buildShareCaption(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): string {
  const shareUrl = buildDynamicShareUrl(room, affinity, awards);
  const lines: string[] = [
    room.config.scoringMode === 'coop'
      ? `🏆 O Jogo do Ranking — ${affinity.title}`
      : '🏆 O Jogo do Ranking — Pódio Final!',
  ];

  if (room.config.scoringMode === 'coop') {
    const pct =
      room.teamMaxScore > 0
        ? Math.round((room.teamScore / room.teamMaxScore) * 100)
        : 0;
    lines.push(
      `🎯 Sintonia da mesa: ${pct}% (${room.teamScore}/${room.teamMaxScore} posições em ${room.history.length} ${room.history.length === 1 ? 'rodada' : 'rodadas'})`,
    );
  } else {
    const winner = [...room.players].sort((a, b) => b.score - a.score)[0];
    if (winner) {
      lines.push(`👑 Campeão: ${winner.name} (${winner.score} pts)`);
    }
  }

  if (awards[0]) {
    lines.push(`✨ ${awards[0].label}: ${awards[0].winner}`);
  }

  lines.push(`Bora jogar também: ${shareUrl}`);

  return lines.join('\n');
}

export async function copyResultCardImage(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  try {
    const canvas = renderResultCardCanvas(room, affinity, awards);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!blob) return false;

    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export function getResultCardDataUrl(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): string {
  const canvas = renderResultCardCanvas(room, affinity, awards);
  return canvas.toDataURL('image/png');
}

export function downloadResultCard(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): void {
  const dataUrl = getResultCardDataUrl(room, affinity, awards);
  const link = document.createElement('a');
  link.download = `o-jogo-do-ranking-${room.code.toLowerCase()}.png`;
  link.href = dataUrl;
  link.click();
}

export async function shareResultCardNative(
  room: RoomState,
  affinity: AffinityBadge,
  awards: MatchAward[],
): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.share) return false;

  const canvas = renderResultCardCanvas(room, affinity, awards);
  const caption = buildShareCaption(room, affinity, awards);

  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );

    if (blob) {
      const file = new File(
        [blob],
        `o-jogo-do-ranking-${room.code.toLowerCase()}.png`,
        { type: 'image/png' },
      );

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'O Jogo do Ranking',
          text: caption,
          files: [file],
        });
        return true;
      }
    }

    await navigator.share({
      title: 'O Jogo do Ranking',
      text: caption,
    });
    return true;
  } catch (err) {
    // If the user explicitly dismissed the native share sheet, don't fallback-download
    if (err instanceof DOMException && err.name === 'AbortError') {
      return true;
    }
    return false;
  }
}
