# V3 portal workflows and QA

## Role boundaries

| Operation | Customer | Worker | Admin |
| --- | --- | --- | --- |
| Search providers / compare | Yes | — | Directory |
| Create own booking or open request | Yes | — | Monitor |
| Accept open request | — | Eligible online worker | Monitor |
| Advance assigned job | — | Yes | Monitor |
| Cancel eligible booking with reason | Own | Assigned | Yes |
| Chat | Own booking/eligible conversation | Own conversation | — |
| Rate completed job or dispute | Own | View outcome | Resolve dispute |
| Manage availability and rates | — | Own | Provider oversight |
| Apply as worker | Own | — | Approve/reject |
| Publish / hide / restore updates | Report | — | Yes |

Demo sessions are role scoped, not real identity verification. Suspension revokes provider sessions, blocks new assignments, and requires no active booking. Worker schedule changes may not conflict with assigned bookings. Quoted prices are stored in booking scope and stale estimates require confirmation of refreshed pricing. Open-request acceptance and slot availability are transactional.

## Test journey

1. Open the role chooser; check customer, worker and admin entry points.
2. Search services and compare providers by area; create a booking as customer.
3. Open a separate worker browser context; test days-off conflict and rate edits without altering an existing booking quote.
4. Exchange messages; advance the job through on-the-way, in-progress and completed; verify worker earnings.
5. Rate the completed job; submit a dispute, worker application and feed report.
6. Sign in as admin in a third browser context; review application, resolve dispute and moderate/publish updates. Check the results from the customer side.
7. Create an open request while worker is offline, then accept after going online; cancel with a reason.
8. Suspend and re-enable eligible provider; verify revoked session, customer isolation and reload persistence.
9. Check English, Tamil and Sinhala layouts at widths 320, 390, 768, 1024 and 1440 pixels. Save actual browser screenshots.

## Review and fixes

- Separate feature and QA branches; atomic commits per change.
- Initial QA found same-timestamp event ordering and ambiguous SQL join row ordering; deterministic qualified ordering fixed them.
- Browser harness originally attempted string evaluation blocked by CSP. Use locator-based assertions instead; do not weaken the policy.
- Tamil desktop navigation exceeded viewport; wrapping, responsive sizing and overflow diagnostics added.
- Mobile home prioritizes category discovery before promotional content; service photographs preserve aspect ratio.
- Existing V2 standalone and connected tests remain in CI.

These are automated runner tests and a separate self-review pass, not an independent coding agent or security audit. Test artifacts are fictional data only. Native translation review, exhaustive accessibility, real authentication, payments and production hosting remain outside this demo release.
