import type React from 'react';

interface RankingLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASS_MAP: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-24',
  sm: 'w-40 sm:w-44',
  md: 'w-56 sm:w-64',
  lg: 'w-68 sm:w-84',
};

export const RankingLogo: React.FC<RankingLogoProps> = ({ size = 'lg' }) => {
  const widthClass = SIZE_CLASS_MAP[size];

  return (
    <div className={`inline-block select-none ${widthClass}`}>
      <svg
        viewBox="0 0 360 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full drop-shadow-[0_6px_12px_rgba(15,53,84,0.18)]"
        role="img"
        aria-label="O Jogo do Ranking"
      >
        <defs>
          <linearGradient
            id="ranking-rainbow-stroke"
            x1="20"
            y1="45"
            x2="340"
            y2="100"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#5EC4E8" />
            <stop offset="28%" stopColor="#B8D959" />
            <stop offset="55%" stopColor="#FACB3D" />
            <stop offset="78%" stopColor="#F06EAA" />
            <stop offset="100%" stopColor="#5EC4E8" />
          </linearGradient>
        </defs>

        <g transform="rotate(-4 180 64)">
          <text
            x="28"
            y="38"
            fontFamily="Fredoka, system-ui, sans-serif"
            fontWeight="700"
            fontSize="24"
            fontStyle="italic"
            letterSpacing="0.5"
            stroke="#0F3554"
            strokeWidth="10"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="#FFFFFF"
          >
            O JOGO DO
          </text>

          <text
            x="180"
            y="102"
            textAnchor="middle"
            fontFamily="Fredoka, system-ui, sans-serif"
            fontWeight="700"
            fontSize="66"
            fontStyle="italic"
            letterSpacing="1"
            stroke="#0F3554"
            strokeWidth="22"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="#0F3554"
          >
            RANKING
          </text>

          <text
            x="180"
            y="102"
            textAnchor="middle"
            fontFamily="Fredoka, system-ui, sans-serif"
            fontWeight="700"
            fontSize="66"
            fontStyle="italic"
            letterSpacing="1"
            stroke="url(#ranking-rainbow-stroke)"
            strokeWidth="11"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="#FFFFFF"
          >
            RANKING
          </text>
        </g>
      </svg>
    </div>
  );
};
