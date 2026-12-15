import { useCallback, useEffect, useState } from 'react';
import { CharacterSelect } from './components/CharacterSelect';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { MobileControls } from './components/MobileControls';
import { StageClearModal } from './components/StageClearModal';
import { StartOverlay } from './components/StartOverlay';
import { musicPlayer } from './game/MusicPlayer';
import { soundFX } from './game/SoundFX';
import {
  BAND_MEMBERS,
  DEFAULT_BAND_MEMBER,
  type BandMemberId,
} from './game/characters';
import { gameEvents, type StageCompletedPayload } from './game/events/gameEvents';
import { resetVirtualInput } from './game/input/virtualInput';

interface ViewportState {
  showTouchControls: boolean;
  isLandscapeCompact: boolean;
}

function getViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    return { showTouchControls: false, isLandscapeCompact: false };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouchPoints = navigator.maxTouchPoints > 0;
  const isSmallScreen = width < 1024;

  return {
    showTouchControls: isCoarsePointer || hasTouchPoints || isSmallScreen,
    isLandscapeCompact: width > height && height <= 520,
  };
}

export default function App() {
  const [hasStarted, setHasStarted] = useState(false);
  const [selectedMember, setSelectedMember] =
    useState<BandMemberId>(DEFAULT_BAND_MEMBER);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  const [score, setScore] = useState(0);
  const [tapesCollected, setTapesCollected] = useState(0);
  const [totalTapes, setTotalTapes] = useState(14);
  const [stageName, setStageName] = useState('FASE 1 — RUMO À BRASÍLIA AMARELA');
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const [isSfxMuted, setIsSfxMuted] = useState(false);
  const [stageResult, setStageResult] = useState<StageCompletedPayload | null>(null);
  const [viewport, setViewport] = useState<ViewportState>(() => getViewportState());

  useEffect(() => {
    const updateViewport = () => setViewport(getViewportState());
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  // Pausa a música automaticamente se o usuário trocar de aba/minimizar no celular
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        musicPlayer.pause();
      } else if (hasStarted && !stageResult) {
        musicPlayer.resume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasStarted, stageResult]);

  useEffect(() => {
    const offScore = gameEvents.on('score-changed', (payload) => {
      setScore(payload.score);
      setTapesCollected(payload.tapesCollected);
      setTotalTapes(payload.totalTapes);
    });

    const offCompleted = gameEvents.on('stage-completed', (payload) => {
      setIsSwitcherOpen(false);
      setStageResult(payload);
    });

    const offRestarted = gameEvents.on('stage-restarted', (payload) => {
      setStageName(payload.stageName);
      setTotalTapes(payload.totalTapes);
      setSelectedMember(payload.memberId);
      setStageResult(null);
    });

    const offCharChanged = gameEvents.on('character-changed', ({ memberId }) => {
      setSelectedMember(memberId);
    });

    return () => {
      offScore();
      offCompleted();
      offRestarted();
      offCharChanged();
    };
  }, []);

  const handleSelectMember = useCallback((memberId: BandMemberId) => {
    setSelectedMember(memberId);
    gameEvents.emit('select-character', { memberId });
  }, []);

  const handleQuickSwitchMember = useCallback((memberId: BandMemberId) => {
    soundFX.unlock();
    setSelectedMember(memberId);
    gameEvents.emit('select-character', { memberId });
    setIsSwitcherOpen(false);
    resetVirtualInput();
  }, []);

  const handleStart = useCallback(() => {
    soundFX.playInsertTape();
    musicPlayer.setTempoMultiplier(1.0);
    musicPlayer.start();
    resetVirtualInput();
    setHasStarted(true);
    setStageResult(null);
    setIsSwitcherOpen(false);
    gameEvents.emit('request-start', { memberId: selectedMember });
  }, [selectedMember]);

  const handleRestart = useCallback(() => {
    soundFX.unlock();
    musicPlayer.setTempoMultiplier(1.0);
    resetVirtualInput();
    setStageResult(null);
    setIsSwitcherOpen(false);
    setHasStarted(true);
    gameEvents.emit('request-restart', { memberId: selectedMember });
  }, [selectedMember]);

  const handleToggleMusicMute = useCallback(() => {
    setIsMusicMuted((prev) => {
      const next = !prev;
      musicPlayer.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleSfxMute = useCallback(() => {
    setIsSfxMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const handleOpenSwitcher = useCallback(() => {
    resetVirtualInput();
    setIsSwitcherOpen((prev) => !prev);
  }, []);

  const isDockedMobile = viewport.showTouchControls && !viewport.isLandscapeCompact;
  const isOverlayMobile = viewport.showTouchControls && viewport.isLandscapeCompact;
  const controlsDisabled = !hasStarted || stageResult !== null || isSwitcherOpen;
  const activeMember = BAND_MEMBERS[selectedMember];

  return (
    <main
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-zinc-950 select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Área principal do jogo com contenção de altura para Desktop e Mobile */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-zinc-950">
        <div
          className={
            isDockedMobile
              ? 'relative w-full aspect-video max-h-[72dvh] overflow-hidden border-y-2 border-zinc-800 bg-indigo-950 shadow-2xl'
              : 'relative h-full w-full overflow-hidden bg-indigo-950'
          }
        >
          {/* Camada isolada do Canvas Phaser 3 (800x450 escalado com FIT) */}
          <GameCanvas />

          {/* Scanlines sutis estilo CRT anos 90 */}
          <div className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-35" />
        </div>

        {/* HUD superior */}
        {hasStarted && (
          <GameHUD
            score={score}
            tapesCollected={tapesCollected}
            totalTapes={totalTapes}
            stageName={stageName}
            selectedMember={selectedMember}
            isMusicMuted={isMusicMuted}
            isSfxMuted={isSfxMuted}
            onOpenCharacterSwitch={handleOpenSwitcher}
            onToggleMusicMute={handleToggleMusicMute}
            onToggleSfxMute={handleToggleSfxMute}
            onRestart={handleRestart}
          />
        )}

        {/* Modal rápido de troca de integrante durante a partida */}
        {hasStarted && isSwitcherOpen && !stageResult && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/75 p-3 backdrop-blur-[2px]">
            <div className="w-full max-w-lg border-4 border-amber-400 bg-zinc-900/95 p-4 text-center shadow-[6px_6px_0px_0px_#09090b]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[9px] text-amber-300 sm:text-[10px]">
                  TROCAR INTEGRANTE DA BANDA
                </span>
                <button
                  type="button"
                  onClick={() => setIsSwitcherOpen(false)}
                  className="cursor-pointer border border-zinc-600 bg-zinc-950 px-2 py-1 font-pixel text-[8px] text-zinc-300 hover:border-amber-400 hover:text-amber-300"
                >
                  ✕ FECHAR
                </button>
              </div>

              <div className="mt-3">
                <CharacterSelect
                  selectedId={selectedMember}
                  onSelect={handleQuickSwitchMember}
                />
              </div>

              <p className="mt-2.5 text-sm text-zinc-300">
                Atual:{' '}
                <strong style={{ color: activeMember.palette.cssAccent }}>
                  {activeMember.name}
                </strong>{' '}
                — {activeMember.perkDescription}
              </p>
            </div>
          </div>
        )}

        {/* Controles touch em modo paisagem (cantos inferiores sem cobrir o centro) */}
        {isOverlayMobile && (
          <MobileControls variant="overlay" disabled={controlsDisabled} />
        )}
      </div>

      {/* Controles touch dedicados abaixo do canvas no modo retrato (sem sobrepor o jogo) */}
      {isDockedMobile && (
        <MobileControls variant="docked" disabled={controlsDisabled} />
      )}

      {/* Tela inicial com seleção dos 5 integrantes e botão "Dar Play com [Nome]" */}
      {!hasStarted && (
        <StartOverlay
          selectedMember={selectedMember}
          onSelectMember={handleSelectMember}
          onStart={handleStart}
        />
      )}

      {/* Modal de conclusão da fase com troca rápida de integrante */}
      {stageResult && (
        <StageClearModal
          result={stageResult}
          selectedMember={selectedMember}
          onSelectMember={handleSelectMember}
          onReplay={handleRestart}
        />
      )}
    </main>
  );
}
