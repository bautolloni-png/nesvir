import { cookies } from "next/headers";
import { findUserById } from "@/lib/data/store";
import type { User } from "@/lib/data/types";

const SESSION_COOKIE = "nesvir_user_id";

export async function getCurrentUser(): Promise<User | undefined> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!userId) return undefined;
  return findUserById(userId);
}

export async function setSession(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
