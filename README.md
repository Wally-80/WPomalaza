<div align="center">

<img src="public/icons/icon-192.png" alt="WPomalaza logo" width="94" />

# Walter Pomalaza

### Full-Stack Developer · IoT Builder · Digital Solutions

**WPomalaza** — Personal portfolio and digital services platform

[Portfolio](https://wpomalaza.com) · [GitHub](https://github.com/Wally-80) · [LinkedIn](https://www.linkedin.com/in/walter-pomalaza-05927b140)

![Next.js](https://img.shields.io/badge/Next.js-16-111827?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Installable-059669?style=flat-square)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Pages_target-F38020?style=flat-square&logo=cloudflare&logoColor=white)

</div>

---

## Overview

A bilingual, mobile-first portfolio that connects software development, connected hardware, and practical business solutions. The platform pairs a public professional profile with a private content-management portal, offering a single place to showcase projects, receive inquiries, and manage service proposals.

**Deployment status:** Cloudflare Pages migration in review. The custom domain is retained at its current registrar; production cutover is not complete.

## Experience

| Public portfolio | Admin workspace |
| --- | --- |
| Responsive English / Spanish experience | Firebase-authenticated access with an admin claim |
| Live project gallery and professional profile | Project publishing and profile management |
| Installable PWA with public offline fallback | Contact inbox and client history |
| Contact form and service overview | Create, publish and track client proposals |

## Architecture

```mermaid
flowchart LR
    V[Visitor / installed PWA] --> P[Cloudflare Pages · static export]
    A[Administrator] --> P
    P --> F[Firebase Authentication]
    P --> D[Cloud Firestore]
    P --> S[Cloud Storage]
    D --> E[Firebase Trigger Email extension]
    E --> M[Portfolio inbox]
    G[GitHub repository] -->|Verified build| P
```

The hosting layer serves static files from `out/`. Authentication, data and image storage remain in Firebase; the email extension sends notifications from the constrained mail queue. No Next.js server is required.

## Technology

| Layer | Implementation |
| --- | --- |
| Frontend | Next.js App Router, React, TypeScript |
| Interface | Tailwind CSS, Lucide |
| Data | Firebase Firestore |
| Identity | Firebase Auth (email/password and Google popup) |
| Media | Firebase Storage |
| Progressive web app | Web manifest, scoped service worker, offline fallback |
| Hosting target | Cloudflare Pages, Git-based static deploys |
| Legacy integration | Supabase utilities and SQL retained for audit; not the active portfolio backend |

## Local development

**Requirements:** Node.js 22 or newer, npm, and access to the appropriate Firebase environment.

```bash
git clone https://github.com/Wally-80/WPomalaza.git
cd WPomalaza
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

Use a dedicated Firebase test project for development when possible. The existing browser SDK configuration is in `lib/firebase/config.ts`; production data access is enforced by Firebase rules, not by hiding the public SDK configuration. Never commit service account credentials or provider secrets.

```bash
npm run build          # generates out/
npm run typecheck      # TypeScript checks
npm run verify:export  # checks exported pages, headers, manifest and icons
npm run test:rules     # isolated Firestore emulator tests (Java 21)
npm start              # serve the generated static site
```

## Project structure

```text
app/             App Router pages, admin portal and proposal view
components/      Public portfolio sections and PWA update UI
context/         Language state
hooks/           Authentication and shared hooks
lib/firebase/    Firebase configuration and data access
lib/i18n/        English and Spanish strings
public/          Static assets, manifest, service worker and headers
scripts/         Export verification
docs/            Migration and operational guidance
firestore.rules  Proposed database authorization policy
storage.rules    Proposed media authorization policy
```

## Deploy

See [Cloudflare migration and release checklist](docs/CLOUDFLARE-MIGRATION.md) for the exact Pages settings, security prerequisites, domain and email preservation, smoke tests and rollback.

**Do not merge or deploy the migration to production until admin claims, Firebase rules, and email delivery have been tested.**

## Security and privacy

- Admin access requires a Firebase custom claim and matching backend authorization rules.
- Draft proposals and proposal collection listing are restricted to administrators; published links are bearer links, not independently authenticated client sessions.
- Public contact submissions use bounded fields and an atomic, fixed-recipient email queue write.
- Private routes are not cached by the service worker.
- Optional Firebase App Check integration is ready for configuration with a reCAPTCHA Enterprise site key. Enforcement, abuse protection and production rules verification remain release prerequisites.

## Roadmap

- [x] Static export migration implementation
- [x] Stable Next.js, React and Firebase dependency updates
- [x] Modern repository documentation and PWA asset corrections
- [ ] Test and deploy authorization rules, claims and email integration in Firebase
- [ ] Validate Cloudflare preview, mobile login and PWA upgrades
- [ ] Cut over the domain and verify email / HTTPS
- [ ] Add stronger authenticated client proposal access and server-side abuse protection

## About the author

**Walter Pomalaza** builds web applications, business tools and connected hardware solutions, bridging practical field experience with modern software development.

[GitHub profile](https://github.com/Wally-80) · [LinkedIn profile](https://www.linkedin.com/in/walter-pomalaza-05927b140) · [Portfolio](https://wpomalaza.com)

---

<details>
<summary><strong>Español</strong> · Acerca del proyecto</summary>

WPomalaza es un portafolio profesional bilingüe con un panel administrativo, gestión de proyectos, consultas y propuestas de servicios. Está construido con Next.js, TypeScript, Tailwind CSS y Firebase. La migración a Cloudflare Pages conserva el dominio existente y los servicios de Firebase; el despliegue de producción requiere las verificaciones de seguridad y correo electrónico indicadas en la documentación.

</details>
