import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { supabase, ensureUsersTable } from "@/lib/db";
import { signupSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

const SALT_ROUNDS = 12;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";

  const { allowed, retryAfter } = checkRateLimit(`signup:${ip}`, 3, 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: { _form: [`Too many signup attempts. Try again in ${retryAfter} seconds.`] } },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { _form: ["Invalid request body"] } }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 422 });
  }

  const { name, email, password } = parsed.data;

  try {
    await ensureUsersTable();

    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    const { data, error } = await supabase
      .from("users")
      .insert({ name, email, password: hashed })
      .select("id, name, email")
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json(
        { error: { _form: ["An unexpected error occurred. Please try again."] } },
        { status: 500 },
      );
    }

    return NextResponse.redirect(new URL("/login", request.url));
  } catch (err) {
    console.error("Signup error:", err);
    const message = process.env.NODE_ENV === "development"
      ? `Server error: ${err instanceof Error ? err.message : "Unknown error"}`
      : "An unexpected error occurred. Please try again.";
    return NextResponse.json(
      { error: { _form: [message] } },
      { status: 500 },
    );
  }
}
