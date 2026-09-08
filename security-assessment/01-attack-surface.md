# Attack Surface — Next.js Portfolio

## Scope and baseline

This is a white-box assessment of an owner-controlled Next.js application. The initial focus is source review and development-environment testing. The repository snapshot is commit `3a02ad11655b7ec5b05dfab073906ab0948fdac3` on `security-assessment`.

Production behavior, hosting configuration, external providers, and third-party infrastructure have not been independently assessed in this milestone. Credentials and personal data are excluded from the evidence files.

## Public routes

`/`, `/about`, `/blog`, `/contact`, `/devProjects`, `/[landing]`, and `/[landing]/projects`.

`[landing]` denotes a dynamic route segment, not a literal public URL. Parts of the UI also consume `project` and `client` query parameters. Framework assets and generated metadata routes require separate coverage if the scope is expanded.

## API inventory

| Method and route | Purpose | Untrusted input or data source | Review focus |
| --- | --- | --- | --- |
| `POST /api/contact` | Owner notification plus sender confirmation email | JSON `name`, `email`, `message` | Validation, HTML output, email abuse, error handling, size limits |
| `POST /api/logs` | Client-generated logging events | Event fields, metadata, cookies, request headers | Log integrity, spoofing, volume, payload limits |
| `POST /api/location` | Log visitor request metadata | Cookies and request headers | Trusted proxy assumptions, metadata integrity, abuse |
| `GET /api/hashnode` | Retrieve published posts from Hashnode | External GraphQL response; fixed query in source | External failures and response handling |
| `GET /api/spotify/auth-url` | Generate an OAuth authorization URL | Environment configuration; generated state | Public exposure, complete OAuth state lifecycle |

Only the contact route is remediated in this milestone. The other rows are review targets, not confirmed vulnerabilities. An exposed OAuth client ID is not equivalent to an exposed client secret.

## Selected data flows

```mermaid
flowchart TD
    visitor["Visitor"] --> browser["Browser interface"]
    visitor -->|"Direct HTTP request"| contact["Contact API"]
    browser --> contact
    browser --> logs["Logging API"]
    browser --> blog["Blog API"]
    contact --> smtp["SMTP provider"]
    logs --> logtail["Logtail"]
    blog --> hashnode["Hashnode"]
```

The critical contact-flow trust boundary is where public HTTP input reaches server-side email processing. Requests can reach the handler without using the browser interface. Outbound calls to providers create additional trust boundaries. The diagram shows selected flows, not the full architecture.

## Existing controls and limitations

The initial assessment identified middleware probe-path filtering, method restrictions on non-API routes, and a randomly generated correlation cookie with security attributes. Their actual production behavior remains to be verified. Probe filtering does not validate requests to legitimate endpoints.

The application also integrates with GitHub and other content/media services. A dependency list or route inventory does not establish exploitability. Later work should trace each value to its actual use and test specific hypotheses.

## Contact-flow change

At the baseline, the handler destructured `request.json()` and passed fields into Nodemailer without the expected schema checks. The candidate implementation reads a bounded JSON body and validates the fields before creating the email transport. These changes address VA-001; controlled parser and backend responses address VA-002. See [findings](02-findings.md) and [retest results](03-retest-results.md).
