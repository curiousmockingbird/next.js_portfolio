# Contact API Findings

Both findings concern `POST /api/contact`. Baseline source: [route.ts at 3a02ad1](https://github.com/curiousmockingbird/next.js_portfolio/blob/3a02ad11655b7ec5b05dfab073906ab0948fdac3/src/app/api/contact/route.ts).

Status means **candidate remediation verified in automated tests**, not deployed remediation. Severity remains provisional until impact and deployment conditions are evaluated.

## VA-001 — Insufficient server-side input validation

### Observation and hypothesis

The baseline handler imports Zod but never applies a schema to the JSON body before using `name`, `email`, and `message`. The hypothesis was that malformed field types could reach email processing instead of being rejected by the application.

### Evidence

The owner's initial localhost request containing `name: 12345`, an invalid email string, and `message: true` returned `500` with a backend type error. The mixed input alone did not isolate each field.

The new route-handler suite reproduced the same error using **only a boolean message**, while keeping the name and email valid. It recorded one transport creation and one `sendMail` invocation before failure. Missing and empty values also reached message construction in the in-memory test environment.

- [Original owner-provided curl evidence](evidence/2026-09-03-local-curl.md)
- [Automated baseline observations](evidence/contact-before.json)
- [Regression suite](../src/app/api/contact/route.test.ts)

### Demonstrated impact and limits

Unexpected request data reached downstream components and caused backend request failures. Some invalid submissions proceeded through email construction. SMTP acceptance or delivery of those messages was not tested by the in-memory transport.

There is no demonstrated data theft, code execution, or service-wide denial of service. Baseline acceptance of newly disallowed length limits or unknown fields is a policy gap against the new contract, not an additional confirmed exploit.

### Candidate remediation

- Read at most 32 KiB of request body data; count bytes actually read rather than trust `Content-Length`.
- Require JSON and a strict object containing the three expected fields.
- Apply type, nonempty-content, email-format, and length checks using Zod.
- Use the parsed schema result for all downstream work.
- Return controlled rejection responses before transport creation.

Implementation: [contact-input.ts](../src/lib/contact-input.ts) and [route.ts](../src/app/api/contact/route.ts).

### Retest

All 20 malformed-field cases return `422` before creating an email transport. Parsing, media-type, and body-size checks reject their respective invalid requests. Valid submissions and documented maximum field lengths still construct both messages. See the [retest report](03-retest-results.md).

## VA-002 — Internal backend error information disclosure

### Observation and hypothesis

The baseline catch block returned `error.message` directly to the requester. The hypothesis was that unauthenticated requests could receive internal parser or email-processing details.

### Evidence

The owner's original response exposed:

```text
The "chunk" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received type boolean (true)
```

The baseline automated test reproduced that message. Malformed JSON returned `500` with a parsing error. Two additional tests injected a synthetic email-processing exception, once on the owner-notification call and once on the confirmation call; both messages were echoed in baseline responses.

The synthetic failures are controlled error-handling tests. They are not evidence of an actual SMTP outage or leaked production credential.

### Demonstrated impact and limits

A requester could receive backend implementation details in this tested environment. The recorded evidence contains no credentials, stack trace, private user data, or demonstrated further compromise. Production error responses remain unverified.

### Candidate remediation

Expected request errors return controlled JSON responses with appropriate client-error statuses. Unexpected backend errors retain server-side diagnostics and return:

```json
{"error":"Unable to send your message. Please try again later."}
```

with HTTP `500`. The success response is unchanged. No client-supplied request body is explicitly added to the diagnostic log by this change; logging practices remain a separate review item.

### Retest

Malformed JSON returns a controlled `400`. Both synthetic email-processing failures return a generic `500` without the injected diagnostic string. The tests assert that the error is logged on the server side. See [after observations](evidence/contact-after.json).

## Follow-up work outside these fixes

- **HTML email output:** field validation does not escape text inserted into HTML. Existing HTML interpolation remains to be reviewed and addressed separately; no XSS finding is claimed here.
- **Email abuse:** valid requests can still be repeated. Rate limiting and other abuse controls require a separate design and test.
- **Partial delivery:** the two email operations are sequential. If the confirmation fails after the first email succeeds, the endpoint still returns `500`; an automatic retry may duplicate the first email. That behavior is not resolved here.
- **Frontend feedback:** align field limits and error feedback with the new server contract in a subsequent UX change.
- **Deployment:** verify the actual deployed commit, provider behavior, and host-level limits before marking production remediation complete.
