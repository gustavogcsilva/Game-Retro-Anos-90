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
 * Retrato 32-bit arredondado e orgânico em SVG suave (PS1 / Saturn Arcade),
 * substituindo blocos rígidos por curvas, sombras e reflexos.
 */
export function MemberAvatar({ memberId, size = 'md' }: MemberAvatarProps) {
  const { palette } = BAND_MEMBERS[memberId];
  const dimensions =
    size === 'sm'
      ? 'h-8 w-8'
      : size === 'lg'
        ? 'h-14 w-14 sm:h-16 sm:w-16'
        : 'h-11 w-11 sm:h-12 sm:w-12';

  const gradId = `avatar-bg-${memberId}-${size}`;

  return (
    <svg
      viewBox="0 0 48 54"
      className={`${dimensions} shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor={palette.cssAccent} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0.85" />
        </radialGradient>
      </defs>

      {/* Medalhão arredondado 32-bit */}
      <circle
        cx="24"
        cy="27"
        r="22"
        fill={`url(#${gradId})`}
        stroke={palette.cssAccent}
        strokeWidth="1.6"
        strokeOpacity="0.7"
      />

      {/* Cabelo traseiro orgânico */}
      {memberId === 'bento' && (
        <>
          <ellipse cx="17" cy="24" rx="6" ry="12" fill={palette.cssHair} />
          <ellipse cx="31" cy="24" rx="6" ry="11" fill={palette.cssHair} />
        </>
      )}
      {memberId === 'julio' && (
        <g fill={palette.cssHair}>
          <circle cx="15" cy="14" r="6" />
          <circle cx="22" cy="10" r="6.5" />
          <circle cx="29" cy="11" r="6.5" />
          <circle cx="34" cy="16" r="5.5" />
          <circle cx="13" cy="20" r="5" />
        </g>
      )}

      {/* Tronco arredondado com dobra */}
      <rect
        x="13"
        y="30"
        width="22"
        height="17"
        rx="7"
        fill={palette.cssShirt}
        stroke="#0f172a"
        strokeWidth="1.2"
      />
      {memberId === 'dinho' ? (
        <rect x="22" y="31" width="4" height="16" rx="2" fill="#18181b" />
      ) : (
        <rect
          x="14"
          y="36"
          width="20"
          height="3.5"
          rx="1.5"
          fill={palette.cssShirtAccent}
        />
      )}

      {/* Cabeça arredondada */}
      <ellipse
        cx="24"
        cy="21"
        rx="9.5"
        ry="10"
        fill="#fcd34d"
        stroke="#b45309"
        strokeWidth="0.9"
      />

      {/* Cabelo frontal / Acessórios */}
      {memberId === 'dinho' && (
        <path
          d="M14 18 Q18 6 26 9 Q33 7 34 17 Q26 14 14 18 Z"
          fill={palette.cssHair}
        />
      )}
      {memberId === 'bento' && (
        <>
          <path d="M14 18 A10 9 0 0 1 34 18 Z" fill={palette.cssHair} />
          <rect x="16" y="18" width="16" height="5" rx="2.5" fill="#09090b" />
          <rect x="18" y="19" width="4" height="1.6" rx="0.8" fill="#38bdf8" />
          <rect x="26" y="19" width="4" height="1.6" rx="0.8" fill="#38bdf8" />
        </>
      )}
      {memberId === 'samuel' && (
        <>
          <path d="M14 18 A10 9 0 0 1 34 18 Z" fill={palette.cssAccessory} />
          <rect x="8" y="16" width="9" height="3.2" rx="1.6" fill="#1e40af" />
        </>
      )}
      {memberId === 'sergio' && (
        <>
          <path d="M14 18 A10 9 0 0 1 34 18 Z" fill={palette.cssHair} />
          <rect x="14" y="15.5" width="20" height="3.2" rx="1.6" fill="#ef4444" />
        </>
      )}

      {/* Olhos e sorriso (exceto Bento) */}
      {memberId !== 'bento' && (
        <>
          <ellipse cx="21" cy="21" rx="1.5" ry="2" fill="#0f172a" />
          <ellipse cx="28" cy="21" rx="1.5" ry="2" fill="#0f172a" />
          <circle cx="21.5" cy="20.3" r="0.6" fill="#ffffff" />
          <circle cx="28.5" cy="20.3" r="0.6" fill="#ffffff" />
        </>
      )}
      <path
        d="M21 25.5 Q24 28 27 25.5"
        fill="none"
        stroke="#9a3412"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Instrumento / Adereço */}
      {memberId === 'dinho' && (
        <>
          <line x1="35" y1="41" x2="39" y2="33" stroke="#52525b" strokeWidth="2.4" />
          <circle cx="39.5" cy="31.5" r="3.2" fill="#e4e4e7" />
        </>
      )}
      {memberId === 'bento' && (
        <>
          <ellipse cx="29" cy="40" rx="6.5" ry="4.5" fill="#ef4444" />
          <line x1="33" y1="38" x2="43" y2="33" stroke="#fef08a" strokeWidth="2.6" />
        </>
      )}
      {memberId === 'julio' && (
        <>
          <rect x="22" y="38" width="19" height="6" rx="2" fill="#18181b" />
          <rect x="24" y="39.5" width="15" height="3" rx="1" fill="#ffffff" />
        </>
      )}
      {memberId === 'samuel' && (
        <>
          <ellipse cx="28" cy="40" rx="6.5" ry="4" fill="#3b82f6" />
          <line x1="32" y1="38" x2="44" y2="33" stroke="#e2e8f0" strokeWidth="2.5" />
        </>
      )}
      {memberId === 'sergio' && (
        <>
          <line x1="33" y1="39" x2="43" y2="32" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="15" y1="39" x2="6" y2="33" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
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
        className="grid grid-cols-5 gap-1.5 sm:gap-2.5"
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
                'group relative flex cursor-pointer flex-col items-center justify-between rounded-xl border-2 px-1 py-1.5 text-center transition-all sm:px-2 sm:py-2',
                isSelected
                  ? 'bg-zinc-800/95 shadow-[0_0_14px_rgba(250,204,21,0.28)] -translate-y-0.5'
                  : 'border-zinc-700/90 bg-zinc-950/80 hover:border-zinc-500 hover:bg-zinc-900',
              ].join(' ')}
            >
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
                    className="mt-1 hidden rounded-full px-1.5 py-0.5 font-pixel text-[6px] leading-none text-zinc-950 sm:inline-block sm:text-[7px]"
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
