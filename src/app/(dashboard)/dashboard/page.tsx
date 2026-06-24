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
