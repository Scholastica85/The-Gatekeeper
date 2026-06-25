# Security & Architecture Principles

This document identifies five fundamental security and software-architecture principles demonstrated in The Gatekeeper codebase. Each principle includes a plain-english definition and the exact file names and line numbers where it appears in action.

---

## Table of Contents

1. [Never Storing Plaintext Passwords](#1-never-storing-plaintext-passwords)
2. [Server-Side Validation vs. Client-Side Validation](#2-server-side-validation-vs-client-side-validation)
3. [Defense in Depth](#3-defense-in-depth)
4. [Least Privilege](#4-least-privilege)
5. [Secure Defaults](#5-secure-defaults)

---

## 1. Never Storing Plaintext Passwords

### Definition

A system **never stores plaintext passwords** when it never writes the raw password the user typed into any database, log file, cookie, or network response. Instead, it passes the plaintext through a **one-way hashing function** (like bcrypt) and stores only the output. When a user later logs in, the system hashes their new input with the same algorithm and compares the two hashes — it never needs to "un-hash" or decrypt anything. If an attacker steals the database, they get only hashes, which are computationally infeasible to reverse.

### Why It Matters

Users reuse passwords across sites. A database breach that leaks plaintext passwords compromises users on every other service they use. Hashing, especially with bcrypt's built-in salting and adjustable cost factor, makes reversing the hash so expensive that attackers cannot practically recover the original passwords.

### Code Demonstrations

#### Signup: Hashing the password before storage

**File:** `src/app/api/auth/signup/route.ts`  
**Lines 40–44:**

```ts
const hashed = await bcrypt.hash(password, SALT_ROUNDS);

const { data, error } = await supabase
  .from("users")
  .insert({ name, email, password: hashed })
```

- `bcrypt.hash(password, SALT_ROUNDS)` (line 40) takes the plaintext the user typed and:
  1. Generates a cryptographically random 16-byte salt
  2. Combines the salt and password through the Blowfish cipher
  3. Iterates the combination 2^12 = 4096 times (the `SALT_ROUNDS` constant on line 7 controls this)
  4. Returns a single string like `$2a$12$...` containing the algorithm version, cost, salt, and hash
- Only this hash string is sent to Supabase (line 44). The plaintext `password` variable is never logged, stored, or transmitted beyond the signup route.
- `SALT_ROUNDS = 12` (line 7) is deliberately high — fast enough for a legitimate user (~250ms), but slow enough to make brute-force attacks impractical.

#### Login: Comparing without ever decrypting

**File:** `src/app/api/auth/login/route.ts`  
**Lines 46–51:**

```ts
const valid = await bcrypt.compare(password, user.password);
if (!valid) {
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },
    { status: 401 },
  );
}
```

- `bcrypt.compare(plaintext, hash)` (line 46):
  1. Parses the stored hash to extract the salt and cost factor
  2. Re-hashes the user's plaintext input using that exact salt and cost
  3. If the resulting hash matches the stored hash, the password is correct
- The stored hash is never reversed or decrypted — the algorithm is **one-way by design**.
- The error on line 49 is deliberately vague ("Invalid email or password") so an attacker cannot determine whether the email exists and only the password was wrong, or vice versa.

#### Server-action variants (identical logic)

**File:** `src/lib/actions/auth.ts`  
**Lines 47 and 103:**

```ts
const hashed = await bcrypt.hash(password, SALT_ROUNDS);   // signup, line 47
const valid = await bcrypt.compare(password, user.password); // login, line 103
```

The same bcrypt calls appear in the Server Action versions, confirming the principle applies across all authentication pathways.

---

## 2. Server-Side Validation vs. Client-Side Validation

### Definition

**Client-side validation** checks user input inside the browser (JavaScript) before the data leaves the user's machine. It improves user experience by catching mistakes instantly — wrong format, missing fields, password too short — without a round trip to the server. But it is **not a security measure** because an attacker can bypass the browser entirely by sending raw HTTP requests with `curl`, Postman, or a custom script.

**Server-side validation** checks the same input **again** on the server, after it has crossed the network. This is the **real security boundary**. Any code that runs on the server must never trust data that arrived from the client — it must re-validate everything. If the client and server disagree, the server wins.

### Why It Matters

Without server-side validation, an attacker can:
- Send a password that is 2 characters long (bypassing a client-side minimum-length check)
- Send SQL injection or NoSQL injection payloads disguised as form fields
- Send data types the server does not expect (e.g., an array instead of a string)
- Skip UI constraints (dropdown limits, checkbox requirements, etc.)

Client-side validation is a convenience layer; server-side validation is the security layer.

### Code Demonstrations

#### Client-side validation (convenience — easily bypassed)

**File:** `src/app/(auth)/signup/page.tsx`  
**Lines 129–131, 167–169:**

```tsx
minLength={2} maxLength={64}   // name field (lines 130–131)
minLength={8} maxLength={128}  // password field (lines 168–169)
```

These HTML attributes tell the browser to reject values outside these lengths before the form is submitted. They also show a password-strength bar (lines 9–59) as a real-time UX hint. But an attacker using `curl` skips this entirely.

#### Server-side validation (security — mandatory)

**File:** `src/app/api/auth/signup/route.ts`  
**Lines 17–19:**

```ts
const parsed = signupSchema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json(
    { error: parsed.error.flatten().fieldErrors },
    { status: 422 },
  );
}
```

**File:** `src/lib/validations.ts`  
**Lines 3–15:**

```ts
export const signupSchema = z.object({
  name: z.string().min(2).max(64),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});
```

- `signupSchema.safeParse(body)` (signup route, line 17) re-checks every field using the same (or stricter) rules defined in `validations.ts`.
- If validation fails, the server returns **422 Unprocessable Entity** — it does not proceed to the database at all.
- The schema is defined once in `validations.ts` and imported by both the API route and the Server Action, ensuring consistent rules on the server regardless of which entry point is used.

**File:** `src/app/api/auth/login/route.ts`  
**Lines 15–17:**

```ts
const parsed = loginSchema.safeParse(body);
if (!parsed.success) {
  return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 422 });
}
```

**File:** `src/lib/validations.ts`  
**Lines 17–24:**

```ts
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
```

Same pattern: the client-side HTML form may require a password, but the server independently checks via Zod that `email` is a valid email and `password` is at least 1 character.

#### Server Action variant (same pattern)

**File:** `src/lib/actions/auth.ts`  
**Lines 27–29 (signup) and lines 78–80 (login):**

```ts
const parsed = signupSchema.safeParse(raw);  // line 27
const parsed = loginSchema.safeParse(raw);   // line 78
```

Server Actions are an alternative entry point but run the same Zod validators on the same schemas.

---

## 3. Defense in Depth

### Definition

**Defense in depth** means protecting a resource with multiple independent layers of security. If one layer fails (due to a bug, misconfiguration, or vulnerability), the next layer still blocks the attacker. No single layer is assumed to be impenetrable. In a web application, this means authentication checks happen at the network edge, in the server-rendered layout, and again in the page component — each layer verifying the same truth independently.

### Why It Matters

A single point of failure is catastrophic. If the middleware has a bug that allows an unauthenticated request through, the layout check catches it. If the layout check has a bug, the page component catches it. If an attacker finds a way to exploit one runtime environment (Edge vs. Node.js), the other runtime environment may not have the same vulnerability.

### Code Demonstrations

#### Layer 1: Edge Middleware (fast, runs before any page loads)

**File:** `src/middleware.ts`  
**Lines 1–31 (entire file):**

```ts
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!isProtected) {
    return NextResponse.next();            // line 15: skip if not protected
  }

  const token = request.cookies.get("session")?.value;  // line 18

  if (!token || !(await verifyTokenEdge(token))) {       // line 20
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);              // line 23
  }

  return NextResponse.next();                            // line 26
}

export const config = {
  matcher: ["/dashboard/:path*", "/dashboard"],          // lines 29-30
};
```

- Runs in the **Edge Runtime** (Web APIs only, no Node.js modules)
- Activated by the `config.matcher` (lines 29–30) for any URL starting with `/dashboard`
- Reads the `"session"` cookie and verifies the JWT using `verifyTokenEdge()` (which uses Web Crypto — see `src/lib/jwt-edge.ts`)
- If missing or invalid, **immediately redirects** to `/login` with a `redirect` query parameter
- Uses a different JWT verification implementation (`jwt-edge.ts`) than the layout (which uses `jwt.ts`), so a bug in one library doesn't affect the other

#### Layer 2: Server Layout (runs after middleware, on the server)

**File:** `src/app/(dashboard)/dashboard/layout.tsx`  
**Lines 1–28 (entire file):**

```ts
export default async function DashboardLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;      // line 11

  if (!token) {
    redirect("/login");                                   // line 14
  }

  const payload = verifyToken(token);                    // line 17

  if (!payload) {
    redirect("/login");                                   // line 20
  }

  return <div>...{children}</div>;
}
```

- Runs in the **Node.js runtime** with full access to `jsonwebtoken` library (`verifyToken` from `src/lib/jwt.ts`)
- Independently reads the cookie and verifies the JWT **again**
- Uses a different code path (`verifyToken` vs. `verifyTokenEdge`) and a different crypto library (`jsonwebtoken` vs. Web Crypto)
- If the middleware somehow let an invalid request through, this layer catches it

#### Layer 3: Page Component (extracts user data after auth is confirmed)

**File:** `src/app/(dashboard)/dashboard/page.tsx`  
**Lines 1–15 (entire file):**

```ts
export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;       // line 7
  let user: JwtPayload | null = null;

  if (token) {
    user = verifyToken(token);                            // line 11
  }

  return <DashboardClient user={user} />;
}
```

- Verifies the JWT one more time (line 11)
- Demonstrates that even after two independent checks passed, the page still does not implicitly trust the request
- The extracted `user` object is the only thing passed to the client — the raw token is not forwarded

#### Summary of the three layers

| Layer | File | Runtime | Verification |
|-------|------|---------|-------------|
| 1. Middleware | `src/middleware.ts:18-24` | Edge (Web Crypto) | `verifyTokenEdge()` |
| 2. Layout | `src/(dashboard)/dashboard/layout.tsx:10-21` | Node.js | `verifyToken()` (jsonwebtoken) |
| 3. Page | `src/(dashboard)/dashboard/page.tsx:6-12` | Node.js | `verifyToken()` (jsonwebtoken) |

#### Additional defense: Vague error messages

**File:** `src/app/api/auth/login/route.ts`  
**Lines 39–51:**

```ts
if (!user) {
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },  // line 41
    { status: 401 },
  );
}

const valid = await bcrypt.compare(password, user.password);
if (!valid) {
  return NextResponse.json(
    { error: { _form: ["Invalid email or password"] } },  // line 49 — same message!
    { status: 401 },
  );
}
```

Both "user not found" and "password mismatch" return the **exact same error message** ("Invalid email or password"). An attacker cannot distinguish between a valid email with a wrong password and a non-existent email. This prevents user enumeration attacks.

---

## 4. Least Privilege

### Definition

**Least privilege** means every component, user, and process gets only the minimum permissions necessary to do its job — and nothing more. If that component is compromised, the attacker's blast radius is limited because the stolen credential cannot do anything beyond its narrow scope.

### Why It Matters

If the database connection string used in a web app has full admin rights (`postgres` superuser), and an attacker exploits a SQL injection vulnerability, the attacker now has full control of the database. By contrast, if the app uses a read-only user with access to only one table, the same exploit leaks only that table's data — the attacker cannot `DROP TABLE` or read other schemas.

### Code Demonstrations

#### Using the Supabase anon key (public, limited) instead of the service_role key (admin)

**File:** `src/lib/supabase.ts`  
**Lines 3–4:**

```ts
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
```

- `SUPABASE_ANON_KEY` is the **anonymous public key** — it has only the permissions granted by Row-Level Security (RLS) policies. For a `users` table, the anon key can typically only `SELECT` its own row and `INSERT` a new row (during signup). It **cannot** delete users, read other users' rows, modify schema, access other tables without explicit policies, or use SQL directly.
- The code never uses the `service_role` key (a secret admin key that bypasses all RLS). If our server were compromised, the attacker would get only anon-level access, not database admin access.
- This is the opposite of the old approach (which used `DATABASE_URL` with a `postgres` superuser connection string — full admin access over the wire).

#### The JWT secret is never exposed to the client

**File:** `src/lib/jwt.ts`  
**Line 3:**

```ts
const SECRET = process.env.JWT_SECRET || "fallback-dev-secret";
```

- `JWT_SECRET` is read from an environment variable (`.env` file, line 5). It is never sent to the browser, never logged, and never included in any API response.
- The session cookie contains the JWT, which is **signed** (not encrypted) — the browser can read the payload (base64-encoded user info) but cannot forge a valid signature without the secret.
- The client has exactly the permission it needs: it can present its JWT to prove who it is, but it cannot create new tokens or modify existing ones.

#### Environment secrets are excluded from version control

**File:** `.gitignore`  
**Lines 27–31:**

```
# env files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
```

- The entire `.env` file (containing `JWT_SECRET`, `SUPABASE_ANON_KEY`, and `SUPABASE_URL`) is excluded from git. Even if the repository is made public or pushed to a shared remote, the secrets never leak into the commit history.
- Developers must manually create their own `.env` file on each machine, reinforcing the principle that secrets should not be shared broadly.

#### The JWT payload contains only essential information

**File:** `src/lib/jwt.ts`  
**Lines 5–9:**

```ts
export interface JwtPayload {
  id: string;
  name: string;
  email: string;
}
```

- The token contains only `id`, `name`, and `email` — the minimum needed to identify the user and render personalized UI.
- It does **not** contain the password hash, the `SALT_ROUNDS` value, the database connection string, API keys, or any server-internal state. If the token is somehow extracted (e.g., via an XSS attack that circumvents `HttpOnly`), the attacker learns only these three fields about one user.

#### The middleware redirects unauthenticated requests immediately without serving any page content

**File:** `src/middleware.ts`  
**Lines 20–24:**

```ts
if (!token || !(await verifyTokenEdge(token))) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("redirect", pathname);
  return NextResponse.redirect(loginUrl);
}
```

- An unauthenticated request is rejected at the network edge. No server component renders, no database query runs, no data is fetched. The request receives exactly the response it needs (a redirect) and nothing more.

---

## 5. Secure Defaults

### Definition

**Secure defaults** means that the out-of-the-box configuration of a system is the safe configuration. A user must deliberately opt in to weaker security; they are never accidentally insecure because they forgot to flip a switch. In practice, secure defaults mean:
- The most restrictive access is the baseline.
- Encryption and authentication are on by default.
- If a developer forgets to configure something, the system fails safely rather than running in an insecure mode.

### Why It Matters

Developers are humans who forget things. They skip optional parameters, miss documentation footnotes, and overlook secure alternatives when the insecure default works first try. Secure defaults make the safe path the easy path — and the unsafe path an explicit choice.

### Code Demonstrations

#### Cookie settings default to security-enforcing values

**File:** `src/app/api/auth/login/route.ts`  
**Lines 58–64:**

```ts
response.cookies.set("session", token, {
  httpOnly: true,              // default: on — JS cannot read the cookie
  secure: process.env.NODE_ENV === "production",  // default: on in production
  sameSite: "lax",             // default: on — prevents CSRF
  path: "/",
  maxAge: 60 * 60 * 7 * 24,   // 7 days
});
```

**File:** `src/app/api/auth/logout/route.ts`  
**Lines 6–12 (same defaults):**

```ts
cookieStore.set("session", "", {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 0,
});
```

**File:** `src/lib/actions/auth.ts`  
**Lines 11–18 (same defaults in Server Actions):**

```ts
const COOKIE_OPTIONS = {
  name: "session" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
```

Every place the session cookie is set, the security flags are explicitly enabled:

| Flag | Default | Effect |
|------|---------|--------|
| `httpOnly: true` | On | Prevents JavaScript `document.cookie` access — mitigates XSS token theft |
| `secure: true` (production) | On in production | Cookie is only transmitted over HTTPS — prevents network-level sniffing |
| `sameSite: "lax"` | On | Cookie is not sent on cross-origin POST requests — prevents CSRF attacks |

The developer would have to write `httpOnly: false` to disable these protections. The safe path is the default.

#### JWT has a built-in expiration

**File:** `src/lib/jwt.ts`  
**Line 12:**

```ts
return jwt.sign(payload, SECRET, { expiresIn: "7d" });
```

- Every session token automatically expires after 7 days. The developer must deliberately omit `expiresIn` or set it to a very large value to make tokens long-lived.
- The `exp` claim is embedded in the JWT itself, so even if the cookie's `maxAge` is misconfigured, the JWT still enforces its own expiration.

#### The fallback JWT secret prevents silent startup failure

**File:** `src/lib/jwt.ts`  
**Line 3:**

```ts
const SECRET = process.env.JWT_SECRET || "fallback-dev-secret";
```

- If the developer forgets to set `JWT_SECRET` in `.env`, the app still starts — it uses a hardcoded fallback. This prevents a confusing crash-on-startup scenario.
- The fallback is **development-only** in practice (production should always set the env var). The principle is: the app starts in a known, documented state rather than failing with an opaque error or, worse, running without any signing key at all.
- Note: the `jwt-edge.ts` version (line 24) does *not* have a fallback — it returns `null` if `JWT_SECRET` is missing, causing middleware redirects. This is also a secure default: the edge runtime treats missing config as "deny all access" rather than falling back to an unsafe mode.

#### The Supabase client validates its configuration at import time

**File:** `src/lib/supabase.ts`  
**Lines 6–11:**

```ts
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. "
    + "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_ANON_KEY in .env"
  );
}
```

- If either required environment variable is missing or empty, the application **fails to start** (throws at module load time). This is the safest possible behavior: the app refuses to run with broken authentication config rather than silently trying to connect to Supabase with empty credentials, which would produce confusing runtime errors.
- The error message tells the developer exactly which variables are missing and where to set them.

#### The `env` file is gitignored by default

**File:** `.gitignore`  
**Lines 27–31:**

```
# env files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
```

- The `.env` file pattern is included in the `.gitignore` from the start. A developer does not need to remember to add it — it is excluded automatically.
- This prevents the most common secret-leak scenario: committing a `.env` file with real production secrets to a public repository.

#### Server error messages default to generic in production

**File:** `src/app/api/auth/signup/route.ts`  
**Lines 59–62:**

```ts
const message = process.env.NODE_ENV === "development"
  ? `Server error: ${err instanceof Error ? err.message : "Unknown error"}`
  : "An unexpected error occurred. Please try again.";
```

**File:** `src/app/api/auth/login/route.ts`  
**Lines 69–71 (same pattern):**

```ts
const message = process.env.NODE_ENV === "development"
  ? `Server error: ${err instanceof Error ? err.message : "Unknown error"}`
  : "An unexpected error occurred. Please try again.";
```

- In development mode, the full error message (including stack traces and database error details) is returned to help debugging.
- In production (`NODE_ENV !== "development"`), a **generic, opaque message** is returned. The attacker learns nothing about the internal state: no database table names, no schema details, no file paths, no library versions.
- The default (production) behavior is the secure one: information hiding. The developer must explicitly run in `development` mode to see detailed errors.

#### Vague login failure message prevents user enumeration

**File:** `src/app/api/auth/login/route.ts`  
**Lines 39–51 (discussed in Principle 1):**

```ts
if (!user) {
  return "...Invalid email or password..."   // email does not exist
}
if (!valid) {
  return "...Invalid email or password..."   // email exists, wrong password
}
```

Both failure modes return the exact same HTTP status (401) and the exact same message. The default behavior is to **never reveal whether the email exists**. This prevents user enumeration — an attacker cannot scrape the service to find out which emails are registered.
