#!/bin/sh
# Launch test only, on an iOS simulator. Saves a screenshot to ios-screen.png.
#
#   sh tests/ios-smoke.sh <path to .app>
set -eu
id=$(sed -n 's/^  "identifier": "\(.*\)",$/\1/p' src-tauri/tauri.conf.json)
device=$(xcrun simctl list devices available | sed -n 's/^ *iPhone[^(]*(\([0-9A-F-]*\)).*/\1/p' | head -1)
[ -n "$device" ] || { echo "no iPhone simulator available" >&2; exit 1; }
xcrun simctl boot "$device"
trap 'xcrun simctl shutdown "$device"' EXIT
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$1"
pid=$(xcrun simctl launch "$device" "$id" | awk '{ print $NF }')
sleep 15
# Simulator processes are processes of the host.
if ! kill -0 "$pid" 2>/dev/null; then
	echo "the application exited" >&2
	exit 1
fi
xcrun simctl io "$device" screenshot ios-screen.png
echo "pass: still running after 15 s (the action is not exercised)"
