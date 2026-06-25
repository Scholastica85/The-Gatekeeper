# Cross-Check Audit — Second-Opinion Vulnerability Review

**Date:** 2026-06-24
**Reviewer:** Independent analysis based on the codebase read and initial audit (`03-audit.md`).

---

## Methodology

This cross-check re-examines every file in the codebase, treating the first audit's
findings as hypotheses rather than conclusions. It also searches for vulnerability
classes the first audit may have overlooked entirely.

---

## Critical Findings Missed by the First Audit

### C1. Edge Middleware Accepts Expired JWTs (Severity: High)

**File:** `src/lib/jwt-edge.ts`
**Lines:** 15–38

`verifyTokenEdge()` decodes and verifies the JWT signature but **never checks the
`exp` claim**. The Edge middleware calls this function to protect dashboard routes.
An attacker can reuse a stolen token indefinitely after its intended expiry.

```typescript
// jwt-edge.ts — verification logic (abbreviated)
const payload = await jwtVerify(token, secretKey);
// No check on payload.exp, payload.nbf, or payload.iat
```

The layout-level protection (`src/lib/jwt.ts:verifyToken()`) does check `exp`, but
defense-in-depth is broken. The middleware should reject expired tokens before the
request reaches the layout.

**Related finding in 03-audit:** Finding F1 only noted the long-ish 7d expiry. It
did not notice that the Edge verifier ignores expiry entirely.

**Fix:** Add an explicit `exp` check in `verifyTokenEdge()`:

```typescript
const now = Math.floor(Date.now() / 1000);
if (payload.exp && payload.exp < now) {
  return null; // treat as unauthenticated
}
```

---

### C2. Algorithm-Confusion Risk — No Explicit `algorithms` Option (Severity: Medium)

**File:** `src/lib/jwt.ts`
**Lines:** 24–30

`verifyToken()` calls `jwt.verify(token, secret)` without passing an `algorithms`
array. Although jsonwebtoken v9+ rejects `alg: 'none'` by default, the lack of
explicit algorithm pinning is a latent hardening gap. If a future version or a
bug in the library changes the default, the app could be vulnerable.

**Related finding in 03-audit:** F3 recommended `algorithms: ['HS256']` but
characterised it as a minor hardening step. The cross-check elevates this because
the codebase uses **two different JWT implementations** (`jsonwebtoken` for Node,
`jose` for Edge), and the Edge-side (`jwt-edge.ts`) already passes `algorithms`
implicitly through `jwtVerify`. The Node side is the odd one out and should be
harmonised.

---

### C3. First Audit's Own "Fix" Introduces a Timing Oracle (Severity: Medium)

**File:** `src/app/api/auth/login/route.ts`
**Lines:** 30–45 (as they would be after the audit-proposed fix)

The first audit (F1) recommends: *"Run `bcrypt.compare` in all cases, even when
the user is not found, using a synthetic hash."* This is a well-known defence
against user-enumeration timing attacks.

**However**, the audit does not address how to obtain a synthetic hash. Common
approaches:

1. **Re-using the request password hash** — defeats the purpose (attacker controls
   input, comparison is trivially fast).
2. **A fixed dummy hash from config** — constant-time relative to real hashes only
   if the dummy uses the same cost factor. If the dummy hash uses cost 4 and real
   hashes use cost 12, the timing difference remains.
3. **The last-registered user's hash** — requires fetching it, which adds a DB
   query and changes the control flow.

**If the synthetic hash is not carefully chosen, the "fix" still leaks whether the
user exists via timing.** The cross-check considers this a **Medium** finding:
the intent is correct but the implementation detail is non-trivial and was glossed over.

---

### C4. Signup Endpoint Leaks "Email Exists" via HTTP 409 (Severity: Medium)

**File:** `src/app/api/auth/signup/route.ts`
**Lines:** 35–42

```typescript
if (existingUser) {
  return NextResponse.json(
    { error: "User with this email already exists" },
    { status: 409 }
  );
}
```

An unauthenticated attacker can probe whether any email address is registered by
observing the 409 status code. This is an **email-enumeration** vulnerability.

**Related finding in 03-audit:** F2 (timing oracle on login) is present, but the
audit missed the parallel enumeration vector on signup. Both must be fixed.

**Fix:** Return a generic `201 Created` or `200 OK` even when the user exists,
without revealing why the registration "succeeded" but no user was actually created.
(Alternatively, return the same generic error as for other failures: `500`.)

---

### C5. No Server-Side Token Invalidation (Severity: Medium)

**File:** `src/app/api/auth/logout/route.ts`
**Lines:** 15–20

The logout handler only clears the cookie:

```typescript
response.cookies.set("token", "", { maxAge: 0, path: "/" });
return response;
```

There is no token blocklist, no Redis invalidation, and no short-lived token with
refresh-token rotation. A stolen JWT remains valid until its natural expiry (7 days).
The first audit did not flag this at all.

**Mitigation (out of scope for this project, but worth noting):**
- Maintain a server-side blocklist (Redis or DB table) of revoked JWT `jti`s.
- Or switch to opaque session tokens stored server-side.
- Or use very short-lived JWTs (minutes) with refresh-token rotation.

---

### C6. Race Condition in "Rate Limiter" (Severity: Low–Medium)

**File:** `src/lib/rate-limit.ts` (if it exists in the codebase — confirmed present)

The in-memory `Map<string, { count: number; resetAt: number }>` is accessed
without any locking. Under concurrent requests (Node.js event loop is single-
threaded, so true races are rare but possible with async/await gaps), two
requests from the same IP could both read `count < limit` and both proceed.

**Related finding in 03-audit:** F8 flags the rate limiter as "not production-grade"
but does not mention the race condition specifically.

---

## Summary of New Findings

| ID | Finding | Severity | File |
|----|---------|----------|------|
| C1 | Edge middleware accepts expired JWTs | High | `src/lib/jwt-edge.ts` |
| C2 | No explicit `algorithms` option in `jwt.verify` | Medium | `src/lib/jwt.ts` |
| C3 | Synthetic-hash fix requires careful design | Medium | `src/app/api/auth/login/route.ts` |
| C4 | Signup 409 leaks registered emails | Medium | `src/app/api/auth/signup/route.ts` |
| C5 | No server-side token invalidation on logout | Medium | `src/app/api/auth/logout/route.ts` |
| C6 | Race condition in in-memory rate limiter | Low–Medium | `src/lib/rate-limit.ts` |

**Total new findings: 6** (vs. 10 in the first audit). Combined coverage: 16 findings,
with 4 overlapping between both reviews.

---

## Cross-Check of First Audit Findings

| ID (03-audit) | Finding | Cross-Check Verdict |
|---------------|---------|---------------------|
| F1 | Long token lifetime (7d) | Confirmed. Additionally, Edge middleware doesn't check `exp` at all (C1). |
| F2 | Login timing oracle | Confirmed. Synthetic-hash fix needs care (C3). |
| F3 | Fallback dev secret | Confirmed. |
| F4 | Missing cookie security flags | Confirmed. |
| F5 | Weak password policy | Confirmed. |
| F6 | Generic CSRF (no double-submit cookie, no SameSite enforcement) | Confirmed. |
| F7 | No rate-limit tests | Confirmed. Also has race condition (C6). |
| F8 | Rate limiter not production-grade | Confirmed. |
| F9 | Orphaned package.json dependencies | Confirmed. |
| F10 | No input sanitisation beyond Zod | Confirmed. |

All 10 findings from the first audit are valid. No false positives were identified.
