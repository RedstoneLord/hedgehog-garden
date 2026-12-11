#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ -n "${JAVA_HOME:-}" ]]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
package=dev/redstonelord/hedgehoggarden
javac --release 8 -encoding UTF-8 -d "$scratch" \
  "android/src/$package/UpdateDiagnostics.java" \
  "android/tests/$package/UpdateDiagnosticsTest.java"
java -cp "$scratch" dev.redstonelord.hedgehoggarden.UpdateDiagnosticsTest
