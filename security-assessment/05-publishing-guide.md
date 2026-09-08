# Review and Publishing Guide

## First: review and rerun the contact milestone

The prepared changes are based on `security-assessment`. The candidate local branch is `appsec/contact-validation`; the assessment baseline is preserved in Git history. The GitHub integration rejected writes, so no remote branch or draft pull request has been created. Use the patch package's `START-HERE.md` to apply the changes in an isolated local worktree, then open a draft pull request targeting `security-assessment` after your review.

1. Read [VA-001 and VA-002](02-findings.md). Explain what each test proves and which impacts remain unknown.
2. Review [contact-input.ts](../src/lib/contact-input.ts): types, trimming, field limits, strict object shape, body-byte counting, and controlled request errors.
3. Review [route.ts](../src/app/api/contact/route.ts): validation must complete before transport creation; expected request errors and unexpected backend errors take different paths.
4. Run the contact tests in your checkout. The tests replace the SMTP transport; do not point a generic boundary-test script at live credentials.
5. Inspect [before-and-after evidence](03-retest-results.md). Explain why `200` in a stream-transport test proves message construction, not inbox delivery.

Once the patch has been applied to your review worktree, run:

```bash
npm test -- --runInBand --runTestsByPath src/app/api/contact/route.test.ts
```

The expected result is **33 passing tests**. Then run `npm test -- --runInBand` for the full suite, expected **35 passing tests** at this snapshot. If your local checkout contains other changes, results may differ; retain the actual output and commit reference.

## Keep the status precise

| Milestone | Current status |
| --- | --- |
| Original owner-local discovery | Recorded |
| Automated boundary testing | Completed in isolated workspace |
| Candidate code fixes | Implemented in working branch |
| Automated retest | Passed |
| Owner review and local rerun | Pending |
| Merge into assessment branch | Pending |
| Production deployment | Pending |
| Production verification | Pending |

Update the overview and finding tracker as each milestone actually completes. A merge or successful build alone does not establish production remediation. Record the deployed commit and observed retest behavior separately.

## Hashnode series

**Part 1 — Discovery:** [Preserved draft](posts/01-discovery.md). This retains the owner's edited text and describes the earlier discovery stage. Its pending-fix status is historical. When publishing, make the chronology clear and add a link to Part 2 once that post exists.

**Part 2 — Candidate remediation and verification:** [Follow-up draft](posts/02-remediation.md). It describes the new evidence, distinguishes in-memory testing from delivery, and leaves owner review and deployment pending. Update the status after personally reviewing and rerunning the work.

**Part 3 — Assessment results:** Write after a meaningful next milestone. Include what was deployed, the exact deployed revision, production retest evidence, unresolved findings, and lessons from the remaining routes. Do not draft success claims before the work occurs.

Use the finding IDs consistently across posts, code review, and the portfolio page. Retain short response excerpts in the post and link to full reproducible evidence in GitHub. Replace personal addresses with reserved example addresses and exclude credentials and live session identifiers from screenshots.

Before copying a draft into Hashnode, replace its relative repository links with the full GitHub URLs of the committed files. Use code permalinks for the specific tested revision. No Hashnode post is published by this change.

## Portfolio page

[Case-study copy](04-portfolio-case-study.md) is ready for adaptation into the existing site. It is a content draft; no new public page has been deployed by this milestone. Present the short overview first, the progress table second, and links to the detailed evidence afterward.

After publication, replace repository article links with actual Hashnode URLs. Pin the repository on your GitHub profile and link the assessment overview prominently from your portfolio.

## Two-minute demonstration

| Time | What to show | What to explain |
| --- | --- | --- |
| 0:00–0:20 | The application and contact flow | Why public input must be validated on the server |
| 0:20–0:45 | Original sanitized request and response | What the `500` demonstrated and what it did not prove |
| 0:45–1:15 | Focused code diff | Validation before email processing and controlled errors |
| 1:15–1:45 | Contact regression suite | Rejected input causes zero transport creations; valid input still constructs messages |
| 1:45–2:00 | Findings tracker | What remains unverified, including production delivery |

Use the recorded baseline and the in-memory tests for the demo. There is no need to restore vulnerable behavior on the public application.
