# Google Play Store Submission Checklist — Dicey (`in.dicey.arcade`)

This checklist maps Google Play Store technical & policy requirements directly to `dicey-mobile` and lists the exact answers for Play Console forms.

---

## 1. Already Ready in the App (Code & Build)

- **Package ID & Versioning**: `in.dicey.arcade`, `version: 1.0.0`, `android.versionCode: 1`, EAS `production` profile builds signed `.aab` (`app-bundle`) with `autoIncrement: true`.
- **Android 15+ Edge-to-Edge & Target API**: Expo SDK 58 + `android.edgeToEdgeEnabled: true` + `SafeAreaProvider`.
- **Least-Privilege Permissions**:
  - Allowed: `INTERNET`, `ACCESS_NETWORK_STATE`, `CHANGE_NETWORK_STATE`, `VIBRATE`, and `RECORD_AUDIO` (requested at runtime with rationale only when unmuting in online voice chat).
  - Explicitly blocked in `app.json`: `CAMERA`, `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `com.google.android.gms.permission.AD_ID`.
- **In-App Legal & Support Links**: Always visible in **Settings** and on **Sign In / Register** (`src/shared/app-config/legal.ts` + `eas.json` production env):
  - Privacy Policy: `https://www.dicey.in/privacy`
  - Terms of Service: `https://www.dicey.in/terms`
  - Support: `mailto:support@dicey.in`
- **In-App Account Deletion**: Implemented in **Profile → Account → Delete account** with email OTP verification, permanent deletion disclosure, and local session/data cleanup.
- **User-Generated Content (UGC) Safety**: Room chat & voice include:
  - Community guidelines reminder
  - In-app **Report player / Report message** (`harassment`, `hate`, `spam`, `other`) sent to backend moderation
  - In-app **Block / Unblock** (hides chat & voice immediately; manageable in Settings)
- **Transport Security**: Production builds enforce HTTPS and WSS (`src/shared/network/config.ts`).
- **Offline & Error Resilience**: Offline Ludo / Snakes & Ladders work without login or network; root `ErrorBoundary` and `AppStatusGate` (maintenance / force-update) are wired.
- **No Real-Money Gambling Disclosure**: Stated in Settings ("Dicey is a free board game. No real-money wagering.").

---

## 2. Website / Backend Prerequisites (Must Be Live Before Submission)

Ensure these public URLs return HTTP 200 and accurate content before submitting to Play Console:

1. **Privacy Policy**: `https://www.dicey.in/privacy`
   - Must mention app name **Dicey**, developer contact email (`support@dicey.in`), data collected (name, email, username, chat messages, ephemeral WebRTC voice, optional crash/app diagnostics), how data is encrypted in transit, and how users can request deletion.
2. **Terms of Service**: `https://www.dicey.in/terms`
   - Must include Community Guidelines for chat/voice and state that Dicey is a free casual board game with no real-money wagering.
3. **Public Account Deletion Page**: `https://www.dicey.in/delete-account`
   - Required by Google Play's Account Deletion policy so users can request deletion even after uninstalling the app. Must clearly state what data is deleted vs. retained (moderation reports up to 90 days).
4. **Digital Asset Links** (for verified `https://www.dicey.in/join/...` App Links):
   - Host `https://www.dicey.in/.well-known/assetlinks.json` containing `in.dicey.arcade` and the **Play App Signing** SHA-256 certificate fingerprint from Play Console (**Setup → App signing**).
5. **App Status JSON** (optional, configured in `eas.json`): `https://www.dicey.in/app-status.json`.

---

## 3. Play Console — App Content Form Answers

| Section | Recommended Selection / Value |
|---|---|
| **Privacy Policy** | `https://www.dicey.in/privacy` |
| **App Access** | Select **"All or some functionality is restricted"** and provide a verified **test email + password** so Google Play reviewers can test online rooms, friends, chat, voice, and profile. |
| **Ads** | **No**, my app does not contain ads. |
| **Content Rating (IARC)** | Category: **Game** (Board). Answer **Yes** to *Users interact* (text & voice chat). Answer **No** to real-money gambling, violence, sexual content, in-app purchases. |
| **Target Audience & Content** | Select **13–15, 16–17, 18 and over** (do **not** select under-13 because of live user-to-user chat/voice, which avoids strict Families Policy / COPPA restrictions). |
| **News / COVID-19 / Government / Financial** | **No** to all. |
| **Advertising ID (`AD_ID`)** | **No** (explicitly blocked in `app.json`). |
| **Account Deletion URL** | `https://www.dicey.in/delete-account` |

---

## 4. Play Console — Data Safety Form Answers

- **Does your app collect or share any of the required user data types?** → **Yes**
- **Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS / WSS)
- **Do you provide a way for users to request that their data is deleted?** → **Yes** (in-app in Profile + web URL `https://www.dicey.in/delete-account`)
- **Data types collected** (Collected = Yes, Shared with third parties = No):
  - **Personal info → Name**: Account management, app functionality (optional for offline play, required for online account).
  - **Personal info → Email address**: Account management, email verification, password reset, account deletion OTP.
  - **Personal info → User IDs**: Account management, multiplayer rooms, friends, moderation reports.
  - **Messages → Other in-app messages**: Room text chat (app functionality, moderation).
  - **Audio → Voice or sound recordings**: Live WebRTC voice chat is ephemeral (not stored on server; microphone only active while unmuted). Declare as processed ephemerally if prompted, or not collected if strictly real-time P2P/relay without storage.
  - **App info and performance → Crash logs / Diagnostics**: Only if `EXPO_PUBLIC_TELEMETRY_URL` is configured.

---

## 5. Store Listing Assets Needed

Prepare and upload in Play Console (**Grow → Main store listing**):

- **App icon**: `512 × 512 px` PNG (32-bit, max 1 MB) — already available at `assets/images/icon.png`.
- **Feature graphic**: `1024 × 500 px` PNG or JPEG (required for Play Store listing).
- **Phone screenshots**: Minimum **2** (recommended 4–8), `16:9` or `9:16`, min 320 px, max 3840 px. Show: Home, Ludo board, Snakes & Ladders board, Online Room/Chat, Rules/Guides.
- **7-inch & 10-inch Tablet screenshots** (optional but recommended for tablet visibility).
- **Short description** (max 80 chars): e.g., `Play Ludo & Snakes and Ladders offline or online with friends and voice chat.`
- **Full description** (max 4000 chars): Highlight offline play (Pass & Play, vs Bots), online private rooms, invite links, Ludo modes (Classic, Quick 1-Goti, 2v2 Team), Snakes & Ladders, in-room text/voice chat, and free-to-play (no real-money wagering).

---

## 6. Build & Release Steps

1. Run local checks:
   ```sh
   npm run typecheck
   npm run lint
   npm test
   ```
2. Build production Android App Bundle (`.aab`):
   ```sh
   npx eas build --platform android --profile production
   ```
3. Upload `.aab` to **Internal testing** first (or `npx eas submit --platform android --profile production`), verify on a real Android device:
   - Offline Ludo & Snakes & Ladders
   - Sign up / Login / Email OTP / Delete account
   - Online room join, chat, report/block, and voice mic permission dialog
   - Privacy Policy, Terms, and Support links open cleanly
4. **Closed testing (Personal Developer Accounts)**:
   - Personal accounts created after Nov 2023 must run a **Closed test with at least 12 opted-in testers for 14 continuous days** before applying for Production access.
5. Promote to **Production** and submit for Google Play review!
