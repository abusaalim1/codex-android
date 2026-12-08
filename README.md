# Codex for Android

Codex — the autonomous coding agent — running natively on your phone. Chat, code and subagents, no desktop needed. Clean community build.

## Install

Download the APK from [Releases](../../releases) and sideload it (ARM64, Android 10+).

- Sign in with a ChatGPT account that has Codex access (device-code sign-in opens in your browser).
- If Play Protect flags the APK, allow the install from the prompt — this is a sideloaded community build, not a Play Store app.

## Build

JDK 17, Android SDK 35, NDK 28.2.13676358, Python 3, Node 20+:

```sh
python3 tools/prepare_runtime.py
python3 tools/build_native.py --ndk $ANDROID_HOME/ndk/28.2.13676358
python3 tools/prepare_devtools.py
npm ci
./gradlew assembleRelease
```

Signing uses `MOBILE_CODEX_KEYSTORE`, `MOBILE_CODEX_KEY_ALIAS`, `MOBILE_CODEX_STORE_PASSWORD`, `MOBILE_CODEX_KEY_PASSWORD`.

## License

GPL-3.0-only. Upstream Mobile Codex by nokryong and contributors; see `THIRD_PARTY_NOTICES.md`. This is not an official OpenAI app.
