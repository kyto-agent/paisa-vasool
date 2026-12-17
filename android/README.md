# The Android app

`paisa-vasool.apk` is a 70 KB app that carries the whole page inside it
(`assets/site/`), so it opens and calculates with no internet at all. No Vercel
link, no DNS, no browser bars, launcher icon, and the photo picker is wired up so
"scan the pack" opens the gallery.

- offline: both packs, offers, verdict, presets, share links, copy summary. The
  two webfonts fall back to system fonts when offline.
- online only: the camera scan, which fetches the OCR engine (~11 MB) from a CDN
  the first time you tap it.
- min Android 7.0 (API 24), target 34, permission: internet only
- versionCode 4 / versionName 1.3 (adds the "Same pack online?" section to the bundled page)
- the site links to `android/paisa-vasool.apk` next to its own files; inside the app the page is loaded from
  `file:///android_asset/`, so `app.js` removes that strip instead of offering to download itself
- signed with the test key in this folder (`paisa.keystore`, alias `paisa`, password `paisa123`).
  Keep this keystore to ship an update: Android only installs an update signed with the same key.
- built without Gradle: JDK 17, Android SDK build-tools 34.0.0 + platform android-34, then
  `aapt2 compile`, `aapt2 link -A assets`, `javac`, `d8`, `zipalign`, `apksigner`.

Source: `MainActivity.java`, `AndroidManifest.xml`, `res/`, `assets/site/` (a copy of the
web files). If the web files change, copy them into `assets/site/` again and rebuild, or the
apk keeps the older page.

You usually do not need the APK at all: once the site is deployed, Chrome on Android offers
"Install app" / "Add to Home screen" for the PWA (manifest + service worker in the web folder),
which gives the same icon and offline behaviour without sideloading.
