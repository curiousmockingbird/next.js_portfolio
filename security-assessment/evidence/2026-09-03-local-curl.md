# Original Local Evidence — September 3, 2026

Source: terminal output provided by the application owner in the assessment conversation. These observations preceded the candidate code changes. The original local checkout's commit was not recorded at test time; do not attribute these requests conclusively to the later pinned baseline commit. The response timestamps below are the HTTP `Date` values supplied in that output.

The owner's email address has been replaced with `tester@example.com`. Response excerpts omit unrelated headers. Email delivery was not independently verified in the recorded evidence.

## Baseline valid request

Target: `http://localhost:3000/api/contact`, method `POST`, JSON body:

```json
{"name":"Security Test","email":"tester@example.com","message":"Normal vulnerability assessment test."}
```

Recorded response:

```http
HTTP/1.1 200 OK
content-type: application/json
Date: Thu, 03 Sep 2026 01:46:50 GMT

{"status":200}
```

## Combined malformed fields

```json
{"name":12345,"email":"this-is-not-an-email","message":true}
```

Recorded response:

```http
HTTP/1.1 500 Internal Server Error
content-type: text/plain;charset=UTF-8
Date: Thu, 03 Sep 2026 01:48:22 GMT

The "chunk" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received type boolean (true)
```

This request changed three inputs at once. The later automated baseline isolates `message: true` while keeping the other fields valid. No results for the subsequent manual boundary-test commands were supplied in the conversation; automated boundary observations are recorded separately.
