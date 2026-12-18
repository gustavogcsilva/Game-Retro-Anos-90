import { BAND_MEMBERS, type BandMemberId } from '../game/characters';
import { MemberAvatar } from './CharacterSelect';

interface GameHUDProps {
  score: number;
  tapesCollected: number;
  totalTapes: number;
  lives: number;
  maxLives: number;
  powerCharges: number;
  maxPowerCharges: number;
  hasCheckpoint: boolean;
  stageName: string;
  selectedMember: BandMemberId;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  onOpenCharacterSwitch: () => void;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
  onRestart: () => void;
}

/** Ícone pixel art 16-bit de Fita K7 representando cada vida no HUD */
function LifeCassetteIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 13 9"
      shapeRendering="crispEdges"
      className="h-3.5 w-5 sm:h-4 sm:w-6"
      aria-hidden="true"
    >
      <rect
        x="0"
        y="0"
        width="13"
        height="9"
        fill={filled ? '#451a03' : '#27272a'}
      />
      <rect
        x="1"
        y="1"
        width="11"
        height="7"
        fill={filled ? '#facc15' : '#3f3f46'}
      />
      <rect
        x="2"
        y="2"
        width="9"
        height="2"
        fill={filled ? '#fef9c3' : '#52525b'}
      />
      <rect x="3" y="5" width="2" height="2" fill="#09090b" />
      <rect x="8" y="5" width="2" height="2" fill="#09090b" />
    </svg>
  );
}

export function GameHUD({
  score,
  tapesCollected,
  totalTapes,
  lives,
  maxLives,
  powerCharges,
  maxPowerCharges,
  hasCheckpoint,
  stageName,
  selectedMember,
  isMusicMuted,
  isSfxMuted,
  onOpenCharacterSwitch,
  onToggleMusicMute,
  onToggleSfxMute,
  onRestart,
}: GameHUDProps) {
  const member = BAND_MEMBERS[selectedMember];
  const visibleSlots = Math.max(3, Math.min(maxLives, Math.max(lives, 3)));

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-1.5 p-2 sm:p-3">
      {/* Vidas (Fitas K7) + Placar + Integrante Atual */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 border-2 border-zinc-700 bg-zinc-950/85 px-2.5 py-1 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.75)] sm:gap-3 sm:px-3 sm:py-1.5">
        {/* Vidas representadas por Fitas K7 */}
        <div aria-label={`Vidas: ${lives} de ${maxLives}`}>
          <div className="font-pixel text-[6px] text-zinc-400 sm:text-[7px]">VIDAS</div>
          <div className="mt-0.5 flex items-center gap-1">
            {Array.from({ length: visibleSlots }).map((_, idx) => (
              <LifeCassetteIcon key={idx} filled={idx < lives} />
            ))}
          </div>
        </div>

        <div className="h-6 w-0.5 bg-zinc-800" />

        <div>
          <div className="font-pixel text-[6px] text-zinc-400 sm:text-[7px]">PONTOS</div>
          <div className="font-pixel text-[10px] text-amber-300 sm:text-xs">
            {String(score).padStart(5, '0')}
          </div>
        </div>

        <div className="h-6 w-0.5 bg-zinc-800" />

        <div>
          <div className="font-pixel text-[6px] text-zinc-400 sm:text-[7px]">K7</div>
          <div className="font-pixel text-[10px] text-yellow-200 sm:text-xs">
            {tapesCollected}/{totalTapes}
          </div>
        </div>

        <div className="h-6 w-0.5 bg-zinc-800" />

        <div title={`Poder: ${member.power.name} (F / X / Shift)`}>
          <div className="font-pixel text-[6px] text-pink-300 sm:text-[7px]">PODER</div>
          <div className="font-pixel text-[10px] text-pink-300 sm:text-xs">
            ⚡{powerCharges}/{maxPowerCharges}
          </div>
        </div>

        {hasCheckpoint && (
          <span className="border border-emerald-400 bg-emerald-950 px-1.5 py-0.5 font-pixel text-[7px] text-emerald-300">
            CP ✓
          </span>
        )}

        <div className="h-6 w-0.5 bg-zinc-800" />

        <button
          type="button"
          onClick={onOpenCharacterSwitch}
          title="Trocar integrante da banda"
          className="flex cursor-pointer items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900/90 px-1.5 py-0.5 transition-colors hover:border-amber-400"
        >
          <MemberAvatar memberId={member.id} size="sm" />
          <div className="text-left">
            <div
              className="font-pixel text-[8px] leading-tight sm:text-[9px]"
              style={{ color: member.palette.cssAccent }}
            >
              {member.name}
            </div>
            <div className="font-pixel text-[6px] text-zinc-400">TROCAR ▾</div>
          </div>
        </button>
      </div>

      <div className="hidden border-2 border-indigo-500/60 bg-indigo-950/80 px-3 py-1.5 font-pixel text-[9px] text-indigo-200 xl:block">
        {stageName}
      </div>

      {/* Controles de áudio e reinício */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMusicMute}
          className="cursor-pointer border-2 border-indigo-400/80 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-indigo-200 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:border-amber-400 hover:text-amber-300 sm:px-2.5 sm:text-[9px]"
          title={isMusicMuted ? 'Desmutar música' : 'Mutar música'}
          aria-pressed={isMusicMuted}
        >
          {isMusicMuted ? '♫ OFF' : '♫ ON'}
        </button>

        <button
          type="button"
          onClick={onToggleSfxMute}
          className="cursor-pointer border-2 border-zinc-600 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-zinc-200 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:border-amber-400 hover:text-amber-300 sm:px-2.5 sm:text-[9px]"
          title={isSfxMuted ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'}
          aria-pressed={isSfxMuted}
        >
          {isSfxMuted ? 'SFX OFF' : 'SFX ON'}
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="cursor-pointer border-2 border-amber-400 bg-zinc-900/90 px-2 py-1.5 font-pixel text-[8px] text-amber-300 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.75)] transition-colors hover:bg-amber-400 hover:text-zinc-950 sm:px-2.5 sm:text-[9px]"
          title="Reiniciar fase do início"
        >
          ↻
        </button>
      </div>
    </header>
  );
}
