"use server";

import { redirect } from "next/navigation";
import { loginOrCreateUser } from "@/lib/data/store";
import { setSession } from "@/lib/session";

export async function login(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();

  if (!name || !email) return;

  const user = await loginOrCreateUser(name, email);
  await setSession(user.id);
  redirect("/procesos");
}
