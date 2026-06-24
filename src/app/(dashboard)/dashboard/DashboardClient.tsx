"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import Dashboard from "@/components/dashboard/Dashboard";
import type { JwtPayload } from "@/lib/jwt";

interface DashboardClientProps {
  user: JwtPayload | null;
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();

  const handleLogout = useCallback(async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.redirected) {
      router.push(res.url);
    }
  }, [router]);

  return <Dashboard user={user} onLogout={handleLogout} />;
}
