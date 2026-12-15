export interface SharePlayerSummary {
  n: string;
  c: string;
  p?: number;
}

export interface ShareAwardSummary {
  l: string;
  w: string;
}

export interface SharePayload {
  m: 'c' | 'v';
  t: string;
  s: string;
  pct: number;
  sc: number;
  mx: number;
  r: number;
  pc: number;
  top: SharePlayerSummary[];
  aw?: ShareAwardSummary;
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function clampText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback = 0,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeSharePayload(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeSharePayload(
  raw: string | null | undefined,
): SharePayload | null {
  if (!raw || raw.length > 1800) return null;

  try {
    const bytes = base64UrlToBytes(raw);
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return null;

    const data = parsed as Record<string, unknown>;
    const mode = data.m === 'v' ? 'v' : 'c';

    const rawTop = Array.isArray(data.top) ? data.top.slice(0, 6) : [];
    const top: SharePlayerSummary[] = [];
    for (const item of rawTop) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const name = clampText(entry.n, 16);
      if (!name) continue;
      const color =
        typeof entry.c === 'string' && HEX_COLOR_RE.test(entry.c)
          ? entry.c
          : '#F06EAA';
      const player: SharePlayerSummary = { n: name, c: color };
      if (typeof entry.p === 'number' && Number.isFinite(entry.p)) {
        player.p = clampInt(entry.p, 0, 999, 0);
      }
      top.push(player);
    }

    let aw: ShareAwardSummary | undefined;
    if (data.aw && typeof data.aw === 'object') {
      const award = data.aw as Record<string, unknown>;
      const l = clampText(award.l, 28);
      const w = clampText(award.w, 28);
      if (l && w) {
        aw = { l, w };
      }
    }

    return {
      m: mode,
      t: clampText(data.t, 36, mode === 'c' ? 'FIM DE JOGO!' : 'PÓDIO FINAL!'),
      s: clampText(
        data.s,
        96,
        'Ordene 5 temas do que mais ama ao que mais odeia e veja quem conhece você!',
      ),
      pct: clampInt(data.pct, 0, 100, 0),
      sc: clampInt(data.sc, 0, 999, 0),
      mx: clampInt(data.mx, 0, 999, 0),
      r: clampInt(data.r, 1, 50, 1),
      pc: clampInt(data.pc, 2, 10, Math.max(2, top.length)),
      top,
      aw,
    };
  } catch {
    return null;
  }
}
