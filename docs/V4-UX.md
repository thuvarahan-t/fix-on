# FIX-ON V4 UX review

## Brand
An original forward F with a completion tick preserves the approved yellow and charcoal palette. SVG artwork scales cleanly, with a favicon and lockup. The header animation runs once per page load for approximately 0.58 seconds; no splash screen, endless loop or delay before using the app. Reduced-motion is respected.

## Language workflow
Use familiar Sri Lankan Tamil phrasing; keep common terms such as Booking, Login, Chat, Rating, AC and wiring when that is clearer. English uses direct, action-oriented labels. Sinhala wording is supplied for the same keys. Display-only translations cover exact seeded service-price and post text; user-entered messages, work descriptions and editable stored service names remain intact. All API error codes are mapped to localized, helpful feedback rather than raw internal codes. Dictionary and service-item checks are automated. A native Tamil/Sinhala speaker review remains required; no native review or separate AI agent is represented as complete.

## UI review scope
- Customer: home, discovery, booking details, booking review, bookings, chat, feed, worker applications. Compact comparison thumbnails and optional price breakdowns; mobile estimate is visible and details expandable.
- Worker: login, overview, requests, active jobs, history, schedule, prices, earnings, messages, profile. Direct mobile tabs plus More; touch targets and form inputs sized for phones.
- Admin: login, overview, applications, directory, bookings, complaints, moderation, customers, activity log. Mobile tables become labelled record cards; larger directory, booking and audit lists paginate.
- Hub: separate portal entry choices; consistent logo and languages.

CI runs V2 and V3 regressions, backend tests, a translation coverage check and a new V4 page-by-page layout audit. Layout tests cover viewport overflow, responsive tables, navigation, draft retention and reduced motion. Automated checks are not an exhaustive visual/accessibility or production security audit.
