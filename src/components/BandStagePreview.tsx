import {
  BAND_MEMBERS,
  BAND_MEMBER_LIST,
  type BandMemberId,
} from '../game/characters';
import { MemberAvatar } from './CharacterSelect';

interface BandStagePreviewProps {
  selectedMember: BandMemberId;
  onSelectMember: (memberId: BandMemberId) => void;
}

/**
 * Mini-palco animado com retratos arredondados, glow suave no integrante
 * selecionado e destaque do seu poder especial exclusivo (física padronizada).
 */
export function BandStagePreview({
  selectedMember,
  onSelectMember,
}: BandStagePreviewProps) {
  const active = BAND_MEMBERS[selectedMember];

  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-cyan-500/50 bg-gradient-to-b from-cyan-950 via-indigo-950 to-amber-950/85 px-2.5 pt-2.5 pb-2 shadow-inner">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-14 opacity-40"
        style={{
          background:
            'radial-gradient(circle at 20% 0%, #38bdf8 0%, transparent 55%), radial-gradient(circle at 50% 0%, #facc15 0%, transparent 60%), radial-gradient(circle at 80% 0%, #f472b6 0%, transparent 55%)',
        }}
      />

      <div className="relative z-10 flex items-end justify-around gap-1 pt-1">
        {BAND_MEMBER_LIST.map((member, index) => {
          const isSelected = member.id === selectedMember;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => onSelectMember(member.id)}
              title={`Selecionar ${member.name} (${member.role})`}
              className="group relative flex cursor-pointer flex-col items-center focus:outline-none"
            >
              {isSelected && (
                <div
                  className="pointer-events-none absolute -inset-2 rounded-full opacity-40 blur-md"
                  style={{ backgroundColor: member.palette.cssAccent }}
                />
              )}

              <div
                className={
                  isSelected
                    ? 'animate-band-hero relative z-10'
                    : 'animate-band-groove relative z-10 opacity-85 group-hover:opacity-100'
                }
                style={{
                  animationDelay: isSelected ? '0ms' : `${index * 110}ms`,
                }}
              >
                <MemberAvatar memberId={member.id} size="md" />
              </div>

              <div
                className="mt-0.5 h-1.5 w-9 rounded-full transition-all"
                style={{
                  backgroundColor: isSelected
                    ? member.palette.cssAccent
                    : 'rgba(9, 9, 11, 0.5)',
                  opacity: isSelected ? 0.8 : 0.55,
                }}
              />
            </button>
          );
        })}
      </div>

      <div className="mt-1.5 h-1 w-full rounded-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 opacity-85" />

      {/* Destaque do poder especial exclusivo (mesma física/pulo para todos) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-950/70 px-3 py-1.5 text-left">
        <div className="flex items-center gap-2">
          <span
            className="rounded px-1.5 py-0.5 font-pixel text-[7px] text-zinc-950 sm:text-[8px]"
            style={{ backgroundColor: active.power.color }}
          >
            ⚡ PODER: {active.power.name.toUpperCase()}
          </span>
          <span className="text-xs text-zinc-300 sm:text-sm">
            {active.power.description}
          </span>
        </div>
        <span className="font-pixel text-[7px] text-cyan-300">
          MESMO PULO CLÁSSICO
        </span>
      </div>
    </div>
  );
}
