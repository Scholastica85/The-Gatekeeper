# Vulnerability Audit Report — The Gatekeeper Authentication Codebase

**Auditor:** Elite Security Penetration Tester  
**Scope:** All files under `src/app/api/auth/`, `src/lib/`, `src/middleware.ts`, `src/app/(dashboard)/dashboard/layout.tsx`, `src/app/(dashboard)/dashboard/page.tsx`  
**Methodology:** Manual code review against OWASP Top 10 and common authentication anti-patterns

---

## Table of Contents

1. [Timing Attacks](#1-timing-attacks)
2. [Session Cookie Flags](#2-session-cookie-flags)
3. [CSRF Protection](#3-csrf-protection)
4. [JWT Signing Key Management](#4-jwt-signing-key-management)
5. [Password Complexity Policy](#5-password-complexity-policy)
6. [Rate Limiting](#6-rate-limiting)
7. [Additional Findings](#7-additional-findings)

---

## 1. Timing Attacks

### Severity: Medium

### The Flaw

The login endpoint has a **measurable timing difference** between requests for existing emails and non-existing emails. This creates a timing oracle that allows an attacker to enumerate valid user accounts.

**File:** `src/app/api/auth/login/route.ts`  
**Lines 25–52:**

```ts
const { data: user, error } = await supabase
  .from("users")
  .select("id, name, email, password")
  .eq("email", email)
  .maybeSingle();                    // HTTPS round-trip: ~50–200ms

if (!user) {
  // EARLY EXIT — no bcrypt call
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },
    { status: 401 },
  );
}

const valid = await bcrypt.compare(password, user.password);
// bcrypt.compare: ~250ms — ONLY HAPPENS IF USER EXISTS
```

**How to exploit:**

An attacker sends login requests with known-common passwords ("password123", "qwerty123", etc.) and measures the server response time:

| Scenario | Approximate response time | What it leaks |
|----------|--------------------------|---------------|
| Email does not exist | ~50–200ms (Supabase query only) | The email is not registered |
| Email exists, wrong password | ~300–450ms (Supabase + 250ms bcrypt) | The email IS registered |
| Email exists, correct password | ~300–450ms (same as wrong password) | Cannot distinguish from wrong password |

The attacker scripts 10,000 requests across a range of common emails. Emails that consistently return ~350ms+ are confirmed valid accounts. The attacker now has a user list for targeted phishing or credential-stuffing attacks.

### Why the Current Vague Error Message is Not Enough

The code already returns `"Invalid email or password"` for both cases (line 41 and line 49). This stops a naive attacker who only reads the response body. But a sophisticated attacker ignores the body and **measures wall-clock time**. The timing difference is caused by the `bcrypt.compare()` call — it only runs when the user exists.

### The Fix

Always run `bcrypt.compare()` regardless of whether the user exists. When the email is not found, compare against a **synthetic hash** generated with the same cost factor. This makes the response time constant regardless of email existence.

```ts
// In: src/app/api/auth/login/route.ts, lines 39–52

// Replace the early-exit pattern:
if (!user) {
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },
    { status: 401 },
  );
}

const valid = await bcrypt.compare(password, user.password);
if (!valid) {
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },
    { status: 401 },
  );
}

// With a constant-time pattern:
if (!user) {
  // Generate a synthetic hash with the same cost factor (12)
  // so the bcrypt.compare below always runs for the same duration
  const fakeHash = await bcrypt.hash("dummy-constant-time-value", 12);
  await bcrypt.compare(password, fakeHash);
  // Fall through to the generic error below
} else {
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    // Same error — fall through
  } else {
    // Authentication success — create token, set cookie, redirect
    const token = signToken({ id: user.id, name: user.name, email: user.email });
    const redirectUrl = new URL("/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 7 * 24,
    });
    return response;
  }
}

// Generic error — same path for both "no user" and "wrong password"
return NextResponse.json(
  { error: { _form: ["Invalid email or password"] } },
  { status: 401 },
);
```

**Applied also in:** `src/lib/actions/auth.ts` lines 99–106 (same pattern in Server Actions).

---

## 2. Session Cookie Flags

### Severity: Low

### The Flaw

The session cookie is configured with `secure: process.env.NODE_ENV === "production"`. In a local development environment (`NODE_ENV` not set to `"production"`), the `Secure` flag is **absent**, meaning the cookie is sent over plain HTTP.

**File:** `src/app/api/auth/login/route.ts`  
**Lines 58–64:**

```ts
response.cookies.set("session", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",  // ← absent in dev
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 7 * 24,
});
```

**File:** `src/app/api/auth/logout/route.ts`  
**Lines 6–12 (same pattern):**

```ts
cookieStore.set("session", "", {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",  // ← same
  sameSite: "lax",
  path: "/",
  maxAge: 0,
});
```

**File:** `src/lib/actions/auth.ts`  
**Lines 11–18 (same pattern in Server Actions):**

```ts
const COOKIE_OPTIONS = {
  name: "session" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",  // ← same
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
```

### Why This Matters

In development, developers typically run `http://localhost:3000`. Without the `Secure` flag, the cookie is transmitted in plain text. If a developer:
- Has a rogue browser extension that reads HTTP traffic
- Uses a shared network with packet sniffing (coffee shop, conference Wi-Fi)
- Has a misconfigured reverse proxy that terminates TLS

...the session token can be intercepted.

### The Fix

Set `secure: true` unconditionally. In production with HTTPS, the cookie works correctly. In development with `http://localhost`, modern browsers (Chrome, Firefox, Safari) **still accept the `Secure` cookie** on localhost. This is a deliberate browser exception for local development.

```ts
// In: src/app/api/auth/login/route.ts, line 60
// Change:
secure: process.env.NODE_ENV === "production",
// To:
secure: true,

// In: src/app/api/auth/logout/route.ts, line 8 — same change
secure: true,

// In: src/lib/actions/auth.ts, line 14 — same change
secure: true,
```

**Alternative:** If you want to keep the environment-aware behavior, add `__Secure-` prefix to the cookie name, which forces the browser to require `Secure` regardless:

```ts
response.cookies.set("__Secure-session", token, {
  httpOnly: true,
  secure: true,  // required by the __Secure- prefix
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 7 * 24,
});
```

The `__Secure-` prefix is a browser-enforced guarantee — if a cookie with this prefix does not have the `Secure` flag, the browser **rejects it entirely**. This is the strongest possible signal.

---

## 3. CSRF Protection

### Severity: High

### The Flaw

The **logout endpoint** is a state-changing action (it destroys the user's session) but has **no CSRF protection**. The login and signup endpoints do not need CSRF protection because they do not use cookies for authentication (the cookie is only set *after* successful login/signup). But the logout endpoint reads the cookie to perform its action, and a cross-origin request could trigger it.

**File:** `src/app/api/auth/logout/route.ts`  
**Lines 1–15 (entire file):**

```ts
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set("session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return new NextResponse(null, { status: 302, headers: { Location: "/" } });
}
```

**File:** `src/app/(dashboard)/dashboard/DashboardClient.tsx`  
**Lines 15–19 (the client-side call):**

```ts
const handleLogout = useCallback(async () => {
  const res = await fetch("/api/auth/logout", { method: "POST" });
  if (res.redirected) {
    router.push(res.url);
  }
}, [router]);
```

### Why This Matters

The `SameSite=Lax` cookie flag **does** mitigate CSRF on logout for most cases — the browser will not send the cookie on cross-origin `POST` requests triggered by `<form>` submissions from a different origin. However:

1. **SameSite=Lax is overridable** — Some browsers and older browser versions do not enforce it. Attackers target these long-tail clients.
2. **Subdomain attacks** — If an attacker can inject content on a subdomain (e.g., via a comment widget on `evil.oursite.com`), and the cookie's `Domain` attribute is not set (defaults to the exact origin), the subdomain's JavaScript could still trigger `fetch("/api/auth/logout")` since the path is relative. The cookie would not be sent due to origin mismatch, but the redirect response might still cause damage.
3. **The GET scenario** — Although the endpoint is `POST`, if an attacker finds a way to trigger it via redirect chains or preflight-less requests, the session could be logged out without the user's knowledge. This is a denial-of-service attack on the user's session.

### The Fix

Add a **CSRF token** to the logout flow. The simplest approach for a server-rendered app is the **double-submit cookie pattern** or the **Origin/Referer header check**.

#### Fix A: Origin / Referer Header Validation (Lightweight)

```ts
// In: src/app/api/auth/logout/route.ts

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  const allowedOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
    : "http://localhost:3000";

  // Check that the request came from our own origin
  if (!origin && !referer) {
    return new NextResponse(null, { status: 403 });
  }

  const requestOrigin = origin || referer || "";
  if (!requestOrigin.startsWith(allowedOrigin)) {
    return new NextResponse(null, { status: 403 });
  }

  const cookieStore = await cookies();
  cookieStore.set("session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return new NextResponse(null, { status: 302, headers: { Location: "/" } });
}
```

#### Fix B: CSRF Token (Robust)

For a truly robust solution, generate a CSRF token, store it in a separate non-HttpOnly cookie, and require the client to read it and send it as a header:

```ts
// Server-side: set both a session cookie (HttpOnly) and a CSRF cookie (non-HttpOnly)
// Client-side: read the CSRF cookie, send it as X-CSRF-Token header
// Server-side: verify the header matches the cookie value
```

For the current codebase's level of complexity, **Fix A (Origin/Referer check)** is the pragmatic choice.

---

## 4. JWT Signing Key Exposure

### Severity: Critical (only in production if unset) / Low (in practice)

### The Flaw

**File:** `src/lib/jwt.ts`  
**Line 3:**

```ts
const SECRET = process.env.JWT_SECRET || "fallback-dev-secret";
```

The fallback secret `"fallback-dev-secret"` is a hardcoded string in the source code. If a developer:
- Deploys to production without setting the `JWT_SECRET` environment variable
- Or a production environment somehow has this variable unset at runtime

...the server will sign all JWTs using the string `"fallback-dev-secret"`. This value is:
1. **Publicly visible** in the source code (committed to git)
2. **Extremely weak** (only 20 alphanumeric characters, no entropy)
3. **Identical across all deployments** that forget to set the variable

Any attacker who reads the source code (open-source or leaked) can forge valid JWTs and impersonate any user.

### Why This Matters

With the ability to forge JWTs, an attacker can:
1. Create a JWT with `{ id: "any-uuid", name: "Admin", email: "admin@example.com" }`
2. Sign it with `"fallback-dev-secret"` using any JWT library or website (like jwt.io)
3. Set the forged token as their `session` cookie
4. Access `/dashboard` as any user — the middleware and layout will both verify the JWT and accept it as valid

### Exploit Proof of Concept

```bash
# Using any JWT library:
node -e "
  const jwt = require('jsonwebtoken');
  const token = jwt.sign(
    { id: '00000000-0000-0000-0000-000000000000', name: 'Admin', email: 'admin@example.com' },
    'fallback-dev-secret',
    { expiresIn: '7d' }
  );
  console.log(token);
"
# → eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
# This token is accepted by the server.
```

### The Fix

**File:** `src/lib/jwt.ts`  
**Line 3 — Remove the fallback entirely:**

```ts
const SECRET = process.env.JWT_SECRET;

if (!SECRET) {
  throw new Error(
    "JWT_SECRET is not set. Generate a strong secret with: "
    + "node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  );
}
```

This forces the application to **fail at startup** rather than silently running with a guessable secret. The error message tells the developer exactly how to generate a proper 256-bit secret.

**File:** `src/lib/jwt-edge.ts`  
**Line 23–24 — Already has a safe pattern:**

```ts
const secret = process.env.JWT_SECRET;
if (!secret) return null;
```

The edge middleware already returns `null` (denying access) when `JWT_SECRET` is missing. The Node.js `jwt.ts` file should match this behavior.

---

## 5. Password Complexity Policy

### Severity: Medium

### The Flaw

**File:** `src/lib/validations.ts`  
**Lines 11–14:**

```ts
password: z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters"),
```

The only constraint on passwords is **minimum 8 characters, maximum 128 characters**. There is no requirement for:
- Uppercase letters
- Lowercase letters
- Numbers
- Special characters
- Exclusion of common patterns (e.g., "password123", "qwerty123")

### Why This Matters

Without complexity requirements, users choose weak passwords:

| Password | Length | Meets policy? | Time to crack (GPU cluster) |
|----------|--------|---------------|----------------------------|
| `password` | 8 | Yes | < 1 second |
| `12345678` | 8 | Yes | < 1 second |
| `abcdefgh` | 8 | Yes | < 1 second |
| `My8$kD!q` | 8 | Yes | ~10 million years |

The current policy allows the first three examples but blocks nothing useful. A credential-stuffing attack against the login endpoint will succeed for a significant fraction of users.

### The Fix

**File:** `src/lib/validations.ts` — Strengthen the signup schema:

```ts
export const signupSchema = z.object({
  name: z.string().min(2).max(64),
  email: z.string().email(),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
});
```

**Also update the login schema** — login validation should accept the existing password (already hashed), but the signup schema enforces creation-time:

```ts
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
  // Login schema is intentionally minimal — existing users with old
  // passwords must not be locked out. Complexity is enforced at signup.
});
```

**For UX,** the `src/app/(auth)/signup/page.tsx` already has a password strength bar (lines 9–59). Update it to show which requirements are missing in real time, guiding the user toward a compliant password.

---

## 6. Rate Limiting

### Severity: High

### The Flaw

Neither the login endpoint nor the signup endpoint implements any form of rate limiting. An attacker can send an unlimited number of requests per second.

**File:** `src/app/api/auth/login/route.ts` — No rate limiting anywhere in the 77 lines.  
**File:** `src/app/api/auth/signup/route.ts` — Same.

### Why This Matters

**Login endpoint — brute-force attack:**
- bcrypt takes ~250ms per comparison
- A single-threaded attacker can try ~4 passwords/second
- With a 100-thread botnet: ~400 passwords/second
- Common password lists are ~10,000 entries
- An attacker can try the top 10,000 passwords against a single email in ~25 seconds (with 100 threads)
- Many users choose passwords from the top 1,000 — the attack succeeds faster

**Signup endpoint — account creation abuse:**
- An attacker can create thousands of fake accounts to:
  - Fill the database (no storage limit enforcement on the endpoint)
  - Use the accounts for spam or phishing
  - Perform user enumeration (if the signup response differs for existing emails — which it does: `409 Conflict` with "An account with this email already exists")

### The Fix

Rate limiting should be implemented at two levels: application-level (in the API route) and infrastructure-level (load balancer, WAF, or API gateway).

#### Application-level fix (using an in-memory store):

For a low-complexity addition, add a simple in-memory rate limiter. For production, use a Redis-based store shared across server instances.

```ts
// Create: src/lib/rate-limit.ts

const requestCounts = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const entry = requestCounts.get(key);

  if (!entry || now > entry.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }

  entry.count++;

  if (entry.count > maxRequests) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfter };
  }

  return { allowed: true, retryAfter: 0 };
}

// Periodically clean up old entries to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of requestCounts) {
    if (now > entry.resetAt) {
      requestCounts.delete(key);
    }
  }
}, 60_000);
```

```ts
// In: src/app/api/auth/login/route.ts — add at the top of POST

import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Rate limit by IP address
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";

  const { allowed, retryAfter } = checkRateLimit(
    `login:${ip}`,
    5,        // max 5 attempts
    60_000,   // per 60 seconds
  );

  if (!allowed) {
    return NextResponse.json(
      { error: { _form: [`Too many attempts. Try again in ${retryAfter} seconds.`] } },
      { status: 429 },
    );
  }

  // ... rest of the existing login logic
}
```

```ts
// In: src/app/api/auth/signup/route.ts — same pattern

const { allowed, retryAfter } = checkRateLimit(
  `signup:${ip}`,
  3,        // max 3 signups
  60_000,   // per 60 seconds
);

if (!allowed) {
  return NextResponse.json(
    { error: { _form: [`Too many signup attempts. Try again in ${retryAfter} seconds.`] } },
    { status: 429 },
  );
}
```

**Recommended rate limits:**

| Endpoint | Limit | Window | Rationale |
|----------|-------|--------|-----------|
| Login | 5 attempts | 60 seconds | Prevents brute-force; legitimate users might need 2–3 tries |
| Signup | 3 attempts | 60 seconds | Prevents account creation abuse; a real user signs up once |
| Login (per email) | 10 attempts | 300 seconds | Blocks credential stuffing against a specific account |
| Signup (per IP) | 10 attempts | 3600 seconds | Prevents mass account creation from a single IP |

---

## 7. Additional Findings

### 7.1 `ensureUsersTable` is a No-Op (Low Severity)

**File:** `src/lib/db.ts`  
**Lines 5–6:**

```ts
export async function ensureUsersTable() {
}
```

This function is called at the start of every login and signup. It previously ran `CREATE TABLE IF NOT EXISTS users` to auto-create the schema. Now it does nothing. Both login and signup routes silently succeed even if the `users` table does not exist in Supabase — they will get a `relation "users" does not exist` error from Supabase's REST API, which surfaces as a generic `500 Internal Server Error` to the user. There is no explicit check that the database has the expected schema.

**Recommendation:** Either remove the call to `ensureUsersTable()` from both routes, or have it actually verify the table exists by running a simple query:

```ts
export async function ensureUsersTable() {
  const { error } = await supabase.from("users").select("id").limit(1);
  if (error && error.code === "PGRST116") {
    throw new Error(
      "The 'users' table does not exist in Supabase. "
      + "Create it via the Supabase SQL editor: "
      + "CREATE TABLE users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), ...)"
    );
  }
}
```

### 7.2 The `pg` Dependency is Orphaned (Informational)

**File:** `package.json` — `pg` is still listed as a dependency.  
**File:** `src/types/pg.d.ts` — Type declarations for `pg` still exist.

The `pg` package is no longer imported anywhere in `src/`. It is dead code. Having unused dependencies increases the attack surface (potential vulnerabilities in `pg` would trigger CI/CD scanners unnecessarily).

**Recommendation:** Remove `pg` and `@types/pg` from `package.json`, delete `src/types/pg.d.ts`, and run `npm uninstall pg`.

### 7.3 Signup Route Sets No Cookie (Low Severity, By Design)

**File:** `src/app/api/auth/signup/route.ts`  
**Line 56:**

```ts
return NextResponse.redirect(new URL("/login", request.url));
```

After signup, the user is redirected to `/login` without a session cookie. They must log in before accessing the dashboard. This is **by design** and is a security-positive choice — requiring explicit login after signup enforces a boundary between "account created" and "session active." No fix needed.

### 7.4 The Logout Response Returns a 302 with No Body (Informational)

**File:** `src/app/api/auth/logout/route.ts`  
**Line 14:**

```ts
return new NextResponse(null, { status: 302, headers: { Location: "/" } });
```

The logout endpoint returns a raw `Response` instead of a `NextResponse.redirect()`. This works but is inconsistent with the rest of the codebase (login and signup use `NextResponse.redirect`). The behavior is identical, but the inconsistency could confuse future maintainers.

**Recommendation (cosmetic):**

```ts
return NextResponse.redirect(new URL("/", request.url));
```

---

## Summary

| # | Vulnerability | Severity | File | Lines | Fixed? |
|---|---------------|----------|------|-------|--------|
| 1 | Timing oracle for email enumeration | Medium | `login/route.ts` | 39–52 | ❌ |
| 2 | Missing `Secure` flag in development | Low | `login/route.ts`, `logout/route.ts`, `actions/auth.ts` | 60, 8, 14 | ❌ |
| 3 | No CSRF protection on logout | High | `logout/route.ts` | 1–15 | ❌ |
| 4 | Hardcoded fallback JWT secret | Critical | `jwt.ts` | 3 | ❌ |
| 5 | Weak password complexity policy | Medium | `validations.ts` | 11–14 | ❌ |
| 6 | No rate limiting on login/signup | High | `login/route.ts`, `signup/route.ts` | entire files | ❌ |
| 7.1 | `ensureUsersTable` is a silent no-op | Low | `db.ts` | 5–6 | ❌ |
| 7.2 | Orphaned `pg` dependency | Info | `package.json` | — | ❌ |
| 7.3 | Signup redirects without session | None (by design) | `signup/route.ts` | 56 | ✅ |
| 7.4 | Inconsistent logout response | Info | `logout/route.ts` | 14 | ❌ |

### Critical Priority Fixes (Apply Immediately)

1. **Remove the hardcoded JWT fallback** (`src/lib/jwt.ts:3`) — throw an error if `JWT_SECRET` is missing
2. **Add rate limiting** to login and signup endpoints
3. **Add Origin/Referer CSRF check** to the logout endpoint

### High Priority Fixes (Apply Within 1 Week)

4. **Fix the timing oracle** — always run `bcrypt.compare` with a synthetic hash when the user is not found
5. **Strengthen password complexity** — add uppercase, lowercase, digit, and special character requirements

### Low Priority Fixes (Apply Within 1 Month)

6. Set `secure: true` unconditionally on all cookies
7. Remove orphaned `pg` dependency
8. Make `ensureUsersTable()` actually validate the schema
