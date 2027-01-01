#!/bin/sh
# Installs the debug APK on a headless emulator and performs the action.
#
#   sh tests/android-smoke.sh <apk>
#
# Needs ANDROID_HOME with the emulator and $IMAGE installed, and hardware
# acceleration. The emulator started here is stopped on exit.
set -eu
apk=$1
IMAGE=${IMAGE:-system-images;android-35;default;x86_64}
id=$(sed -n 's/^  "identifier": "\(.*\)",$/\1/p' src-tauri/tauri.conf.json)
adb=$ANDROID_HOME/platform-tools/adb
serial='emulator-5580'
work=$(mktemp -d)

echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd --force -n smoke -k "$IMAGE" >/dev/null
"$ANDROID_HOME/emulator/emulator" -avd smoke -port 5580 -no-window -no-audio -no-boot-anim \
	-no-snapshot -gpu swiftshader_indirect >"$work/emulator.log" 2>&1 &
emulator=$!
trap '"$adb" -s $serial emu kill >/dev/null 2>&1 || true; wait $emulator 2>/dev/null || true; rm -rf "$work"' EXIT

i=0
until [ "$("$adb" -s $serial shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do
	i=$((i + 1))
	if [ "$i" -gt 180 ] || ! kill -0 "$emulator" 2>/dev/null; then
		tail -30 "$work/emulator.log"
		echo "emulator did not boot" >&2
		exit 1
	fi
	sleep 2
done

"$adb" -s $serial install -r "$apk"
"$adb" -s $serial shell am start -W -n "$id/.MainActivity"

# Prints the screen as one XML node per line.
screen() {
	"$adb" -s $serial shell uiautomator dump /sdcard/screen.xml >/dev/null 2>&1 || return 0
	"$adb" -s $serial exec-out cat /sdcard/screen.xml | tr '>' '\n'
}
# Waits for a node matching $1 and prints the centre of its bounds.
locate() {
	n=0
	while [ "$n" -lt 30 ]; do
		bounds=$(screen | grep -E "$1" | head -1 | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')
		if [ -n "$bounds" ]; then
			echo "$bounds" | awk '{ print int(($1 + $3) / 2), int(($2 + $4) / 2) }'
			return 0
		fi
		n=$((n + 1))
		sleep 2
	done
	echo "not on screen: $1" >&2
	screen >&2
	return 1
}

input=$(locate 'class="android.widget.EditText"')
# shellcheck disable=SC2086
"$adb" -s $serial shell input tap $input
"$adb" -s $serial shell input text Ada
# Closing the keyboard keeps it from covering the button.
"$adb" -s $serial shell input keyevent KEYCODE_ESCAPE
sleep 2
button=$(locate 'text="Saluer"[^/]*enabled="true"')
# shellcheck disable=SC2086
"$adb" -s $serial shell input tap $button
locate 'text="Bonjour, Ada !"' >/dev/null
echo "pass: the action answered on the emulator"
