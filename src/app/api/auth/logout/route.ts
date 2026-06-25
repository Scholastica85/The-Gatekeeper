import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  const allowedOrigin = new URL(request.url).origin;

  if (!origin && !referer) {
    return new NextResponse(null, { status: 403 });
  }

  const requestOrigin = origin || referer || "";
  if (!requestOrigin.startsWith(allowedOrigin)) {
    return new NextResponse(null, { status: 403 });
  }

  const cookieStore = await cookies();
  cookieStore.set("session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return NextResponse.redirect(new URL("/", request.url));
}
