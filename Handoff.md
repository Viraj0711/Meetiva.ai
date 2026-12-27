# Handoff.md — Session Record (2026-12-27)

Everything done in this session: audit verification, implemented fixes, the new team-invitation
flow, every decision/Q&A, and the pending requirements that are **specified but not yet built**.
Working tree is **uncommitted** — review with `git diff`, commit when satisfied.

---

## 0. Session summary

1. Verified all 20 claims in `c:\Users\viraj\Downloads\PonyTail_Review.md` against the code.
2. Implemented fixes for everything except #18 (skipped by decision) and #1 (secret rotation —
   an ops task, not code).
3. Built the first half of a redesigned team-invitation flow (email + auto-join on register).
4. Collected product decisions for the second half (seats, tiered approval, notifications,
   celebration popup) — **these are NOT implemented yet; see §6.**

---

## 1. Audit verification results (all 20 claims)

| # | Claim | Verdict | Key evidence / correction |
|---|-------|---------|---------------------------|
| 1 | Live keys in git history | **PARTIAL** | `JWT_SECRET` WAS committed (`1a65802` → removed `754392c`, values `dev-secret…`/`momentum-j…`). **GROQ key `gsk_21VGQg` was NOT in history** — `git log -S` across all refs: 0 hits, only `gsk_your-g…` README placeholders. Current `backend/.env` (real key line 18) is gitignored (`.gitignore:18`). |
| 2 | Reassign routes lack ownership check | **VERIFIED** → fixed by deletion | organizations.ts:841-889 had `authenticate` only; meetings.ts:950-953 shows the correct pattern. |
| 3 | Org boundaries half-enforced | **VERIFIED** | `requireOrgAccess` manager branch was a bare `next()` ("check done at route level" — no route did it); `canManageProject` admin branch returned `true` with no org compare; `projects.ts`/`invites.ts` imported `requireOrgAccess` but never called it. |
| 4 | Invite returns temp password to inviter | **VERIFIED** | teams.ts:456-459 created the User at invite time; :511-518 returned `temporaryCredentials.temporaryPassword`. |
| 5 | Credential reset can target privileged accounts | **VERIFIED** | teams.ts:904/917 only checked team roles; no `orgRole`/`accountType` check; plaintext returned. |
| 6 | Reprocess deletes tasks before LLM | **PARTIAL (order wrong)** | LLM ran FIRST (:513), `deleteMany` after (:555). LLM timeout did NOT destroy tasks. Real bug: post-delete write failure left `failed` status + zero tasks, non-atomic. |
| 7 | Check-then-write races | **VERIFIED** | All four spots; organizations.ts:495-496 incremented with NO check despite its comment. Path nit: `lib/subscription.ts`, not `services/`. |
| 8 | Three 401 bugs | **PARTIAL** | (a) VERIFIED — only `/auth/refresh` excluded, failed login triggered refresh; (b) **REFUTED** — the retry queue IS drained on both success and failure paths, no hang; (c) PARTIAL — raw fetches are `pages/MeetingDetail.tsx` & `pages/Upload.tsx` (not `pages/dashboard/`), both checked `ok`, but MeetingDetail failed silently. |
| 9 | Refresh rotation logs out concurrent tabs | **VERIFIED** | auth.ts:202-203 hard `deleteOne`, no grace/reuse detection. |
| 10 | PENDING members see whole team | **VERIFIED** | workspace.ts:17 no status filter; teams.ts:398 roster neither; chat endpoints did check (teams.ts:303). |
| 11 | Manager can demote LEAD / rewrite accounts | **VERIFIED** | Guard covered MANAGER+self only; profile edit wrote global `User.email` with no org/uniqueness check. |
| 12 | forcePasswordChange dead control | **VERIFIED** | Gate imported nowhere; router.tsx had no check; backend set/returned the flag correctly. |
| 13 | AI proxy leaks raw + client-picked model | **VERIFIED** | ai.ts `raw: result`, no model whitelist, no timeout. Mitigation existed: uploadLimiter 20/hr. |
| 14 | Deadline reminders logged, never sent | **VERIFIED** | deadlineNotifier.ts:48-52 only `log.info`; no transport in file. |
| 15 | Status sync overwrites explicit status | **VERIFIED** | PATCH wrote at :961, sync `$set` unconditionally at :963. |
| 16 | Admin localStorage + hardcoded seed admin | **VERIFIED** | admin/src/lib/api.ts:14; seed-admin.ts:11-15 `admin123` + super_admin. |
| 17 | Minutes page N+1 (51 requests) | **VERIFIED** | Minutes.tsx:61-73 + `apiLimiter` 60/min (rateLimiters.ts:42-47). |
| 18 | ~6,700 lines dead code | **MOSTLY VERIFIED → SKIPPED by decision** | frontend_new (44 tracked files, 0 refs), ProtectedRoute.tsx, meetingSlice.ts, ForcePasswordChangeGate, `requireOrganization`/`canManageTeam` exports, unused `requireOrgAccess` imports all confirmed. Nit: `assignManagerSchema` is NOT dead (projects.ts:32, used). **User: frontend_new is the prototype for the new frontend design — do not delete.** |
| 19 | Copy-paste blocks | **VERIFIED** | ~10 membership→role blocks in teams.ts; `getAcceptedMembership` existed but unused by roster; grok/cerebras near-identical. |
| 20 | Small leftovers | **VERIFIED** | `Math.random()` OTP, per-request team re-fetch, 2 debug logs, broken `test:e2e`, false "No CI" line in AGENTS.md. |

### Root causes identified
1. **Authorization deferred but never done** — middleware said "check at route level"; no route did it → #2, #3.
2. **Non-atomic check-then-write** on every quota → #7.
3. **Account lifecycle tied to invitation flows** returning plaintext to the requester, not the subject → #4, #5, #11.
4. **Flags/gates defined but never wired** (forcePasswordChange, SMTP branch, getAcceptedMembership) → #12, #14, #10.
5. **Order-of-operations without transactions** → #6, #15.

---

## 2. Fixes implemented (all verified green)

### Backend
| Fix | File(s) | What |
|-----|---------|------|
| #2 | `organizations.ts` | Both reassign routes **deleted** (dead code + IDOR; no callers anywhere; disposition flows handle reassignment). Unused `Meeting`/`ActionItem` imports removed. |
| #3 | `middleware/authorizeOrg.ts`, `routes/projects.ts`, `routes/organizations.ts` | `requireOrgAccess`: one shared org-comparison block for admin **and** manager. `canManageProject`: loads project, requires `project.organizationId === userOrg.organizationId` (super_admin bypasses; admin without org → false). assign-manager: requester-org check. Disposition: `removedUserId` must be a valid ObjectId belonging to `:id`'s org. Unused `requireOrgAccess` imports removed (projects.ts, invites.ts). |
| #5 | `routes/teams.ts` | Credential reset: loads target with `orgRole accountType`; refuses if `orgRole` set or `accountType === 'corporate'`. |
| #6 | `routes/meetings.ts` | Task replacement inverted: `insertMany` new first → `deleteMany` old with `_id: { $nin: insertedIds }`. Failure leaves old list intact. |
| #7 | `lib/subscription.ts`, `routes/meetings.ts`, `routes/organizations.ts`, `routes/invites.ts` | `checkMeetingCredits` now **claims atomically** (conditional `$lt` + `$inc`); new `refundMeetingCredit`. Call sites: refund on failed `Meeting.create` (upload + create routes) and on upload step-3 failure; late `incrementMeetingCount` calls removed. Provision / add-admin (new missing check added) / both invite-accept routes: atomic seat claims with refund-on-failure. Invite `usedBy` claimed via conditional `findOneAndUpdate` (register route claims invite first with placeholder id, binds real id after `User.create`). |
| #9 | `routes/auth.ts` | Rotation keeps old token 30 s: `updateOne({tokenHash}, {expiresAt: now+30s})` instead of `deleteOne`. Comment carries `shortcut:` note (upgrade to token-family reuse detection if theft becomes a concern). |
| #10 | `routes/workspace.ts`, `routes/teams.ts` | Overview: `status: 'ACCEPTED'` on both queries. Roster: requester must be ACCEPTED (listing still shows PENDING members for the approval UI). |
| #11 | `routes/teams.ts` | Role change: only LEAD may demote a LEAD or promote to LEAD. Profile edit: target must be same-org; email change = LEAD-only + uniqueness check (409 on collision). |
| #13 | `routes/ai.ts` | `raw` dropped; model allowlisted (env default + hardcoded default, else fallback); `AbortSignal.timeout(60000)`; grok/cerebras merged into one shared handler. |
| #14 | `jobs/deadlineNotifier.ts` | Real nodemailer sends (transport from `SMTP_*`, `EMAIL_FROM`), per-send try/catch, truthful logs (`Deadline reminder sent` / `log.warn`). In-app `Notification.insertMany` unchanged. |
| #15 | `services/meetingStatus.ts`, `routes/meetings.ts` | Sync skips unless current status is `pending`/`completed`; PATCH skips sync when `status` set explicitly. |
| #16 | `scripts/seed-admin.ts`, `.env.example` | Reads `ADMIN_EMAIL`/`ADMIN_PASSWORD` from env, `exit(1)` before any DB write if missing; hardcoded creds removed; password no longer logged. |
| #19 | `lib/scopeFilter.ts` (new), `routes/meetings.ts`, `routes/actionItems.ts`, `routes/ai.ts` | Shared `getTeamScopedFilter(req, teamId, {orgAdminScope})` replaces both filter copies. **Preserves the historical drift**: meetings get the org-admin branch, tasks don't (flag documents it). AI handler merged (above). **`requireTeamRole` extraction in teams.ts deliberately SKIPPED** — per-endpoint messages + differing status checks make a shared helper lossy or parameter-heavy. |
| #20 | `routes/auth.ts`, `routes/meetings.ts`, `services/groqAnalyzer.ts`, `backend/package.json`, `AGENTS.md` | OTP → `crypto.randomInt(100000, 1000000)`; 2 debug `console.log`s removed; dead `test:e2e` script removed (no e2e file exists); AGENTS.md CI line corrected (CI.yml + codeql.yml exist). |
| — | `routes/auth.ts` | `/auth/refresh` response now includes `forcePasswordChange` (gap found by frontend agent; AuthInitializer spreads refresh `user` straight into Redux). |

### Frontend / Admin
| Fix | File(s) | What |
|-----|---------|------|
| #8 | `services/api.client.ts`, `pages/Upload.tsx`, `pages/MeetingDetail.tsx` | 401-refresh branch excludes `/auth/login`, `/auth/register`, `/auth/password-reset` (not `/auth/forgot` — doesn't exist). Upload process → `apiClient.post` (mid-session 401 refreshes). MeetingDetail export keeps raw fetch (apiClient is JSON-only) but toasts failures via Redux `addToast` (the toast system that actually renders). Refresh queue untouched — it works. |
| #12 | `router.tsx` | Inline ProtectedRoute redirects `user.forcePasswordChange` → `/dashboard/profile`. |
| #16 | `admin/src/lib/api.ts`, `admin/src/App.tsx` | Admin token → module-level memory; `restoreSession()` via `POST /auth/refresh` with `credentials: "include"` (was missing — cookies were never sent, so no refresh cookie was ever issued); legacy `admin_token` purged; `authReady` gate in App. **Existing admin sessions need one re-login after deploy.** |
| #17 | `pages/dashboard/Minutes.tsx` | `slice(0, 10)` + required `shortcut:` comment (replace with one backend endpoint later). |
| #4 (fe) | `pages/TeamsAdmin.tsx`, `services/teams.service.ts` | `temporaryCredentials` removed from type + invite-success branch; modal copy rewritten (invite, not "create account"). Reset-credentials display (line ~197) untouched — flow unchanged. |

### New team-invitation flow (built this session, first half)
| Piece | File(s) | What |
|-------|---------|------|
| Email template | `backend/src/lib/emailTemplates.ts` | New `teamInvitation(teamName, acceptUrl)` → `{subject, text, html}`, brand-styled, "Accept invitation" button, HTML-escapes team name. |
| Send on invite | `backend/src/routes/teams.ts` | After `TeamInvitation.create`: fetch team name, build `${FRONTEND_APP_URL\|\|'http://localhost:8000'}/register?invitation=<id>&email=<email>`, send via new local `sendTeamInvitationEmail` (inline nodemailer transport, same pattern as auth.ts/deadlineNotifier.ts). Non-blocking: warn on missing SMTP, catch + `log.warn` on failure. |
| Auto-join on register | `backend/src/routes/auth.ts` | After `User.create`: find all PENDING unexpired `TeamInvitation`s for that email → create `TeamMember` `status:'PENDING'` (role from invitation, `invitedBy`, `invitedAt`) if not already a member → mark invitation `ACCEPTED`. Non-blocking (failure leaves invitation PENDING). **No subscription check here** (new accounts are FREE — enforcing the old accept-time gate would make the flow never fire). |
| Register prefill | `frontend/src/pages/auth/RegisterEnhanced.tsx` | `?email=` skips the account-type chooser (lands on `individual` step) and prefills the email. |
| Copy | `frontend/src/pages/TeamsAdmin.tsx` | "An invitation email with an accept link is sent — the invitee registers themselves, then waits for your approval." |

---

## 3. Decisions & Q&A record (all answers from this session)

**Q1 — Fix scope?**
> "#18 is stale, frontend_new is a prototype for the new frontend design. Skip that and fix the rest."
> Deadline email (#14): **"Wire real email sending"** (SMTP branch made real, not deleted).

**Q2 — How does the new user log in if no password is shown?** (my explanation + your flow spec)
> Your answer: "So the flow should be like -> Lead invites someone, only a TeamInvitation record is created nothing else, the invitee receives an invitation email with an accept button that redirects the invitee to the registration page. Then He registers like a normal user but as he was invited to join, he becomes a member of that organization's particular team."

**Q3 — Three product decisions (answers verbatim):**
1. **Seat accounting:** *"Claim + link user to org (Recommended)"* — on approval of a pending member whose team belongs to an org (team → project → organizationId): atomically claim a seat (approval fails with "no seats left" if full) **AND** set the user's `organizationId` + `accountType='corporate'` so the recount endpoint counts them. Personal/project-less teams unaffected.
2. **Tiered approval:** *"Build it now"* — extend team invites to LEAD/MANAGER roles and make approve tiered: **lead approves members, manager approves leads, admin approves managers.**
3. **Celebration popup timing:** *"If the user is approved by the lead, manager, or admin, their membership is automatically upgraded to Team. This is the same for both registered and non-registered users. So the popup should appear when they are approved by lead, manager, or admin."* → The "You're now a part of `<Team>`" popup fires **on approval**, for both user types.

---

## 4. Your three requirements (from the last message) — status

### ✅ Done (part of §2's invitation flow)
- Invite creates only a `TeamInvitation` (no account, no password).
- Unregistered email → registration-link email → register page prefilled → auto-joins team as PENDING → lead approval.

### ❌ Requirement 1 — Seats + tiered approval (SPEC'D, NOT BUILT)
- **Seat at approval:** in the approve endpoint, when the team has an org (`team.projectId → project.organizationId`): atomic `findOneAndUpdate({_id: org, seatsUsed: {$lt: seatLimit}}, {$inc: {seatsUsed: 1}})` → on null return 403 `SEAT_LIMIT_REACHED`; on success also set the approved user's `organizationId` + `accountType: 'corporate'` (+ `hasEnterpriseProfile`/`activeProfile`? — decide, org-invite accept sets those). Refund seat if the user update fails. Personal teams (no project) skip all of this. NOTE: `seats/recount` (organizations.ts:338) recomputes from `User.countDocuments({organizationId, accountType:'corporate', isRemoved:false})` — linking the user is what keeps recount consistent with claims.
- **Tiered approval:** invite route currently hardcodes `role: 'MEMBER'` and requires requester LEAD (teams.ts:~447). Extend: allow inviting LEAD/MANAGER roles, and approve endpoint must check tier: target MEMBER → approver LEAD; target LEAD → approver MANAGER (of that team); target MANAGER → approver org ADMIN. (Today: approve = LEAD-only, target must be PENDING — teams.ts:596-651.)
- Roles model: `TeamMember.role ∈ {LEAD, MANAGER, MEMBER}`; `TeamInvitation.role` enum already includes `'MANAGER','LEAD','MEMBER'` (model line 20) — schema ready.

### ❌ Requirement 2 — Email branching + notifications + decline (SPEC'D, NOT BUILT)
- **Branch the invite email on registration status** (invite route already fetches `user`):
  - Not registered → `/register?invitation=…&email=…` (**done**).
  - Registered → `/login?invitation=…`; after login is validated, **auto-accept** the invitation (frontend: LoginEnhanced reads param → calls existing `acceptInvitation` API → toast; handle "already logged in" case too).
- **In-app notification for registered users** on invite, with **Accept** and **Decline** buttons:
  - Create `Notification` at invite time (model: `type: 'SYSTEM'`, title/message; **needs an optional `teamInvitationId` field** — buttons must know which invitation).
  - Navbar dropdown (`frontend/src/components/layout/Navbar.tsx`, list + markRead exist) → render Accept/Decline for invitation notifications → call accept / decline APIs.
  - **Decline endpoint does not exist** — add `POST /teams/invitations/:invitationId/decline`; `TeamInvitation.status` enum is `['PENDING','ACCEPTED','REVOKED','EXPIRED']` (model line 26) — add `'DECLINED'` (schema edit) or reuse `REVOKED`.
  - Existing endpoints: `POST /teams/invitations/:invitationId/accept` (teams.ts:556, verifies email match at :579), `GET /teams/pending/invitations` (teams.ts:~524). Frontend service fns exist but **nothing calls them** (`teams.service.ts:188-198`).

### ⏳ Requirement 3 — SMTP
- Configured in env; **you still need to test end-to-end** (invite → email lands → button works).

### Celebration popup (per Q3 answer #3)
- Fire **on approval**, both user types. Approval is asynchronous (approver acts elsewhere), so the approved user will realistically see it via: in-app notification (approve endpoint already creates `Notification` "Team membership approved", teams.ts:633) and/or a toast on next dashboard load. Design the exact trigger when building (options: toast on notification-fetch matching type, or a one-shot flag returned by `/auth/me` or workspace overview).

---

## 5. Verification status

**Automated (all green, re-run after any change):**
```bash
cd backend  && npx tsc --noEmit                       # ✅
cd backend  && npx tsx src/tests/mongoose-models.test.ts  # ✅ 57/57 (incl. new "5 of 8 concurrent claims" race test)
cd frontend && npm run type-check && npm run lint      # ✅ 0 errors, 4 pre-existing warnings (max 15)
cd frontend && npm test                               # ✅ 6 suites / 37 tests
cd admin    && npm run type-check                     # ✅
```
- Frontend lint warnings are pre-existing (Navbar, InviteLanding, TeamReport).
- `frontend_new/` modifications in `git status` are **the user's own prototype work — untouched by this session.**
- No CI blockers expected: gitleaks (no secrets added), typechecks, tests.

**Manual test checklist (pending):**
- [ ] SMTP: invite a fresh email → email arrives → button lands on register with email prefilled → register → lead sees PENDING member → approve → member in.
- [ ] Wrong password on login shows "Invalid email or password" (not "Refresh failed").
- [ ] Reprocess a meeting with an LLM failure → old tasks survive.
- [ ] Team invite response has no `temporaryCredentials`.
- [ ] Org at seat limit → provision/add-admin/approve return 403 `SEAT_LIMIT_REACHED`.
- [ ] Admin panel: re-login once, then reload survives via refresh cookie.

---

## 6. Risks, follow-ups, known gaps

**Urgent, not code:**
- **Rotate the GROQ key and `JWT_SECRET` anyway** — the old JWT secret remains readable in git history regardless of code fixes; treat the current `.env` GROQ key as leaked. History purge (`git filter-repo`) only if the repo goes/ is public.

**Known gaps (pre-existing or deliberately deferred):**
- Team-invite **accept UI did not exist before this session** (service fns uncalled) — being fixed by Requirement 2's work; until then, registered-user acceptance is API-only, and existing-user invite emails currently link to `/register` (they'll hit "Email already registered" — the Requirement 2 branching fixes this).
- Old accept-time **subscription gate** (`requireSubscription` at teams.ts:584) does not apply to register auto-join; approval never checked subscription either. If you want "lead can only approve subscribed members," add a one-line guard in approve — **not added** (would block FREE-default registrants).
- **sonner `<Toaster/>` is never mounted** anywhere in `frontend/src` — 4 pages import `toast` from sonner and render nothing. Redux `addToast` (ToastProvider) is the working system. Pre-existing; not fixed.
- **actionItems filter has no org-admin branch** (meetings does) — preserved deliberately behind `orgAdminScope` flag in `lib/scopeFilter.ts`; if org admins should see org tasks, flip the flag at the call site.
- ai.ts timeout surfaces as generic 500 via errorHandler, not 504 (noted by agent, not fixed — audit only asked for a timeout).
- `.env.example`: `ADMIN_EMAIL` name now reused by `db:seed:admin` AND the set-tier feature (semantic coupling, flagged).
- Production admin panel needs its origin in `CORS_ORIGIN` and same-site deployment or the refresh cookie won't be sent (SameSite=Lax).
- `requireTeamRole` dedup in teams.ts skipped (see §2 #19).
- Org-provision/add-admin still hand temp passwords to the admin (different flow from team invites; unchanged — no requirement covered it).

---

## 7. Files touched this session (uncommitted)

**Backend:** `middleware/authorizeOrg.ts`, `lib/subscription.ts`, `lib/scopeFilter.ts` *(new)*,
`lib/emailTemplates.ts`, `routes/{organizations,projects,invites,meetings,teams,workspace,auth,actionItems,ai}.ts`,
`services/{meetingStatus,groqAnalyzer}.ts`, `jobs/deadlineNotifier.ts`, `scripts/seed-admin.ts`,
`tests/mongoose-models.test.ts`, `backend/package.json`, `backend/.env.example`

**Frontend:** `services/{api.client,teams.service}.ts`, `pages/{MeetingDetail,Upload,TeamsAdmin}.tsx`,
`pages/auth/RegisterEnhanced.tsx`, `pages/dashboard/Minutes.tsx`, `router.tsx`

**Admin:** `admin/src/lib/api.ts`, `admin/src/App.tsx`

**Docs:** `AGENTS.md` (CI line)

**Not touched:** `frontend_new/**` (your prototype), `shared/**`.

**Agents used:** 4 read-only verification agents (claims 1/18/20, 2-5/11, 6/7/9/10/14/15, 8/12/13/16/17),
2 implementation agents (backend-misc: ai/status/deadline/seed/leftovers; frontend: 401/router/minutes/admin-token/invite-copy).
All edits were diff-reviewed and type-check/lint/test-verified by the main session.
