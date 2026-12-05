# PR #59 — read-only 503 follow-up and local pre-authentication logging review

Prepared 2 December 2026, Cairo. No new hosted invocation, activation, deployment,
secret access/change, SQL/permission change, source upload, main or Production change.

## Observed evidence

The approved single POST on 2 December began at 15:24:17 UTC and completed at
15:24:25 UTC. Existing gateway records confirm POST to the correct function path,
body length 2, HTTP 503, runtime duration 838 ms and metadata version 8. The
client elapsed time includes transport/relay overhead and is a different metric.

Read-only queries over 15:23:45–15:26:00 UTC expose two function lifecycle events:
Boot and Shutdown, with shutdown reason `EarlyDrop`, plus one gateway invocation.
No application failure-stage event is exposed in these retrieved records. The
shutdown reason alone does not establish why the request returned 503. The
previous narrow query was made before this wider lifecycle review; it exposed
only Boot. This follow-up does not repeat the function request.

The browser metadata read confirms readiness and both sending flags remain 0,
the deadline is absent, and all original 14 non-diagnostic custom metadata rows
retain their digests and update times. No secret value was read in this follow-up.
The prior cleanup's before/after SQL count snapshot remained equal; this follow-up
does not alter SQL or repeat the database snapshot. No timer, Cron or control-center
setting was changed.

## What the source proves, and what remains unknown

The deployed a56ee88 source sets `reportable` only after its window, route and HMAC
checks pass. A missing/stale/future/incorrect signature or malformed HMAC setting
can therefore produce the same generic 503 without an application failure record.
Closed/expired/missing diagnostic settings also intentionally remain silent.

These are reproducible blind spots, **not a demonstrated diagnosis of this hosted
request**. Dashboard metadata before/after does not independently prove the exact
environment observed inside that invocation. Log availability/ingestion and
platform behavior also limit inference. Existing evidence does not establish a
TLS, password, role, pooler-startup-option or HMAC mismatch. Do not rotate keys,
relax timestamp checks or TLS, change the database URL/options or grant access on
this evidence. The proposed correction improves visibility; it is not a claim
that hosted 503 has been fixed.

## Proposed local correction

Only `readiness.mjs` and its tests change, alongside this review and the roadmap.
The existing warning sink in `index.mjs` is reused. No new environment setting,
dependency, SQL, key or public response field is introduced.

The HMAC verifier uses a private fixed-category helper while its exported boolean
API and acceptance rules remain unchanged: separate purpose/project/scope, strict
format, 30-second age, five-second future skew and timing-safe comparison.

During an already approved valid diagnostic window, an otherwise matching
non-browser JSON POST rejected before authentication may produce:

```json
{"event":"push_readiness_rejected","stage":"authentication","reason":"authentication_stale"}
```

This is a **synthetic example**, not the reason observed in hosted logs. Categories
cover key format, signature/timestamp format, invalid clock, future timestamp,
stale timestamp and signature mismatch. No raw signature, issued timestamp, key,
fingerprint, URL, header, body, SQL or original exception enters the record.
The private invalid-clock category is not emitted when the diagnostic window
cannot be established; that path remains silent.

### Explicit logging-policy difference for approval

Previously all unauthenticated requests were silent. The proposed source permits
one bounded rejection record per handler instance and configured deadline, only
with the diagnostic flag on, sending flags off, valid window, fixed Preview mode,
scope/project, matching POST route/purpose and valid non-browser envelope.
It returns the same generic 503 before constructing any database client.

The single numeric deadline retained in memory does not grow with request count;
repeated unauthenticated attempts in that handler/window are suppressed. A new
deadline permits another record. This is **not** a global rate limit: multiple
isolates/restarts can each emit one record, and the first unauthenticated request
can consume an isolate's rejection-log allowance. Authenticated operational
failure records are not suppressed by that allowance. Closed/off-window requests,
foreign deployment settings, browser Origin, wrong purpose and malformed
envelopes remain silent. Logger failure cannot authenticate a request or reach SQL.

Because gates intentionally remain silent, a later absence of all application
records still would not by itself prove a transport or logging defect. Any hosted
probe or policy change requires separate review/approval; none occurs here.

## Local validation

- 28 native Deno tests passed, zero failed (21 readiness, five handler, two transport).
- Three new test groups cover pre-authentication classifications and redaction;
  repeated-attempt throttling/window change/logger failure/authenticated-failure
  independence; foreign-environment and malformed-envelope silence.
- Existing age boundaries, purpose separation, SQL sequence/read-only role checks,
  disabled routing and real loopback TLS rejection tests still pass.
- Focused ESLint: passed with zero warnings. TypeScript: passed.
- `git diff --check`: passed.

Only mocks and loopback fixtures were exercised. Source is prepared locally,
not published or deployed. Next: owner reviews the explicit logging-policy
difference before approving source publication to PR #59 and full CI. No diagnostic
reactivation, invocation, key/SQL/permission change, main or Production action.
