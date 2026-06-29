"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import FormField from "@/components/auth/FormField";
import SubmitButton from "@/components/auth/SubmitButton";
import type { FieldErrors } from "@/components/auth/types";

export default function LoginPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setErrors(null);

      const form = e.currentTarget;
      const formData = new FormData(form);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
        headers: { "Content-Type": "application/json" },
      });

      if (res.redirected) {
        router.push(res.url);
        return;
      }

      const json = await res.json();
      setPending(false);

      if (json.error) {
        setErrors(json.error);
      }
    },
    [router],
  );

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to your account">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 md:p-8 space-y-4 sm:space-y-5 shadow-sm"
        noValidate
      >
        <FormField label="Email" name="email" type="email" placeholder="you@example.com" errors={errors ?? undefined} />
        <FormField label="Password" name="password" type="password" placeholder="Enter your password" errors={errors ?? undefined} />

        <SubmitButton pending={pending} label="Sign In" pendingLabel="Signing in..." />

        {errors?._form && (
          <p className="text-xs text-red-500 text-center">{errors._form[0]}</p>
        )}
      </form>

      <p className="text-center text-xs sm:text-sm text-gray-500 mt-4 sm:mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-cyber-pink hover:text-cyber-pink/70 font-medium transition-colors duration-200">
          Create one
        </Link>
      </p>
    </AuthCard>
  );
}
