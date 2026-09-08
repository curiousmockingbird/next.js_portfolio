# Next.js Application Security Assessment and Remediation

**Status:** In progress. Contact API remediation prepared and automated verification passed. Owner review and production verification are pending.

## Overview

As a full-stack developer transitioning into application security, I am assessing my own Next.js portfolio to practice the complete finding-to-fix workflow. The project combines source review, attack-surface mapping, controlled testing, remediation, and documented retesting.

## First milestone

The initial review identified two weaknesses in the contact API: insufficient server-side input validation and disclosure of internal backend errors. A malformed local request returned a detailed type error. Subsequent isolated tests reproduced the failure and examined input boundaries.

The candidate changes now validate request data before email processing, limit the request body, and return controlled errors. The suite verifies rejection before transport creation and checks that valid submissions still construct the owner notification and sender confirmation.

| Result | Evidence |
| --- | --- |
| Five API route handlers inventoried | [Attack-surface map](01-attack-surface.md) |
| Two contact-API findings documented | [Finding details](02-findings.md) |
| 33 focused regression tests passing | [Tests](../src/app/api/contact/route.test.ts) |
| Full existing suite: 35 tests passing | [Retest report](03-retest-results.md) |
| Production status | Deployment and verification pending |

## Skills demonstrated

Source-code review, trust-boundary analysis, API testing, risk communication, server-side validation, error handling, regression testing, and technical documentation.

## My role and learning process

I built the application and performed the initial local curl tests. I used AI assistance to prepare the additional tests, candidate implementation, and documentation. Reviewing the changes, explaining the decisions, and repeating the tests in my own environment are part of the next milestone.

## Technical limits

The automated tests use Nodemailer's in-memory transport, not real SMTP delivery. Severity and production impact remain provisional. Other review areas include HTML email output, automated endpoint abuse, logging, OAuth behavior, and dependencies.

## Read more

- [Technical assessment and evidence](README.md)
- [Part 1: Discovery](posts/01-discovery.md)
- [Part 2: Candidate fixes and retesting](posts/02-remediation.md)

These links currently point to repository drafts. Replace the article links with the actual Hashnode URLs after publication, and use commit-specific links for reviewed code.
