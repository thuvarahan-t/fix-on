PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS accounts(
 id TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('customer','provider','admin')),
 display_name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
 token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id),
 expires_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS providers(
 id TEXT PRIMARY KEY REFERENCES accounts(id), category TEXT NOT NULL,
 area TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('approved','pending','rejected')),
 online INTEGER NOT NULL DEFAULT 0, rate INTEGER NOT NULL CHECK(rate>0)
);
CREATE TABLE IF NOT EXISTS bookings(
 id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES accounts(id),
 provider_id TEXT REFERENCES providers(id), category TEXT NOT NULL, area TEXT NOT NULL,
 start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL CHECK(end_ms>start_ms),
 address TEXT NOT NULL, problem TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','accepted','on_the_way','in_progress','completed','cancelled')),
 request_key TEXT NOT NULL, request_hash TEXT NOT NULL, created_ms INTEGER NOT NULL,
 updated_ms INTEGER NOT NULL, amount INTEGER CHECK(amount>0), fee INTEGER CHECK(fee>=0),
 rating INTEGER CHECK(rating BETWEEN 1 AND 5), UNIQUE(customer_id,request_key)
);
CREATE INDEX IF NOT EXISTS booking_provider_time ON bookings(provider_id,start_ms,end_ms,status);
CREATE TABLE IF NOT EXISTS booking_events(
 id INTEGER PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id),
 actor_id TEXT NOT NULL REFERENCES accounts(id), status TEXT NOT NULL, at_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages(
 id INTEGER PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES accounts(id),
 provider_id TEXT NOT NULL REFERENCES providers(id), sender_id TEXT NOT NULL REFERENCES accounts(id),
 body TEXT NOT NULL, at_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS applications(
 id TEXT PRIMARY KEY, applicant_id TEXT NOT NULL REFERENCES accounts(id),
 category TEXT NOT NULL, area TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
 created_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS disputes(
 id TEXT PRIMARY KEY, booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
 reason TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('open','resolved')),
 decision TEXT, created_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit(
 id INTEGER PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES accounts(id),
 action TEXT NOT NULL, target_id TEXT NOT NULL, at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS provider_rates(
 provider_id TEXT NOT NULL REFERENCES providers(id), id TEXT NOT NULL,
 name TEXT NOT NULL, unit TEXT NOT NULL CHECK(unit IN ('fixed','hour','day','point')),
 price INTEGER NOT NULL CHECK(price>0), PRIMARY KEY(provider_id,id)
);
CREATE TABLE IF NOT EXISTS booking_scopes(
 booking_id TEXT NOT NULL REFERENCES bookings(id), rate_id TEXT NOT NULL,
 name TEXT NOT NULL, unit TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>0),
 PRIMARY KEY(booking_id,rate_id)
);

CREATE TABLE IF NOT EXISTS booking_cancellations(
 booking_id TEXT PRIMARY KEY REFERENCES bookings(id), actor_id TEXT NOT NULL REFERENCES accounts(id),
 reason TEXT NOT NULL, at_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS application_providers(
 application_id TEXT PRIMARY KEY REFERENCES applications(id),
 provider_id TEXT NOT NULL REFERENCES providers(id)
);

CREATE TABLE IF NOT EXISTS provider_hours(
 provider_id TEXT NOT NULL REFERENCES providers(id), weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6),
 start_min INTEGER NOT NULL, end_min INTEGER NOT NULL, PRIMARY KEY(provider_id,weekday)
);
CREATE TABLE IF NOT EXISTS provider_days_off(
 provider_id TEXT NOT NULL REFERENCES providers(id), day TEXT NOT NULL, PRIMARY KEY(provider_id,day)
);

CREATE TABLE IF NOT EXISTS feed_posts(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('tip','offer','news')),
 title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('published','hidden')), created_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS feed_reports(
 post_id TEXT NOT NULL REFERENCES feed_posts(id), customer_id TEXT NOT NULL REFERENCES accounts(id),
 reason TEXT NOT NULL, created_ms INTEGER NOT NULL, PRIMARY KEY(post_id,customer_id)
);

CREATE TABLE IF NOT EXISTS application_reviews(
 application_id TEXT PRIMARY KEY REFERENCES applications(id), reviewer_id TEXT NOT NULL REFERENCES accounts(id),
 reason TEXT, reviewed_ms INTEGER NOT NULL
);
