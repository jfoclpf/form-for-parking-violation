#!/bin/bash
# usage: scripts/emulateAPP.sh [emulator target name]

source "${0%/*}/androidEnv.sh"

cd "${0%/*}" # directory of the script
cd ..        # root directory of the project

npx cordova build android

if [ -z "$1" ]
then
    npx cordova emulate android
else
    npx cordova emulate --target="$1" android
fi
