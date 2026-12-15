import type React from 'react';
import { useState } from 'react';

import {
  ArrowLeft01Icon,
  LockPasswordIcon,
  Login01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { motion } from 'motion/react';

import { RankingLogo } from './RankingLogo';

interface InviteScreenProps {
  roomCode: string;
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired: boolean;
  onJoinRoom: (code: string, name: string, password?: string) => void;
  onBackHome: () => void;
}

export const InviteScreen: React.FC<InviteScreenProps> = ({
  roomCode,
  isFirebaseConfigured,
  loading,
  error,
  passwordRequired,
  onJoinRoom,
  onBackHome,
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onJoinRoom(roomCode, name.trim() || 'Jogador', password);
  };

  return (
    <div className="safe-screen flex flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-5 text-center">
          <RankingLogo size="md" />
        </div>

        <div className="ranking-panel rounded-3xl p-6 sm:p-7">
          <div className="mb-5 rounded-2xl border-2 border-[#0F3554]/15 bg-[#FDE3F0] p-4 text-center">
            <p className="text-xs font-extrabold tracking-wider text-[#C94483] uppercase">
              Você foi convidado para a sala
            </p>
            <p className="mt-1 font-display text-3xl font-bold tracking-[0.18em] text-[#0F3554] tabular-nums">
              {roomCode}
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="mb-4 rounded-2xl border-2 border-[#F48C42]/40 bg-[#FEE9D9] p-3 text-xs font-bold text-[#9A420C]">
              Firebase ainda não configurado neste ambiente. Configure o{' '}
              <code>.env.local</code> para salas online ou volte e teste o Modo
              Demo.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-2xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] p-3 text-xs font-bold text-[#9E245E] sm:text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="invite-name"
                className="mb-1.5 block text-xs font-extrabold tracking-wider text-[#1D4E78] uppercase"
              >
                Seu apelido na mesa
              </label>
              <input
                id="invite-name"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Alex, Mari, Dani..."
                className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-3 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-base"
              />
            </div>

            {passwordRequired && (
              <div>
                <label
                  htmlFor="invite-password"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-[#1D4E78] uppercase"
                >
                  <HugeiconsIcon
                    icon={LockPasswordIcon}
                    size={14}
                    strokeWidth={2.3}
                  />
                  Senha da sala
                </label>
                <input
                  id="invite-password"
                  type="password"
                  maxLength={32}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite a senha da sala..."
                  className="w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 py-3 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="btn-party-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
            >
              <HugeiconsIcon icon={Login01Icon} size={20} strokeWidth={2.3} />
              {loading ? 'Entrando...' : 'Entrar na Sala'}
            </button>
          </form>

          <button
            type="button"
            onClick={onBackHome}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-extrabold text-[#1D4E78] transition-colors hover:text-[#0F3554]"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={2.3} />
            Voltar para a tela inicial
          </button>
        </div>
      </motion.div>
    </div>
  );
};
