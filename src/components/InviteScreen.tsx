import type React from 'react';
import { useState } from 'react';

import {
  ArrowLeft01Icon,
  LockPasswordIcon,
  Login01Icon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { AnimatePresence, motion } from 'motion/react';

import { PODIUM_META } from '@/data/decks';
import { AVATAR_COLORS } from '@/lib/gameEngine';
import {
  AVATAR_EMOJIS,
  loadPlayerPrefs,
  savePlayerPrefs,
} from '@/lib/playerPrefs';
import type { PlayerProfile } from '@/types/game';

import { RankingLogo } from './RankingLogo';

interface InviteScreenProps {
  roomCode: string;
  isFirebaseConfigured: boolean;
  loading: boolean;
  error: string | null;
  passwordRequired: boolean;
  onJoinRoom: (code: string, profile: PlayerProfile, password?: string) => void;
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
  const initialPrefs = loadPlayerPrefs();
  const [name, setName] = useState(initialPrefs.name);
  const [avatarColor, setAvatarColor] = useState(initialPrefs.avatarColor);
  const [avatarEmoji, setAvatarEmoji] = useState(initialPrefs.avatarEmoji);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [password, setPassword] = useState('');

  const avatarInitial = (name.trim() || 'J').slice(0, 1).toUpperCase();

  const handleNameChange = (value: string) => {
    setName(value);
    savePlayerPrefs({ name: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    savePlayerPrefs({ name: name.trim(), avatarColor, avatarEmoji });
    onJoinRoom(
      roomCode,
      {
        name: name.trim() || 'Jogador',
        avatarColor,
        avatarEmoji: avatarEmoji || undefined,
      },
      password,
    );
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

        <div className="ranking-panel overflow-hidden rounded-[2rem]">
          {/* Signature 5-color Podium Top Stripe */}
          <div className="flex h-2 w-full">
            {PODIUM_META.map((slot) => (
              <span
                key={slot.rank}
                style={{ backgroundColor: slot.bg }}
                className="flex-1"
              />
            ))}
          </div>

          <div className="p-6 sm:p-7">
            <div className="mb-5 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FFF8EA] p-4 text-center">
              <p className="text-[11px] font-extrabold tracking-widest text-[#C94483] uppercase">
                Você foi convidado para a sala
              </p>
              <p className="mt-1 font-display text-3xl font-bold tracking-[0.2em] text-[#0F3554] tabular-nums">
                {roomCode}
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="mb-4 rounded-2xl border-2 border-[#F48C42]/40 bg-[#FEE9D9] p-3 text-xs font-bold text-[#9A420C]">
                Firebase ainda não configurado neste ambiente. Configure o{' '}
                <code>.env.local</code> para salas online ou volte e teste o
                Modo Demo.
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-2xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] p-3 text-xs font-bold text-[#9E245E] sm:text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="invite-name"
                    className="text-[11px] font-extrabold tracking-wider text-[#1D4E78] uppercase"
                  >
                    Seu apelido & avatar
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker((prev) => !prev)}
                    className="cursor-pointer text-[11px] font-extrabold text-[#C94483] hover:underline"
                  >
                    {showAvatarPicker ? 'Fechar cores' : 'Personalizar'}
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker((prev) => !prev)}
                    style={{ backgroundColor: avatarColor }}
                    title="Clique para trocar cor ou emoji do avatar"
                    className="press-tactile flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-[#0F3554] font-display text-lg font-bold text-white shadow-[0_3px_0_#0F3554]"
                  >
                    {avatarEmoji || avatarInitial}
                  </button>
                  <input
                    id="invite-name"
                    type="text"
                    maxLength={18}
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="Ex: Alex, Mari, Dani..."
                    className="h-12 w-full rounded-2xl border-2 border-[#0F3554]/20 bg-[#FFF8F9] px-4 text-sm font-bold text-[#0F3554] transition-colors placeholder:text-[#0F3554]/40 focus:border-[#F06EAA] focus:bg-white focus:outline-none sm:text-base"
                  />
                </div>

                <AnimatePresence initial={false}>
                  {showAvatarPicker && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2.5 space-y-2 rounded-2xl border-2 border-[#0F3554]/12 bg-[#FFF8EA] p-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {AVATAR_COLORS.slice(0, 8).map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => {
                                setAvatarColor(color);
                                savePlayerPrefs({ avatarColor: color });
                              }}
                              aria-label={`Cor ${color}`}
                              style={{ backgroundColor: color }}
                              className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                                avatarColor === color
                                  ? 'scale-110 border-[#0F3554] ring-2 ring-[#0F3554]/25'
                                  : 'border-white hover:scale-105'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {AVATAR_EMOJIS.map((emoji) => (
                            <button
                              key={emoji || 'letter'}
                              type="button"
                              onClick={() => {
                                setAvatarEmoji(emoji);
                                savePlayerPrefs({ avatarEmoji: emoji });
                              }}
                              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border text-xs font-bold ${
                                avatarEmoji === emoji
                                  ? 'border-[#0F3554] bg-white shadow-[0_1px_0_#0F3554]'
                                  : 'border-transparent hover:bg-white/70'
                              }`}
                            >
                              {emoji || avatarInitial}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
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
                className="btn-party-primary flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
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
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={15}
                strokeWidth={2.3}
              />
              Voltar para a tela inicial
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
