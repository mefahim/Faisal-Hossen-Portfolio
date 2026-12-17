# Search Console Integration — Google Cloud Setup Guide

**Status:** Code implemented (Phase 2); live connection status is
**Unresolved** — see §7. This document is for the site owner (Fahim).
No credentials should ever be committed to source code or shared in
chat — set them in hPanel only.

This guide covers only what is verified from the code audit (Phase 05,
2026-12-17: `lib/server/analytics/google-oauth.ts`,
`lib/server/analytics/gsc-client.ts`,
`lib/server/analytics/gsc-reports.ts`,
`app/api/faisals-room/search-console/*`,
`app/faisals-room/seo/search-console/`). Anything not established there
is marked **Unresolved** — do not treat it as done.

---

## 1. Google Cloud Project — same project as GA4

Search Console uses the **same Google Cloud project and the same OAuth
client** as the GA4 setup (`docs/ga4-setup.md`). Do not create a second
project or a second OAuth client. Verified from code:

- GA4 and Search Console share one callback:
  `https://faisalhossen.com/api/faisals-room/analytics/oauth/callback`
  (`OAUTH_CALLBACK_PATH` in `lib/server/analytics/google-oauth.ts`);
  the provider (`ga4` vs `search_console`) is discovered from the
  persisted `state` token.
- The same env vars drive both providers:
  `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`,
  `OAUTH_ENCRYPTION_KEY` (AES-256-GCM, base64-encoded 32 bytes —
  see `docs/ga4-setup.md` §5).

## 2. Enable the Search Console API

In the Cloud Console, go to **APIs & Services → Library**, search for
**"Google Search Console API"** and click **Enable**. (The code calls
the `webmasters/v3` `searchAnalytics` API — `gsc-reports.ts` — so the
API must be enabled in the same project, or every report call fails.)

## 3. OAuth Consent Screen — add the Search Console scope

On the same consent screen used for GA4
(**APIs & Services → OAuth consent screen**), add the read-only scope:

```
https://www.googleapis.com/auth/webmasters.readonly
```

No write scope is requested anywhere. The OAuth flow is
authorization-code + PKCE (S256), `access_type=offline` +
`prompt=consent` (to obtain a refresh token).

## 4. Connect in the Dashboard

1. Deploy the Phase 2 code (already live with Phase 03+04).
2. Go to `https://faisalhossen.com/faisals-room/seo/search-console`
3. Click **Connect** (owner-only; rate-limited to 10 initiations per
   10 minutes).
4. Authorize with the Google account that has access to the Search
   Console property.
5. Select the `faisalhossen.com` site from the picker. The site comes
   from the owner's stored record and is validated against Google's
   site list — it is never trusted from the client.

## 5. Verify

- Dashboard shows real clicks, impressions, CTR and average position
  with a fetch timestamp, plus top queries and top pages.
- Date ranges are **7 / 28 / 90 days** (GSC convention). Search
  Console data lags **2–3 days**, so ranges end 3 days ago.
- Cached rows go stale after **24 hours** (`analytics_cache`); rows
  older than 90 days are pruned.
- Disconnect revokes the token at Google and deletes the local token.

## 6. Search Console site verification is a SEPARATE step

Connecting OAuth gives the app **API access** to Search Console data.
It does **not** verify `faisalhossen.com` as a property in Search
Console. If the site is not a verified property at
`search.google.com/search-console`, reports will come back empty even
with a working OAuth connection — verify the property there (DNS or
HTML method) as a separate step.

## 7. Unresolved — NOT verified (live account / DB state)

The code audit could not establish any of these; they need Fahim's
Google account / hPanel to check. Do not claim them as done:

- **OAuth actually connected?** Whether a Search Console token exists
  and a site has been picked (live DB state, not verifiable from code).
- **Consent screen status:** Whether the Google Cloud OAuth app is in
  **Testing** or **In production** (published/verified).
- **Env vars set?** Whether `GOOGLE_OAUTH_CLIENT_ID` /
  `GOOGLE_OAUTH_CLIENT_SECRET` / `OAUTH_ENCRYPTION_KEY` are set in
  hPanel (values are masked — never paste them in chat).
- **Site verified?** Whether `faisalhossen.com` is a verified property
  in Search Console (§6).
- **Property ownership:** Whether the GA4 property `G-8GNXG944TE`
  (and the Search Console property) belong to Fahim.

### Testing-mode token limit

If the OAuth app is still in **Testing**, Google expires its refresh
tokens after **7 days**. The app auto-refreshes only the 1-hour access
token — it cannot revive an expired refresh token. In Testing mode,
**reconnect weekly** in both the GA4 and Search Console dashboards
(a "Not connected" report after 7 days is the expected symptom). The
permanent fix is publishing/verifying the OAuth app — Fahim's decision.

---

## Security Notes

- Tokens are encrypted with AES-256-GCM before database storage
- Only the `webmasters.readonly` scope is requested (no write access)
- All token handling is server-side; tokens never reach the browser
- Concurrent token refresh is guarded by a MySQL `GET_LOCK`
- Access tokens auto-refresh 5 minutes before expiry

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Not connected" after setup | Check env vars in hPanel; restart app |
| OAuth error 400 | Redirect URI mismatch — must match the shared callback exactly (§1) |
| "Token expired" | Normal after 1 hour; auto-refresh should handle it. If persistent — or if the app is in Testing and 7 days have passed — disconnect/reconnect |
| Empty reports despite "connected" | Site not a verified property in Search Console (§6), or no traffic in the selected range (data also lags 2–3 days) |
