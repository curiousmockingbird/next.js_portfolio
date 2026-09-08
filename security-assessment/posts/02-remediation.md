# From Full-Stack Development to AppSec — Part 2: Fixing and Retesting the Contact API

My first contact-API test returned a detailed backend error when I sent unexpected field types directly to the server. That supported two findings: insufficient server-side input validation (VA-001) and internal error disclosure (VA-002).

The next milestone was to prepare a fix and test whether it changed the behavior that mattered: invalid requests should stop before email processing, and valid submissions should still work.

I used AI assistance to prepare the implementation and regression suite described here. The additional tests ran in an isolated development workspace. My own review and local rerun, followed by production deployment and verification, remain pending at this draft stage.

## Isolating the original failure

My first request changed three fields at once. To isolate the type error, the automated baseline kept the name and email valid and changed only `message`:

```json
{
  "name": "Boundary Test",
  "email": "tester@example.com",
  "message": true
}
```

The original handler returned the same `500` type error. Instrumentation recorded one email-transport creation and one `sendMail` call before the failure.

That evidence narrows the conclusion: the boolean message reached email processing. It still does not demonstrate a service-wide outage, code execution, or data theft.

## Testing without sending email

The regression suite runs the real route handler and replaces SMTP transport creation with Nodemailer's in-memory stream transport. Nodemailer still constructs the message, which reproduces the original type error, but the test does not send it to an email provider.

This distinction affects how I describe the results. A successful test shows that message construction completed. It does not prove that an SMTP provider accepted the message or that it arrived in an inbox.

Two tests deliberately inject a synthetic email-processing exception to check the error response. Those are controlled failure simulations, not reports of a real provider outage.

## Defining the contract before applying the schema

The candidate validation rules are:

| Field | Rule |
| --- | --- |
| `name` | String, nonempty after trimming, maximum 100 raw string units, no line breaks |
| `email` | String, maximum 254 raw string units, trimmed, valid email format |
| `message` | String, nonempty after trimming, maximum 5,000 raw string units |

These limits are application policy choices. Accepting a 5,001-character message was not automatically a vulnerability. The useful improvement is that the contract is now explicit and enforced consistently.

The implementation counts JavaScript string length in UTF-16 code units, which can differ from the number of characters a person sees. It accepts Unicode names and punctuation instead of assuming all names contain only English letters.

The request body also has a separate 32 KiB limit. Counting bytes while reading the body protects the parsing step; checking field lengths afterward serves a different purpose. The implementation measures actual bytes read instead of trusting the request's `Content-Length` header.

## Applying validation before downstream work

The central change is small:

```ts
const result = contactSchema.safeParse(await readContactBody(request));
if (!result.success) {
  return NextResponse.json(
    { error: 'Invalid contact form data.' },
    { status: 422 },
  );
}
const { name, email, message } = result.data;
```

Transport creation happens after this block. The tests verify the ordering by asserting that rejected requests create zero email transports and invoke `sendMail` zero times.

This follows the principle of validating untrusted data early in its processing path. [OWASP input validation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

## Controlling errors separately

Malformed JSON now receives a controlled `400`. Invalid fields receive `422`, oversized bodies receive `413`, and unsupported content types receive `415`.

Unexpected email-processing failures still return `500`, but the response contains a generic message. Detailed diagnostics remain on the server. This separates useful client feedback from internal implementation details. [OWASP error handling guidance](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)

## Before and after

These results come from the route-handler suite:

| Case | Baseline | Candidate implementation |
| --- | --- | --- |
| Boolean message | `500`; email processing attempted | `422`; no transport created |
| Missing or empty message | `200`; messages constructed in memory | `422`; no transport created |
| Malformed JSON | `500`; parser detail returned | `400`; controlled error |
| Body above the chosen byte limit | `200` for the tested valid JSON with excess whitespace | `413`; no transport created |
| Synthetic email-processing failure | `500`; synthetic detail returned | `500`; generic response |
| Valid submission | `200`; two messages constructed | `200`; two messages constructed |

All **33 focused tests passed** after the changes. The full existing suite passed **35 tests**. TypeScript checking and linting of the changed code also passed. Separate HTTP checks against a running Next.js development server confirmed `422`, `400`, and `413` for the three tested rejection cases.

The baseline's failed assertions are not a count of vulnerabilities: several assertions enforce newly chosen policy limits. The project still tracks two confirmed contact-API findings.

## What this milestone leaves open

Schema validation does not make a string safe to insert into HTML. HTML email output encoding remains a separate review item, as do rate limiting and automated email abuse. There is also an existing partial-delivery issue to examine: if the first email succeeds and the confirmation fails, a retry could duplicate the first message.

The status of VA-001 and VA-002 is now **candidate remediation implemented and verified in automated tests; owner review and production verification pending**.

The next step is to review and rerun these changes in my own checkout, then record the deployed revision and the results of controlled production verification before claiming the live issue is resolved.

Technical evidence: [assessment overview](../README.md), [finding details](../02-findings.md), [retest report](../03-retest-results.md), and [regression tests](../../src/app/api/contact/route.test.ts).
