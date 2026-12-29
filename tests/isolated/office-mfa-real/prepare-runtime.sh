#!/usr/bin/env bash
# Disposable loopback test runtime. Do not use hosted credentials or a production database.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${AXIA_TEST_BIN_ROOT:?Set an absolute writable scratch path for local isolated binaries}"
case "$AXIA_TEST_BIN_ROOT" in /*) ;; *) echo 'Absolute runtime path required'; exit 1;; esac
mkdir -p "$AXIA_TEST_BIN_ROOT"
cd "$AXIA_TEST_BIN_ROOT"
npm pack @embedded-postgres/linux-x64@17.12.0-beta.19 --json > pg-pack.json
python3 - <<'PY'
import json,tarfile,pathlib,hashlib,base64
p=json.load(open('pg-pack.json'))[0]
expected='sha512-8N6O9R9fadbb8Fnab2DUwhjVr4zKck8+Z1kTuEKiMdPvlzySv1vVNZLCttsv3ErkIkDwvHq0eWBNi9kAmfrPcw=='
data=pathlib.Path(p['filename'])
assert p['version']=='17.12.0-beta.19'
assert 'sha512-'+base64.b64encode(hashlib.sha512(data.read_bytes()).digest()).decode()==expected
dest=pathlib.Path('pg');dest.mkdir(exist_ok=True)
with tarfile.open(data) as t:t.extractall(dest,filter='data')
lib=dest/'package/native/lib'
for n in ('libicui18n','libicuuc','libicudata'):
 link=lib/(n+'.so.60')
 if not link.exists():link.symlink_to(n+'.so.60.2')
PY
python3 "$here/fetch-binaries.py"
if [ "${AXIA_SKIP_STORAGE:-0}" != "1" ]; then
 python3 "$here/fetch-storage.py"
 python3 "$here/fetch-storage-runtime.py"
fi
LD_LIBRARY_PATH="$AXIA_TEST_BIN_ROOT/pg/package/native/lib" "$AXIA_TEST_BIN_ROOT/pg/package/native/bin/postgres" --version
"$AXIA_TEST_BIN_ROOT/bin/auth" version
"$AXIA_TEST_BIN_ROOT/bin/postgrest" --version
"$AXIA_TEST_BIN_ROOT/bin/mailpit" version
