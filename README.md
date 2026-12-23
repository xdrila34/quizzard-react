# QUIZZARD by D.L: Mobile App

The React Native (Expo SDK 58, TypeScript) version of QUIZZARD. It uses the same Firebase project and Firestore database as the website.

## Requirements

- **Node.js** 22.13 or newer in the 22.x line, or 24.3 or newer (check with `node -v`)
- **Expo Go** on your phone, updated to a version that supports SDK 58
- Phone and computer on the **same Wi-Fi**

## 1. Install

Open a terminal in the project folder (the one containing `package.json`):

```bash
npm install
```

Deprecation warnings during install are normal. **Do not run `npm audit fix --force`**, because it can change package versions and break the app.

## 2. Create the settings file (optional)

```bash
cp .env.example .env
```

In Windows Command Prompt, use `copy .env.example .env`.

| Variable | What it is for |
|---|---|
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google web client ID (already filled in) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google sign-in in an iOS development build |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google sign-in in an Android development build |
| `EXPO_PUBLIC_API_BASE_URL` | Backend address for AI CSV conversion |

Restart the server after editing `.env`.

## 3. Run on your phone

```bash
npx expo start --lan --clear
```

- **iPhone:** scan the QR code with the Camera app.
- **Android:** scan the QR code inside Expo Go.

Press `Ctrl+C` to stop the server.

Do not open `127.0.0.1:8081` on your phone. That address means the phone itself.

## 4. Run in the browser (optional)

Install the web packages once:

```bash
npx expo install react-dom react-native-web
```

Then start the server and press `w`:

```bash
npx expo start --clear
```

## 5. Google sign-in

**Browser:** in the [Firebase console](https://console.firebase.google.com), open `quizzard-study`, then go to **Authentication → Settings → Authorized domains**. Add `localhost`, and your live domain (`quizzard.study`) for the deployed site.

**Phone:** Google sign-in does not work in Expo Go. It needs a development build and the iOS or Android client ID in `.env`. Guest mode works without signing in.

## Commands

| Command | What it does |
|---|---|
| `npx expo start --lan --clear` | Start the server with a fresh cache |
| `npx expo start --tunnel` | Use when the phone cannot reach the computer |
| `npx expo install --check` | List packages with the wrong version |
| `npx expo install --fix` | Correct those versions |
| `npm run typecheck` | Check for TypeScript errors |

## Troubleshooting

**`TerminalReporter` error, or "Cannot find module"**
Old packages are mixed in. Check that `package.json` shows `"expo": "^58..."`, then reinstall:

```bash
rm -rf node_modules package-lock.json .expo
npm install
```

The `rm` command works in Git Bash, macOS and Linux. On Windows you can also delete those items in File Explorer.

**Expo Go says the project is incompatible**
Update Expo Go. It must support the same SDK as the project (58).

**"Web support" or missing `react-dom` message**
Follow step 4. If you only use the phone, you can ignore it.

**The app crashes when opening the Account tab on iPhone**
In `src/screens/AccountScreen.tsx`, inside `useIdTokenAuthRequest`, use:

```ts
iosClientId: iosClientId || OAUTH_WEB_CLIENT_ID,
androidClientId: androidClientId || OAUTH_WEB_CLIENT_ID,
```

This stops the crash but does not enable Google sign-in on the phone.

**The QR code does not connect**
Check the Wi-Fi, allow Node.js through the Windows firewall, or use `npx expo start --tunnel`.
