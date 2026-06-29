"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import FormField from "@/components/auth/FormField";
import SubmitButton from "@/components/auth/SubmitButton";
import PasswordStrengthBar from "@/components/auth/PasswordStrengthBar";
import type { FieldErrors } from "@/components/auth/types";

export default function SignupPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setErrors(null);

      const form = e.currentTarget;
      const formData = new FormData(form);

      const res = await fetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name: formData.get("name"),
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
    <AuthCard title="Create your account" subtitle="Join The Gatekeeper">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 md:p-8 space-y-4 sm:space-y-5 shadow-sm"
        noValidate
      >
        <FormField label="Name" name="name" placeholder="Your full name" minLength={2} maxLength={64} errors={errors ?? undefined} />
        <FormField label="Email" name="email" type="email" placeholder="you@example.com" errors={errors ?? undefined} />

        <div>
          <FormField
            label="Password"
            name="password"
            type="password"
            placeholder="Create a strong password"
            minLength={8}
            maxLength={128}
            errors={errors ?? undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordStrengthBar password={password} />
        </div>

        <SubmitButton pending={pending} label="Create Account" pendingLabel="Creating account..." />

        {errors?._form && (
          <p className="text-xs text-red-500 text-center">{errors._form[0]}</p>
        )}
      </form>

      <p className="text-center text-xs sm:text-sm text-gray-500 mt-4 sm:mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-cyber-pink hover:text-cyber-pink/70 font-medium transition-colors duration-200">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
