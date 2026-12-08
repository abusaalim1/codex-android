<div align="center">
  <img src="docs/assets/codex-icon-1024.png" width="96" alt="codex-android" />
  <h1>codex-android</h1>
  <p><strong>Codex — the autonomous coding agent — running natively on Android.</strong></p>
  <p>A clean, own build. No extras, no trackers, no surprises.</p>
  <p>
    <a href="https://github.com/abusaalim1/codex-android/releases/latest"><img src="https://img.shields.io/github/v/release/abusaalim1/codex-android?style=flat-square" alt="Latest release" /></a>
    <img src="https://img.shields.io/badge/platform-Android-3DDC84?style=flat-square" alt="Android" />
    <img src="https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square" alt="License" />
  </p>
</div>

## What is this?

**codex-android** is Codex for Android, built by Abu Saalim. The full Codex agent experience — chat, code, subagents — on your phone, without a desktop.

## What's different

- **Our own build** — Codex, the way it should be on your phone
- **In-app updater** — checks our own releases, so you always get our latest build
- **No diagnostics** — no error reports sent anywhere
- **No extra data** — nothing in the app phones home to anyone but OpenAI
- **Official ChatGPT sign-in** — sign in with your ChatGPT account, the real way
- **Dark glass icon** — the official Codex mark on a black glass tile

## Screenshots

![Always in sync with your repos](screenshots/01-sync-repos.jpg)
![Approve and merge in one tap](screenshots/02-approve-merge.jpg)
![Every change verified by your tests](screenshots/03-tests-verified.jpg)
![Delegate coding tasks from anywhere](screenshots/04-delegate-tasks.jpg)
![Run multiple tasks at the same time](screenshots/05-multiple-tasks.jpg)
![Let's build](screenshots/06-lets-build.jpg)
![Review clean diffs at a glance](screenshots/07-review-diffs.jpg)

## Install

1. Download `Codex.apk` from the [latest release](https://github.com/abusaalim1/codex-android/releases/latest).
2. Uninstall any old Mobile Codex build first — this build uses a different signing key.
3. Install the APK and sign in with your ChatGPT account that has Codex access.

> Tip: use a secondary ChatGPT account for third-party clients.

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

## Donate

If this build helps you, you can support it:

<div align="center">
  <a href="upi://pay?pa=aabu.x@fam&pn=Abu%20Saalim&cu=INR"><img src="https://img.shields.io/badge/donate_with-UPI-5F259F?style=for-the-badge" alt="Donate with UPI" /></a>
  <a href="https://tronscan.org/#/address/TGWr6J4xzfiL5KaVVVuvNZm6CwMuyxZo7s"><img src="https://img.shields.io/badge/Donate-USDT_(TRON)-26A17B?style=for-the-badge&logo=tether&logoColor=white" alt="Donate USDT" /></a>
  <a href="https://mempool.space/address/bc1qqwsdaa8juzrd698px252lh7t763seac5xy559h"><img src="https://img.shields.io/badge/Donate-Bitcoin-F7931A?style=for-the-badge&logo=bitcoin&logoColor=white" alt="Donate Bitcoin" /></a>
</div>

## About

Made by **Abu Saalim** — Codex on your phone, the way it should be: clean, free, no tracking, no extras. Built for everyone who wants the real Codex experience without a desktop.

Codex is a product of OpenAI. This is an unofficial community build, not affiliated with or endorsed by OpenAI. GPL-3.0 — see `LICENSE`.
