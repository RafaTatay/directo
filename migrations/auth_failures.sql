-- Failed password attempts per IP (src/session.ts): 10 in 15 minutes locks that IP out for a while.
CREATE TABLE IF NOT EXISTS auth_failures (
  ip TEXT NOT NULL,
  at INTEGER NOT NULL                      -- ms
);
CREATE INDEX IF NOT EXISTS auth_failures_by_ip ON auth_failures (ip, at);
