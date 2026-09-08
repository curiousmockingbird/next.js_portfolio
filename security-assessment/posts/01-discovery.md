**From Full-Stack Development to AppSec: Assessing My Own Next.js Application — Part 1**

As I prepare for CompTIA Security+ through Per Scholas, I’m building on my full-stack development experience to move toward application security.

For my first portfolio project, I chose an application I already know: my own Next.js portfolio.

Building it meant thinking about features, integrations, and user experience. Assessing its security means asking different questions: What happens when someone bypasses the interface? Which inputs does the server trust? How can I demonstrate that a security control actually works?

This series will document that process—from mapping the application to identifying weaknesses, implementing fixes, and retesting them.

**The scope**

I created a dedicated `security-assessment` branch to keep the assessment and remediation work separate from `main`.

The initial review covers application routes, API handlers, user-controlled inputs, external integrations, and existing security controls. The tests described in this post were performed against my local development instance.

My workflow is:

1. Document the current behavior.
2. Form a security hypothesis.
3. Test it and capture evidence.
4. Assess the impact.
5. Implement a fix.
6. Repeat the test to verify the result.

**First, map the attack surface**

Inspecting the application’s files identified five API route handlers:

| Route                   | Review focus                              |
| ----------------------- | ----------------------------------------- |
| `/api/contact`          | Input validation and email processing     |
| `/api/logs`             | Client-submitted events and log integrity |
| `/api/location`         | Request metadata and header trust         |
| `/api/hashnode`         | External content retrieval                |
| `/api/spotify/auth-url` | OAuth authorization URL generation        |

These are review targets, not a list of confirmed vulnerabilities.

I started with the contact endpoint because it receives public input and passes data into email-processing functionality.

**The first hypothesis: missing server-side validation**

The initial code review identified a validation gap: the contact handler imported Zod but did not apply a schema to the request body before using its fields.

That raised a specific question:

*Does the server reject unexpected field types independently of the browser form?*

To investigate, I sent requests directly to `POST /api/contact`, bypassing the interface.

**What the tests showed**

A baseline request containing string values for `name`, `email`, and `message` returned:

```http
HTTP/1.1 200 OK
```

I then submitted:

```json
{
  "name": 12345,
  "email": "this-is-not-an-email",
  "message": true
}
```

The response was:

```http
HTTP/1.1 500 Internal Server Error
```

The response body included:

```text
The "chunk" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received type boolean (true)
```

Together with the code review, this supports two findings in the local environment:

| ID     | Finding                                   | Evidence                                                                  |
| ------ | ----------------------------------------- | ------------------------------------------------------------------------- |
| VA-001 | Insufficient server-side input validation | Unexpected input reached downstream processing and triggered a type error |
| VA-002 | Internal error information disclosure     | The response exposed a detailed backend error message                     |

These results do not demonstrate code execution, data theft, or a service-wide outage. The baseline `200` also does not independently prove email delivery.

One limitation of my malformed request is that it changed three fields simultaneously. My next tests will vary one field at a time to isolate each behavior.

**Remediation plan and current progress**

For VA-001, I plan to apply server-side schema validation before email processing, with explicit field types, required content, email-format checks, and documented length limits.

For VA-002, I plan to return controlled client-facing errors while keeping necessary diagnostic information in server-side logs.

| Stage                                               | Current status |
| --------------------------------------------------- | -------------- |
| Initial route inventory                             | Completed      |
| Contact endpoint baseline and malformed-input tests | Completed      |
| Boundary testing                                    | Next           |
| Remediation                                         | Pending        |
| Retesting                                           | Pending        |
| Production verification                             | Pending        |

The retest will need to establish that invalid requests receive an appropriate client-error response without invoking email delivery, while valid submissions continue to work.

**What I’m learning**

The key lesson so far is that validation must happen where the server receives untrusted input. Browser validation helps users complete a form, but direct HTTP requests can bypass it.

I’m also learning to distinguish an observation from a demonstrated impact—and a proposed fix from a verified remediation.

In the next post, I’ll document boundary testing, the validation changes, and the before-and-after evidence.
