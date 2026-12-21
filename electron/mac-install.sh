#!/bin/bash
set -eu
pid="$1"
target="$2"
next="$3"
backup="$4"
# Paths were checked and staged by the running application. No shell text is interpolated.
for attempt in {1..120}; do
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
if kill -0 "$pid" 2>/dev/null; then exit 1; fi
if [ ! -d "$target" ] || [ ! -d "$next" ] || [ -e "$backup" ]; then exit 1; fi
/usr/bin/codesign --verify --deep --strict "$next"
/bin/mv "$target" "$backup"
if ! /bin/mv "$next" "$target"; then /bin/mv "$backup" "$target"; exit 1; fi
if ! /usr/bin/open "$target"; then
  /bin/mv "$target" "$next"
  /bin/mv "$backup" "$target"
  /usr/bin/open "$target"
  exit 1
fi
