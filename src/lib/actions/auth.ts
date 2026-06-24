"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabase, ensureUsersTable } from "../db";
import { signupSchema, loginSchema } from "../validations";
import { signToken } from "../jwt";

const SALT_ROUNDS = 12;
const COOKIE_OPTIONS = {
  name: "session" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export async function signupAction(_prev: unknown, formData: FormData) {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors, success: false };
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
      return { error: { email: ["An account with this email already exists"] }, success: false };
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);

    const { data, error } = await supabase
      .from("users")
      .insert({ name, email, password: hashed })
      .select("id, name, email")
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return { error: { _form: ["An unexpected error occurred. Please try again."] }, success: false };
    }

    const token = signToken({ id: data.id, name: data.name, email: data.email });

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_OPTIONS.name, token, COOKIE_OPTIONS);
  } catch (err) {
    console.error("Signup error:", err);
    return { error: { _form: ["An unexpected error occurred. Please try again."] }, success: false };
  }

  redirect("/dashboard");
}

export async function loginAction(_prev: unknown, formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors, success: false };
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
      return { error: { _form: ["An unexpected error occurred. Please try again."] }, success: false };
    }

    if (!user) {
      return { error: { _form: ["Invalid email or password"] }, success: false };
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return { error: { _form: ["Invalid email or password"] }, success: false };
    }

    const token = signToken({ id: user.id, name: user.name, email: user.email });

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_OPTIONS.name, token, COOKIE_OPTIONS);
  } catch (err) {
    console.error("Login error:", err);
    return { error: { _form: ["An unexpected error occurred. Please try again."] }, success: false };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_OPTIONS.name, "", { ...COOKIE_OPTIONS, maxAge: 0 });

  redirect("/");
}
