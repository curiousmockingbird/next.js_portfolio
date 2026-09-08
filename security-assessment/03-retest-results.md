# Contact API Retest Results

## Environment and provenance

- Assessment baseline: `3a02ad11655b7ec5b05dfab073906ab0948fdac3`.
- Baseline capture: `2026-09-08T00:35:13.419Z`.
- Candidate capture: `2026-09-08T00:37:34.277Z`.
- Runtime: Node.js 24.19.0, Next.js 16.2.11, Zod 3.24.1, Nodemailer 9.0.1, Jest 29.7.0.
- Identical contact test-suite Git blob for both runs: `617019fd57dcc14e3f54647c802f11d567364d48`.
- Test mode: direct route-handler calls with Nodemailer stream transport and no SMTP delivery.
- Original owner-local curl results are a separate evidence source; their checkout revision was not recorded.

## Verification summary

| Check | Result |
| --- | --- |
| Contact suite before code changes | 5 passed, 28 failed against the intended contract |
| Same contact suite after changes | 33 passed, 0 failed |
| Full existing suite after changes | 35 passed, 0 failed |
| TypeScript checking | Passed |
| Lint on the three changed/new code files | Passed |
| Running Next.js development server | Three rejection checks passed: 422, 400, 413 |
| Owner checkout and production | Not yet verified |

The baseline failures establish differences against the intended contract. They are **not 28 discovered vulnerabilities**: the suite also tests newly selected length, content-type, and object-shape policies.

## Before-and-after matrix

Mail calls below are invocations of an in-memory transport. A baseline `200` for an invalid email does not prove that an SMTP service would accept or deliver it. The two email-failure rows intentionally replace a send operation with a synthetic exception.

| Test | Before: HTTP / mail calls | After: HTTP / mail calls |
| --- | --- | --- |
| original combined malformed fields | 500 / 1 | 422 / 0 |
| boolean message | 500 / 1 | 422 / 0 |
| numeric name | 200 / 2 | 422 / 0 |
| invalid email format | 200 / 2 | 422 / 0 |
| missing message | 200 / 2 | 422 / 0 |
| missing name | 200 / 2 | 422 / 0 |
| missing email | 200 / 2 | 422 / 0 |
| empty message | 200 / 2 | 422 / 0 |
| whitespace-only message | 200 / 2 | 422 / 0 |
| whitespace-only name | 200 / 2 | 422 / 0 |
| null message | 200 / 2 | 422 / 0 |
| object message | 500 / 1 | 422 / 0 |
| array message | 500 / 1 | 422 / 0 |
| null request body | 500 / 0 | 422 / 0 |
| array request body | 200 / 2 | 422 / 0 |
| unknown field | 200 / 2 | 422 / 0 |
| 101-character name | 200 / 2 | 422 / 0 |
| 5001-character message | 200 / 2 | 422 / 0 |
| 255-character email | 200 / 2 | 422 / 0 |
| newline in name | 200 / 2 | 422 / 0 |
| valid submission | 200 / 2 | 200 / 2 |
| maximum field lengths | 200 / 2 | 200 / 2 |
| minimum content and Unicode name | 200 / 2 | 200 / 2 |
| trimmed input | 200 / 2 | 200 / 2 |
| malformed JSON | 500 / 0 | 400 / 0 |
| empty body | 500 / 0 | 400 / 0 |
| unsupported media type | 200 / 2 | 415 / 0 |
| JSON charset parameter | 200 / 2 | 200 / 2 |
| 32 KiB body | 200 / 2 | 200 / 2 |
| oversized stream (absent Content-Length) | 200 / 2 | 413 / 0 |
| oversized stream (false Content-Length) | 200 / 2 | 413 / 0 |
| email failure on call 1 | 500 / 1 | 500 / 1 |
| email failure on call 2 | 500 / 2 | 500 / 2 |

For every invalid-input rejection in the candidate suite, the test also asserts that **no email transport was created**. The raw captures record transport-creation counts. Valid submissions still construct both messages; the original success body is preserved.

## Running-server HTTP checks

The following were sent to a running Next.js development server on loopback, not the public application:

| Request | Observed response |
| --- | --- |
| boolean message | `422` — `{"error":"Invalid contact form data."}` |
| malformed JSON | `400` — `{"error":"Invalid JSON body."}` |
| oversized JSON body | `413` — `{"error":"Request body is too large."}` |

These HTTP checks cover rejection behavior only. Successful delivery and backend provider failures are covered by in-memory tests or remain unverified, as described above.

## Evidence files

- [Baseline observations](evidence/contact-before.json)
- [Candidate observations](evidence/contact-after.json)
- [Running-server observations](evidence/contact-http-after.json)
- [Versions, code fingerprints, and verification summary](evidence/verification-summary.json)
- [Original owner-local evidence](evidence/2026-09-03-local-curl.md)

## Reproduce in the current checkout

```bash
npm test -- --runInBand --runTestsByPath src/app/api/contact/route.test.ts
npm test -- --runInBand
```

To reproduce the baseline separately, check out the pinned baseline commit into a disposable local worktree and copy only the unchanged test file into the same relative path. Run the same targeted Jest command there. Do not restore the baseline on a deployed branch. The in-memory transport allows this comparison without email delivery.

## Remaining limitations

The candidate is not deployed. Tests have not been repeated on the owner’s laptop or on the production runtime. Host-level request limits, SMTP acceptance, inbox delivery, rate limiting, HTML email output handling, and partial-delivery/retry behavior remain outside this milestone. Detailed findings and follow-up work are recorded in [the findings report](02-findings.md).
