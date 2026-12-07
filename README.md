# FIX-ON Batticaloa — V4

A responsive, **fictional service marketplace demo** for Batticaloa, Sri Lanka. Never enter real customer information or use this demo to request a real service. Public production service is not launched.

## Run the three portals

Python 3.12+; the local backend uses the standard library.

```sh
python -m backend.server --demo
```

Open http://127.0.0.1:8080/ and choose a portal.

| Portal | URL path | Demo account |
| --- | --- | --- |
| Customer | `/customer.html` | `customer-demo` |
| Worker | `/worker.html` | `p1` |
| Admin | `/admin.html` | `admin-demo` |
| Portal chooser | `/portals.html` | None |

Each portal has separate navigation and role-scoped session storage; server-side role checks enforce access to the SQLite-backed marketplace. Demo accounts are fictional and deliberately do not require real credentials. The server listens on loopback only. Do not expose demo authentication on the public internet.

## Workflows

- **Customer:** search 27 service categories; compare 54 fictional providers by area, date, price and rating; book a slot or create an open request; track status, message, cancel, rate, dispute, apply as a worker and report updates.
- **Worker:** manage incoming and active jobs, availability and days off, service rates, history, messages, earnings breakdown and online status.
- **Admin:** approve or reject applications, manage providers, monitor bookings, resolve disputes, publish or moderate updates, view customers and audit history.
- **Shared:** booking state, quoted price snapshots, transactional availability checks, reasoned cancellations, role-scoped access and persistent demo data.

See [Portal workflow and QA guide](docs/PORTALS.md).

## Legacy and hosted preview

The original `index.html` (standalone V2) and `connected.html` remain available for regression testing. `gh-pages` contains the old static V2 preview; it does not host the V3 API or SQLite database. Running GitHub Actions on cloud-hosted runners is not the same as hosting a live marketplace.

## Quality checks

```sh
python -m unittest discover -s tests -p 'test_*.py' -v
python -m pip install playwright==1.51.0
python -m playwright install chromium
python tests/smoke.py
python tests/connected_smoke.py
python tests/portal_smoke.py
```

CI runs the backend, V2 regression and V3 portal browser suites on separate GitHub-hosted jobs, with screenshot artifacts. No independent AI-agent or human review is represented as completed.

## Production gates

Real identity/OTP and provider verification, payment/payout integrations, secure hosted database, public HTTPS deployment, consent/retention policy, monitoring, rate limiting, accessibility and native-language review, independent security/code review and protected branches remain necessary before production. No credentials, real identity documents or databases belong in Git. Sample earnings are demo calculations, not financial transactions.
