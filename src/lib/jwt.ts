import jwt from "jsonwebtoken";

const SECRET: string = process.env.JWT_SECRET ?? (() => {
  throw new Error(
    "JWT_SECRET is not set. Generate a strong secret with: "
    + "node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"",
  );
})();

export interface JwtPayload {
  id: string;
  name: string;
  email: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, SECRET, { algorithms: ["HS256"] }) as JwtPayload;
  } catch {
    return null;
  }
}
