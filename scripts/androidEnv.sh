#!/bin/bash
# Shared environment for the Android build scripts.
# Uses ANDROID_HOME (or ANDROID_SDK_ROOT) and JAVA_HOME from your environment, see README for the setup.

ANDROID_HOME=${ANDROID_HOME:-$ANDROID_SDK_ROOT}
if [ -z "$ANDROID_HOME" ]; then
  printf "\033[31mANDROID_HOME is not set. Point it to your Android SDK directory.\033[0m\n"
  exit 1
fi
export ANDROID_HOME

BUILD_TOOLS_DIR=$(ls -d "$ANDROID_HOME"/build-tools/*/ 2>/dev/null | sort -V | tail -1)
export PATH="$PATH:$ANDROID_HOME/platform-tools:$BUILD_TOOLS_DIR"
