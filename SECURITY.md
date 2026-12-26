# Security

Venra is experimental. Blood is pre-alpha and its cryptography, which signs people in here, has not been audited. Do not use it for real accounts.

## Report a vulnerability

Use **Report a vulnerability** under the repository's Security tab, not a public issue. Include the version, the steps and what an attacker gains. Expect an answer within 7 days.

## What the framework does

- Sessions live in the database; the cookie is `HttpOnly`, `SameSite=Lax` and, in production, `Secure`.
- Changing requests need the CSRF token from the `csrf_token` cookie in `X-CSRF-Token`.
- Every route names who may call it, and the server checks that on each request.
- Requests are limited per address, with a stricter limit for sign-in. Five wrong passwords lock an email or address for 15 minutes. Limits are kept in memory and start again after a restart.
- `X-Forwarded-For` is ignored unless `TRUST_PROXY=true`. Turn that on only behind a proxy.
- Two-factor secrets are stored unencrypted, so protect the database and its backups.
