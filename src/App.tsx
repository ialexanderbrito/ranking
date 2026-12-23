import { useEffect, useState } from 'react';

import { GameTable } from '@/components/GameTable';
import { HomeScreen } from '@/components/HomeScreen';
import { InviteScreen } from '@/components/InviteScreen';
import { LoadingScreen } from '@/components/LoadingScreen';
import { LobbyScreen } from '@/components/LobbyScreen';
import { NotFoundScreen } from '@/components/NotFoundScreen';
import { PartyBackground } from '@/components/PartyBackground';
import { TvHomeScreen } from '@/components/TvHomeScreen';
import { TvScreen } from '@/components/TvScreen';
import { useGameRoom } from '@/hooks/useGameRoom';
import { useTvEnvironment } from '@/hooks/useTvEnvironment';

type AppRoute =
  | { type: 'home' }
  | { type: 'invite'; code: string }
  | { type: 'tv'; code: string }
  | { type: 'not-found'; pathname: string };

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/' || pathname === '') {
    return { type: 'home' };
  }

  const inviteMatch = pathname.match(/^\/r\/([A-Za-z0-9]{4,6})\/?$/);
  if (inviteMatch) {
    return { type: 'invite', code: inviteMatch[1].toUpperCase() };
  }

  const tvMatch = pathname.match(/^\/tv\/([A-Za-z0-9]{4,6})\/?$/);
  if (tvMatch) {
    return { type: 'tv', code: tvMatch[1].toUpperCase() };
  }

  return { type: 'not-found', pathname };
}

export function App() {
  const {
    room,
    playerId,
    isHost,
    isTvDisplay,
    isRanker,
    isDemoMode,
    isFirebaseConfigured,
    totalRounds,
    loading,
    error,
    passwordRequired,
    createRoom,
    createTvRoom,
    resumeTvRoom,
    createPassAndPlayRoom,
    joinRoom,
    leaveRoom,
    deleteRoom,
    addBot,
    addLocalPlayer,
    kickPlayer,
    shufflePlayersOrder,
    transferHost,
    updateConfig,
    startNextRound,
    completeDeckPick,
    replaceThemeCard,
    skipCurrentRanker,
    submitSecretRanking,
    updateGroupGuess,
    submitCompetitiveGuess,
    startReveal,
    revealPosition,
    revealAllPositions,
    restartGame,
  } = useGameRoom();

  const [pathname, setPathname] = useState<string>(
    () => window.location.pathname,
  );

  const route = parseRoute(pathname);
  const tvRouteCode = route.type === 'tv' ? route.code : null;
  const { isDetectedTv, isTvUiActive, setTvUiActive } = useTvEnvironment(
    isTvDisplay || route.type === 'tv',
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setPathname('/');
  };

  const handleLeaveRoom = async () => {
    navigateToHome();
    await leaveRoom();
  };

  const handleDeleteRoom = async () => {
    navigateToHome();
    await deleteRoom();
  };

  useEffect(() => {
    if (room?.code && !isDemoMode) {
      const targetPath = isTvDisplay ? `/tv/${room.code}` : `/r/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [room?.code, isDemoMode, isTvDisplay]);

  useEffect(() => {
    if (!room && tvRouteCode) {
      void resumeTvRoom(tvRouteCode);
    }
  }, [room, tvRouteCode, resumeTvRoom]);

  useEffect(() => {
    if (!room) {
      if (route.type === 'invite') {
        document.title = `Entrar na Sala ${route.code} — O Jogo do Ranking`;
      } else if (route.type === 'tv') {
        document.title = `Telão ${route.code} — O Jogo do Ranking`;
      } else if (route.type === 'not-found') {
        document.title = 'Página não encontrada — O Jogo do Ranking';
      } else {
        document.title = 'O Jogo do Ranking — Party Game Online';
      }
      return;
    }

    if (room.phase === 'lobby') {
      if (isTvDisplay) {
        document.title = `Telão ${room.code} — O Jogo do Ranking`;
      } else {
        document.title = room.isPassAndPlay
          ? 'Passa o Celular — O Jogo do Ranking'
          : `Sala ${room.code} — O Jogo do Ranking`;
      }
      return;
    }

    if (room.phase === 'finished') {
      document.title = 'Pódio Final — O Jogo do Ranking';
      return;
    }

    if (room.currentRound) {
      document.title = isTvDisplay
        ? `Telão · Rodada ${room.currentRound.number}/${totalRounds} — O Jogo do Ranking`
        : `Rodada ${room.currentRound.number}/${totalRounds} — O Jogo do Ranking`;
    }
  }, [room, route, totalRounds, isTvDisplay]);

  const renderContent = () => {
    if (!room) {
      if (route.type === 'invite') {
        return (
          <InviteScreen
            roomCode={route.code}
            isFirebaseConfigured={isFirebaseConfigured}
            loading={loading}
            error={error}
            passwordRequired={passwordRequired}
            onJoinRoom={joinRoom}
            onBackHome={navigateToHome}
          />
        );
      }
      if (route.type === 'not-found') {
        return (
          <NotFoundScreen pathname={route.pathname} onGoHome={navigateToHome} />
        );
      }
      if (route.type === 'tv') {
        return (
          <div className="safe-screen mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-4 py-10 text-center">
            <div className="ranking-panel w-full rounded-[2rem] p-7 sm:p-9">
              <span className="inline-flex items-center rounded-full border-2 border-[#0F3554] bg-[#5EC4E8] px-3 py-1 font-display text-xs font-bold text-[#0F3554] shadow-[0_2px_0_#0F3554]">
                MODO TELÃO
              </span>
              <h1 className="mt-4 font-display text-3xl font-bold text-[#0F3554]">
                Telão {route.code}
              </h1>
              <p className="mt-2 text-sm font-semibold text-[#1D4E78]/85">
                {loading || !error
                  ? 'Reconectando este aparelho ao telão da sala...'
                  : 'Não foi possível reconectar ao telão neste navegador. Use o mesmo aparelho/navegador que criou a sala, ou crie um novo telão.'}
              </p>
              {error && (
                <div className="mt-4 rounded-2xl border-2 border-[#F06EAA]/40 bg-[#FDE3F0] p-3 text-xs font-bold text-[#9E245E] sm:text-sm">
                  {error}
                </div>
              )}
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void resumeTvRoom(route.code)}
                  className="btn-party-primary inline-flex h-14 cursor-pointer items-center justify-center rounded-2xl px-7 font-display text-base font-bold disabled:cursor-not-allowed disabled:opacity-55"
                >
                  Tentar novamente
                </button>
                <button
                  type="button"
                  onClick={navigateToHome}
                  className="btn-party-white inline-flex h-14 cursor-pointer items-center justify-center rounded-2xl px-7 font-display text-base font-bold"
                >
                  Voltar ao início
                </button>
              </div>
            </div>
          </div>
        );
      }
      if (isTvUiActive) {
        return (
          <TvHomeScreen
            isDetectedTv={isDetectedTv}
            isFirebaseConfigured={isFirebaseConfigured}
            loading={loading}
            error={error}
            onCreateTvRoom={() => void createTvRoom('')}
            onSwitchToStandard={() => setTvUiActive(false)}
          />
        );
      }
      return (
        <HomeScreen
          isFirebaseConfigured={isFirebaseConfigured}
          loading={loading}
          error={error}
          passwordRequired={passwordRequired}
          onCreateRoom={createRoom}
          onCreateTvRoom={createTvRoom}
          onCreatePassAndPlay={createPassAndPlayRoom}
          onJoinRoom={joinRoom}
          onOpenTvHome={() => setTvUiActive(true)}
        />
      );
    }

    if (isTvDisplay) {
      return (
        <TvScreen
          room={room}
          totalRounds={totalRounds}
          isTvDevice={isDetectedTv || isTvUiActive}
          onLeave={handleLeaveRoom}
        />
      );
    }

    if (room.phase === 'lobby') {
      return (
        <LobbyScreen
          room={room}
          playerId={playerId}
          isHost={isHost}
          isDemoMode={isDemoMode}
          onUpdateConfig={updateConfig}
          onAddBot={addBot}
          onAddLocalPlayer={addLocalPlayer}
          onKickPlayer={kickPlayer}
          onShufflePlayers={shufflePlayersOrder}
          onTransferHost={transferHost}
          onStartGame={startNextRound}
          onLeave={handleLeaveRoom}
          onDeleteRoom={handleDeleteRoom}
        />
      );
    }

    return (
      <GameTable
        room={room}
        playerId={playerId}
        isHost={isHost}
        isRanker={isRanker}
        totalRounds={totalRounds}
        onReplaceThemeCard={replaceThemeCard}
        onCompleteDeckPick={completeDeckPick}
        onSkipCurrentRanker={skipCurrentRanker}
        onSubmitSecretRanking={submitSecretRanking}
        onUpdateGroupGuess={updateGroupGuess}
        onSubmitCompetitiveGuess={submitCompetitiveGuess}
        onStartReveal={startReveal}
        onRevealPosition={revealPosition}
        onRevealAllPositions={revealAllPositions}
        onNextRound={startNextRound}
        onRestart={restartGame}
        onLeave={handleLeaveRoom}
        onDeleteRoom={handleDeleteRoom}
      />
    );
  };

  let loadingMessage = 'Preparando O Jogo do Ranking...';
  if (route.type === 'invite') {
    loadingMessage = `Entrando na sala ${route.code}...`;
  } else if (route.type === 'tv') {
    loadingMessage = `Reconectando ao telão ${route.code}...`;
  }

  return (
    <>
      <PartyBackground />
      {loading && (
        <LoadingScreen
          overlay
          message={loadingMessage}
          subtitle="Conectando à mesa em tempo real"
        />
      )}

      {renderContent()}
    </>
  );
}

export default App;
