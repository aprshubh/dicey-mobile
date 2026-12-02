# Dicey Mobile

Android-first Expo SDK 58 and React Native frontend for Dicey. The app bundles the original Ludo and Snakes & Ladders boards, pawns, offline engines, game guides, fonts and sound effects.

## Structure

- `app/` contains Expo Router entry points.
- `src/features/` owns screens, feature state and APIs. The game feature groups board rendering, table UI, setup and the two rules engines.
- `src/shared/` contains UI primitives, form controls, hooks, network utilities and domain types.
- `src/shell/` wires the root layout, session restoration and app-wide listeners.

## Run

From the mobile project directory, run `npm ci` and `npm start`. Use an Expo runtime with the SDK 58 native modules. The lockfile pins the versions used for the Android export.

```sh
npm run typecheck
npm run lint
npm test
npm run bundle:android
```

The Android export in `dist/android` contains Hermes bytecode, assets and Expo metadata. It requires a matching native runtime. Preview APK and production AAB profiles are defined in `eas.json`.

## Server configuration

The default API origin is `https://www.dicey.in`. Copy `.env.example` to `.env.local` to select another Dicey backend, then restart Metro or export again. Supply origins without `/api/v1` or `/realtime`. The client appends those paths. Set the API origin to an origin the server allows for WebSocket connections. Release exports require HTTPS and WSS.

The native HTTP client reads the two authentication cookies in the login and refresh responses, stores the token pair in SecureStore, sends the access token as a Bearer credential and rotates the refresh token once per batch of concurrent unauthorized responses. Preferences and resumable matches use AsyncStorage.

The `dicey://join/ABC123` scheme opens a room invitation. HTTPS universal links also require domain association files for the signing identities on the server.

Profile uses the backend’s email code flow for account deletion. Configure a public account deletion page for Play Console and set `EXPO_PUBLIC_PRIVACY_URL` in release builds so Settings links to the published privacy policy.

## Room chat and voice

Online waiting rooms and matches use Dicey's existing realtime chat and WebRTC signaling. Each player's mic starts off and is requested when they enable it. The microphone is released when muted, when the app enters the background, and when voice closes at the end of a match.

Android and iOS voice require a native build that includes `react-native-webrtc`. Use the existing EAS profiles or `npm run android` / `npm run ios` on a host with the native SDK. Expo Go and older native builds can continue to use text chat. The web export uses browser WebRTC on HTTPS or localhost.

`EXPO_PUBLIC_ICE_SERVERS` optionally sets public STUN servers. For TURN, configure `TURN_URLS` and `TURN_SHARED_SECRET` on the backend. The authenticated room endpoint issues short-lived relay credentials to room members. Deploy the updated backend before the mobile release so chat acknowledgments carry client message IDs and reports reach moderation.

## Original artwork

The committed assets run offline. To regenerate them after a web art change, install the sibling web client's dependencies and run `node scripts/export-artwork.cjs` here. To regenerate the sound bank, run `node scripts/export-sounds.cjs`.


## Release checks

Use the preview profile for signed APK and iOS device checks. Run the production AAB through Play internal or closed testing before promoting it. Verify signed app links, OTP email and account deletion against staging. Configure the privacy policy, public account-deletion resource and monitored support link before store submission.

Chat's Player safety panel submits reports to the backend and blocks that player's text and voice on the current device. Settings lists blocked players for reversal. Moderators can review open reports with `GET /api/v1/rooms/moderation/reports` and mark them reviewed with `PATCH /api/v1/rooms/moderation/reports/{reportId}`. Assign a team member to review reports and handle abuse actions. Report records expire after 90 days.

Run `node scripts/smoke-web.cjs dist/web` after exporting the web bundle to `dist/web`. The browser check mocks API and realtime traffic. Real-device QA still covers Android-to-web play, reconnect across Wi-Fi and mobile data, rematch, mic permission denial, backgrounding, and calls across a network that requires TURN. Check TalkBack, large font sizes, reduced motion and touch targets.

In a release build, measure cold start, board frame time, memory and battery on a low-end Android device. Measure the first web board load on a throttled connection. Set `EXPO_PUBLIC_TELEMETRY_URL` to an HTTPS JSON collector for release-tagged app diagnostics. A crash-reporting service and its native symbols and source maps require separate deployment configuration.
