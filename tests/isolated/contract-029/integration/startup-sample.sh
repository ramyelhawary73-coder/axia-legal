#!/bin/sh
# Local readiness only. Never send user data or login requests to these ports.
set -eu
script=integration/replicas.py
for run in 1 2 3 4 5 6 7 8 9 10; do
  echo "round $run"
  python3 "$script" start --startup-sample
  python3 "$script" stop --startup-sample
done
