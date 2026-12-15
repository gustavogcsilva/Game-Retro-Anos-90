import { BAND_MEMBERS, type BandMemberId } from '../game/characters';
import type { GameOverPayload } from '../game/events/gameEvents';
import { CharacterSelect, MemberAvatar } from './CharacterSelect';

interface GameOverModalProps {
  result: GameOverPayload;
  selectedMember: BandMemberId;
  onSelectMember: (memberId: BandMemberId) => void;
  onContinueCheckpoint: () => void;
  onRestartFromStart: () => void;
}

export function GameOverModal({
  result,
  selectedMember,
  onSelectMember,
  onContinueCheckpoint,
  onRestartFromStart,
}: GameOverModalProps) {
  const member = BAND_MEMBERS[selectedMember];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/85 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-y-auto border-4 border-rose-500 bg-zinc-900 p-4 text-center shadow-[8px_8px_0px_0px_rgba(0,0,0,0.9)] sm:p-6">
        <div className="font-pixel text-[9px] text-rose-400 sm:text-[10px]">
          ACABARAM AS FITAS K7!
        </div>
        <h2 className="mt-1.5 font-pixel text-lg leading-relaxed text-amber-300 sm:text-xl">
          GAME OVER
        </h2>

        <div className="mt-3 flex items-center justify-center gap-2.5 bg-zinc-950/90 px-3 py-2">
          <MemberAvatar memberId={result.memberId} size="sm" />
          <span className="text-base text-zinc-300">
            Pontuação: <strong className="text-amber-300">{result.score}</strong> • Fitas:{' '}
            <strong className="text-yellow-200">
              {result.tapesCollected}/{result.totalTapes}
            </strong>
          </span>
        </div>

        <div className="mt-3">
          <div className="mb-2 font-pixel text-[8px] text-sky-300 sm:text-[9px]">
            ESCOLHA O INTEGRANTE PARA TENTAR DE NOVO
          </div>
          <CharacterSelect
            selectedId={selectedMember}
            onSelect={onSelectMember}
            compact
          />
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {result.hasCheckpoint && (
            <button
              type="button"
              onClick={onContinueCheckpoint}
              className="w-full cursor-pointer border-4 border-emerald-200 bg-emerald-400 px-4 py-2.5 font-pixel text-[10px] text-zinc-950 shadow-[4px_4px_0px_0px_#09090b] transition-transform hover:-translate-y-0.5 hover:bg-emerald-300 active:translate-y-0.5 sm:text-xs"
            >
              ▶ CONTINUAR DO CHECKPOINT ({member.name.toUpperCase()})
            </button>
          )}

          <button
            type="button"
            onClick={onRestartFromStart}
            className="w-full cursor-pointer border-4 border-amber-200 bg-amber-400 px-4 py-2.5 font-pixel text-[10px] text-zinc-950 shadow-[4px_4px_0px_0px_#09090b] transition-transform hover:-translate-y-0.5 hover:bg-amber-300 active:translate-y-0.5 sm:text-xs"
          >
            ↺ REINICIAR DO INÍCIO ({member.name.toUpperCase()})
          </button>
        </div>
      </div>
    </div>
  );
}
