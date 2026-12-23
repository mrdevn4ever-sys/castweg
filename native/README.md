# Mobile builds

The public repository contains a [GitHub Actions workflow](../.github/workflows/build.yml) for Node.js 24 and Capacitor 8.7.2. A runtime change on `main` or **Actions → Castaway builds → Run workflow** starts it. It skips private repositories. It uses GitHub's standard Linux and Apple silicon macOS 15 runners with Xcode 26 on the latter, with read-only repository access. No release, deployment, store upload, secrets, paid runner or signing account is configured. A new run for the same branch supersedes an unfinished run.

## Find a build

Open a successful run and scroll to **Artifacts**. The artifacts expire after two days. Extract the outer download before using its contents. Every build starts in solo mode. The native jobs run after the web tests and HTML packaging succeed.

| Artifact | Contents | How to use it |
| --- | --- | --- |
| Castaway-Solo | Castaway_Solo.html | Open the file in a modern browser. All assets are embedded. |
| Castaway-Android-debug | Castaway-debug.apk | Install the test package on an Android device or emulator. The Gradle debug task generates its own short-lived runner key. |
| Castaway-iOS-Simulator | Castaway-Simulator.zip | Extract it to obtain App.app. This unsigned build targets the iOS Simulator on a Mac. Physical iPhones require a separate device build and Apple provisioning. |

The Android job checks the debug signature. The next job installs that exact package on a disposable API 34 Android emulator. It records a cold launch, opens the campaign, selects The First Fire and captures the viewport before and after a Build tap. Check the screenshots and the recorded package digest alongside the runner status. A successful process exit by itself does not establish the visual quality of a rendered frame. To repeat the screen test without compiling, run **Android device check** with the numeric build run ID while its Android artifact is still available.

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

Set `CASTAWAY_API` to the HTTPS origin of a game server you operate before staging. Supply no credentials, path, query or fragment. The server's `ALLOW_ORIGINS` setting for both WebViews is `capacitor://localhost,https://localhost`. The client keeps a separate guest key for each server origin. Save a one-use recovery code under **Profile → Account and recovery** before changing installations.

For an existing generated project, choose the platform at the prompt. Run from `native/` in a POSIX shell.

```sh
read -r -p 'HTTPS region origin: ' CASTAWAY_API
export CASTAWAY_API
read -r -p 'Platform (ios or android): ' platform
npm run stage
npx --no-install cap sync "$platform"
node brand.mjs "$platform"
node payments.mjs "$platform"
```

Rebuild the native application after each change. To restore solo mode, run `unset CASTAWAY_API` and repeat the staging, sync and post-sync commands with the same platform. The GitHub workflow clears this variable for its default artifacts.

## Mobile checkout

`payments.mjs` installs the StoreKit or Play Billing integration after synchronization. Registration depends on the HTTPS origin embedded in the staged app. Solo artifacts compile the native implementation with its bridge disabled. The ordinary web client cannot open checkout.

To exercise the store, use a signed device build, configured products, a sandbox region and the matching provider account. The mobile catalog supplies localized prices. A transaction is finished or consumed only after the server confirms its grant. If the app closes during checkout, sign in to the same region account and use **Harbor services → Check unfinished purchases**. Keep store API credentials and receipt keys on the private server.

Read [Running accounts and harbor services](../docs/Services.md) for product IDs, environment settings, the refund process and release checks. Before publication, clear the working title and identifier, coordinate any identifier changes with the bridges and server, configure production signing and test real devices for readability, touch controls, battery use, sleep, resume, memory pressure and reconnection.

See the [Capacitor support policy](https://capacitorjs.com/docs/reference/support-policy), [Capacitor 8 toolchain requirements](https://capacitorjs.com/docs/updating/8-0), [Swift Package Manager guidance](https://capacitorjs.com/docs/ios/spm) and [GitHub standard runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).
