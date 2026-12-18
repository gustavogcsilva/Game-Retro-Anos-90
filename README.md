# 📼 Fita 90: Rumo à Brasília (Mamonas Assassinas)

Jogo de plataforma 2D retrô (estética **Super Mario World** em `1280x720`) inspirado no universo dos anos 90 e no videoclipe de **"Pelados em Santos (Brasília Amarela)"** dos Mamonas Assassinas — desenvolvido com **TypeScript, React, TailwindCSS, Phaser 3 e Web Audio API**, sem depender de imagens `.png` ou arquivos `.mp3` externos.

Funciona de forma responsiva tanto no **Desktop (teclado)** quanto no **Celular (retrato e paisagem com controles multi-touch)**.

---

## ✨ Principais Recursos

- **5 Integrantes Jogáveis (Mamonas Assassinas):** Dinho, Bento, Júlio, Samuel e Sérgio — todos com a **mesma física e altura de pulo padronizadas**, sprites articulados com braços/instrumentos e **poder especial exclusivo** desbloqueado nos blocos `?` de Fita Especial.
- **Fase 1 — Pelados em Santos:** Estrada asfaltada com parallax de deserto/sertão, placas (`SIGA EM FRENTE`, `DIREÇÃO: SANTOS`, `SANTOS ->`), cactos, bichos do deserto (bode, escorpião e urubu) com *stomp* estilo Mario, blocos bônus com *bump* e checkpoint luminoso na metade do percurso.
- **2 Kombis Temáticas -> Estágio Extra (`BonusKombiScene`):** Agache (`S` / `↓` / botão `▼`) em frente às Kombis na estrada para entrar em uma sala bônus neon cheia de Fitas K7 e blocos de poder com tempo limite.
- **Sistema de Vidas (Fitas K7) e Invulnerabilidade:** Começa com 3 vidas (máx. 5), invulnerabilidade temporária de `1.5s` ao tomar dano, `+1 vida` a cada 10 Fitas K7 coletadas (ou via Fita Especial) e tela de Game Over com opção de continuar do checkpoint.
- **Cena Final Animada:** Ao chegar à **Brasília Amarela** (onde está a personagem loira com fumaça animada), os 5 integrantes se reúnem, entram um por um no carro, os faróis acendem e a Brasília arranca para fora da tela.
- **Áudio 100% Web Audio API:** Trilha sonora chiptune em loop com *lookahead scheduler* (acelerando 15% na reta final) + efeitos sonoros sintetizados com filtros `BiquadFilterNode`.
- **Desktop + Celular Multi-Touch:** Layout `h-dvh` adaptativo (retrato com controles dedicados abaixo do canvas e paisagem com controles compactos nos cantos) usando `PointerEvent`.

---

## 🎸 Integrantes e Poderes Exclusivos

Todos os integrantes compartilham exatamente a mesma velocidade, gravidade e pulo variável. O diferencial de cada um está no visual/instrumento e no projétil disparado ao coletar uma **Fita Especial de Poder**:

| Integrante | Função | Poder Especial (`F` / `X` / `Shift` / `PODER`) |
| --- | --- | --- |
| **Dinho** | Vocal | **Microfone Giratório** — projétil giratório que derruba cactos e bichos |
| **Bento** | Guitarra | **Nota de Guitarra** — nota musical dourada/magenta de alta velocidade |
| **Júlio** | Teclado | **Pulso Keytar** — mini teclado lançado em arco harmônico |
| **Samuel** | Baixo | **Onda Grave** — nota musical ciano/esmeralda de impacto firme |
| **Sérgio** | Bateria | **Baqueta Quicante** — baqueta giratória que quica pela estrada |

---

## 🎮 Controles

### Desktop (Teclado)
- **Mover:** `A` / `D` ou `←` / `→`
- **Pular (pulo variável):** `Espaço` *(toque rápido = pulo curto; segurar = pulo alto)*
- **Agachar / Entrar na Kombi / Descer rápido no ar:** `S` ou `↓`
- **Olhar para Cima / Mirar Poder para Cima:** `W` ou `↑` *(no chão)*
- **Disparar Poder Especial:** `F`, `X` ou `Shift`

### Celular (Touch Multi-Touch)
- **D-Pad:** `◀` / `▶` (mover), `▲ OLHAR` (olhar/mirar para cima), `▼ ENTRAR` (agachar / entrar na Kombi / fast-fall)
- **Ações:** `PULAR` (suporta segurar enquanto anda) e `PODER ⚡`

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- Node.js 20+ e npm

### Instalação e Execução
```bash
# 1. Instalar dependências
npm install

# 2. Rodar em modo desenvolvimento (exposto na rede Wi-Fi para testar no celular)
npm run dev
```

Ao rodar `npm run dev`, o Vite exibirá a URL local (`http://localhost:5173`) e a URL da rede local (`http://192.168.x.x:5173`) para abrir diretamente no navegador do celular conectado ao mesmo Wi-Fi.

### Scripts Disponíveis
| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Vite com `--host` (Desktop + Mobile via Wi-Fi) |
| `npm test` | Executa a suíte de testes unitários com **Vitest** |
| `npm run typecheck` | Valida a tipagem TypeScript (`tsc -b --noEmit`) |
| `npm run build` | Valida tipos e gera o bundle de produção em `dist/` |
| `npm run preview` | Pré-visualiza o build de produção com `--host` |

---

## 📁 Estrutura Resumida

```text
.
├── README.md
├── ARQUITETURA.md              # Documentação técnica completa da aplicação
├── index.html                  # Viewport mobile anti-zoom e fontes retrô
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                 # Orquestração React, layout h-dvh e eventos
    ├── index.css               # TailwindCSS v4 + regras anti-gestos e animações
    ├── components/             # Camada de UI React (HUD, Menu, Touch, Modais)
    └── game/                   # Camada isolada do motor Phaser 3 + Web Audio
        ├── gameConfig.ts
        ├── characters.ts
        ├── gameRules.ts
        ├── MarioStyleAssets.ts
        ├── SoundFX.ts
        ├── MusicPlayer.ts
        ├── entities/Player.ts
        ├── events/gameEvents.ts
        ├── input/virtualInput.ts
        ├── scenes/
        │   ├── Stage1Scene.ts
        │   └── BonusKombiScene.ts
        └── __tests__/gameRules.test.ts
```

Para detalhes profundos sobre cada módulo, física, áudio procedural, ciclo de vida das cenas e testes, consulte **[ARQUITETURA.md](./ARQUITETURA.md)**.
