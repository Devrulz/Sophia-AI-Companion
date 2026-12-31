# Sophia + Companion — Version 0.4 Test Build

## What this test build includes
- Mobile-first two-character companion screen.
- The supplied original photo displayed as the shared scene, plus separate unchanged crops for Sophia (left) and Companion (right).
- Local photo replacement (the selected photo stays on the device).
- Together / fit-image display controls.
- Local chat history and editable character personality prompt.
- Browser speech output and speech recognition where supported by the device/browser.
- Optional secure server-side AI chat endpoint.
- Android WebView project source with file picker and microphone permission handling.

## Important limitations
This is a testable photo-based prototype, not a finished live-video companion. The characters are still images: no generated facial animation, lip-sync, body animation, real-time avatar video, cloud account sync, billing, production moderation, signed APK, or Google Play release is included. The default chat is a local demo response until an AI backend is configured.

## Test the interface in a browser
1. Use Node.js 20 or newer.
2. From this folder run `npm start`.
3. Open `http://localhost:8787` on the same device. For phone testing over a network, deploy this server behind HTTPS; browser microphone access generally requires a secure context.
4. Try the shared scene, photo picker, chat, and voice controls. Speech recognition availability depends on the browser and device.

## Enable real AI chat
1. Set `OPENAI_API_KEY` on a trusted server only; never place it in the app or browser.
2. Run `npm start` on that server.
3. In the app, enter the server's HTTPS `/api/chat` address and save it.
4. The backend responds as two distinct AI characters, Sophia (left) and Companion (right).

## Build the Android test APK
1. Open the `android/` folder in Android Studio.
2. Install Android SDK 35 and allow Gradle sync.
3. Choose Build > Build Bundle(s) / APK(s) > Build APK(s).
4. Install the generated debug APK on your Android phone.

This environment does not contain Android SDK / Android Studio / Gradle, so it cannot produce or verify an APK here. The Android source is supplied for local APK building. Before any public release, add privacy disclosures, backend access controls, app signing, icons, microphone/file permission review, and Play Console compliance.

## Build the APK in GitHub Actions (no Android Studio required on your phone)
1. Create a private GitHub repository and upload the contents of this project.
2. In the repository, open **Actions** and enable workflows.
3. Run **Build Android test APK** from the Actions tab (or push a change under `android/`).
4. Open the completed workflow run and download the `sophia-companion-0.4-debug-apk` artifact.
5. Transfer `app-debug.apk` to your Android phone and install it. Android may ask you to allow installs from the file app/browser you used.

The workflow builds a debug APK for testing only. It is not a signed Play Store release. Real AI chat still requires a separately hosted HTTPS backend and a server-side `OPENAI_API_KEY`; the app must never contain that secret.
