import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isInvited } from "@/lib/auth";

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isInvited(session.user.email)) return null;
  return session.user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

export async function requireUserId() {
  return (await requireUser()).id;
}
