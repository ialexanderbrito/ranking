import { ImageResponse } from '@vercel/og';

import type { SharePayload } from '../src/lib/sharePayload';
import { decodeSharePayload } from '../src/lib/sharePayload';

export const config = {
  runtime: 'edge',
};

const PODIUM_COLORS = ['#F06EAA', '#B8D959', '#5EC4E8', '#F48C42', '#FACB3D'];

const DEFAULT_PAYLOAD: SharePayload = {
  m: 'c',
  t: 'O JOGO DO RANKING',
  s: 'Ordene 5 temas do que mais ama ao que mais odeia e descubra quem conhece você!',
  pct: 80,
  sc: 8,
  mx: 10,
  r: 2,
  pc: 4,
  top: [
    { n: 'Alex', c: '#F06EAA' },
    { n: 'Mari', c: '#5EC4E8' },
    { n: 'Dani', c: '#B8D959' },
  ],
};

async function loadGoogleFont(
  family: string,
  weight: number,
): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=swap`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\('truetype'\)/);
    const fontUrl = match?.[1] ?? css.match(/src:\s*url\(([^)]+)\)/)?.[1];
    if (!fontUrl) return null;
    const fontRes = await fetch(fontUrl);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function handler(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const raw = searchParams.get('d');
  const data = decodeSharePayload(raw) ?? DEFAULT_PAYLOAD;

  const [fredokaBold, nunitoBold] = await Promise.all([
    loadGoogleFont('Fredoka', 700),
    loadGoogleFont('Nunito', 800),
  ]);

  const fonts: {
    name: string;
    data: ArrayBuffer;
    weight: 700 | 800;
    style: 'normal';
  }[] = [];

  if (fredokaBold) {
    fonts.push({
      name: 'Fredoka',
      data: fredokaBold,
      weight: 700,
      style: 'normal',
    });
  }
  if (nunitoBold) {
    fonts.push({
      name: 'Nunito',
      data: nunitoBold,
      weight: 800,
      style: 'normal',
    });
  }

  const isCoop = data.m === 'c';
  const roundsLabel = `${data.r} ${data.r === 1 ? 'rodada' : 'rodadas'}`;
  const playersLabel = `${data.pc} jogadores`;
  const modeLabel = isCoop ? 'Cooperativo' : 'Competitivo';

  const competitivePodium = [
    {
      player: data.top[1],
      rank: '2º',
      bg: '#B8D959',
      ink: '#0F3554',
      height: 120,
    },
    {
      player: data.top[0],
      rank: '1º',
      bg: '#F06EAA',
      ink: '#FFFFFF',
      height: 168,
    },
    {
      player: data.top[2],
      rank: '3º',
      bg: '#5EC4E8',
      ink: '#0F3554',
      height: 94,
    },
  ].filter((item) => Boolean(item.player));

  const coopPillars = [
    { rank: '4º', bg: '#F48C42', ink: '#FFFFFF', height: 56 },
    { rank: '2º', bg: '#B8D959', ink: '#0F3554', height: 84 },
    { rank: '1º', bg: '#F06EAA', ink: '#FFFFFF', height: 112 },
    { rank: '3º', bg: '#5EC4E8', ink: '#0F3554', height: 70 },
    { rank: '5º', bg: '#FACB3D', ink: '#0F3554', height: 46 },
  ];

  return new ImageResponse(
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        background:
          'linear-gradient(135deg, #FFF9F2 0%, #FCE4EC 55%, #F7CBE0 100%)',
        fontFamily: nunitoBold ? 'Nunito, sans-serif' : 'sans-serif',
        color: '#0F3554',
        position: 'relative',
      }}
    >
      {/* Top 5-color Podium Stripe */}
      <div style={{ display: 'flex', width: '100%', height: '14px' }}>
        {PODIUM_COLORS.map((color) => (
          <div
            key={color}
            style={{ display: 'flex', flex: 1, backgroundColor: color }}
          />
        ))}
      </div>

      {/* Main Two-Column Stage */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          padding: '38px 52px 42px',
          gap: '38px',
          alignItems: 'center',
        }}
      >
        {/* LEFT COLUMN: Brand, Ribbon, Meta & Highlight */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            justifyContent: 'space-between',
            height: '100%',
            paddingTop: '6px',
            paddingBottom: '6px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Brand Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '18px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#FACB3D',
                  border: '3px solid #0F3554',
                  boxShadow: '0 4px 0 #0F3554',
                  borderRadius: '999px',
                  padding: '6px 18px',
                  fontFamily: fredokaBold
                    ? 'Fredoka, sans-serif'
                    : 'sans-serif',
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#0F3554',
                }}
              >
                O JOGO DO RANKING
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#FDE3F0',
                  border: '2.5px solid #0F3554',
                  borderRadius: '999px',
                  padding: '6px 16px',
                  fontSize: '16px',
                  fontWeight: 800,
                  color: '#9E245E',
                }}
              >
                {modeLabel}
              </div>
            </div>

            {/* Magenta Callout Title */}
            <div
              style={{
                display: 'flex',
                alignSelf: 'flex-start',
                background: 'linear-gradient(135deg, #C83EA3 0%, #87238A 100%)',
                border: '3.5px solid #0F3554',
                boxShadow: '0 6px 0 #0F3554',
                borderRadius: '22px',
                padding: '12px 26px',
                fontFamily: fredokaBold ? 'Fredoka, sans-serif' : 'sans-serif',
                fontSize: '40px',
                fontWeight: 700,
                color: '#FFFFFF',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
              }}
            >
              {data.t}
            </div>

            {/* Subtitle */}
            <div
              style={{
                display: 'flex',
                marginTop: '20px',
                fontSize: '23px',
                lineHeight: 1.35,
                fontWeight: 800,
                color: '#1D4E78',
                maxWidth: '500px',
              }}
            >
              {data.s}
            </div>

            {/* Highlight Award */}
            {data.aw && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  marginTop: '22px',
                  backgroundColor: '#FFF8EA',
                  border: '3px solid #0F3554',
                  boxShadow: '0 4px 0 #0F3554',
                  borderRadius: '20px',
                  padding: '12px 20px',
                  alignSelf: 'flex-start',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#C94483',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                  }}
                >
                  {data.aw.l}
                </div>
                <div
                  style={{
                    display: 'flex',
                    marginTop: '2px',
                    fontFamily: fredokaBold
                      ? 'Fredoka, sans-serif'
                      : 'sans-serif',
                    fontSize: '22px',
                    fontWeight: 700,
                    color: '#0F3554',
                  }}
                >
                  {data.aw.w}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Meta Pills */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#FFFFFF',
                border: '2.5px solid #0F3554',
                boxShadow: '0 3px 0 #0F3554',
                borderRadius: '999px',
                padding: '7px 16px',
                fontFamily: fredokaBold ? 'Fredoka, sans-serif' : 'sans-serif',
                fontSize: '17px',
                fontWeight: 700,
              }}
            >
              {playersLabel}
            </div>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#DFF5FD',
                border: '2.5px solid #0F3554',
                boxShadow: '0 3px 0 #0F3554',
                borderRadius: '999px',
                padding: '7px 16px',
                fontFamily: fredokaBold ? 'Fredoka, sans-serif' : 'sans-serif',
                fontSize: '17px',
                fontWeight: 700,
              }}
            >
              {roundsLabel}
            </div>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#B8D959',
                border: '2.5px solid #0F3554',
                boxShadow: '0 3px 0 #0F3554',
                borderRadius: '999px',
                padding: '7px 16px',
                fontFamily: fredokaBold ? 'Fredoka, sans-serif' : 'sans-serif',
                fontSize: '16px',
                fontWeight: 700,
              }}
            >
              jogo-ranking.vercel.app
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Tactile Result Stage Card */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '510px',
            height: '510px',
            backgroundColor: '#FFFFFF',
            border: '4px solid #0F3554',
            boxShadow: '0 10px 0 #0F3554',
            borderRadius: '34px',
            overflow: 'hidden',
          }}
        >
          {/* Card Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFF8EA',
              borderBottom: '3px solid rgba(15, 53, 84, 0.14)',
              padding: '14px 24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontFamily: fredokaBold ? 'Fredoka, sans-serif' : 'sans-serif',
                fontSize: '18px',
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '999px',
                  backgroundColor: '#F06EAA',
                }}
              />
              {isCoop ? 'Sintonia da Mesa' : 'Pódio da Partida'}
            </div>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#FDE3F0',
                border: '2px solid #0F3554',
                borderRadius: '999px',
                padding: '3px 12px',
                fontSize: '13px',
                fontWeight: 800,
                color: '#9E245E',
              }}
            >
              FIM DE JOGO
            </div>
          </div>

          {/* Card Content */}
          {isCoop ? (
            <div
              style={{
                display: 'flex',
                flex: 1,
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '24px 24px 0',
              }}
            >
              {/* Big Score Box */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#FFF8EA',
                  border: '3.5px solid #0F3554',
                  boxShadow: '0 6px 0 #0F3554',
                  borderRadius: '28px',
                  padding: '18px 44px',
                  width: '100%',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    fontFamily: fredokaBold
                      ? 'Fredoka, sans-serif'
                      : 'sans-serif',
                    fontSize: '86px',
                    lineHeight: 1,
                    fontWeight: 700,
                    color: '#C94483',
                  }}
                >
                  {data.pct}%
                </div>
                <div
                  style={{
                    display: 'flex',
                    marginTop: '8px',
                    fontSize: '20px',
                    fontWeight: 800,
                    color: '#0F3554',
                  }}
                >
                  {data.sc} de {data.mx} posições exatas
                </div>
              </div>

              {/* Players Strip */}
              {data.top.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: '8px',
                    marginTop: '14px',
                  }}
                >
                  {data.top.slice(0, 5).map((player) => (
                    <div
                      key={player.n}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#FFFFFF',
                        border: '2px solid rgba(15, 53, 84, 0.2)',
                        borderRadius: '999px',
                        padding: '4px 12px 4px 6px',
                        fontSize: '15px',
                        fontWeight: 800,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          width: '24px',
                          height: '24px',
                          borderRadius: '999px',
                          backgroundColor: player.c,
                          border: '2px solid #0F3554',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 800,
                        }}
                      >
                        {player.n.slice(0, 1).toUpperCase()}
                      </div>
                      {player.n}
                    </div>
                  ))}
                </div>
              )}

              {/* 5-step Podium Pillars */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: '10px',
                  width: '100%',
                  marginTop: 'auto',
                  paddingTop: '14px',
                }}
              >
                {coopPillars.map((pillar) => (
                  <div
                    key={pillar.rank}
                    style={{
                      display: 'flex',
                      flex: 1,
                      height: `${pillar.height}px`,
                      backgroundColor: pillar.bg,
                      color: pillar.ink,
                      borderTopLeftRadius: '14px',
                      borderTopRightRadius: '14px',
                      borderTop: '3px solid #0F3554',
                      borderLeft: '3px solid #0F3554',
                      borderRight: '3px solid #0F3554',
                      justifyContent: 'center',
                      paddingTop: '10px',
                      fontFamily: fredokaBold
                        ? 'Fredoka, sans-serif'
                        : 'sans-serif',
                      fontSize: '22px',
                      fontWeight: 700,
                    }}
                  >
                    {pillar.rank}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flex: 1,
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '20px 24px 0',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: '16px',
                  width: '100%',
                }}
              >
                {competitivePodium.map((slot) => {
                  const player = slot.player!;
                  const isFirst = slot.rank === '1º';
                  return (
                    <div
                      key={slot.rank}
                      style={{
                        display: 'flex',
                        flex: 1,
                        flexDirection: 'column',
                        alignItems: 'center',
                      }}
                    >
                      {isFirst && (
                        <div
                          style={{
                            display: 'flex',
                            backgroundColor: '#FACB3D',
                            border: '2.5px solid #0F3554',
                            borderRadius: '999px',
                            padding: '2px 10px',
                            fontSize: '12px',
                            fontWeight: 800,
                            marginBottom: '6px',
                          }}
                        >
                          CAMPEÃO
                        </div>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          width: isFirst ? '74px' : '62px',
                          height: isFirst ? '74px' : '62px',
                          borderRadius: '20px',
                          backgroundColor: player.c,
                          border: '3px solid #0F3554',
                          boxShadow: '0 4px 0 #0F3554',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#FFFFFF',
                          fontFamily: fredokaBold
                            ? 'Fredoka, sans-serif'
                            : 'sans-serif',
                          fontSize: isFirst ? '32px' : '26px',
                          fontWeight: 700,
                        }}
                      >
                        {player.n.slice(0, 1).toUpperCase()}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          marginTop: '10px',
                          marginBottom: '10px',
                          fontSize: '18px',
                          fontWeight: 800,
                          color: '#0F3554',
                        }}
                      >
                        {player.n}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          width: '100%',
                          height: `${slot.height}px`,
                          backgroundColor: slot.bg,
                          color: slot.ink,
                          borderTopLeftRadius: '18px',
                          borderTopRightRadius: '18px',
                          borderTop: '3px solid #0F3554',
                          borderLeft: '3px solid #0F3554',
                          borderRight: '3px solid #0F3554',
                          paddingTop: '14px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            fontFamily: fredokaBold
                              ? 'Fredoka, sans-serif'
                              : 'sans-serif',
                            fontSize: '30px',
                            fontWeight: 700,
                          }}
                        >
                          {slot.rank}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            marginTop: '6px',
                            backgroundColor: 'rgba(255,255,255,0.88)',
                            borderRadius: '999px',
                            padding: '3px 12px',
                            fontSize: '15px',
                            fontWeight: 800,
                            color: '#0F3554',
                          }}
                        >
                          {player.p ?? 0} pts
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              height: '10px',
              width: '100%',
              backgroundColor: '#0F3554',
            }}
          />
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts,
      headers: {
        'Cache-Control': 'public, immutable, no-transform, max-age=31536000',
      },
    },
  );
}
