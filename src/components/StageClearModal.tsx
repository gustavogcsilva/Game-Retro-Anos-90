import { BAND_MEMBERS, type BandMemberId } from '../game/characters';
import type { StageCompletedPayload } from '../game/events/gameEvents';
import { CharacterSelect, MemberAvatar } from './CharacterSelect';

interface StageClearModalProps {
  result: StageCompletedPayload;
  selectedMember: BandMemberId;
  onSelectMember: (memberId: BandMemberId) => void;
  onReplay: () => void;
}

export function StageClearModal({
  result,
  selectedMember,
  onSelectMember,
  onReplay,
}: StageClearModalProps) {
  const winner = BAND_MEMBERS[result.memberId];
  const nextMember = BAND_MEMBERS[selectedMember];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/80 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-y-auto border-4 border-yellow-300 bg-zinc-900 p-4 text-center shadow-[8px_8px_0px_0px_rgba(0,0,0,0.9)] sm:p-6">
        <div className="font-pixel text-[9px] text-emerald-400 sm:text-[10px]">
          FASE CONCLUÍDA!
        </div>
        <h2 className="mt-1.5 font-pixel text-base leading-relaxed text-yellow-300 sm:text-lg">
          CHEGOU NA BRASÍLIA AMARELA!
        </h2>

        <div className="mt-3 flex items-center justify-center gap-2.5 bg-zinc-950/90 px-3 py-2">
          <MemberAvatar memberId={winner.id} size="sm" />
          <span className="text-base text-zinc-200 sm:text-lg">
            Vitória com{' '}
            <strong style={{ color: winner.palette.cssAccent }}>{winner.name}</strong> (
            {winner.role})
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 border-y-2 border-zinc-800 py-3">
          <div className="bg-zinc-950 p-2.5">
            <div className="font-pixel text-[8px] text-zinc-400">PONTUAÇÃO</div>
            <div className="mt-1 font-pixel text-sm text-amber-300 sm:text-base">
              {result.score}
            </div>
          </div>
          <div className="bg-zinc-950 p-2.5">
            <div className="font-pixel text-[8px] text-zinc-400">FITAS K7</div>
            <div className="mt-1 font-pixel text-sm text-yellow-200 sm:text-base">
              {result.tapesCollected}/{result.totalTapes}
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-2 font-pixel text-[8px] text-sky-300 sm:text-[9px]">
            QUER TROCAR DE INTEGRANTE NA PRÓXIMA?
          </div>
          <CharacterSelect
            selectedId={selectedMember}
            onSelect={onSelectMember}
            compact
          />
        </div>

        <button
          type="button"
          onClick={onReplay}
          className="mt-4 w-full cursor-pointer border-4 border-amber-200 bg-amber-400 px-4 py-2.5 font-pixel text-[10px] text-zinc-950 shadow-[4px_4px_0px_0px_#09090b] transition-transform hover:-translate-y-0.5 hover:bg-amber-300 active:translate-y-0.5 sm:py-3 sm:text-xs"
        >
          ↻ JOGAR NOVAMENTE COM {nextMember.name.toUpperCase()}
        </button>
      </div>
    </div>
  );
}
