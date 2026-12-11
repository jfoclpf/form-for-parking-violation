#!/bin/bash

source "${0%/*}/androidEnv.sh"

cd "${0%/*}" # directory of the script
cd ..        # root directory of the project

# extract $PASS
source keys/keyPassword

npx cordova clean

npx cordova build android --prod --release &&

cd platforms/android/ && ./gradlew bundle &&

cd ../../

cp keys/autocosts.keystore platforms/android/app/build/outputs/bundle/release/
cd platforms/android/app/build/outputs/bundle/release/

jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 -keystore autocosts.keystore -storepass $PASS app-release.aab autocosts &&

cd ../../../../../../..
rm -f dist/formParkingViolation.aab

cp platforms/android/app/build/outputs/bundle/release/app-release.aab dist/formParkingViolation.aab

GREEN=$(tput setaf 2)
printf "\n\n${GREEN}File created at: dist/formParkingViolation.aab\n\n"
