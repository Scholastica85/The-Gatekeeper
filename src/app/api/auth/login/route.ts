import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { supabase, ensureUsersTable } from "@/lib/db";
import { loginSchema } from "@/lib/validations";
import { signToken } from "@/lib/jwt";
import { checkRateLimit } from "@/lib/rate-limit";

const SALT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync("dummy-constant-time-value", SALT_ROUNDS);

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";

  const { allowed, retryAfter } = checkRateLimit(`login:${ip}`, 5, 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: { _form: [`Too many attempts. Try again in ${retryAfter} seconds.`] } },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { _form: ["Invalid request body"] } }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 422 });
  }

  const { email, password } = parsed.data;

  try {
    await ensureUsersTable();

    const { data: user, error } = await supabase
      .from("users")
      .select("id, name, email, password")
      .eq("email", email)
      .maybeSingle();

    if (error) {
      console.error("Supabase select error:", error);
      return NextResponse.json(
        { error: { _form: ["An unexpected error occurred. Please try again."] } },
        { status: 500 },
      );
    }

    let valid = false;

    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
    } else {
      valid = await bcrypt.compare(password, user.password);
    }

    if (!user || !valid) {
      return NextResponse.json(
        { error: { _form: ["Invalid email or password"] } },
        { status: 401 },
      );
    }

    const token = signToken({ id: user.id, name: user.name, email: user.email });

    const redirectUrl = new URL("/dashboard", request.url);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set("session", token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 7 * 24,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    const message = process.env.NODE_ENV === "development"
      ? `Server error: ${err instanceof Error ? err.message : "Unknown error"}`
      : "An unexpected error occurred. Please try again.";
    return NextResponse.json(
      { error: { _form: [message] } },
      { status: 500 },
    );
  }
}
