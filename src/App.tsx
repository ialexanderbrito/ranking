import { useEffect, useState } from 'react';

import { GameTable } from '@/components/GameTable';
import { HomeScreen } from '@/components/HomeScreen';
import { InviteScreen } from '@/components/InviteScreen';
import { LoadingScreen } from '@/components/LoadingScreen';
import { LobbyScreen } from '@/components/LobbyScreen';
import { NotFoundScreen } from '@/components/NotFoundScreen';
import { PartyBackground } from '@/components/PartyBackground';
import { useGameRoom } from '@/hooks/useGameRoom';

type AppRoute =
  | { type: 'home' }
  | { type: 'invite'; code: string }
  | { type: 'not-found'; pathname: string };

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/' || pathname === '') {
    return { type: 'home' };
  }

  const inviteMatch = pathname.match(/^\/r\/([A-Za-z0-9]{4,6})\/?$/);
  if (inviteMatch) {
    return { type: 'invite', code: inviteMatch[1].toUpperCase() };
  }

  return { type: 'not-found', pathname };
}

export function App() {
  const {
    room,
    playerId,
    isHost,
    isRanker,
    isDemoMode,
    isFirebaseConfigured,
    totalRounds,
    loading,
    error,
    passwordRequired,
    createRoom,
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
      const targetPath = `/r/${room.code}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [room?.code, isDemoMode]);

  const route = parseRoute(pathname);

  useEffect(() => {
    if (!room) {
      if (route.type === 'invite') {
        document.title = `Entrar na Sala ${route.code} — O Jogo do Ranking`;
      } else if (route.type === 'not-found') {
        document.title = 'Página não encontrada — O Jogo do Ranking';
      } else {
        document.title = 'O Jogo do Ranking — Party Game Online';
      }
      return;
    }

    if (room.phase === 'lobby') {
      document.title = room.isPassAndPlay
        ? 'Passa o Celular — O Jogo do Ranking'
        : `Sala ${room.code} — O Jogo do Ranking`;
      return;
    }

    if (room.phase === 'finished') {
      document.title = 'Pódio Final — O Jogo do Ranking';
      return;
    }

    if (room.currentRound) {
      document.title = `Rodada ${room.currentRound.number}/${totalRounds} — O Jogo do Ranking`;
    }
  }, [room, route, totalRounds]);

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
      return (
        <HomeScreen
          isFirebaseConfigured={isFirebaseConfigured}
          loading={loading}
          error={error}
          passwordRequired={passwordRequired}
          onCreateRoom={createRoom}
          onCreatePassAndPlay={createPassAndPlayRoom}
          onJoinRoom={joinRoom}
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

  return (
    <>
      <PartyBackground />
      {loading && (
        <LoadingScreen
          overlay
          message={
            route.type === 'invite'
              ? `Entrando na sala ${route.code}...`
              : 'Preparando O Jogo do Ranking...'
          }
          subtitle="Conectando à mesa em tempo real"
        />
      )}

      {renderContent()}
    </>
  );
}

export default App;
