# 🏗️ Arquitetura Completa — Fita 90: Rumo à Brasília

Este documento explica em detalhes a arquitetura, o fluxo de dados, os módulos do motor Phaser 3, o sistema de áudio procedural, a interface responsiva em React e a suíte de testes automatizados da aplicação.

---

## 1. Visão Geral e Separação de Camadas

A aplicação segue uma arquitetura desacoplada em **duas camadas principais**, conectadas por um barramento de eventos tipado (`gameEvents`) e um buffer de entrada virtual de latência zero (`virtualInput`):

```text
┌──────────────────────────────────────────────────────────────────────┐
│                     CAMADA REACT (/src/components)                   │
│  App.tsx • StartOverlay • BandStagePreview • CharacterSelect         │
│  GameHUD • MobileControls (PointerEvent) • StageClearModal • GameOver│
└───────────────────┬───────────────────────────────▲──────────────────┘
                    │ comandos (start/restart/char) │ estado (score/vidas/poder)
                    ▼                               │
        ┌───────────────────────┐       ┌──────────────────────────┐
        │   virtualInput.ts     │       │      gameEvents.ts       │
        │ (estado 60fps s/ lag) │       │  (EventBus tipado TS)    │
        └───────────┬───────────┘       └───────────▲──────────────┘
                    ▼                               │
┌──────────────────────────────────────────────────────────────────────┐
│                      MOTOR PHASER 3 (/src/game)                      │
│  gameConfig.ts • Stage1Scene.ts • BonusKombiScene.ts • Player.ts     │
│  MarioStyleAssets.ts • characters.ts • gameRules.ts                  │
│  SoundFX.ts (SFX Web Audio) • MusicPlayer.ts (Sequenciador Chiptune) │
└──────────────────────────────────────────────────────────────────────┘
```

### Por que essa separação?
- **React nunca roda a 60 FPS dentro do game loop:** o estado de HUD (pontos, vidas, cargas de poder, checkpoint) só atualiza quando ocorre um evento real.
- **Controles touch sem latência:** `MobileControls.tsx` escreve diretamente em `virtualInput.ts`, lido pelo `Player.updatePlayer()` a cada frame do Phaser, garantindo *multi-touch* real (andar + pular + disparar poder simultaneamente).
- **Regras puras testáveis sem WebGL:** toda lógica de vidas, invulnerabilidade, checkpoint, cargas de poder e snapshot da Kombi vive em `gameRules.ts`, permitindo testes unitários instantâneos no Vitest.

---

## 2. Stack Tecnológica

- **Build & Dev Server:** Vite 8 (`vite --host` para testes no celular via Wi-Fi)
- **UI:** React 19 + TypeScript (modo `strict`) + TailwindCSS v4 (`@tailwindcss/vite`)
- **Motor 2D:** Phaser 3 (`^3.90.0`) com Arcade Physics
- **Áudio:** Web Audio API nativa (`AudioContext`, `OscillatorNode`, `GainNode`, `BiquadFilterNode`)
- **Testes:** Vitest (`vitest run`)

---

## 3. Detalhamento dos Módulos do Motor (`/src/game`)

### 3.1 `src/game/gameConfig.ts`
Configura a instância do Phaser 3:
- **Resolução lógica:** `1280x720` (16:9) com `Phaser.Scale.FIT` e `Phaser.Scale.CENTER_BOTH`.
- **Renderização nítida:** `pixelArt: true`, `antialias: false`, `roundPixels: true`.
- **Física Arcade:** gravidade vertical global importada de `STANDARD_GRAVITY_Y` (`2150`).
- **Cenas registradas:** `[Stage1Scene, BonusKombiScene]`.

### 3.2 `src/game/characters.ts`
Centraliza as constantes físicas padronizadas e os 5 integrantes dos Mamonas Assassinas:
- **Constantes compartilhadas:** `STANDARD_GRAVITY_Y`, `STANDARD_MAX_SPEED_X`, `STANDARD_JUMP_VELOCITY`, `STANDARD_DRAG_X`, `STANDARD_AIR_CONTROL`, `STANDARD_STOMP_BOUNCE` e `STANDARD_SCORE_MULTIPLIER`.
- **Identidade de cada integrante (`BAND_MEMBERS`):** nome, instrumento/função, frase de seleção, paleta de cores (Phaser + CSS) e configuração do **poder exclusivo** (`microphone`, `guitar-note`, `keytar-wave`, `bass-note`, `drumstick`).

### 3.3 `src/game/MarioStyleAssets.ts`
Gerador 100% procedural de texturas via `scene.textures.createCanvas(...)`, dispensando arquivos `.png` externos:
- **Estética Super Mario World:** contorno escuro nítido (`#121212`), terrenos com "casca" superior iluminada e recorte denteado, subsolo de terra pontilhada e blocos bônus com chanfro.
- **7 Poses Articuladas por Integrante (`52x66`):** `idle`, `run1`, `run2`, `jump`, `hurt`, `crouch` e `lookup`. Os braços esquerdo e direito são desenhados a partir do **pivô do ombro** em oposição às pernas na corrida, erguidos no pulo e abertos no recuo de dano, com instrumentos acompanhando o movimento.
- **Cenário e Obstáculos:** céu em gradiente, nuvens, `TileSprite` de chapadas e morros, estrada asfaltada, blocos bônus amarelos (`?`/olhos), blocos de poder violetas (`?`), Fitas K7 douradas, Fita Extra-Vida, Fita de Poder, totem de checkpoint (apagado/aceso), placas rodoviárias, cactos, bode/escorpião/urubu (2 frames cada), Kombi temática, Brasília Amarela, personagem loira, fumaças e os 5 projéteis exclusivos.

### 3.4 `src/game/entities/Player.ts`
Entidade jogável (`Phaser.Physics.Arcade.Sprite`) com física padronizada para todos os integrantes:
- **Aceleração e frenagem suaves:** aceleração em solo (`groundAccel`), giro rápido (`turnBoostAccel`), controle aéreo (`STANDARD_AIR_CONTROL`) e atrito (`groundDrag` / `airDrag`).
- **Game Feel estilo Mario:** *Coyote Time* (`95ms`), *Jump Buffer* (`110ms`) e **pulo variável** (ao soltar o botão de pulo durante a subida, multiplica `velocity.y` por `0.48`).
- **Agachar (`S` / `↓` / touch `▼`):** reduz a hitbox de `30x56` para `30x34` no chão, aplica pose `crouch` e acelera a queda no ar (*fast-fall*).
- **Olhar para Cima (`W` / `↑` / touch `▲`):** no chão parado, ativa pose `lookup` para deslocar a câmera para cima e mirar o poder verticalmente, sem conflitar com o pulo (`Espaço` / `PULAR`).
- **`resetVisualAndInputState()`:** restaura `active`, `visible`, `alpha = 1`, `scale = 1`, gravidade, hitbox em pé e zera todas as flags de entrada.

### 3.5 `src/game/gameRules.ts`
Motor puro de regras (sem dependência de Phaser/DOM), encapsulado em `StageRulesManager`:
- **Vidas e Invulnerabilidade:** inicia com `3` vidas (máximo `5`). `takeDamage(nowMs)` aplica janela de `1500ms` de invulnerabilidade impedindo dano duplicado.
- **Pontuação e Vida Extra:** `collectTape()` soma pontos e concede automaticamente `+1 vida` a cada `10` Fitas K7 coletadas. `collectExtraLifeTape()` concede `+1 vida` direta.
- **Poder Especial:** `collectPowerTape()` concede `+4` cargas (teto `8`); `consumePowerCharge()` consome `1` carga por disparo.
- **Checkpoint:** `checkCheckpoint(playerX, cpX, cpY)` ativa uma única vez e atualiza o ponto de respawn.
- **Transição da Kombi:** `createKombiSnapshot()` e `restoreFromKombiSnapshot()` preservam vidas, pontos, fitas, cargas de poder, checkpoint, Kombis já visitadas e posição segura de retorno.

### 3.6 `src/game/scenes/Stage1Scene.ts`
Cena principal da **Fase 1 — Pelados em Santos** (`5200x720`):
- **Câmera e Parallax:** `startFollow(player, true, 0.08, 0.08, -180, 30)` com zona morta (`90x48`), interpolação suave de `followOffset.y` ao olhar para cima (`30` ↔ `155`) e parallax infinito via `TileSprite` (`mesaParallax`, `hillsParallax`).
- **Elementos da Pista:** 4 segmentos de estrada asfaltada separados por 3 buracos, 11 plataformas suspensas, 5 blocos bônus/poder com reação física de *bump*, 3 placas (`SIGA EM FRENTE`, `DIRECAO: SANTOS`, `SANTOS ->`), checkpoint em `x = 2320`, 7 cactos, 6 bichos patrulheiros (escorpiões, urubus em voo senoidal e bodes — incluindo o Bode Guardião na reta final) e **2 Kombis temáticas** (`x = 1525` e `x = 3490`).
- **Combate:** pular sobre bichos executa *stomp* (impulso vertical + `+200` pts); disparar o poder exclusivo destrói cactos e bichos.
- **Sequência Final e Gestão Segura de Recursos:** ao alcançar a Brasília Amarela (`x = 4920`), `playBandEnteringBrasiliaSequence()` reúne os 5 integrantes, embarca um por um no carro, acende os faróis e acelera para fora da tela. Todos os tweens (`finalTweens`), timers (`finalTimers`), fumaça (`smokeTimerEvent`), companheiros (`companionSprites`) e efeitos (`finalFxObjects`) são rastreados e protegidos por `sequenceGeneration` + `cleanupFinalSequence()`, garantindo que `restartFullStage()` funcione de forma 100% idempotente a qualquer momento.

### 3.7 `src/game/scenes/BonusKombiScene.ts`
Estágio extra acessado ao pressionar **Baixo** em frente a uma Kombi na estrada:
- Sala bônus neon (`2480x720`) com 18 Fitas K7 douradas, 2 Blocos de Poder e cronômetro regressivo de `25s`.
- Ao alcançar a Kombi de saída (`x = 2280`) ou encerrar o tempo, devolve o jogador à `Stage1Scene` logo após a Kombi de entrada, preservando todo o progresso coletado.

### 3.8 Sistema de Áudio Procedural (`SoundFX.ts` e `MusicPlayer.ts`)
- **`SoundFX.ts`:** sintetizador 32-bit com filtros `BiquadFilterNode` (`lowpass` 3600Hz + `lowshelf` 240Hz) e camadas `sine`/`triangle` para pulo, coleta de fita, vida extra, checkpoint, poder, disparo, *stomp*, dano, buzina da Kombi, arrancada da Brasília, Game Over e fanfarra de vitória.
- **`MusicPlayer.ts`:** sequenciador chiptune `ChiptuneMusicPlayer` com **lookahead scheduler** baseado em `audioContext.currentTime` (janela de `120ms`, poll de `25ms`), filtro passa-baixa e sub-harmônico `triangle`. Suporta `start()`, `stop()`, `pause()`, `resume()`, `setMuted()` e aceleração dinâmica (`setTempoMultiplier(1.15)` na reta final). Respeita a política de autoplay (só inicia após clique do usuário) e pausa automaticamente ao trocar de aba (`visibilitychange`).

---

## 4. Detalhamento da Camada React (`/src/components` e `App.tsx`)

- **`App.tsx`:** gerencia o estado da UI (`hasStarted`, `selectedMember`, `score`, `lives`, `powerCharges`, `hasCheckpoint`, `stageResult`, `gameOverResult`, `controlsResetToken`), detecta viewport/orientação para alternar entre Desktop, Celular Retrato (`docked`) e Celular Paisagem (`overlay`), e garante cleanup limpo de todos os listeners do `gameEvents`.
- **`GameCanvas.tsx`:** cria e destrói com segurança a instância do `Phaser.Game` (compatível com `React.StrictMode`).
- **`StartOverlay.tsx` + `BandStagePreview.tsx` + `CharacterSelect.tsx`:** tela inicial responsiva em `h-dvh` com mini-palco animado dos 5 integrantes, retratos arredondados em SVG suave, destaque do poder exclusivo de cada um e botão dinâmico **`▶ DAR PLAY COM [INTEGRANTE]`**.
- **`GameHUD.tsx`:** barra superior compacta com vidas em ícones de Fitas K7, pontuação, contador de Fitas K7, cargas de `PODER ⚡`, badge `CP ✓`, botão de troca rápida de integrante, mutes independentes (`♫ ON/OFF`, `SFX ON/OFF`) e botão de reinício (`↻`).
- **`MobileControls.tsx`:** D-pad compacto de 4 direções (`◀`, `▶`, `▲ OLHAR`, `▼ ENTRAR`) + `PODER` + `PULAR` usando `PointerEvent` com rastreamento de `pointerId` por botão e `resetToken` para nunca deixar botões presos após reinícios.
- **`StageClearModal.tsx` e `GameOverModal.tsx`:** modais pós-vitória e pós-Game Over com resumo da partida, seletor para trocar de integrante e botões de reiniciar do início ou continuar do checkpoint.

---

## 5. Testes Automatizados (`src/game/__tests__/gameRules.test.ts`)

A suíte **Vitest** (`npm test`) cobre atualmente **9 testes unitários** sem depender de navegador ou WebGL:
1. Estado inicial de 3 vidas e ausência de invulnerabilidade.
2. Perda de vida, bloqueio de dano duplicado durante a janela de `1.5s` e transição para Game Over.
3. Ganho automático de `+1 vida` ao atingir 10 Fitas K7 e respeito ao limite máximo de 5 vidas.
4. Ativação única do checkpoint ao cruzar `checkpointX` e retorno do ponto de respawn.
5. Reset completo via `resetFull()`.
6. Padronização exata de `jumpVelocity`, `maxSpeedX`, `dragX` e `scoreMultiplier` entre os 5 integrantes.
7. Mapeamento exclusivo e sem duplicidade dos 5 poderes/projéteis (`microphone`, `guitar-note`, `keytar-wave`, `bass-note`, `drumstick`).
8. Desbloqueio/recarga de cargas pela Fita Especial (teto `8`) e consumo no disparo.
9. Preservação completa de estado no `KombiStageSnapshot` ao entrar e retornar da `BonusKombiScene`.
