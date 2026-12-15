import type React from 'react';

import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { RankingLogo } from './RankingLogo';

interface NotFoundScreenProps {
  pathname: string;
  onGoHome: () => void;
}

export const NotFoundScreen: React.FC<NotFoundScreenProps> = ({
  pathname,
  onGoHome,
}) => {
  return (
    <div className="safe-screen flex flex-col items-center justify-center p-6 text-center">
      <RankingLogo size="md" />
      <div className="ranking-panel mt-6 w-full max-w-md rounded-3xl p-7">
        <span className="inline-block rounded-full border-2 border-[#0F3554] bg-[#FACB3D] px-3 py-1 font-display text-xs font-bold text-[#0F3554]">
          5º LUGAR — PÁGINA PERDIDA
        </span>
        <h1 className="mt-3 font-display text-2xl font-bold text-[#0F3554]">
          Ops! Essa rota não existe
        </h1>
        <p className="mt-2 text-sm font-semibold text-[#0F3554]/75">
          Não encontramos <code className="font-mono">{pathname}</code>. Volte
          para a tela inicial para criar ou entrar em uma sala.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="btn-party-primary mt-6 inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-base font-bold"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.4} />
          Voltar para o início
        </button>
      </div>
    </div>
  );
};
