# FIX-ON Batticaloa

A responsive service marketplace prototype for Batticaloa, Sri Lanka.

**Demo release V2** — fictional providers, prices, applications and customer data only. Do not enter real personal information or use this demo to request a real service. The production service is not launched.

## Demo options

| Demo | Entry point | Data |
| --- | --- | --- |
| Approved V2 UI | `index.html` | Browser-local fictional fixtures |
| Connected V2-style staging | `connected.html` through the local Python server | Persistent SQLite database shared by separate demo sessions |

### Local connected demo

Use Python 3.12 or later; the backend uses the standard library.

```sh
python -m backend.server --demo
```

Open http://127.0.0.1:8080/connected.html. Choose the demo customer, electrician or administrator from the account menu. Switch accounts to complete the same booking across roles. The database persists on the local machine. The server is bound to loopback only, intentionally not a public backend. See [connected demo guide](docs/CONNECTED-DEMO.md).

### Hosted static preview

The `gh-pages` branch contains the tested standalone V2 HTML, stylesheet and nine illustrative photographs only. To publish, an owner must enable GitHub Pages in [repository settings](https://github.com/thuvarahan-t/fix-on/settings/pages), select **Deploy from a branch**, **gh-pages**, **/(root)** and save. The actual URL is provided by GitHub once deployment succeeds. Pages does not host the Python backend.

## Quality evidence

- [Approved V2 browser CI](https://github.com/thuvarahan-t/fix-on/actions/runs/47460665369).
- [Backend and connected browser CI](https://github.com/thuvarahan-t/fix-on/actions/runs/47462168547): nine HTTP/backend tests, original V2 smoke tests, and connected browser E2E covering booking, role transitions, rating, dispute, chat, application review and responsive screens.
- [Actual browser screenshot artifact](https://github.com/thuvarahan-t/fix-on/actions/runs/47462168547/artifacts/15907046664) (GitHub sign-in may be required; artifact expires after 14 days).

## Development workflow

- `main`: stable tested **demo** releases, never untested production claims.
- `develop`: integrated development.
- Separate feature branches, small commits, GitHub issues, pull requests and CI checks.
- No customer credentials, identity documents, API tokens, SMS keys, payment details or local databases in Git.

## Remaining production gates

Real identity verification/OTP, provider credential verification, production-managed database, HTTPS deployment, consent/retention policy, payments, operational monitoring, rate limiting, complete localization/accessibility review, independent code review and protected branches are required before public production use. Demo accounts and role switching must not be available in a production deployment. No independent agent review has been completed.
