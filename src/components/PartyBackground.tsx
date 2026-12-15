import type React from 'react';

export const PartyBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 90% 70% at 50% 28%, #FFF9F2 0%, #FDEAF1 52%, #F9D9E6 100%)',
      }}
    >
      {/* Top 5-color podium accent ribbon */}
      <div className="absolute inset-x-0 top-0 flex h-1.5">
        <span className="flex-1 bg-[#F06EAA]" />
        <span className="flex-1 bg-[#B8D959]" />
        <span className="flex-1 bg-[#5EC4E8]" />
        <span className="flex-1 bg-[#F48C42]" />
        <span className="flex-1 bg-[#FACB3D]" />
      </div>

      {/* Soft masked rotating sunburst rays radiating from center */}
      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.9) 10%, rgba(0,0,0,0.4) 48%, transparent 78%)',
          maskImage:
            'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.9) 10%, rgba(0,0,0,0.4) 48%, transparent 78%)',
        }}
      >
        <div
          className="animate-sunburst absolute top-[42%] left-1/2 h-[200vmax] w-[200vmax] opacity-65"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,255,255,0.75) 0deg 10deg, transparent 10deg 22deg)',
          }}
        />
      </div>

      {/* Soft-masked halftone gold dot clouds (inspired by Image 1 box backdrop) */}
      <div
        className="halftone-dots absolute -top-20 -left-16 h-[26rem] w-[26rem] opacity-85"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 42% 42%, black 22%, transparent 68%)',
          maskImage:
            'radial-gradient(circle at 42% 42%, black 22%, transparent 68%)',
        }}
      />
      <div
        className="halftone-dots absolute -right-16 -bottom-20 h-[28rem] w-[28rem] opacity-85"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 58% 58%, black 22%, transparent 68%)',
          maskImage:
            'radial-gradient(circle at 58% 58%, black 22%, transparent 68%)',
        }}
      />

      {/* Ambient pastel color glows */}
      <div className="absolute top-[10%] right-[6%] h-72 w-72 rounded-full bg-[#F06EAA]/12 blur-3xl" />
      <div className="absolute bottom-[12%] left-[5%] h-80 w-80 rounded-full bg-[#5EC4E8]/14 blur-3xl" />
      <div className="absolute top-[52%] right-[12%] h-64 w-64 rounded-full bg-[#FACB3D]/15 blur-3xl" />
      <div className="absolute top-[38%] left-[12%] h-56 w-56 rounded-full bg-[#B8D959]/12 blur-3xl" />

      {/* Subtle decorative angled card silhouettes framing wide screens */}
      <div className="theme-card-cool absolute top-24 -left-10 hidden h-28 w-44 -rotate-12 rounded-2xl opacity-35 xl:block" />
      <div className="theme-card-warm absolute -right-10 bottom-24 hidden h-28 w-44 rotate-12 rounded-2xl opacity-35 xl:block" />
      <div className="ranking-card-back absolute top-28 -right-8 hidden h-36 w-24 rotate-[14deg] rounded-2xl opacity-35 xl:block" />
      <div className="ranking-card-back absolute bottom-20 -left-8 hidden h-36 w-24 -rotate-[14deg] rounded-2xl opacity-35 xl:block" />
    </div>
  );
};
