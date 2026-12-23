# Mobile builds

The public repository contains a [GitHub Actions workflow](../.github/workflows/build.yml) for Node.js 24 and Capacitor 8.7.2. A push to `main` or **Actions → Castaway builds → Run workflow** starts it. It skips private repositories. It uses GitHub's standard Linux and Apple silicon macOS runners, with read-only repository access. No release, deployment, store upload, secrets, paid runner or signing account is configured. A new run for the same branch supersedes an unfinished run.

## Find a build

Open a successful run and scroll to **Artifacts**. The artifacts expire after two days. Extract the outer download before using its contents. Every build starts in solo mode. The native jobs run after the web tests and HTML packaging succeed.

| Artifact | Contents | How to use it |
| --- | --- | --- |
| Castaway-Solo | Castaway_Solo.html | Open the file in a modern browser. All assets are embedded. |
| Castaway-Android-debug | Castaway-debug.apk | Install the test package on an Android device or emulator. The Gradle debug task generates its own short-lived runner key. |
| Castaway-iOS-Simulator | Castaway-Simulator.zip | Extract it to obtain App.app. This unsigned build targets the iOS Simulator on a Mac. Physical iPhones require a separate device build and Apple provisioning. |

The Android package is intended for testing. Android may reject an update from a different build because each hosted runner creates a fresh debug key. Removing an older installation also removes its local progress. Keep important saves separate from these test builds.

On an Apple silicon Mac, start a suitable simulator in Xcode and run these commands in the directory containing the extracted app.

```sh
xcrun simctl install booted App.app
xcrun simctl launch booted ch.castaway.brokenbell
```

If a simulator requires local signing, open the project in Xcode and run it directly against that simulator.

## Build locally

Run the shared steps from this directory. The generated native platform directories are disposable until you make native changes. Run each `cap add` once per clean checkout. Repeat staging and sync after web updates. Retain your local package lock for repeat builds.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run stage
```

### Android

Use JDK 21, the Android SDK platform 36 and build tools 36.0.0. The generated project targets Android 7.0 or newer. On Windows, use `gradlew.bat` in place of `./gradlew`.

```sh
npx --no-install cap add android
npx --no-install cap sync android
node brand.mjs android
node payments.mjs android
cd android
./gradlew :app:assembleDebug
```

The result is `android/app/build/outputs/apk/debug/app-debug.apk` relative to this directory. Open the generated project with Android Studio to inspect or run it.

### iOS

Use macOS with Xcode 26 or newer. The generated project targets iOS 15 or newer. Swift Package Manager resolves the native framework from the synchronized project.

```sh
npx --no-install cap add ios --packagemanager SPM
npx --no-install cap sync ios
node brand.mjs ios
node payments.mjs ios
npx --no-install cap open ios
```

Select the **App** scheme and an iOS Simulator in Xcode. The workflow contains the exact unsigned simulator build command. Physical devices require an appropriate signing team and a unique registered bundle identifier.

## Connected local builds

Set `CASTAWAY_API` to the HTTPS origin of a game server you operate before running `npm run sync`. Supply no credentials, path, query or fragment. The server's `ALLOW_ORIGINS` setting for both WebViews is `capacitor://localhost,https://localhost`. The client keeps a separate guest key for each server origin. Remove the environment variable and sync again to restore solo mode. Rebuild the native application after each change. The GitHub workflow explicitly clears this variable.

Before publication, clear the working title and development identifier, configure production signing, and test real devices for readability, touch controls, battery use, sleep and resume, memory pressure and reconnection. This build does not process payments.

See the [Capacitor support policy](https://capacitorjs.com/docs/reference/support-policy), [Capacitor 8 toolchain requirements](https://capacitorjs.com/docs/updating/8-0), [Swift Package Manager guidance](https://capacitorjs.com/docs/ios/spm) and [GitHub standard runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).
