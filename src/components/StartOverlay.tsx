import { BAND_MEMBERS, type BandMemberId } from '../game/characters';
import { BandStagePreview } from './BandStagePreview';
import { CharacterSelect, MemberAvatar } from './CharacterSelect';

interface StartOverlayProps {
  selectedMember: BandMemberId;
  onSelectMember: (memberId: BandMemberId) => void;
  onStart: () => void;
}

export function StartOverlay({
  selectedMember,
  onSelectMember,
  onStart,
}: StartOverlayProps) {
  const active = BAND_MEMBERS[selectedMember];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-950/80 p-2 backdrop-blur-[2px] sm:p-4">
      <div className="flex max-h-[95dvh] w-full max-w-2xl flex-col overflow-y-auto border-4 border-amber-400 bg-zinc-900/95 p-3 text-center shadow-[8px_8px_0px_0px_rgba(0,0,0,0.85)] sm:p-5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border-2 border-cyan-400 bg-cyan-950 px-2.5 py-0.5 font-pixel text-[8px] tracking-widest text-cyan-200 sm:text-[9px]">
            32-BIT ARCADE • 1996
          </span>
          <h1 className="font-pixel text-base text-amber-300 drop-shadow-[2px_2px_0px_#18181b] sm:text-xl">
            FITA 90: RUMO À BRASÍLIA
          </h1>
        </div>

        {/* Mini-palco 16-bit animado com os 5 integrantes */}
        <div className="mt-2">
          <BandStagePreview
            selectedMember={selectedMember}
            onSelectMember={onSelectMember}
          />
        </div>

        <p className="mt-2 font-pixel text-[8px] text-sky-300 sm:text-[10px]">
          ESCOLHA COM QUAL INTEGRANTE VOCÊ VAI JOGAR
        </p>

        {/* Grade dos 5 integrantes */}
        <div className="mt-2">
          <CharacterSelect
            selectedId={selectedMember}
            onSelect={onSelectMember}
          />
        </div>

        {/* Destaque do integrante selecionado */}
        <div
          className="mt-2 flex items-center gap-2.5 border-2 bg-zinc-950/90 px-3 py-1.5 text-left sm:px-4 sm:py-2"
          style={{ borderColor: active.palette.cssAccent }}
        >
          <MemberAvatar memberId={active.id} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-pixel text-[9px] sm:text-[11px]"
                style={{ color: active.palette.cssAccent }}
              >
                {active.name.toUpperCase()} ({active.role})
              </span>
              <span
                className="px-1.5 py-0.5 font-pixel text-[7px] text-zinc-950"
                style={{ backgroundColor: active.palette.cssAccent }}
              >
                {active.perkLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-200 sm:text-sm">
              {active.perkDescription} — <span className="text-zinc-400">{active.tagline}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-2 border-4 border-amber-200 bg-amber-400 px-5 py-2.5 font-pixel text-[10px] text-zinc-950 shadow-[4px_4px_0px_0px_#09090b] transition-transform hover:-translate-y-0.5 hover:bg-amber-300 active:translate-y-0.5 sm:py-3 sm:text-xs"
        >
          ▶ DAR PLAY COM {active.name.toUpperCase()}
        </button>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-zinc-400">
          <span>
            <strong className="text-amber-300">Desktop:</strong> A/D ou Setas + Espaço
          </span>
          <span>
            <strong className="text-amber-300">Celular:</strong> Touch Multi-Touch
          </span>
        </div>
      </div>
    </div>
  );
}
