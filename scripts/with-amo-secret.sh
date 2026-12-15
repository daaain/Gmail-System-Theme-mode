#!/bin/sh
# Runs the given command with WEB_EXT_API_SECRET set. If it isn't set already,
# it's read from the macOS keychain, so the secret never has to sit in a shell
# config file or in every process's environment. Store it once with:
#   security add-generic-password -a "$USER" -s addons.mozilla.org-api-secret -w
if [ -z "$WEB_EXT_API_SECRET" ] && command -v security >/dev/null 2>&1; then
  if secret=$(security find-generic-password -s addons.mozilla.org-api-secret -w 2>/dev/null); then
    export WEB_EXT_API_SECRET="$secret"
  fi
fi
exec "$@"
