"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type FieldErrors = Record<string, string[]>;

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
  bg: string;
} {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score, label: "Weak", color: "text-red-500", bg: "bg-red-500/20" };
  if (score <= 3) return { score, label: "Fair", color: "text-orange-500", bg: "bg-orange-500/20" };
  if (score <= 4) return { score, label: "Good", color: "text-yellow-600", bg: "bg-yellow-500/20" };
  return { score, label: "Strong", color: "text-emerald-600", bg: "bg-emerald-500/20" };
}

const strengthWidth = [
  "w-0",
  "w-1/4",
  "w-2/4",
  "w-3/4",
  "w-full",
];

const strengthTrack = [
  "bg-red-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-emerald-500",
  "bg-emerald-500",
];

function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const { score, label, color, bg } = getPasswordStrength(password);
  return (
    <div className="mt-1.5">
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${strengthTrack[Math.min(score, 4)]}`}
          style={{ width: `${(Math.min(score, 4) / 4) * 100}%` }}
        />
      </div>
      <p className={`text-xs mt-1 font-medium ${color}`}>{label}</p>
    </div>
  );
}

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
    <main className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-cyber-pink to-electric-violet shadow-lg shadow-cyber-pink/20 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h12v14l-3-2-3 2-3-2-3 2V4z" />
              <path d="M7 8.5h6M7 11.5h6" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="text-sm text-gray-500 mt-1">Join The Gatekeeper</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 space-y-5 shadow-sm"
          noValidate
        >
          {/* Name */}
          <div>
            <label htmlFor="name" className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1.5 block">
              Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              minLength={2}
              maxLength={64}
              placeholder="Your full name"
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-cyber-pink/50 focus:ring-1 focus:ring-cyber-pink/20 transition-all duration-300"
            />
            {errors?.name && (
              <p className="text-xs text-red-500 mt-1">{errors.name[0]}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1.5 block">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              placeholder="you@example.com"
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-cyber-pink/50 focus:ring-1 focus:ring-cyber-pink/20 transition-all duration-300"
            />
            {errors?.email && (
              <p className="text-xs text-red-500 mt-1">{errors.email[0]}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1.5 block">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              required
              minLength={8}
              maxLength={128}
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-cyber-pink/50 focus:ring-1 focus:ring-cyber-pink/20 transition-all duration-300"
            />
            <PasswordStrengthBar password={password} />
            {errors?.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password[0]}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={pending}
            className="w-full py-3 bg-gradient-to-r from-cyber-pink to-electric-violet text-white font-semibold rounded-xl shadow-sm shadow-cyber-pink/20 hover:shadow-lg hover:shadow-cyber-pink/30 hover:brightness-110 active:brightness-95 active:scale-[0.97] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending ? "Creating account..." : "Create Account"}
          </button>

          {errors?._form && (
            <p className="text-xs text-red-500 text-center">{errors._form[0]}</p>
          )}
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-cyber-pink hover:text-cyber-pink/70 font-medium transition-colors duration-200">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
