import { BAND_MEMBER_LIST, type BandMemberId } from '../game/characters';
import { MemberAvatar } from './CharacterSelect';

interface BandStagePreviewProps {
  selectedMember: BandMemberId;
  onSelectMember: (memberId: BandMemberId) => void;
}

/**
 * Mini-palco 16-bit animado no menu principal mostrando os 5 integrantes
 * balançando no compasso, com holofote e pulo extra no integrante selecionado.
 */
export function BandStagePreview({
  selectedMember,
  onSelectMember,
}: BandStagePreviewProps) {
  return (
    <div className="relative overflow-hidden border-2 border-indigo-500/70 bg-gradient-to-b from-cyan-950 via-indigo-950 to-amber-950/90 px-2 pt-3 pb-2 shadow-inner">
      {/* Holofotes 16-bit de palco */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-10 opacity-35"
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
              {/* Halo de destaque no integrante selecionado */}
              {isSelected && (
                <div
                  className="pointer-events-none absolute -inset-x-2 -top-2 bottom-1 rounded-full opacity-30 blur-sm"
                  style={{ backgroundColor: member.palette.cssAccent }}
                />
              )}

              <div
                className={
                  isSelected
                    ? 'animate-band-hero relative z-10 drop-shadow-[0_0_6px_rgba(250,204,21,0.85)]'
                    : 'animate-band-groove relative z-10 opacity-90 group-hover:opacity-100'
                }
                style={{
                  animationDelay: isSelected ? '0ms' : `${index * 110}ms`,
                }}
              >
                <MemberAvatar memberId={member.id} size="md" />
              </div>

              {/* Sombra no piso do palco */}
              <div
                className="mt-0.5 h-1.5 w-8 rounded-full transition-all"
                style={{
                  backgroundColor: isSelected
                    ? member.palette.cssAccent
                    : 'rgba(9, 9, 11, 0.55)',
                  opacity: isSelected ? 0.75 : 0.6,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* Tablado 16-bit do palco */}
      <div className="mt-1 h-1.5 w-full bg-gradient-to-r from-amber-700 via-amber-500 to-amber-700" />
    </div>
  );
}
