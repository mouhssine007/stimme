# R2_STORAGE_STRUCTURE

Not configured yet; the app runs on bundled starter content until `EXPO_PUBLIC_CONTENT_MANIFEST_URL` and `EXPO_PUBLIC_CONTENT_BASE_URL` are set (HTTPS only, enforced in code).

```
stimme/german/
  manifest/latest.json                         short cache (max-age=300)
  curriculum/v1/a1/week-01/linguvera-stimme-a1-day-001.json   immutable
  audio/a1/day-001/<file>.mp3                  immutable
  illustrations/heidelberg|fritz|categories/   immutable
```
- Content paths are versioned and never overwritten; a change is a new `contentVersion` and path.
- Cache headers: versioned files `public, max-age=31536000, immutable`; manifest short TTL.
- MIME: `application/json`, `audio/mpeg`, `image/webp`.
- Public read only through a dedicated custom domain (not the `r2.dev` development URL) for production.
- Upload script (`scripts/upload-content/`, Phase 3): validate JSON with the same Zod schema, verify referenced files exist, reject duplicate IDs, refuse to overwrite existing keys, upload files first and publish `manifest/latest.json` last.
