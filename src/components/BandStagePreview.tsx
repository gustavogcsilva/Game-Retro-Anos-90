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

function StatBar({
  label,
  valuePercent,
  color,
}: {
  label: string;
  valuePercent: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-12 text-left font-pixel text-[6px] text-zinc-300 sm:w-14 sm:text-[7px]">
        {label}
      </span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-900/90">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(100, Math.max(18, valuePercent))}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

/**
 * Mini-palco 32-bit animado com retratos arredondados, glow suave
 * no integrante selecionado e barras de atributo compactas.
 */
export function BandStagePreview({
  selectedMember,
  onSelectMember,
}: BandStagePreviewProps) {
  const active = BAND_MEMBERS[selectedMember];

  // Normaliza atributos para barras visuais 0..100%
  const speedPct = Math.round(((active.stats.maxSpeedX - 210) / 130) * 100);
  const jumpPct = Math.round(((Math.abs(active.stats.jumpVelocity) - 500) / 145) * 100);
  const controlPct = Math.round(((active.stats.dragX - 1050) / 1400) * 100);
  const bonusPct = Math.round((active.stats.scoreMultiplier / 1.5) * 100);

  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-cyan-500/50 bg-gradient-to-b from-cyan-950 via-indigo-950 to-amber-950/85 px-2.5 pt-2.5 pb-2 shadow-inner">
      {/* Iluminação volumétrica suave 32-bit */}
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

      {/* Tablado suave + Barras de Atributos Compactas do Integrante Selecionado */}
      <div className="mt-1.5 h-1 w-full rounded-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 opacity-85" />

      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-zinc-950/65 px-2.5 py-1.5 sm:grid-cols-4">
        <StatBar label="VELOC." valuePercent={speedPct} color="#38bdf8" />
        <StatBar label="PULO" valuePercent={jumpPct} color="#22d3ee" />
        <StatBar label="CONTROLE" valuePercent={controlPct} color="#34d399" />
        <StatBar label="BONUS K7" valuePercent={bonusPct} color="#facc15" />
      </div>
    </div>
  );
}
