#!/usr/bin/env bash
# Disposable CI runner only. Install the exact APK from a completed packaging job.
set -euo pipefail
: "${ANDROID_HOME:?This check requires the Android SDK}"
[[ "${GITHUB_ACTIONS:-}" == true ]]
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
app=ch.castaway.brokenbell
apk=handset/Castaway-debug.apk
mkdir -p checks
sha256sum "$apk" | tee checks/apk.txt
unzip -p "$apk" assets/public/start.js | grep -Fx 'window.SOLO=true'
test -e /dev/kvm
if [[ ! -w /dev/kvm ]]; then
  sudo chgrp "$(id -gn)" /dev/kvm
  sudo chmod g+rw /dev/kvm
fi
os='system-images;android-34;google_apis;x86_64'
sdkmanager --install "platform-tools" "emulator" "$os" > "$RUNNER_TEMP/sdk.log" || { tail -30 "$RUNNER_TEMP/sdk.log"; exit 1; }
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
mkdir -p "$ANDROID_AVD_HOME"
echo no | avdmanager create avd --name CastawayTest --package "$os" --force --device pixel_6 --path "$ANDROID_AVD_HOME/CastawayTest.avd"
test -f "$ANDROID_AVD_HOME/CastawayTest.avd/config.ini"
if [[ ! -s "$ANDROID_AVD_HOME/CastawayTest.ini" ]]; then
  printf 'avd.ini.encoding=UTF-8\npath=%s/CastawayTest.avd\ntarget=android-34\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/CastawayTest.ini"
fi
emulator -list-avds
config="$ANDROID_AVD_HOME/CastawayTest.avd/config.ini"
sed -i -E '/^(skin.name|skin.path|hw.lcd.width|hw.lcd.height|hw.lcd.density|hw.keyboard|hw.gpu.enabled|hw.gpu.mode|hw.initialOrientation)[[:space:]]*=/d' "$config"
cat >> "$config" <<'PROFILE'
skin.name=720x1440
skin.path=_no_skin
hw.lcd.width=720
hw.lcd.height=1440
hw.lcd.density=280
hw.keyboard=yes
hw.gpu.enabled=yes
hw.gpu.mode=swiftshader
hw.initialOrientation=landscape
PROFILE
adb start-server
emulator -avd CastawayTest -no-window -no-snapshot -gpu swiftshader -feature -Vulkan -no-boot-anim -no-audio -camera-back none -camera-front none -cores 4 -memory 3072 > "$RUNNER_TEMP/device.log" 2>&1 &
emulator_pid=$!
cleanup(){
  if timeout 10 adb get-state >/dev/null 2>&1; then
    timeout 12 adb logcat -d -s AndroidRuntime:E Capacitor/Console:E chromium:E > checks/errors.txt || true
    adb emu kill >/dev/null 2>&1 || true
  fi
  tail -15 "$RUNNER_TEMP/device.log"
}
trap cleanup EXIT
for n in $(seq 1 110); do
  kill -0 "$emulator_pid" || exit 1
  if [[ $(timeout 5 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true) == 1 ]]; then break; fi
  sleep 2
done
adb shell getprop sys.boot_completed | grep -q 1
adb shell wm dismiss-keyguard || true
adb shell input keyevent 82
adb shell wm user-rotation lock 1
adb shell settings put system screen_off_timeout 900000
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb install -r "$apk"
adb logcat -c
adb logcat -v brief -s AndroidRuntime:E Capacitor/Console:E chromium:E > checks/startup.txt &
adb shell am start -W -n "$app/.MainActivity"
capture(){
  for attempt in 1 2 3; do
    if timeout 45 adb shell screencap -p "/sdcard/$1.png" &&
       timeout 15 adb pull "/sdcard/$1.png" "checks/$1.png" &&
       [[ $(stat -c %s "checks/$1.png") -gt 7000 ]]; then
      timeout 10 adb shell pidof "$app" && return 0
    fi
    sleep 3
  done
  return 1
}
# Read the game's native accessibility surface. Never accept a tap in a
# different package. Record the tree with each frame to review tap targets.
control(){
  local label="$1" out="$2" action="$3"
  for n in 1 2 3; do
    adb shell rm -f /sdcard/screen.xml
    timeout 15 adb shell uiautomator dump /sdcard/screen.xml >/dev/null || continue
    adb shell test -s /sdcard/screen.xml || continue
    adb exec-out cat /sdcard/screen.xml > "checks/$out.xml"
    if match=$(python3 - "$label" "checks/$out.xml" "$app" <<'PY'
import sys,re,xml.etree.ElementTree as ET
label,path,package=sys.argv[1:]
tree=ET.parse(path)
for e in tree.iter("node"):
    if e.get("package")!=package: continue
    title=(e.get("text","")+" "+e.get("content-desc","")).strip().lower()
    if label.lower() not in title: continue
    x,y,a,b=map(int,re.findall(r"-?\d+",e.get("bounds")))
    if a>x and b>y:
        print((x+a)//2,(y+b)//2)
        break
else:
    print([e.get("text") for e in tree.iter("node") if e.get("text")][:30],file=sys.stderr)
    sys.exit(1)
PY
    ); then
      echo "$label at $match"
      if [[ "$action" == tap ]]; then
        read -r x y <<< "$match"
        adb shell input tap "$x" "$y"
      fi
      return 0
    fi
    sleep 3
  done
  return 1
}
sleep 23
capture menu
control "Set sail" menu tap
sleep 3
capture voyages
control "The First Fire" voyages tap
sleep 17
capture landing
# The 10 Hz HUD can keep the accessibility service busy. With the game
# confirmed in front, use the measured button center on this exact display.
if ! control "Build" landing tap; then
  adb shell dumpsys activity activities > "$RUNNER_TEMP/active.txt"
  grep -Ei '(topResumedActivity|mResumedActivity|ResumedActivity).*ch.castaway.brokenbell' "$RUNNER_TEMP/active.txt"
  shape=$(python3 -c "import struct;print('%dx%d'%struct.unpack('>II',open('checks/landing.png','rb').read(24)[16:]))")
  case "$shape" in
    720x1440) adb shell input swipe 500 1330 500 1330 125 ;;
    1440x720) adb shell input swipe 1182 637 1182 637 125 ;;
    *) echo "No measured target at $shape"; exit 1 ;;
  esac
fi
# On a software GPU a new frame may arrive after the tap has returned.
sleep 25
capture build
if control "Yard" build inspect; then
  echo 'Yard visible to the Android accessibility service.' | tee checks/result.txt
else
  echo 'The live WebView did not become idle. Review the build menu in build.png.' | tee checks/result.txt
fi
adb shell pidof "$app"
echo "Verified native startup and first voyage input. Captured the landing and build tap for review."
