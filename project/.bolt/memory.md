# Project memory

## Product intent & audience

- Web application with user registration requiring 18+ age confirmation at sign-up
- Adult-oriented or age-restricted social/dating platform (profiles, likes, private messages, photos, voice clips)
- User communicates in Persian/Farsi; app may require RTL/Persian localization
- Admin role exists for site management with full access except private messages
- Target deployment includes mobile app stores (App Store, Play Store) as well as web

## Brand personality & voice

- User communicates in Persian/Farsi
- Tone should accommodate Persian-language UI and legal/warning notices
- Admin UI labels in Persian (e.g., "مدیریت" for admin link)

## Visual design & UX direction

- Sign-up page uses a warning notice above the registration form with required checkbox age gate
- Profile form includes birth-year validation rejecting under-18 users
- Existing alert styles reused for warning notices
- Admin panel at `/admin` shows site totals (members, likes), lists 200 most recent members, two-step delete per profile
- Admin nav link visible only to admin users
- Vite + React stack with database backend (migrations, RLS-style access rules, check functions)
- Mobile: navigation moved to bottom bar with safe-area spacing (app-like pattern)
- Inputs use font-size ≥16px to prevent iOS zoom-on-focus
- PWA web app manifest added so site can be installed to phone home screen

## Decisions, constraints & rationale

- 18+ gate: click-to-agree checkbox on sign-up; client-side only, not stored with account
- Profile birth-year validation retained as secondary guard
- Admin role enforced at database level (admin list table, check function, admin-only permissions) — not just UI hiding
- Admin permissions cover: deleting profiles, viewing all likes, removing profile files (photo/voice)
- Admin deliberately lacks access to private messages (privacy decision; can be added if requested)
- Deleting a profile cascades to likes and messages; login account itself remains
- Admin check function callable by any signed-in user but returns only that user's own admin status
- Admin account: hamedhamed129@gmail.com
- Build (type check + production build) passes after changes
- Mobile layout optimized but not visually verified in browser
- App Store / Play Store submission not yet done; requires paid Apple developer account, Mac for iOS builds, and Google Play account — user must sign and submit themselves
- Report/block user feature identified as required by Apple and Google for dating apps; not yet implemented — blocker for store approval

## Open questions & assumptions

- Whether stronger age verification (DOB at sign-up) is needed for compliance
- Whether 18+ confirmation should be persisted for audit/legal purposes
- Whether full Persian/RTL localization is required across the app or only partial UI
- Whether admin should gain access to private messages
- Whether deleted users' login accounts should also be removed, not just profile data
- Whether to wrap site in a native shell (e.g., Capacitor) for store packaging or use PWA-only approach
- Whether report/block functionality should be added next to unblock store submission
- Admin panel, age gate, and mobile bottom-nav layout have not been visually verified in a browser