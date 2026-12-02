import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/GoogleButton";
import { NOT_INVITED } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in · Termly" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;
  const message = !error
    ? null
    : error === NOT_INVITED
      ? "That Google account isn't on the invite list yet. Ask whoever runs Termly to add your email."
      : "Google sign-in didn't finish. Try again.";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 pb-[calc(var(--safe-bottom)+48px)] pt-[calc(var(--safe-top)+48px)]">
      <img src="/icon.svg" alt="" width={56} height={56} className="mb-6 rounded-[14px]" />
      <h1 className="text-[28px] font-bold tracking-[-0.02em] text-ink">Termly</h1>
      <p className="mt-2 text-[16px] leading-[1.45] text-dim">What&apos;s due for every course you&apos;re taking. Each account sees only its own courses and tasks.</p>
      {message && (
        <p role="alert" className="mt-6 rounded-[12px] bg-fill px-4 py-3 text-[15px] leading-[1.4] text-bad">
          {message}
        </p>
      )}
      <div className="mt-8">
        <GoogleButton />
      </div>
      <p className="mt-4 text-[13px] leading-[1.4] text-faint">Invite only. Termly gets your name, email and photo from Google, nothing else.</p>
    </main>
  );
}
