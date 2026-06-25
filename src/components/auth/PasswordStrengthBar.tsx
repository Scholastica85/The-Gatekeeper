function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score, label: "Weak", color: "text-red-500" };
  if (score <= 3) return { score, label: "Fair", color: "text-orange-500" };
  if (score <= 4) return { score, label: "Good", color: "text-yellow-600" };
  return { score, label: "Strong", color: "text-emerald-600" };
}

const strengthTrack = [
  "bg-red-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-emerald-500",
  "bg-emerald-500",
];

export default function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const { score, label, color } = getPasswordStrength(password);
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
