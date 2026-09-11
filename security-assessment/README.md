# Next.js Application Security Assessment and Remediation

| Project detail | Value |
| --- | --- |
| Owner | Harold Mesa |
| Repository | curiousmockingbird/next.js_portfolio |
| Baseline branch | `security-assessment` |
| Baseline commit | `3a02ad11655b7ec5b05dfab073906ab0948fdac3` |
| Working branch | `appsec/contact-validation` |

**Status:** remediation prepared and automated checks passed; owner review and production verification pending.

**Delivery:** a patch package is available for local review. The GitHub integration rejected repository writes, so the working branch currently exists only in the preparation workspace; no remote branch or pull request was created.

This project applies application security methods to my own Next.js portfolio: map public functionality, identify trust boundaries, test specific hypotheses, implement focused changes, and retain evidence of the retest. My first milestone covers `POST /api/contact`.

The original curl tests were run by Harold in his local development environment. The additional regression suite, candidate implementation, and documentation were prepared with AI assistance and tested in an isolated development workspace. Reviewing and running this work in the owner's checkout remains part of the learning and release process.

## Start here

| Artifact | Purpose |
| --- | --- |
| [Attack surface](01-attack-surface.md) | Scope, routes, inputs, and trust boundaries |
| [Findings](02-findings.md) | VA-001 and VA-002, evidence, impact limits, and remediation |
| [Retest results](03-retest-results.md) | Observed before-and-after behavior and test limitations |
| [Portfolio case-study copy](04-portfolio-case-study.md) | Concise draft for the portfolio project page |
| [Publishing and review guide](05-publishing-guide.md) | Owner review, demo, and Hashnode milestones |
| [Hashnode Part 1](posts/01-discovery.md) | Preserved discovery-stage draft |
| [Hashnode Part 2](posts/02-remediation.md) | Follow-up draft based on the new test evidence |

## Findings tracker

| ID | Finding | Evidence | Remediation | Production |
| --- | --- | --- | --- | --- |
| VA-001 | Insufficient server-side contact input validation | Confirmed locally and in route tests | Implemented in working branch; automated verification passed | Not verified |
| VA-002 | Internal backend error disclosure | Confirmed locally; parser and simulated email failures tested | Implemented in working branch; automated verification passed | Not verified |

Severity remains provisional. The evidence does not establish data theft, code execution, or denial of service affecting other users. This is a scoped assessment in progress, not a certification that the entire application is secure.

## Run the contact tests

From the repository root, with dependencies installed:

```bash
npm test -- --runInBand --runTestsByPath src/app/api/contact/route.test.ts
```

The suite replaces SMTP transport creation with Nodemailer's in-memory stream transport. It uses real message construction, including the original boolean-type failure, without SMTP delivery. No credentials are needed for these tests. Two error cases deliberately inject a synthetic email-processing failure.

To save a new evidence file without overwriting the recorded baseline:

```bash
CONTACT_EVIDENCE_FILE=security-assessment/evidence/contact-owner-retest.json \
  npm test -- --runInBand --runTestsByPath src/app/api/contact/route.test.ts
```

Run the full existing suite with `npm test -- --runInBand`.

## Current validation contract

| Input | Rule |
| --- | --- |
| Content type | `application/json`, optionally with parameters such as `charset=utf-8` |
| Complete request body | At most 32 KiB of bytes read from the request stream |
| Root value | JSON object with exactly `name`, `email`, and `message` |
| `name` | String; at most 100 raw JavaScript string units; nonempty after trimming; no CR/LF |
| `email` | String; at most 254 raw JavaScript string units; trimmed; passes Zod's email-format check |
| `message` | String; at most 5,000 raw JavaScript string units; nonempty after trimming |

The length limits are newly chosen application policy. They are not universal security standards, and accepting 5,001 characters in the original code was not, by itself, a demonstrated vulnerability. JavaScript string length counts UTF-16 code units, not user-perceived characters. Unicode names and punctuation remain supported.

Invalid JSON returns `400`; invalid field data returns `422`; unsupported media types return `415`; oversized bodies return `413`. All four rejection paths precede transport creation. Unexpected backend failures return a controlled `500` response and retain diagnostics server-side. The existing success response remains `200` with `{"status":200}`.

## Contact rate-limit contract

A client may make five accepted contact submissions within a ten-minute fixed window. A submission is accepted for rate-limit purposes after its request body passes parsing and schema validation and before email transport creation. Invalid requests do not consume the allowance. The sixth accepted submission returns `429` with `Retry-After` and rate-limit metadata, and no email transport is created. Each client receives a separate allowance, and a new window begins after ten minutes.

The client key uses Vercel's `x-vercel-forwarded-for` header, with `x-forwarded-for` as a fallback for local or non-Vercel reverse proxies. A non-Vercel proxy must overwrite client-provided forwarding headers before this fallback can be trusted.

The current in-memory counter coordinates requests within one application process. A shared atomic datastore or platform rate-limit control is still required to enforce one allowance across multiple serverless instances in production.

## Remaining work

- Owner review and local rerun of the candidate changes.
- Production deployment and retesting against the deployed commit.
- Real email delivery verification using an owner-controlled test recipient.
- Production-grade shared rate-limit storage and controlled deployed-environment verification.
- Separate review of HTML email output encoding and partial email delivery on retry.
- Continued assessment of the other routes, headers, cookies, and dependencies.

## References

The validation approach follows [OWASP's input validation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html). Separating controlled client responses from server diagnostics follows [OWASP's error handling guidance](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html). Evidence and retest reporting are organized using [OWASP WSTG reporting guidance](https://owasp.org/www-project-web-security-testing-guide/v42/5-Reporting/README).
