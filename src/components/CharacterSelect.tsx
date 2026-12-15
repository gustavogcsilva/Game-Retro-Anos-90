import {
  BAND_MEMBERS,
  BAND_MEMBER_LIST,
  type BandMemberId,
} from '../game/characters';

interface MemberAvatarProps {
  memberId: BandMemberId;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Mini-avatar pixel art vetorial (crispEdges) fiel às características
 * de cada integrante dos Mamonas Assassinas.
 */
export function MemberAvatar({ memberId, size = 'md' }: MemberAvatarProps) {
  const { palette } = BAND_MEMBERS[memberId];
  const dimensions =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-12 w-12 sm:h-14 sm:w-14'
        : 'h-10 w-10 sm:h-12 sm:w-12';

  return (
    <svg
      viewBox="0 0 16 18"
      shapeRendering="crispEdges"
      className={`${dimensions} shrink-0`}
      aria-hidden="true"
    >
      {/* Cabelo / Acessório de cabeça */}
      {memberId === 'julio' && (
        <>
          <rect x="3" y="0" width="10" height="5" fill={palette.cssHair} />
          <rect x="2" y="1" width="12" height="5" fill={palette.cssHair} />
        </>
      )}
      {memberId === 'bento' && (
        <>
          <rect x="4" y="1" width="8" height="3" fill={palette.cssHair} />
          <rect x="3" y="3" width="2" height="7" fill={palette.cssHair} />
          <rect x="11" y="3" width="2" height="6" fill={palette.cssHair} />
        </>
      )}
      {memberId === 'samuel' && (
        <>
          <rect x="4" y="1" width="8" height="3" fill={palette.cssAccessory} />
          <rect x="1" y="3" width="4" height="1" fill={palette.cssAccessory} />
        </>
      )}
      {memberId === 'sergio' && (
        <>
          <rect x="4" y="1" width="8" height="3" fill={palette.cssHair} />
          <rect x="4" y="3" width="8" height="1" fill={palette.cssAccessory} />
          <rect x="2" y="4" width="2" height="1" fill={palette.cssAccessory} />
        </>
      )}
      {memberId === 'dinho' && (
        <>
          <rect x="4" y="1" width="8" height="3" fill={palette.cssHair} />
          <rect x="5" y="0" width="2" height="1" fill={palette.cssHair} />
          <rect x="9" y="0" width="2" height="1" fill={palette.cssHair} />
        </>
      )}

      {/* Rosto */}
      <rect x="5" y="4" width="6" height="5" fill="#fde68a" />

      {/* Olhos / Óculos escuros */}
      {memberId === 'bento' ? (
        <>
          <rect x="6" y="5" width="5" height="2" fill="#09090b" />
          <rect x="7" y="5" width="1" height="1" fill="#38bdf8" />
          <rect x="9" y="5" width="1" height="1" fill="#38bdf8" />
        </>
      ) : (
        <rect x="9" y="5" width="1" height="2" fill="#0f172a" />
      )}

      {/* Camisa / Jaqueta */}
      <rect x="4" y="9" width="8" height="6" fill={palette.cssShirt} />
      <rect x="4" y="11" width="8" height="1" fill={palette.cssShirtAccent} />

      {/* Instrumento / Adereço na mão */}
      {memberId === 'dinho' && (
        <>
          <rect x="13" y="10" width="1" height="3" fill="#52525b" />
          <rect x="12" y="8" width="3" height="2" fill={palette.cssAccessory} />
        </>
      )}
      {memberId === 'bento' && (
        <>
          <rect x="7" y="11" width="5" height="3" fill={palette.cssAccessory} />
          <rect x="12" y="10" width="4" height="1" fill="#fef08a" />
        </>
      )}
      {memberId === 'julio' && (
        <>
          <rect x="8" y="11" width="7" height="3" fill="#18181b" />
          <rect x="9" y="12" width="5" height="1" fill="#ffffff" />
        </>
      )}
      {memberId === 'samuel' && (
        <>
          <rect x="6" y="11" width="5" height="3" fill={palette.cssAccessory} />
          <rect x="11" y="10" width="5" height="1" fill="#e2e8f0" />
        </>
      )}
      {memberId === 'sergio' && (
        <>
          <rect x="12" y="9" width="3" height="1" fill="#fde68a" />
          <rect x="1" y="10" width="3" height="1" fill="#fde68a" />
        </>
      )}

      {/* Calça */}
      <rect x="5" y="15" width="2" height="3" fill="#1e293b" />
      <rect x="9" y="15" width="2" height="3" fill="#1e293b" />
    </svg>
  );
}

interface CharacterSelectProps {
  selectedId: BandMemberId;
  onSelect: (memberId: BandMemberId) => void;
  compact?: boolean;
}

export function CharacterSelect({
  selectedId,
  onSelect,
  compact = false,
}: CharacterSelectProps) {
  return (
    <div className="w-full">
      <div
        role="radiogroup"
        aria-label="Escolha com qual integrante você vai jogar"
        className={
          compact
            ? 'grid grid-cols-5 gap-1.5 sm:gap-2'
            : 'grid grid-cols-5 gap-1.5 sm:gap-2.5'
        }
      >
        {BAND_MEMBER_LIST.map((member) => {
          const isSelected = member.id === selectedId;
          return (
            <button
              key={member.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(member.id)}
              style={{
                borderColor: isSelected ? member.palette.cssAccent : undefined,
              }}
              className={[
                'group relative flex cursor-pointer flex-col items-center justify-between border-2 px-1 py-1.5 text-center transition-all sm:px-2 sm:py-2',
                isSelected
                  ? 'bg-zinc-800/95 shadow-[0_0_0_2px_rgba(250,204,21,0.35),3px_3px_0px_0px_#09090b] -translate-y-0.5'
                  : 'border-zinc-700 bg-zinc-950/85 hover:border-zinc-500 hover:bg-zinc-900',
              ].join(' ')}
            >
              {isSelected && (
                <span
                  className="absolute -top-2 left-1/2 -translate-x-1/2 bg-zinc-950 px-1 font-pixel text-[6px] uppercase sm:text-[7px]"
                  style={{ color: member.palette.cssAccent }}
                >
                  ★
                </span>
              )}

              <MemberAvatar memberId={member.id} size={compact ? 'sm' : 'md'} />

              <span
                className="mt-1 font-pixel text-[8px] leading-tight sm:text-[10px]"
                style={{
                  color: isSelected ? member.palette.cssAccent : '#f4f4f5',
                }}
              >
                {member.name}
              </span>

              {!compact && (
                <>
                  <span className="mt-0.5 text-[11px] leading-none text-zinc-400 sm:text-xs">
                    {member.role}
                  </span>
                  <span
                    className="mt-1 hidden rounded px-1 py-0.5 font-pixel text-[6px] leading-none text-zinc-950 sm:inline-block sm:text-[7px]"
                    style={{ backgroundColor: member.palette.cssAccent }}
                  >
                    {member.perkLabel}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
