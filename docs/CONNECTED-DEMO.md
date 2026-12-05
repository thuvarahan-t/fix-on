# Connected demo (local staging)

The owner-approved standalone V2 UI remains at index.html. The separate connected.html page uses the same approved stylesheet, photography and visual hierarchy with server-backed operations. It is a staging integration, not a public production system.

## Run from a repository checkout

Requires Python 3.12 or later. No backend dependency installation required.

```sh
python -m backend.server --demo
```

Open http://127.0.0.1:8080/connected.html. The server only listens on loopback; its fictional accounts are deliberately available to the local tester. Never expose it to the public internet.

Choose Demo customer, Demo provider (Electrician), or Demo administrator from the account menu. Customer submits a booking, provider progresses its state, customer rates/reports, administrator reviews applications and disputes. The same database survives server restarts.

The 27 service types and fictional prices are derived from V2. All prices are illustrations, not market quotes. Rate scopes are saved as immutable snapshots; the server calculates estimates. The final job amount is entered by the provider. A provider application approval creates a separate fictional provider account, not real identity verification.

## Test

```sh
python -m unittest discover -s tests -p 'test_backend.py' -v
pip install playwright==1.51.0
python -m playwright install chromium
python tests/smoke.py
python -m tests.connected_smoke
```

## Production boundaries

Real OTP, passwordless identity integration, audited authorization and access controls, production-managed database, consent and retention policy, payments, verified provider identities, monitoring, rate limiting and HTTPS hosting are not implemented. The demo API is intentionally disabled without --demo. Do not use personal information. Native-language review remains required.
