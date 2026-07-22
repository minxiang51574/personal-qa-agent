import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { appConfig } from "@/lib/config";

export type SessionData = {
  isLoggedIn: boolean;
  adminId?: string;
  username?: string;
};

export const defaultSession: SessionData = {
  isLoggedIn: false,
};

function getSessionPassword() {
  const secret = appConfig.sessionSecret;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET must be set and at least 32 characters long",
    );
  }
  return secret;
}

export function getSessionOptions(): SessionOptions {
  return {
    password: getSessionPassword(),
    cookieName: "personal_qa_agent_session",
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), getSessionOptions());
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.adminId) {
    return null;
  }
  return session;
}
