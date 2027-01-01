#!/bin/sh
# Launch test only: macOS has no WebDriver for the system web view.
#
#   sh tests/macos-smoke.sh <path to .app>
set -eu
binary="$1/Contents/MacOS/$(defaults read "$(cd "$1" && pwd)/Contents/Info" CFBundleExecutable)"
codesign --verify --deep --strict "$1"
"$binary" &
app=$!
sleep 15
if ! kill -0 "$app" 2>/dev/null; then
	echo "the application exited" >&2
	exit 1
fi
kill "$app"
echo "pass: still running after 15 s (the action is not exercised)"
