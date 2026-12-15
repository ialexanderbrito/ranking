import { decodeSharePayload } from '../src/lib/sharePayload';

export const config = {
  runtime: 'edge',
};

const SITE_ORIGIN = 'https://jogo-ranking.vercel.app';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function handler(req: Request): Response {
  const url = new URL(req.url);
  const raw = url.searchParams.get('d') ?? '';
  const data = decodeSharePayload(raw);

  const safeEncoded = raw.replace(/[^A-Za-z0-9_-]/g, '');
  const sharePageUrl = safeEncoded
    ? `${SITE_ORIGIN}/s/${safeEncoded}`
    : `${SITE_ORIGIN}/`;
  const ogImageUrl =
    data && safeEncoded
      ? `${SITE_ORIGIN}/api/og?d=${safeEncoded}`
      : `${SITE_ORIGIN}/og-image.png`;

  let title = 'O Jogo do Ranking — Party Game Online';
  let description =
    'Ordene 5 temas do que mais ama ao que mais odeia e descubra o quanto a galera realmente conhece você!';

  if (data) {
    if (data.m === 'c') {
      title = `${data.t} (${data.pct}%) — O Jogo do Ranking`;
      description = `A mesa fez ${data.pct}% de sintonia (${data.sc}/${data.mx} posições exatas em ${data.r} ${data.r === 1 ? 'rodada' : 'rodadas'}). Bora jogar também!`;
    } else {
      const champ = data.top[0];
      title = champ
        ? `${champ.n} venceu no pódio (${champ.p ?? 0} pts) — O Jogo do Ranking`
        : 'Pódio Final — O Jogo do Ranking';
      description = `Partida competitiva com ${data.pc} jogadores e ${data.r} ${data.r === 1 ? 'rodada' : 'rodadas'}. Descubra quem melhor lê a mente da galera!`;
    }
  }

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeImage = escapeHtml(ogImageUrl);
  const safeUrl = escapeHtml(sharePageUrl);

  const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <link rel="canonical" href="${SITE_ORIGIN}/" />

    <meta property="og:type" content="website" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:site_name" content="O Jogo do Ranking" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${safeTitle}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="${safeUrl}" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
    <meta name="twitter:image:alt" content="${safeTitle}" />

    <meta http-equiv="refresh" content="0;url=${SITE_ORIGIN}/" />
    <script>window.location.replace(${JSON.stringify(`${SITE_ORIGIN}/`)});</script>
  </head>
  <body style="font-family:system-ui,sans-serif;background:#FCE4EC;color:#0F3554;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:24px;">
    <div>
      <p style="font-weight:700;font-size:18px;margin:0 0 12px;">Redirecionando para O Jogo do Ranking...</p>
      <a href="${SITE_ORIGIN}/" style="color:#C94483;font-weight:700;">Clique aqui se não abrir automaticamente</a>
    </div>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
