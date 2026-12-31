# Cloudflare Pages migration · release runbook

## Scope

The application is a static Next.js export with Firebase Auth, Firestore, Storage and the existing Trigger Email extension. This branch does not transfer the domain, deploy Firebase rules, or change DNS. The Hostinger domain registration (reported valid through 2028-11-11) stays in place.

## 1. Before creating a production deployment

- [ ] Review the migration pull request and its build results.
- [ ] In Firebase, export/back up the current Firestore and Storage rules and confirm every active collection/path; compare with the proposed rules in this branch. Test in a separate Firebase project or emulator first.
- [ ] Grant the owner's existing, verified Firebase Auth UID the custom claim `admin: true` using a trusted Firebase Admin SDK session. Preserve all existing claims. Do **not** grant this claim to arbitrary authenticated accounts. Sign out/in to refresh the token. No credential or service-account JSON belongs in this repository.
- [ ] Confirm the Firebase Auth providers are enabled. Add the exact preview host and both production hostnames to Authentication → Settings → Authorized domains. The app now uses the Firebase-hosted auth domain by default (override at build time only if a working custom auth handler is configured). Verify Google popup and password login on mobile/desktop.
- [ ] Confirm `contacts` and `mail` data shapes, extension collection name, SMTP sender and actual receiving mailbox. The new form requires a single Firestore batch and the proposed rules require matching document IDs. Coordinate rules and application rollout; the old form is not compatible with the new rules.
- [ ] Run the Firestore emulator regression suite with Java 21 and `npm run test:rules` (demo project, never production).
- [ ] Verify Firebase App Check in monitoring mode, register reCAPTCHA Enterprise for the actual preview and production domains, set the public `NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY` build variable, and enforce only after preview tests. The fixed-recipient rules reduce abuse impact but do not rate-limit public writes. Add server-side rate limiting / bot protection before treating the form as hardened against spam.
- [ ] Audit existing proposal records. Drafts are no longer public. Published links are bearer links containing client details; do not distribute widely. Move confidential proposals to authenticated, recipient-scoped access in a future phase. Existing draft links may need deliberate republishing.
- [ ] Verify all existing Storage objects use the proposed `projects/` and `profile/` paths before activating the rules. Public media only; uploads require admin claims and valid content type/size.
- [ ] Back up application data and choose a coordinated maintenance window. Review all unrelated Firebase apps using the same project before deploying shared rules.

Rules deployment, after the above checklist and explicit approval, must target the verified Firebase project rather than whichever project happens to be selected locally. Do not run a blanket Firebase deploy.

## 2. Build configuration

| Setting | Value |
| --- | --- |
| Provider | Cloudflare Pages |
| Git repository | Wally-80/WPomalaza |
| Production branch | main (only after merge approval) |
| Preview branch | development/cloudflare-migration |
| Framework preset | Next.js (Static HTML Export) |
| Root | repository root |
| Build command | npm run build |
| Output directory | out |
| Environment variable | NODE_VERSION=22 |
| App Check public key (after setup) | NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY |

No Wrangler deploy command and no Next server are needed for Pages. The inactive Next.js email POST route was removed; Firebase email extension remains the chosen delivery path. Cloudflare applies the exported `_headers` file. Source code is not a substitute for production configuration.

Cloudflare dashboard: Workers & Pages → Create application → Continue to Pages → Import an existing Git repository. Select the project, configure the values above, and deploy a preview before production.

To avoid accidentally deploying the unreviewed main branch, use a separate temporary test Pages project with the migration branch as production branch, or configure branch previews without connecting the custom domain.

## 3. Preview validation

- [ ] Build passes `npm ci`, `npm run build`, `npm run typecheck` and `npm run verify:export`.
- [ ] Home loads in both languages; images, navigation, project/profile reads work.
- [ ] Test desktop/mobile and installed PWA. Offline home shows a useful fallback; private pages are network-only.
- [ ] Confirm admin claim permits dashboard access; ordinary users and guests cannot read private contacts, list proposals or modify projects.
- [ ] Confirm draft proposal links are blocked; sent links are accessible by ID and acceptance changes only status, server timestamp and signature. Treat signatures as acknowledgments, not independently verified identity.
- [ ] Submit one test contact with permission; verify one inbox record, one mail queue entry and delivery. Test malicious recipient, HTML/extra fields, oversized values and unauthorized writes in an emulator rather than production.
- [ ] Test image upload, update, delete and Google popup / email-password sign-in.
- [ ] Inspect response headers; verify new service worker replaces old cached app and sensitive routes are no-store.

## 4. Domain & email cutover (after explicit approval)

1. Export the existing Hostinger DNS zone and record nameservers, A/AAAA/CNAME, MX priorities, SPF, DKIM selectors, DMARC, autodiscover, verification records and DNSSEC/DS state. Public lookup alone is not a complete zone export. Check whether the mailbox was bundled with the expired hosting plan.
2. Add wpomalaza.com to the same Cloudflare account, select Free DNS if appropriate, and reconcile the DNS scan against the saved zone. Preserve all email and verification records exactly; mail DNS targets are DNS-only.
3. If DNSSEC is active, coordinate removal of the existing DS record before changing nameservers. Re-enable with Cloudflare's new DS after the switch is stable.
4. In Hostinger, change only the registrar nameservers to Cloudflare's assigned pair. Registration remains at Hostinger.
5. In Pages → Custom domains, add wpomalaza.com and www.wpomalaza.com, let Cloudflare create the web records, and wait for verification and HTTPS. Remove only conflicting old web records after confirming their role.
6. Verify the apex and www HTTPS, intended canonical redirect, certificate, DNS records, mail send/receive, and Firebase authorized domains.
7. Keep the old DNS snapshot and deployment identifiers for rollback. Do not cancel any working email service. If web deployment fails, roll back to the last known-good Pages deployment or restore verified prior web records; expired hosting is not a viable fallback.

References: [Pages static Next.js](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/), [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [Firebase custom claims](https://firebase.google.com/docs/auth/admin/custom-claims), [Firebase App Check](https://firebase.google.com/docs/app-check).

## 5. Known limitations and future work

- The DNS and existing production Firebase rules, claims, SMTP configuration and mailbox are not verified by repository inspection.
- Published proposals use bearer links, not strong recipient identity or expiration. Do not treat a typed name alone as independently verified identity.
- Historical Supabase/Hostinger/Vercel docs and scripts are not active Cloudflare instructions; retain them until their dependencies and data are audited. Legacy Supabase SQL policies should not be applied to production.
- Existing UI lint warnings and dependency advisories should be triaged separately; production build, TypeScript and export checks are the migration gates.
