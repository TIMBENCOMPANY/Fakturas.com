-- Trigger functions own these counters. Clients should have no direct access.
alter table private.write_windows enable row level security;
revoke all on table private.write_windows from public, anon, authenticated;
