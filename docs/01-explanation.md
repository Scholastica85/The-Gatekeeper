# The Gatekeeper — Full Codebase Explanation

This document walks through every file in the project, line by line, and then dives deep into the three most important security mechanisms: **password hashing**, **session cookies**, and **route protection**.

---

## Table of Contents

1. [Project Map](#1-project-map)
2. [Root Config Files](#2-root-config-files)
3. [The `src/lib/` Library Layer](#3-the-srclib-library-layer)
4. [The `src/app/` Application Layer](#4-the-srcapp-application-layer)
5. [The Authentication Flow (End to End)](#5-the-authentication-flow-end-to-end)
6. [Deep Dive 1: bcrypt Password Hashing & Verification](#6-deep-dive-1-bcrypt-password-hashing--verification)
7. [Deep Dive 2: JWT Session Cookie — Creation, Signing, Reading](#7-deep-dive-2-jwt-session-cookie--creation-signing-reading)
8. [Deep Dive 3: How `/dashboard` Protects Itself](#8-deep-dive-3-how-dashboard-protects-itself)

---

## 1. Project Map

```
The-Gatekeeper/
├── .env                          # Secret environment variables
├── .gitignore                    # Files git should ignore
├── next.config.ts                # Next.js configuration
├── package.json                  # Dependencies & scripts
├── postcss.config.mjs            # PostCSS / Tailwind config
├── tsconfig.json                 # TypeScript configuration
├── src/
│   ├── middleware.ts             # Edge middleware — runs on every request
│   ├── app/
│   │   ├── layout.tsx            # Root HTML layout
│   │   ├── globals.css           # Global Tailwind styles
│   │   ├── page.tsx              # Landing / home page
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx    # Login form page (client component)
│   │   │   └── signup/page.tsx   # Signup form page (client component)
│   │   ├── (dashboard)/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx    # Protected layout — verifies auth server-side
│   │   │       ├── page.tsx      # Reads token, passes user to client
│   │   │       └── DashboardClient.tsx   # Wires logout to the UI
│   │   └── api/auth/
│   │       ├── login/route.ts    # POST /api/auth/login
│   │       ├── signup/route.ts   # POST /api/auth/signup
│   │       └── logout/route.ts   # POST /api/auth/logout
│   ├── lib/
│   │   ├── supabase.ts           # Supabase client singleton
│   │   ├── db.ts                 # Database helper (thin wrapper)
│   │   ├── jwt.ts                # JWT sign & verify (Node.js crypto)
│   │   ├── jwt-edge.ts           # JWT verify (Web Crypto — for middleware)
│   │   ├── validations.ts        # Zod schemas for login/signup
│   │   └── actions/auth.ts       # Server actions (alternative to API routes)
│   ├── types/
│   │   ├── pg.d.ts               # Type declarations (legacy, unused)
│   │   └── bcryptjs.d.ts         # Type declarations for bcryptjs
│   ├── components/dashboard/     # Dashboard UI components
│   └── hooks/                    # Custom React hooks
└── docs/                         # Documentation
```

---

## 2. Root Config Files

### `.env`

This file holds **secrets** (never commit it — `.gitignore` already excludes `.env`). It has:

- **`SUPABASE_URL`** — The URL of our Supabase project. The REST API lives at `{URL}/rest/v1/`. We use this to talk to the database over HTTPS instead of a raw TCP connection.
- **`SUPABASE_ANON_KEY`** — Supabase's "anonymous" API key. It is a JWT (JSON Web Token) that identifies the project and the role (`anon`). It goes in the `apikey` HTTP header of every request.
- **`NEXT_PUBLIC_*`** — Next.js convention: variables prefixed with `NEXT_PUBLIC_` are available in both server code AND browser code. We have both `NEXT_PUBLIC_` and non-public versions so the Supabase client works everywhere.
- **`JWT_SECRET`** — A secret 256-bit hex string (64 hex chars = 32 bytes = 256 bits). This is used by `jsonwebtoken` library to **sign** our own JWTs (not Supabase's — our own session tokens). The secret is like a password: only the server knows it, so only the server can create valid tokens or verify them.

### `package.json`

Lists all dependencies:
- `@supabase/supabase-js` — The official Supabase client. Sends HTTPS requests to the Supabase REST API instead of connecting directly to PostgreSQL.
- `bcryptjs` — A pure-JavaScript bcrypt implementation. Hashes passwords so we never store the plain text. It is "pure JS" so it works on every platform without compiling native C++ code.
- `jsonwebtoken` — Creates and verifies JWTs using Node.js's built-in `crypto` module. We use it to make session tokens after login/signup.
- `next` — The React framework that gives us file-based routing, server components, API routes, and middleware.
- `react` / `react-dom` — The UI library.
- `zod` — A schema validation library. We define the exact shape of signup/login data, and `zod` checks that incoming data matches.
- `pg` — Still listed but **no longer imported anywhere** in `src/`. It was the old PostgreSQL client. The `src/types/pg.d.ts` file also declares types for `pg` but is unused.

### `next.config.ts`

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
```

Empty config — we don't need any special Next.js options. The defaults work fine.

### `tsconfig.json`

Standard Next.js TypeScript config. Notable:
- `"strict": true` — TypeScript will be very picky about types. This prevents bugs.
- `"@/*": ["./src/*"]` — The `@/` alias means `import { x } from "@/lib/jwt"` resolves to `src/lib/jwt.ts`.

### `postcss.config.mjs`

Configures PostCSS to use Tailwind CSS v4's plugin. Tailwind generates utility classes we use in JSX (like `bg-white`, `text-gray-900`, `rounded-2xl`).

---

## 3. The `src/lib/` Library Layer

This layer contains re-usable modules that do not depend on the page structure. They are the "brain" of the application.

### `src/lib/supabase.ts` — Supabase Client Singleton

```ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. "
    + "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_ANON_KEY in .env"
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

**What it does:**

1. **Reads environment variables** — It tries the `NEXT_PUBLIC_` version first (so it works in both server and client code), then falls back to the non-public version. It trims whitespace to avoid subtle bugs.
2. **Validates that both values exist** — If either is missing or empty, it throws an error immediately on server startup. This stops the app from running with broken config.
3. **Creates one shared Supabase client** — `createClient(url, key)` returns an object whose methods (`.from().select()`, `.from().insert()`, etc.) all make **HTTPS requests** to the Supabase REST API. There is no persistent TCP connection — every call is an independent HTTP fetch. This means no ETIMEDOUT errors from firewalls blocking port 5432.
4. **The client is a singleton** — The module runs once when Node.js first imports it, then the exported `supabase` object is cached for the lifetime of the server process.

### `src/lib/db.ts` — Database Helper

```ts
import { supabase } from "./supabase";

export { supabase };

export async function ensureUsersTable() {
}
```

This file exists so that the rest of the codebase can `import { supabase, ensureUsersTable } from "@/lib/db"` without worrying about whether we're using Supabase or raw PostgreSQL. It:
- **Re-exports the `supabase` client** so there's one canonical import path.
- **`ensureUsersTable()` is now a no-op** — it used to create the `users` table via raw SQL (`CREATE TABLE IF NOT EXISTS...`). Now the table schema is managed in the Supabase dashboard (or via migrations). The function still exists so imports don't break, but it does nothing.

### `src/lib/jwt.ts` — JWT Signing & Verification (Node.js)

```ts
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "fallback-dev-secret";

export interface JwtPayload {
  id: string;
  name: string;
  email: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
```

**What it does:**

1. **`signToken(payload)`** — Takes an object with `id`, `name`, `email`. Passes it to `jwt.sign()` from the `jsonwebtoken` library. The library:
   - Creates a JWT header: `{"alg":"HS256","typ":"JWT"}`
   - Encodes the payload as base64
   - Creates a **signature** by using HMAC-SHA256 with the `SECRET` and the encoded header + payload
   - Returns a string like `header.payload.signature`
   - Sets `expiresIn: "7d"` so the token auto-expires after 7 days
2. **`verifyToken(token)`** — Takes a token string. Tries `jwt.verify()` which:
   - Splits the token into its three parts
   - Re-computes the HMAC-SHA256 signature using the `SECRET`
   - If the computed signature matches the one on the token, the token is valid and not tampered with
   - Also checks the `exp` claim — if the token is expired, verification fails
   - If anything goes wrong (bad signature, expired, malformed), it `throw`s, we `catch` it, and return `null`

### `src/lib/jwt-edge.ts` — JWT Verification for Middleware (Web Crypto)

```ts
import type { JwtPayload } from "./jwt";

function base64UrlDecode(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function importKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyData = enc.encode(secret);
  return crypto.subtle.importKey("raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
}

export async function verifyTokenEdge(token: string): Promise<JwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return null;

    const key = await importKey(secret);
    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const sigBytes = base64UrlDecode(signatureB64);

    const valid = await crypto.subtle.verify("HMAC", key, sigBytes as BufferSource, data as BufferSource);
    if (!valid) return null;

    const payloadBytes = base64UrlDecode(payloadB64);
    return JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return null;
  }
}
```

**Why two JWT files?** Next.js middleware runs on the **Edge Runtime**, not Node.js. The Edge Runtime does not have `require('jsonwebtoken')` — it only has Web APIs like `crypto.subtle`. So we need a version that:
- Does NOT import `jsonwebtoken` (which uses Node.js's `crypto` module)
- Instead uses `crypto.subtle` (the Web Crypto API available in Edge)
- Manually does base64 decoding (since the Edge runtime has `atob()` but not Buffer)
- Does the exact same HMAC-SHA256 verification algorithm

Both `jwt.ts` (Node) and `jwt-edge.ts` (Edge) produce **the same signature** for the same input because they use the same algorithm (HMAC-SHA256) and the same secret. A token signed by `jwt.ts` can be verified by `jwt-edge.ts` and vice versa.

### `src/lib/validations.ts` — Zod Schemas

```ts
import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(64, "Name must be at most 64 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password must be at most 128 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
```

**What it does:**

These are **schemas** — rules that describe what valid data looks like. When someone submits a form:
1. We pass their input through `signupSchema.safeParse(data)`
2. Zod checks: is `name` a string between 2–64 chars? Is `email` a valid email? Is `password` between 8–128 chars?
3. If anything is wrong, Zod returns an error object with friendly messages like `"Password must be at least 8 characters"`
4. If everything is right, Zod returns the validated (and sanitized) data

The `.safeParse()` method never throws — it returns `{ success: true, data: ... }` or `{ success: false, error: ... }`. This is important because we always want to return a proper HTTP error, not crash the server.

### `src/lib/actions/auth.ts` — Server Actions (Bonus)

This file is an **alternative** way to handle login/signup — using Next.js Server Actions (the `"use server"` directive) instead of API routes. It contains:

- `signupAction(prev, formData)` — Same logic as the signup API route: validates with Zod, checks for duplicate email, hashes password with bcrypt, inserts into Supabase, creates JWT, sets session cookie, redirects to `/dashboard`.
- `loginAction(prev, formData)` — Same logic as the login API route: validates, queries Supabase for the user, compares password with bcrypt, creates JWT, sets cookie, redirects.
- `logoutAction()` — Clears the session cookie and redirects to `/`.

These server actions can be called directly from `<form>` elements with the `action` attribute, skipping JavaScript's `fetch()`. They are not currently used by the login/signup pages (which use the API routes), but they provide the same functionality.

---

## 4. The `src/app/` Application Layer

### `src/app/layout.tsx` — Root Layout

```tsx
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

The outermost HTML shell. Every page on the site renders inside this `<body>`. It imports `globals.css` (Tailwind) and sets a dark background (`#0F0A1C`) and light text (`#e0d6f5`).

### `src/app/globals.css` — Tailwind + Custom Theme

```css
@import "tailwindcss";

@theme {
  --color-cyber-pink: #FF2E93;
  --color-electric-violet: #9D4EDD;
  --color-obsidian: #0F0A1C;
  --color-input-bg: #1E1435;
}

body {
  background-color: #0F0A1C;
  color: #e0d6f5;
}
```

Defines custom colors used throughout the UI: `cyber-pink` (hot pink), `electric-violet` (purple), `obsidian` (dark background). The body background is dark violet.

### `src/app/page.tsx` — Landing Page

A marketing landing page with:
- A nav bar with "Log In" and "Sign Up" links
- A hero section: "Take Control of Your Finances"
- Feature cards (Expense Tracking, Smart Budgeting, Visual Analytics, etc.)
- Pricing section (Free / Pro / Enterprise)
- Call-to-action and footer

This page is **public** — anyone can see it, even without logging in.

### `src/app/(auth)/login/page.tsx` — Login Form

**Client component** (`"use client"`) — it uses React state and browser APIs.

**What happens when you fill out the form:**

1. You type your email and password
2. You click "Sign In"
3. `handleSubmit` runs:
   - `e.preventDefault()` stops the browser from reloading the page
   - It reads the form fields with `FormData`
   - It does `fetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) })`
   - If the server redirects (`res.redirected === true`), it uses `router.push(res.url)` to navigate to the dashboard
   - If the server returns JSON with an `error` field, it displays the error messages below the form fields

### `src/app/(auth)/signup/page.tsx` — Signup Form

Same pattern as login, but with three fields (name, email, password) and a live password-strength indicator. The strength checker scores your password based on length, uppercase, lowercase, digits, and special characters, showing "Weak", "Fair", "Good", or "Strong" in real time.

### `src/app/(dashboard)/dashboard/layout.tsx` — Dashboard Guard (Server Component)

```tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/jwt";

export default async function DashboardLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) {
    redirect("/login");
  }

  const payload = verifyToken(token);

  if (!payload) {
    redirect("/login");
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col md:flex-row bg-[#0F0A1C] text-violet-100">
      {children}
    </div>
  );
}
```

**This is a Server Component** — it runs on the server and sends only HTML to the browser.

**How it protects the dashboard:**

1. **Reads the cookie** — `await cookies()` gets the HTTP cookie from the incoming request. It looks for a cookie named `"session"`.
2. **No cookie? Redirect** — If the cookie is missing entirely, there is no session. The user is immediately redirected to `/login` via `redirect("/login")`. This sends a 307 HTTP redirect response.
3. **Verify the JWT** — If the cookie exists, it takes its value (the JWT) and calls `verifyToken(token)`. This checks:
   - Is the signature valid? (Was the token really created by us?)
   - Is the token expired? (7-day limit)
4. **Invalid token? Redirect** — If `verifyToken` returns `null` (bad signature, expired, or malformed), the user is redirected to `/login`.
5. **All good? Render** — If the token is valid, it renders the dashboard layout and passes `{children}` through. The user sees the dashboard.

This check happens on **every single navigation** to `/dashboard` because Next.js fetches the server component fresh for each page visit.

### `src/app/(dashboard)/dashboard/page.tsx` — Dashboard Page

```tsx
import { cookies } from "next/headers";
import { verifyToken, type JwtPayload } from "@/lib/jwt";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  let user: JwtPayload | null = null;

  if (token) {
    user = verifyToken(token);
  }

  return <DashboardClient user={user} />;
}
```

Reads the JWT from the cookie, verifies it, and passes the user info (`id`, `name`, `email`) to the client component. This is how the dashboard knows who you are — it shows your name in the UI.

### `src/app/(dashboard)/dashboard/DashboardClient.tsx` — Dashboard Client Shell

```tsx
"use client";

export default function DashboardClient({ user }) {
  const router = useRouter();

  const handleLogout = useCallback(async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.redirected) {
      router.push(res.url);
    }
  }, [router]);

  return <Dashboard user={user} onLogout={handleLogout} />;
}
```

A thin client wrapper that:
- Receives the `user` object (or `null` if not authenticated)
- Provides a `handleLogout` function that calls `POST /api/auth/logout`
- Renders the full `<Dashboard>` component with user data

### `src/app/api/auth/login/route.ts` — Login API Route

**This is the POST handler for `/api/auth/login`.**

Full line-by-line walkthrough:

**Lines 1–5 — Imports:**
```ts
import bcrypt from "bcryptjs";           // For comparing passwords
import { NextResponse } from "next/server"; // For sending HTTP responses
import { supabase, ensureUsersTable } from "@/lib/db";  // Supabase client
import { loginSchema } from "@/lib/validations";  // Zod validation
import { signToken } from "@/lib/jwt";   // JWT creation
```

**Lines 7–13 — Parse the request body:**
```ts
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { _form: ["Invalid request body"] } }, { status: 400 });
  }
```

`request.json()` reads the HTTP body and parses it from JSON. If the body is not valid JSON (e.g., someone sends garbage), it throws, we catch it, and return `400 Bad Request`.

**Lines 15–18 — Validate with Zod:**
```ts
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 422 });
  }
```

Zod checks that `body` has a valid `email` (string, looks like an email) and `password` (string, at least 1 character). If validation fails, we return `422 Unprocessable Entity` with field-level error messages.

**Lines 20–21 — Extract validated data:**
```ts
  const { email, password } = parsed.data;
```

After `safeParse` succeeds, `parsed.data` is typed as `{ email: string; password: string }` — safe to use.

**Lines 23–37 — Find the user in the database:**
```ts
    await ensureUsersTable();

    const { data: user, error } = await supabase
      .from("users")
      .select("id, name, email, password")
      .eq("email", email)
      .maybeSingle();
```

- `ensureUsersTable()` does nothing (it's a no-op), kept for backward compatibility.
- `supabase.from("users")` targets the `users` table in Supabase.
- `.select("id, name, email, password")` asks for four columns.
- `.eq("email", email)` adds a WHERE clause: `WHERE email = ?`.
- `.maybeSingle()` tells Supabase we expect zero or one row. Returns `{ data: row | null, error }`.

This makes an HTTPS GET request to:
`https://ciifgsxvilvirafahxvj.supabase.co/rest/v1/users?select=id,name,email,password&email=eq.USER_INPUT`

**Lines 39–44 — Handle database error:**
```ts
    if (error) {
      console.error("Supabase select error:", error);
      return NextResponse.json({ error: { _form: ["An unexpected error occurred. Please try again."] } }, { status: 500 });
    }
```

If Supabase returns an error (network failure, permission denied, table doesn't exist), we log it and return `500 Internal Server Error`.

**Lines 46–51 — Handle "user not found":**
```ts
    if (!user) {
      return NextResponse.json({ error: { _form: ["Invalid email or password"] } }, { status: 401 });
    }
```

If `maybeSingle()` returned `null` (no row matched the email), we say "Invalid email or password" — intentionally vague so attackers can't tell whether the email exists.

**Lines 53–57 — Compare password with bcrypt:**
```ts
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: { _form: ["Invalid email or password"] } }, { status: 401 });
    }
```

`bcrypt.compare(plaintext, hash)` runs the bcrypt algorithm on the plaintext password and checks if it matches the stored hash. If they don't match, same vague error.

**Lines 59–68 — Create JWT and set cookie:**
```ts
    const token = signToken({ id: user.id, name: user.name, email: user.email });

    const redirectUrl = new URL("/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set("session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 7 * 24,  // 7 days in seconds
    });

    return response;
```

We create a JWT containing the user's `id`, `name`, and `email`. This JWT is **signed** with the `JWT_SECRET` (from `.env`). We then:
1. Create a redirect response to `/dashboard`
2. Set a cookie named `"session"` with the JWT as its value
3. The cookie has `httpOnly: true` (JavaScript in the browser cannot read it — prevents XSS attacks)
4. `secure: true` in production (only sent over HTTPS)
5. `sameSite: "lax"` (prevents CSRF attacks by not sending the cookie on cross-site POST requests)
6. `maxAge: 604800` (7 days in seconds — matches the JWT's `expiresIn`)

**Lines 70–78 — Catch all errors:**
```ts
  } catch (err) {
    console.error("Login error:", err);
    const message = process.env.NODE_ENV === "development"
      ? `Server error: ${err instanceof Error ? err.message : "Unknown error"}`
      : "An unexpected error occurred. Please try again.";
    return NextResponse.json({ error: { _form: [message] } }, { status: 500 });
  }
```

Any unexpected error (e.g., Supabase connection failure) is caught here. In development mode, we include the actual error message for debugging. In production, we show a generic message so attackers don't get information.

### `src/app/api/auth/signup/route.ts` — Signup API Route

**This is the POST handler for `/api/auth/signup`.**

Very similar to login, but:

**Lines 10 — Salt rounds:**
```ts
const SALT_ROUNDS = 12;
```

bcrypt uses a "salt" — random data added to the password before hashing. The salt is stored alongside the hash. `SALT_ROUNDS = 12` means bcrypt will do 2^12 = 4096 rounds of hashing. This makes it slow (about 250ms on a modern CPU) — slow enough that brute-forcing passwords is impractical, but fast enough that legitimate users won't notice.

**Lines 26–31 — Check for duplicate email:**
```ts
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: { email: ["An account with this email already exists"] } },
        { status: 409 },
      );
    }
```

Before creating the account, we check if an account with that email already exists. If yes, return `409 Conflict`.

**Lines 33–46 — Hash password and insert:**
```ts
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    const { data, error } = await supabase
      .from("users")
      .insert({ name, email, password: hashed })
      .select("id, name, email")
      .single();
```

- `bcrypt.hash(plaintext, SALT_ROUNDS)` generates a random salt, combines it with the password, and hashes it 4096 times. The result is a string like `$2a$12$...` that contains the algorithm version, salt, and hash all in one.
- The hashed password (not plaintext) is stored in Supabase.
- `.select("id, name, email").single()` asks Supabase to return the newly created row.

**Lines 48–54 — Handle insert error:**
```ts
    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json(
        { error: { _form: ["An unexpected error occurred. Please try again."] } },
        { status: 500 },
      );
    }
```

**Line 56 — Redirect to login:**
```ts
    return NextResponse.redirect(new URL("/login", request.url));
```

After successful signup, redirect to the login page so the user can sign in. No JWT is created during signup — the user must log in first.

### `src/app/api/auth/logout/route.ts` — Logout API Route

```ts
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set("session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,  // <-- Expire immediately!
  });

  return new NextResponse(null, { status: 302, headers: { Location: "/" } });
}
```

**How logout works:**

1. The client calls `POST /api/auth/logout`
2. The server overwrites the `"session"` cookie with an **empty value** and `maxAge: 0`
3. `maxAge: 0` tells the browser: "delete this cookie right now"
4. The server then sends a 302 redirect to `/`
5. The browser deletes the cookie and navigates to the home page
6. Now when the user visits `/dashboard`, there is no session cookie, so the middleware and layout both redirect to `/login`

### `src/middleware.ts` — Edge Middleware (The First Line of Defense)

```ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyTokenEdge } from "./lib/jwt-edge";

const PROTECTED_PATHS = ["/dashboard"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = request.cookies.get("session")?.value;

  if (!token || !(await verifyTokenEdge(token))) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/dashboard"],
};
```

**What it does:**

This runs on **every request** to paths matching `/dashboard` or `/dashboard/*`. It runs in the Edge Runtime — a lightweight JavaScript environment at the network edge (or on the server in development).

**Step by step:**

1. The `config.matcher` tells Next.js: "Run this middleware for any URL that starts with `/dashboard`"
2. When a request comes in for `/dashboard` or `/dashboard/settings` (or any sub-path):
   - The middleware **reads the `"session"` cookie** from the request
   - If the cookie is missing → redirect to `/login?redirect=/dashboard`
   - If the cookie exists, it uses `verifyTokenEdge(token)` to **verify the JWT signature** using the Web Crypto API
   - If the JWT is invalid/expired → redirect to `/login?redirect=/dashboard`
   - If the JWT is valid → `NextResponse.next()` — proceed to the page
3. For non-dashboard paths, the middleware returns `NextResponse.next()` immediately without doing anything

**Why have both middleware AND the layout check?** Defense in depth:
- The middleware runs first (before the page loads), so it can short-circuit invalid requests quickly
- The layout check runs second (on the server component), catching any edge case where the middleware might not run
- Two layers of protection mean a bug in one won't expose the dashboard

---

## 5. The Authentication Flow (End to End)

### Signup Flow

```
Browser                         Server                         Supabase
   │                              │                               │
   │  POST /api/auth/signup       │                               │
   │  { name, email, password }   │                               │
   │─────────────────────────────>│                               │
   │                              │                               │
   │                              │  1. Zod validates input       │
   │                              │  2. Check duplicate email     │
   │                              │──────────────────────────────>│
   │                              │  GET /rest/v1/users           │
   │                              │  ?email=eq.USER@EMAIL.COM     │
   │                              │  &select=id                   │
   │                              │<──────────────────────────────│
   │                              │  { data: null } (no duplicate)│
   │                              │                               │
   │                              │  3. bcrypt.hash(password, 12) │
   │                              │     Result: "$2a$12$..."      │
   │                              │                               │
   │                              │  4. Insert user               │
   │                              │──────────────────────────────>│
   │                              │  POST /rest/v1/users          │
   │                              │  { name, email,               │
   │                              │    password: "$2a$12$..." }   │
   │                              │<──────────────────────────────│
   │                              │  { id, name, email }          │
   │                              │                               │
   │  302 Redirect → /login       │                               │
   │<─────────────────────────────│                               │
```

### Login Flow

```
Browser                         Server                         Supabase
   │                              │                               │
   │  POST /api/auth/login        │                               │
   │  { email, password }         │                               │
   │─────────────────────────────>│                               │
   │                              │                               │
   │                              │  1. Zod validates input       │
   │                              │  2. Find user by email        │
   │                              │──────────────────────────────>│
   │                              │  GET /rest/v1/users           │
   │                              │  ?email=eq.USER@EMAIL.COM     │
   │                              │  &select=id,name,email,password│
   │                              │<──────────────────────────────│
   │                              │  { id, name, email,           │
   │                              │    password: "$2a$12$..." }   │
   │                              │                               │
   │                              │  3. bcrypt.compare(password,  │
   │                              │        "$2a$12$...")          │
   │                              │     → true                    │
   │                              │                               │
   │                              │  4. jwt.sign({ id, name,      │
   │                              │        email }, SECRET,       │
   │                              │        { expiresIn: "7d" })   │
   │                              │     → "eyJhbGciOiJIUzI1Ni..." │
   │                              │                               │
   │                              │  5. Set-Cookie: session=      │
   │                              │     eyJhbGciOiJIUzI1Ni...;   │
   │                              │     HttpOnly; Secure;         │
   │                              │     SameSite=Lax; Path=/;     │
   │                              │     Max-Age=604800            │
   │  302 Redirect → /dashboard   │                               │
   │  Set-Cookie: session=...     │                               │
   │<─────────────────────────────│                               │
   │                              │                               │
   │  6. Browser stores cookie    │                               │
   │  7. Browser follows redirect │                               │
   │     to /dashboard            │                               │
```

### Dashboard Access Flow (Every Visit)

```
Browser                      Edge Middleware              Server Component
   │                              │                              │
   │  GET /dashboard              │                              │
   │  Cookie: session=eyJ...     │                              │
   │─────────────────────────────>│                              │
   │                              │                              │
   │                              │  1. Read "session" cookie    │
   │                              │  2. verifyTokenEdge(token)   │
   │                              │     → { id, name, email }    │
   │                              │     (or null if invalid)     │
   │                              │                              │
   │                              │  If null: redirect /login    │
   │                              │  If valid: NextResponse.next()│
   │                              │─────────────────────────────>│
   │                              │                              │
   │                              │        3. Read "session"     │
   │                              │           cookie again       │
   │                              │        4. verifyToken(token) │
   │                              │           → { id, name, email│
   │                              │                              │
   │                              │        5. If null: redirect  │
   │                              │           to /login          │
   │                              │        6. Render layout      │
   │                              │        7. Pass user to page  │
   │                              │<─────────────────────────────│
   │  <html>Dashboard UI</html>   │                              │
   │<─────────────────────────────│                              │
```

---

## 6. Deep Dive 1: bcrypt Password Hashing & Verification

### What is bcrypt?

bcrypt is a **password hashing function** designed to be slow and computationally expensive. Unlike SHA-256 (which is designed to be fast), bcrypt deliberately takes time — about 250 milliseconds per hash. This makes it impractical for attackers to try millions of passwords per second.

### How `bcrypt.hash(password, saltRounds)` Works

When a user signs up, `src/app/api/auth/signup/route.ts` calls:

```ts
const hashed = await bcrypt.hash(password, SALT_ROUNDS);
```

Behind the scenes:

1. **Generate a random salt** — bcrypt creates 16 bytes (128 bits) of cryptographically random data. This salt is unique for every password hash. Even if two users have the same password, their hashes will be different.

2. **Combine salt + password** — The salt and password are fed into the Blowfish cipher.

3. **Iterate 2^saltRounds times** — With `SALT_ROUNDS = 12`, the algorithm runs 4096 iterations. Each iteration depends on the previous one, so you can't parallelize or speed it up with GPUs.

4. **Format the output** — The result is a string like:
   ```
   $2a$12$Wq8lq5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q5q
   ```
   - `$2a$` — Algorithm identifier (bcrypt)
   - `12` — Cost factor (2^12 = 4096 rounds)
   - `Wq8lq...` — 53 characters: 22 chars of salt (encoded) + 31 chars of hash (encoded)

5. **Store the hash** — This full string (algorithm + cost + salt + hash) is stored in the `password` column of the `users` table in Supabase.

### How `bcrypt.compare(plaintext, hash)` Works

When a user logs in, `src/app/api/auth/login/route.ts` calls:

```ts
const valid = await bcrypt.compare(password, user.password);
```

Behind the scenes:

1. **Parse the stored hash** — bcrypt reads `$2a$12$...` and extracts:
   - The cost factor (12)
   - The salt (first 22 chars of the base64 payload)

2. **Hash the input with the same salt** — bcrypt takes the user's plaintext password and the extracted salt, then runs the exact same algorithm (2^12 iterations of Blowfish).

3. **Compare the result** — The newly computed hash is compared to the stored hash. If they match, the password is correct.

### Why This is Secure

- **Slow by design** — 250ms per attempt means an attacker can only try ~4 passwords per second per core. Even with 1000 cores, that's only 4000 passwords/second — too slow to crack a strong password.
- **Unique salt per password** — Attackers cannot use precomputed "rainbow tables" (lookup tables of common passwords → hashes) because each password has a different salt.
- **No plaintext storage** — Even if the database is breached, the attacker gets hashes, not passwords.
- **Cost factor is adjustable** — As computers get faster, we can increase `SALT_ROUNDS` to maintain the ~250ms delay.

---

## 7. Deep Dive 2: JWT Session Cookie — Creation, Signing, Reading

### What is a JWT?

JWT (JSON Web Token) is a compact, self-contained format for transmitting information between parties. 
It has three parts separated by dots:

1. **Header** (base64-encoded JSON) — `{"alg":"HS256","typ":"JWT"}` — says "I'm a JWT signed with HMAC-SHA256"
2. **Payload** (base64-encoded JSON) — `{"id":"123","name":"John","email":"john@example.com","iat":1718000000,"exp":1718604800}` — the actual data plus timestamps
3. **Signature** — The result of `HMAC-SHA256(base64(header) + "." + base64(payload), SECRET)`

### How `signToken()` Creates a JWT — Line by Line

In `src/lib/jwt.ts`:

```ts
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}
```

The `jsonwebtoken` library does:

1. **Create the header:**
   ```json
   {"alg":"HS256","typ":"JWT"}
   ```
   

2. **Create the payload:**
   ```json
   {
     "id": "550e8400-e29b-41d4-a716-446655440000",
     "name": "Alice",
     "email": "alice@example.com",
     "iat": 1718000000,
     "exp": 1718604800
   }
   ```
   - `iat` (issued at) = current Unix timestamp in seconds
   - `exp` (expiration) = `iat` + 7 * 24 * 60 * 60 = `iat` + 604800
   

3. **Create the signature:**
   ```
   HMAC-SHA256(
     "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" + "." + "eyJpZCI6IjU1MGU4NDAw...",
     "eb7f3a78b0407a3b299a7125387b8bec39696665229bb365ec98e596ae64f188"
   )
   ```
   The SECRET (from `.env`) is a 256-bit hex string. HMAC-SHA256 produces a 256-bit (32-byte) output, base64-encoded without padding.

4. **Return the complete JWT:**
   ```
   header.payload.signature
   ```

### How the Cookie is Set

In `src/app/api/auth/login/route.ts`:

```ts
response.cookies.set("session", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 7 * 24,  // 604800 seconds = 7 days
});
```

This sends an HTTP response header like:

```
HTTP/2 302
Location: /dashboard
Set-Cookie: session=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsIm5hbWUiOiJBbGljZSIsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJpYXQiOjE3MTgwMDAwMDAsImV4cCI6MTcxODYwNDgwMH0.XbYF89d4kLwJ0X5Y6Z7Q8a9b0c1d2e3f4g5h6i7j8k9l0; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800
```

The browser stores this cookie and sends it with every subsequent request to the same domain.

### How the Cookie is Read and Verified

**In the middleware** (`src/middleware.ts`):

```ts
const token = request.cookies.get("session")?.value;

if (!token || !(await verifyTokenEdge(token))) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("redirect", pathname);
  return NextResponse.redirect(loginUrl);
}
```

The middleware uses `verifyTokenEdge()` from `src/lib/jwt-edge.ts` which manually:
1. Splits the JWT into 3 parts by `.`
2. Decodes the base64 signature
3. Re-computes the HMAC-SHA256 using `crypto.subtle.verify()`
4. Checks the signature matches
5. Decodes the payload and returns it

**In the dashboard layout** (`src/app/(dashboard)/dashboard/layout.tsx`):

```ts
const cookieStore = await cookies();
const token = cookieStore.get("session")?.value;

if (!token) {
  redirect("/login");
}

const payload = verifyToken(token);

if (!payload) {
  redirect("/login");
}
```

Uses the Node.js version (`verifyToken` from `jwt.ts`) which does the same thing using the `jsonwebtoken` library.

### Why the Cookie is Secure

| Setting | Purpose |
|---------|---------|
| `httpOnly: true` | JavaScript in the browser cannot read or modify this cookie. Even if an attacker finds an XSS vulnerability, they can't steal the session. |
| `secure: true` (production) | The cookie is only sent over HTTPS. On an HTTP connection, the cookie is not sent, preventing man-in-the-middle theft. |
| `sameSite: "lax"` | The cookie is not sent on cross-site POST requests. This prevents CSRF attacks where a malicious site tricks your browser into submitting a form to our site. |
| `maxAge: 604800` | The cookie expires after 7 days, matching the JWT's internal expiration. |

---

## 8. Deep Dive 3: How `/dashboard` Protects Itself

The dashboard is protected by **three layers** of security checks, each independent and each capable of blocking access:

### Layer 1: Edge Middleware (Network Edge)

**File:** `src/middleware.ts`

**When it runs:** Before every request matching `/dashboard` or `/dashboard/*`.

**What it checks:**
- Does the request have a `"session"` cookie?
- If yes, is the JWT inside it valid (not tampered with, not expired)?

**What it does if unauthorized:** Immediately redirects to `/login?redirect=/dashboard`.

**Why it exists:** It runs at the edge, before any page component loads. It is the fastest layer — if the cookie is missing, we never even start rendering the page. It also adds a `redirect` query parameter so after login, the user can be sent back to the page they tried to visit.

### Layer 2: Layout Server Component (React Server)

**File:** `src/app/(dashboard)/dashboard/layout.tsx`

**When it runs:** After the middleware passes, when Next.js renders the dashboard layout on the server.

**What it checks:**
- Does the request have a `"session"` cookie? (Check again — defense in depth)
- If yes, does `verifyToken(token)` return a valid payload?

**What it does if unauthorized:** `redirect("/login")` — sends a 307 redirect response.

**Why it exists:** Even if the middleware has a bug or doesn't run (e.g., if someone accesses the page via a different entry point), the layout is the second gate. It also runs as a **server component** with access to the full Node.js `jsonwebtoken` library (the edge middleware uses a simplified version).

### Layer 3: Page Server Component (Data Fetch)

**File:** `src/app/(dashboard)/dashboard/page.tsx`

**When it runs:** After layout passes.

**What it checks:**
- Reads the cookie and verifies the token again
- Separates the verified user data (`id`, `name`, `email`) to pass to the client

**What it does if unauthorized:** The layout already checked, but if verification fails here, the user `payload` will be `null`, and the client component will show an anonymous state (or the redirect already happened).

### Why Three Layers?

1. **Defense in depth** — If one layer has a vulnerability, the other two still block access.
2. **Different runtimes** — The middleware runs in Edge Runtime (Web APIs only), the layout runs in Node.js. A bug in one runtime won't affect the other.
3. **Different code paths** — The middleware uses `verifyTokenEdge()` (manual Web Crypto verification), the layout uses `verifyToken()` (jsonwebtoken library). A bug in one implementation doesn't break the other.
4. **Performance** — The middleware quickly rejects invalid requests without starting the React render pipeline. The layout is a second check after rendering has started.

### How the Dashboard Knows Who You Are

When all three checks pass:

1. `DashboardLayout` (layout.tsx) — Just checks auth, doesn't extract user data
2. `DashboardPage` (page.tsx) — Extracts the user from the JWT:
   ```ts
   const token = cookieStore.get("session")?.value;
   let user: JwtPayload | null = null;
   if (token) {
     user = verifyToken(token);  // { id, name, email }
   }
   return <DashboardClient user={user} />;
   ```
3. `DashboardClient` — Passes `user` to the UI components
4. The UI shows the user's name, email, and personalized data

### Summary of All Security Mechanisms

| Mechanism | Location | Purpose |
|-----------|----------|---------|
| Zod validation | `validations.ts`, both API routes | Reject malformed input before touching the database |
| bcrypt hashing | `signup/route.ts` | Never store plaintext passwords |
| bcrypt comparison | `login/route.ts` | Verify passwords in constant-time (prevent timing attacks) |
| JWT signing | `jwt.ts` | Create tamper-proof session tokens |
| JWT verification | `jwt.ts`, `jwt-edge.ts` | Verify tokens haven't been modified |
| HttpOnly cookie | Both API routes | Prevent JavaScript from reading the session cookie (XSS protection) |
| Secure cookie | Both API routes | Only send cookie over HTTPS |
| SameSite=Lax | Both API routes | Prevent CSRF attacks |
| Cookie expiration | Both API routes | Limit session lifetime to 7 days |
| Edge middleware | `middleware.ts` | First line of defense — fast rejection |
| Server layout check | `dashboard/layout.tsx` | Second line of defense — full Node.js verification |
| Supabase REST API | `supabase.ts` | No direct TCP connections — HTTPS only (avoids firewall issues) |
| Anon key auth | `supabase.ts` + Supabase | Supabase validates the API key on every request |
| Environment secrets | `.env` (gitignored) | Secrets never committed to version control |
