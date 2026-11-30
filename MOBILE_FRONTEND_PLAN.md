# Dicey Mobile (Android-First) — Frontend Engineering Plan & AI Specification

> **Purpose:** Complete, self-contained frontend architecture, functional & non-functional requirements, animation blueprint, and phased build plan for an AI agent (or engineer) to build the **Dicey native mobile app** in `dicey-mobile/`.
>
> **Scope:** **Mobile Frontend ONLY** (Android-first, iOS-ready). Do **not** modify web files in `../dicey/client`.
>
> **Reference Source of Truth:** Inspect `../dicey/client/src/` for exact game rules, data types, API/WebSocket contracts, color palette, and UX flows.

---

## 1. Reference Map (`../dicey/client` → `dicey-mobile`)

Before implementing any module, read the corresponding reference file in `../dicey/client/src/`:

| Domain | Reference in `../dicey/client/src/` | Reuse Strategy in `dicey-mobile` |
| :--- | :--- | :--- |
| **Domain Types** | `types.ts` | Copy & keep 100% contract-compatible |
| **Color Palette** | `constants/colors.ts` | Reuse exact hex tokens (`COLOR_PALETTE`, `COLOR_HEX`) |
| **Ludo Offline Engine** | `engine/offlineLudo.ts` | Port pure TypeScript logic directly (zero DOM deps) |
| **SnL Offline Engine** | `game/snakes-and-ladders/offlineSnl.ts` | Port pure TypeScript logic directly |
| **Board Coordinates & Rules** | `game/board/board.constants.ts`, `board.coordinates.ts`, `game/snakes-and-ladders/snl.constants.ts`, `snl.coordinates.ts` | Reuse exact coordinates, 8 ladders, 8 snakes & colors |
| **REST API Clients** | `api/auth.ts`, `api/rooms.ts`, `api/friends.ts` | Reuse signatures; swap cookie `fetch` for Bearer-token `api/client.ts` |
| **Realtime WebSocket** | `api/realtime.ts` | Port to RN native `WebSocket` + `AppState` + `NetInfo` reconnect |
| **Screens & Modals** | `screens/*`, `components/modals/*`, `components/hud/*` | Rebuild with native Expo Router screens, Bottom Sheets & Skia/Reanimated |
| **Audio** | `audio/*` | Replace Web Audio API synth with `expo-audio` sound assets + ducking |
| **Voice Chat (v1.1)** | `hooks/useRoomVoice.ts` | Deferred to v1.1 (`react-native-webrtc` + TURN server) |

---

## 2. Tech Stack & Packages (Locked-In)

### Core Framework
- **Expo SDK (latest stable)** with **React Native** + **TypeScript (`strict: true`)**
- **Navigation:** `expo-router` (typed file-based routing, native stack transitions, deep linking)
- **State Management:** `zustand` (lightweight stores for auth, room, settings, friends) + custom hooks

### Animation & Game Visuals (60–120 FPS Stack)
- **`react-native-reanimated`** (v3/v4) + **`react-native-gesture-handler`** — UI-thread animations for pawn hops, captures, snake slides, ladder climbs, dice rolls, turn pulses, button springs, modals, and bottom sheets.
- **`@shopify/react-native-skia`** — GPU-accelerated canvas for Ludo & Snakes & Ladders boards, rich gradients/shadows, glowing active-turn rings, and particle bursts (token cut, home reach, rolled-6 sparks).
- **`lottie-react-native`** — Lightweight vector animations for Win Trophy, Confetti burst, "6 Rolled!" celebration, and loading states.
- **`expo-haptics`** — Tactile feedback synchronized with Reanimated callbacks (`runOnJS`).

### Audio, Storage, Networking & Device UX
- **`expo-audio`** — Low-latency SFX (dice rattle, pawn hop, cut, ladder climb, snake hiss, win fanfare) & background music with volume controls.
- **`expo-secure-store`** — Encrypted storage (Android Keystore) for `accessToken` and `refreshToken`.
- **`@react-native-async-storage/async-storage`** — Non-sensitive preferences (theme, audio volumes, haptics toggle, last selected game).
- **`@react-native-community/netinfo`** — Detect Wi-Fi ↔ 4G/5G transitions for instant WebSocket recovery.
- **`react-native-safe-area-context`** — Notch, status bar, and Android navigation/gesture bar handling.
- **`expo-keep-awake`** — Prevent screen sleep during active matches.
- **`expo-screen-orientation`** — Portrait lock for consistent board ergonomics.
- **`expo-linking`** + React Native `Share` — Deep links (`dicey://join/XXXXXX` & HTTPS App Links) and native WhatsApp/SMS room sharing.
- **`@gorhom/bottom-sheet`** — Smooth native bottom sheets for Offline Setup, Room Chat, Friends, and Settings.

---

## 3. Target Folder Architecture (`dicey-mobile/`)

```text
dicey-mobile/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout (GestureHandler, SafeArea, Theme, Auth bootstrap)
│   ├── index.tsx                 # Home Screen (Ludo / SnL selector, Play Online, Offline modes)
│   ├── (auth)/
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── verify-email.tsx      # 6-digit OTP verification
│   │   └── forgot-password.tsx
│   ├── lobby/
│   │   ├── index.tsx             # Online Lobby (Create Room, Join by Code, Public Rooms)
│   │   └── [roomId].tsx          # Waiting Room (Player slots, Share code, Invite friends, Start)
│   ├── game/
│   │   ├── online/[roomId].tsx   # Live Multiplayer Game Table
│   │   └── offline.tsx           # Offline Game Table (vs Computer / Pass & Play)
│   ├── friends.tsx               # Friends list, Search, Requests, Room Invites
│   ├── profile.tsx               # Stats, Edit Profile, Change Password, Delete Account
│   └── settings.tsx              # Theme, Audio sliders, Haptics, Rules
├── src/
│   ├── api/
│   │   ├── client.ts             # Bearer fetch wrapper, single-flight token refresh, X-Client-Type: mobile
│   │   ├── tokenStorage.ts       # expo-secure-store wrapper
│   │   ├── auth.ts
│   │   ├── rooms.ts              # Includes syncServerClock / getServerNowMs
│   │   ├── friends.ts
│   │   └── realtime.ts           # Native WebSocket client + reconnect + AppState/NetInfo hooks
│   ├── engine/
│   │   ├── offlineLudo.ts        # Ported from ../dicey/client/src/engine/offlineLudo.ts
│   │   └── offlineSnl.ts         # Ported from ../dicey/client/src/game/snakes-and-ladders/offlineSnl.ts
│   ├── game/
│   │   ├── ludo/
│   │   │   ├── constants.ts      # Track paths, home paths, safe stars, base slots
│   │   │   ├── coordinates.ts    # Grid-to-canvas pixel mapping
│   │   │   ├── LudoBoardSkia.tsx # GPU-rendered board
│   │   │   └── LudoPawn.tsx      # Reanimated hopping/capturing pawn
│   │   ├── snl/
│   │   │   ├── constants.ts      # 8 ladders, 8 snakes (exact match with web)
│   │   │   ├── coordinates.ts    # Boustrophedon 1..100 mapping
│   │   │   ├── SnlBoardSkia.tsx  # Grid + curved snakes + ladders in Skia
│   │   │   └── SnlPawn.tsx       # Step-by-step + curve slide/climb animation
│   │   ├── dice/
│   │   │   └── AnimatedDice.tsx  # 3D-feel tumbling dice (Reanimated + Skia + Haptics)
│   │   └── effects/
│   │       ├── ParticleBurst.tsx # Skia particles on cut / 6 / home reach
│   │       └── WinOverlay.tsx    # Lottie trophy + confetti + rematch votes
│   ├── components/
│   │   ├── hud/                  # PlayerTray, TurnTimerRing, ChatSheet, RoomInviteBanner, ConnectionPill
│   │   └── ui/                   # AnimatedButton, Card, Input, SwitchRow, VolumeSlider, Modal
│   ├── stores/                   # Zustand stores (authStore, settingsStore, friendsStore, roomStore)
│   ├── audio/                    # expo-audio manager (SFX + BGM + mute/volume)
│   ├── theme/                    # Light/Dark tokens + COLOR_PALETTE
│   └── types/                    # Shared domain types (mirrors ../dicey/client/src/types.ts)
├── assets/
│   ├── sounds/                   # .mp3/.wav SFX & BGM
│   ├── lottie/                   # confetti.json, trophy.json, six-burst.json
│   └── images/                   # App icon, adaptive icon, splash
├── app.json / app.config.ts      # Expo config, Android package, deep link scheme
├── eas.json                      # EAS Build profiles (development, preview APK, production AAB)
└── MOBILE_FRONTEND_PLAN.md       # This document
```

---

## 4. Functional Requirements (FR)

### FR-1: Authentication & Session Management
- **Register:** Name, email, password, optional username with live availability check (`GET /auth/username-available`).
- **Email Verification:** 6-digit OTP input screen (`POST /auth/verify-email`) with countdown & resend (`POST /auth/resend-verification`). Never auto-verify.
- **Login:** Email + password (`POST /auth/login` with header `X-Client-Type: mobile`). Persist returned `accessToken` + `refreshToken` in `expo-secure-store`.
- **Session Bootstrap & Auto-Refresh:** On app launch, validate session (`GET /auth/session` or `/auth/me`). On any `401` on protected routes, perform a single-flight `POST /auth/refresh-token` (sending `refreshToken` in body) and retry the failed request once.
- **Password Recovery:** Forgot password (`POST /auth/forgot-password`) and reset password (`POST /auth/reset-password`).
- **Profile & Account Management:** Edit name/username (`PATCH /auth/me`), change password (`POST /auth/change-password`), logout (`POST /auth/logout` + clear secure store), and a **Delete Account** entry point (required for Google Play compliance).

### FR-2: Home Screen & Game Hub
- **Game Switcher:** Toggle cleanly between **Ludo** (`ludo`) and **Snakes & Ladders** (`snakes_and_ladders`).
- **Play Modes:**
  1. **Play Online** (requires sign-in; opens auth flow if logged out).
  2. **Play vs Computer** (offline AI bots).
  3. **Pass & Play** (local multiplayer on one phone).
- **Quick Controls:** Sound mute/unmute pill, Settings icon, Friends icon with live badge count (pending requests + active room invites), Profile avatar/stats button, and Rules sheet (Ludo, SnL, Info tabs).

### FR-3: Offline Gameplay (Zero-Network)
- Must work 100% offline (including Airplane Mode).
- **Ludo Setup:** 2–4 players, human/bot toggle per seat, **Classic** (4 tokens to win) vs **Quick** (1 token to win), **2v2 Team Mode** (when 4 players).
- **Snakes & Ladders Setup:** 2–4 players, human/bot toggle, entry rule: **Classic** vs **Open on Six** (`open_on_six`).
- **Full Rule Parity:** Exact same rules as `../dicey/client/src/engine/offlineLudo.ts` and `offlineSnl.ts` (safe stars, 3 consecutive sixes forfeit, bonus turn on 6/cut/home, exact roll to reach 100 in SnL, snake/ladder transitions).

### FR-4: Online Lobby & Waiting Room
- **Create Room (`POST /rooms`):** Select `gameType`, `maxPlayers` (2–4), `isPrivate`, `teamMode`, `tokensToWin` (1 | 4), `snlEntryRule`.
- **Join Room (`POST /rooms/join`):** 6-character uppercase room code input (auto-formatted, paste-friendly) + deep link support (`dicey://join/CODE`).
- **Public Rooms Browser (`GET /rooms/public`):** Pull-to-refresh list of open rooms with player count, game type, and rule pills.
- **Waiting Room:** Live player list via WebSocket, room code copy & native Share button (WhatsApp/SMS message), Invite Friends sheet, Owner "Start Game" (`POST /rooms/:roomId/start`), and Leave Room (`POST /rooms/:roomId/leave`).

### FR-5: Live Online Gameplay
- **Server-Authoritative Actions:**
  - Roll dice: `POST /rooms/:roomId/roll` with `{ expectedRevision }`.
  - Move token: `POST /rooms/:roomId/moves` with `{ tokenId, expectedRevision }`.
  - Never trust client-side dice values; animate strictly from server state (`lastRoll`, `lastSnlMove`, `room.game`).
- **Optimistic Concurrency Recovery:** On `409 Conflict` / stale revision, silently fetch `GET /rooms/:roomId` and reconcile board state without crashing.
- **Turn Timer:** Use `syncServerClock(serverTime)` and `turnExpiresAt` to render an accurate radial countdown ring on the active player's tray.
- **Presence & Connection Indicator:** Display online/offline dots per player (`room:presence`) and a subtle connection status pill (`connected`, `reconnecting`, latency in ms).
- **Endgame & Rematch:** Podium/Winner overlay with rankings, stats, and one-tap **Rematch Vote** (`POST /rooms/:roomId/rematch`).

### FR-6: Friends & Live Room Invites
- **Friends Overview (`GET /friends`):** Tabs for Friends, Incoming Requests, Outgoing Requests, and Room Invites.
- **Search & Add (`GET /friends/search?q=...`, `POST /friends/requests`):** Search by username/name, send/accept/decline/cancel requests, remove friends.
- **Live Room Invites:** Receive `room:invite` over WebSocket, show an animated top banner/toast anywhere in the app with **Join** and **Dismiss** actions (`DELETE /friends/invites/:id`).

### FR-7: In-Room Chat
- Slide-up Bottom Sheet chat panel inside waiting rooms and active games.
- Load history (`room:chat-history`) and stream live messages (`room:chat`).
- Quick-tap preset messages/emojis (e.g., "Nice move!", "Oops!", "GG!", "🎲") for effortless one-hand mobile play.
- Floating notification bubble near the chat icon when new messages arrive while chat is closed.

### FR-8: Audio, Haptics & Theme Settings
- **Theme:** Light, Dark, or System default.
- **Audio:** Master mute, SFX toggle + volume slider, Background Music toggle + volume slider.
- **Haptics:** Master toggle (default ON).
- Persist all settings locally via AsyncStorage and apply immediately.

### FR-9: Match Statistics
- Display `gamesPlayed`, `wins`, `losses`, `winRate` (`GET /matches/stats`) on the Profile screen.

### FR-10: Voice Chat *(v1.1 — Modular Stub in v1)*
- Keep realtime signaling hooks (`voice:state`, `voice:offer`, `voice:answer`, `voice:ice`) cleanly isolated so `react-native-webrtc` + TURN server can be plugged in for v1.1 without refactoring the game table.

---

## 5. Non-Functional Requirements (NFR)

### NFR-1: Performance & Smoothness
- **60–120 FPS** target for all gameplay animations (pawn hops, dice tumble, snake slides, particle bursts) — strictly on the **UI thread** via `react-native-reanimated` worklets and `@shopify/react-native-skia`.
- **Cold Start:** < 2.0 seconds on mid-range Android devices (e.g., Snapdragon 6xx/7xx, Android 10+).
- **Zero JS-Thread Jank:** Never drive frame-by-frame animations using React `setState` or `setInterval`.
- **Memory & Bundle:** Keep Lottie JSONs < 100 KB each, compress audio assets (OGG/MP3), and clean up timers/listeners/animations on screen unmount.

### NFR-2: Network Resilience & Lifecycle
- **Background/Foreground Recovery:** Listen to React Native `AppState`. When returning to `active` during an online match, immediately verify WebSocket health, reconnect if dropped, and fetch `GET /rooms/:roomId` to sync missed turns.
- **Network Handoff:** Listen to `@react-native-community/netinfo` to trigger immediate `realtimeClient.reconnectNow()` when switching between Wi-Fi and 4G/5G.
- **Exponential Backoff:** WebSocket reconnect backoff `1.5s → max 15s` with generation guards to prevent duplicate sockets (mirroring `../dicey/client/src/api/realtime.ts`).

### NFR-3: Security & Play Store Compliance
- **Token Storage:** Store JWTs **exclusively** in `expo-secure-store` (never `AsyncStorage`, never `console.log`).
- **Transport Security:** Enforce `https://` and `wss://` in production builds (configurable via `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WS_URL`).
- **Google Play Mandatory Requirements:**
  - In-app **Account Deletion** flow + Privacy Policy link in Settings/Profile.
  - Clear non-gambling disclosure (no real-money wagering).
  - Target latest Android API level required by Google Play (Android 15 / API 35+).

### NFR-4: Mobile Ergonomics & UX
- **Portrait Lock:** Lock orientation to portrait across all screens so the square board + top/bottom player trays fit comfortably for one-hand thumb play.
- **Touch Targets:** Minimum `44×44 dp` hit slop on pawns, dice, and HUD buttons (especially when multiple pawns share a tile — auto-offset/fan pawns so each is tappable).
- **Safe Areas:** Respect top cutouts/status bar and bottom gesture navigation bar on all screens.
- **Android Hardware Back Button:** Intercept back press during active online/offline matches and show a "Leave Match?" confirmation dialog instead of exiting abruptly.
- **Keep-Awake:** Keep screen awake while on the Game Table screen; release on unmount.
- **Keyboard Handling:** Use `KeyboardAvoidingView` on all Auth, Room Code, and Chat inputs.

### NFR-5: Visual & Brand Parity
- Match Dicey's exact player color swatches (`../dicey/client/src/constants/colors.ts`):
  - **Red (Coral Red):** main `#ff5c6c`, board `#e84354`, dark `#d42e40`, deep `#991b2b`
  - **Green (Mint Green):** main `#2ec971`, board `#22b060`, dark `#18964e`, deep `#0e6634`
  - **Yellow (Sun Yellow):** main `#ffc933`, board `#eab018`, dark `#d69700`, deep `#996800`
  - **Blue (Sky Blue):** main `#22a7f2`, board `#138fde`, dark `#0076c7`, deep `#004e8a`
- Match Snakes & Ladders exact 8 ladders (`4→25, 13→46, 33→49, 42→63, 50→69, 62→81, 74→92, 85→96`) and 8 snakes (`27→5, 40→3, 43→18, 54→31, 66→45, 76→58, 89→53, 99→41`) with matching body/belly/spot colors.

### NFR-6: Code Quality & Testing
- TypeScript `strict: true`, zero `any` in API/engine layers, ESLint clean.
- Unit tests (`jest` / `tsx`) for:
  - Ported `offlineLudo.ts` and `offlineSnl.ts` rules.
  - Token refresh single-flight lock & Bearer header injection in `api/client.ts`.
  - Board coordinate mappers (Ludo 15×15 grid & SnL 10×10 boustrophedon grid).

---

## 6. Animation & Game-Feel Specification

| Event | Visual Animation (Reanimated / Skia / Lottie) | Haptic (`expo-haptics`) | Sound (`expo-audio`) |
| :--- | :--- | :--- | :--- |
| **Dice Ready (My Turn)** | Pulsing glow ring around active player's dice (`scale 0.96 ↔ 1.08`) | — | Subtle turn chime |
| **Dice Roll** | 450–600ms 3D-style tumble + bounce spring landing on server face; golden burst if `6` | `ImpactFeedbackStyle.Light` × 2 → `Medium` on land | Dice rattle + clack |
| **Movable Pawns Highlight** | Floating bounce + rotating Skia halo ring around legal tokens | — | — |
| **Pawn Step-by-Step Hop** | Parabolic arc (`translateY` jump + `scale` squash & stretch) per tile (~130ms/step) | `SelectionAsync` per hop | Soft wooden tap |
| **Pawn Capture (Cut)** | Skia radial particle burst at tile + victim pawn arcs rapidly back to base | `ImpactFeedbackStyle.Heavy` | Punchy capture SFX |
| **SnL Ladder Climb** | Smooth eased glide along ladder vector with sparkle trail | `ImpactFeedbackStyle.Light` | Ascending chime |
| **SnL Snake Bite** | Wavy Bézier slide following snake body curve (`curveSign`) + shake | `NotificationFeedbackType.Warning` | Playful slide/hiss |
| **Token Reaches Home** | Scale pop + Skia star particles | `NotificationFeedbackType.Success` | Cheerful ding |
| **Match Win** | Lottie Trophy + Confetti overlay + spring-in podium card | `NotificationFeedbackType.Success` | Victory fanfare |

---

## 7. Backend Contract Reference (Read-Only for Mobile Frontend)

Base URL: `${EXPO_PUBLIC_API_URL}/api/v1` | WebSocket: `${EXPO_PUBLIC_WS_URL}/realtime?ticket=<one-time-ticket>`

### Mobile Auth Header Convention
- Send `X-Client-Type: mobile` on `/auth/login` and `/auth/refresh-token`.
- Send `Authorization: Bearer <accessToken>` on all protected REST requests.

### REST Endpoints
- **Auth:** `POST /auth/register`, `GET /auth/username-available`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/login`, `POST /auth/refresh-token`, `POST /auth/logout`, `GET /auth/session`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- **Rooms:** `POST /rooms`, `POST /rooms/join`, `GET /rooms/public`, `GET /rooms/:roomId`, `POST /rooms/:roomId/start`, `POST /rooms/:roomId/roll`, `POST /rooms/:roomId/moves`, `POST /rooms/:roomId/rematch`, `POST /rooms/:roomId/leave`
- **Matches:** `GET /matches/stats`, `GET /matches/history?page=1&limit=20`
- **Friends:** `GET /friends`, `GET /friends/search?q=`, `POST /friends/requests`, `POST /friends/requests/:id/accept`, `DELETE /friends/requests/:id`, `DELETE /friends/:friendId`, `POST /friends/invites`, `DELETE /friends/invites/:id`
- **Realtime Ticket:** `POST /realtime/ticket`

### WebSocket Messages
- **Client → Server:** `room:subscribe`, `ping`, `room:chat`, *(v1.1: `voice:state`, `voice:sync-request`, `voice:offer`, `voice:answer`, `voice:ice`)*
- **Server → Client:** `room:snapshot`, `room:updated`, `room:presence`, `room:subscribed`, `room:unsubscribed`, `room:chat-history`, `room:chat`, `room:invite`, `pong`, `error`

---

## 8. Phased Implementation Plan (For AI Execution)

### Phase 1: Project Scaffold, Theme, Auth & Networking
- Initialize Expo (TypeScript) app in `dicey-mobile/` with `expo-router`, `reanimated`, `gesture-handler`, `skia`, `lottie`, `expo-haptics`, `expo-audio`, `expo-secure-store`, `zustand`, `@gorhom/bottom-sheet`.
- Implement `src/theme/`, `src/types/`, `src/api/tokenStorage.ts`, `src/api/client.ts` (Bearer + single-flight refresh), `auth.ts`, `rooms.ts`, `friends.ts`, and `realtime.ts` (with `AppState` & `NetInfo`).
- Build Auth screens (Login, Register, Verify Email 6-digit OTP, Forgot/Reset Password), Home Screen, Profile, and Settings.
- **Done when:** User can register, verify email, login, persist session across app restarts, toggle Light/Dark theme, and edit profile.

### Phase 2: Offline Ludo & Snakes & Ladders (Full Animation Polish)
- Port `offlineLudo.ts` and `offlineSnl.ts` + unit tests.
- Build `LudoBoardSkia.tsx`, `SnlBoardSkia.tsx`, `AnimatedDice.tsx`, `LudoPawn.tsx`, `SnlPawn.tsx`, `ParticleBurst.tsx`, and `WinOverlay.tsx`.
- Wire `expo-audio` SFX/BGM and `expo-haptics` to every game event.
- Build Offline Setup bottom sheet (vs Computer + Pass & Play) and Game Table HUD.
- **Done when:** Both Ludo and Snakes & Ladders are fully playable offline at 60+ FPS with smooth hops, captures, snake/ladder curves, sound, and haptics.

### Phase 3: Online Multiplayer, Lobby, Friends & Chat
- Build Online Lobby (Create Room, Join by 6-char code, Public Rooms browser) and Waiting Room (native Share, deep link handling, Invite Friends, Owner Start).
- Connect Game Table to server-authoritative REST + WebSocket (`expectedRevision`, `syncServerClock`, turn timer ring, presence indicators, rematch voting, reconnect recovery).
- Build Friends screen, live `RoomInviteBanner`, and `ChatSheet` with quick presets & unread bubble.
- **Done when:** 2–4 devices (or Android + Web client cross-play!) can create/join rooms, play full Ludo & SnL matches online, chat, and rematch reliably even across network drops.

### Phase 4: Android Release Prep & QA
- Configure `app.config.ts` & `eas.json` (Android `package`, adaptive icon, splash screen, portrait lock, `INTERNET` / `VIBRATE` permissions).
- Add Android back-button match exit guard, `expo-keep-awake`, Privacy Policy link, and Account Deletion UI.
- Build preview `.apk` for real-device QA and production `.aab` for Google Play Closed Testing (12 testers × 14 days).
- **Done when:** Release `.aab` installs cleanly on physical Android devices, passes offline + online + cross-play smoke tests, and meets Google Play Store submission checklists.

---

## 9. Rules for the AI Agent Executing This Plan

1. **Always check `../dicey/client/src/` first** before guessing any rule, payload shape, or edge case.
2. **Never break backend compatibility** — match exact JSON field names, enums (`'ludo' | 'snakes_and_ladders'`, `'classic' | 'open_on_six'`), and WebSocket message types.
3. **UI-thread animations only** — use `react-native-reanimated` + `@shopify/react-native-skia`; avoid JS-driven animation loops.
4. **Never store tokens in AsyncStorage** — always use `expo-secure-store`.
5. **Cross-play is a core feature** — an Android user and a Web user must be able to play in the exact same room seamlessly.
6. **Verify every phase** with `tsc --noEmit`, ESLint, unit tests, and an Android emulator/device build before moving to the next phase.
