# Lie Detector — Auth Flow

Four of these statements are true. One is a lie. Can you spot it?

---

1. The login route compares passwords using bcrypt and uses a pre-computed DUMMY_HASH to prevent timing attacks when the email does not exist.

2. Successful signup immediately sets a session cookie and redirects the user to the dashboard.

3. The middleware protects dashboard routes by verifying the JWT using the Web Crypto API and rejects tokens with an expired `exp` claim.

4. The logout endpoint validates the Origin or Referer header against the request URL's origin before clearing the session cookie.

5. Rate limiting is applied to both login (5 requests per 60 seconds) and signup (3 requests per 60 seconds) using an in-memory store.


# My Prediction

The lie in the statements is **Statement 2**. 

### Reason:
Upon a successful sign-up, the system does not immediately issue a session cookie or redirect the user to the `/dashboard`. Instead, the signup handler (`src/app/api/auth/signup/route.ts`) safely routes the user back to the `/login` page to explicitly authenticate.

# AI REVEAL

The lie is **Statement 2**.

**Why:** After a successful signup, the route (`src/app/api/auth/signup/route.ts:66`) redirects to `/login` — no session cookie is set, and the user is never taken to `/dashboard`. They must log in explicitly to obtain a session.

