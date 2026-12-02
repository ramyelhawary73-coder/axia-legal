# PR #59 — local 503 investigation and proposed diagnostic correction

Prepared 2 December 2026, Cairo. Local source review only; no hosted deployment,
new readiness invocation, SQL migration, secret, role or authorization change.

## Finding and limits

The one approved probe on 28 November at 20:10:54 Cairo returned HTTP 503 with
`PUSH_READINESS_UNAVAILABLE`. Its gateway log records POST to
`/functions/v1/axia-push-preview`, content-length `2`, duration `791` ms and
`EDGE_FUNCTION_ERROR`. The narrow historical window contains one function Boot
event and one gateway invocation, without an application failure stage or cause.
This confirms arrival and response, not a specific database or TLS failure.

The deployed catch block discards every exception and multiple guard failures
produce the same 503. Therefore the root cause cannot be established from these
records. Do not rotate keys, weaken TLS, remove startup read-only options, change
the pooler or grant permissions on speculation. This patch corrects the missing
failure visibility; it does **not** claim to resolve the underlying 503.

Read-only retrieval on 2 December shows Edge metadata version 6, ACTIVE, and bundle
hash `6cbba73604c1484dba5f7fe59b3f33a3cf3c18ebd9b96b7b2e7a1fd6fd27a704`.
All five deployed source files compare byte-for-byte equal to source `ca5215e`.
The historical failed invocation recorded version 4; a metadata version number
alone is not evidence of source drift. No deployment was performed in this review.

## Non-secret connection review

The dashboard digest/timestamp inspection on 28 November matched the approved
non-secret configuration below. Secret values were not retrieved; that review
cannot independently prove the password embedded in the encrypted DSN is valid.

| Item | Approved existing value / constraint |
| --- | --- |
| Project | `qshgczulivsxztgrbqew` |
| Mode / scope | `preview` / `axia-push-preview-v1` |
| Origin | `https://axia-legal-git-feat-axia-d5fb48-ramyelhawary73-coders-projects.vercel.app` |
| Pooler | `aws-1-eu-west-1.pooler.supabase.com:5432` |
| Database | `postgres` |
| Restricted login | `axia_push_preview_worker.qshgczulivsxztgrbqew` |
| Client TLS | Certificate verification on; explicit expected hostname |
| Connection/query bounds | 5 s connection, 5 s statement, 7 s query |
| Transaction | Startup read-only option plus `BEGIN READ ONLY`; same SQL sequence |
| Diagnostic state at last dashboard check | Flag `0`; deadline absent |

On 2 December, a catalog/count-only query confirms both SQL sending gates false,
both sending window endpoints NULL, and Cron jobs, calls, devices, outbox and
delivery audit counts all zero. This is a management-plane SELECT, not another
invocation of the Edge diagnostic. Timer/control-center activation is untouched;
their previous disabled state is not represented as a new end-to-end runtime test.

## Proposed source difference

| File | Local change |
| --- | --- |
| `supabase/functions/axia-push-preview/readiness.mjs` | Fixed stage markers and allowlisted failure categories; same generic HTTP 503 |
| `supabase/functions/axia-push-preview/index.mjs` | Synchronous server-side warning sink for the bounded record |
| `supabase/functions/axia-push-preview/test/readiness.test.mjs` | Three additional test groups with synthetic failures and secret-redaction assertions |
| `docs/AXIA_MASTER_ROADMAP.md` | Current findings and next approval boundary |

Example of a possible future record, **synthetic, not the observed root cause**:

```json
{"event":"push_readiness_failed","stage":"connect","reason":"tls_hostname"}
```

Stages: configuration, envelope, body, client, connect, transaction, role,
read_only, backend_tls, rollback. Categories are constants for certificate,
hostname, DNS, connection, timeout, database authentication, permission, protocol,
capacity, connection event, or generic check failure. Unknown error codes become
`check_failed`; raw error messages, stack traces and unknown codes never enter logs.

At most one application failure record per request, only when the diagnostic
window is open, both sending flags are `0`, the route/purpose matches and the HMAC
is valid. Disabled, expired, unsigned and successful requests produce no such
record. Logging failure cannot change the HTTP response or prevent cleanup.
There is no new durable audit table, rate limiter, replay store or exactly-once
guarantee: a valid signature is still replayable within its existing short TTL.
Bad HMAC configuration and disabled/expired gates deliberately remain silent.

Only these bounded application records are controlled by this patch; it does not
change Supabase's existing gateway/platform logs or retention settings. Their
request metadata is outside the patch's redaction contract.

## Local validation

- Native Deno: **25 passed, 0 failed**, including 18 readiness tests, handler
  regression and real loopback TLS certificate/hostname rejection before SQL.
- Timer Node regression: **7 passed, 0 failed**; no remote network used by fixtures.
- Focused ESLint: passed with zero warnings.
- Application TypeScript check: passed.
- `git diff --check`: passed.

No hosted DB/TLS readiness success or Android locked-screen delivery is claimed.
No dependencies, SQL, credentials, grants, sender delivery code, timer code,
Vercel settings, main or Production were changed. Local tests are loopback/mocks.

## Review boundary / next action

Changes remain local on the PR #59 working branch; not pushed or deployed.
Review this source difference first. A later approval may publish the reviewed
source to PR #59 and deploy only the existing test Edge function with diagnostics
still disabled and no deadline. Any subsequent one-off diagnostic invocation
requires its own approved bounded window. No automatic repeat of the failed probe.
