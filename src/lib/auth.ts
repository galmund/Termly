import { APIError, betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/db";

export const NOT_INVITED = "NOT_INVITED";

const invited = () =>
  new Set(
    (process.env.ALLOWED_EMAILS ?? "")
      .split(/[\s,]+/)
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );

export const isInvited = (email: string) => invited().has(email.trim().toLowerCase());

const refuse = () => new APIError("FORBIDDEN", { code: NOT_INVITED, message: "This Google account isn't on the Termly invite list." });

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 60,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isInvited(user.email)) throw refuse();
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { email: true } });
          if (!user || !isInvited(user.email)) throw refuse();
        },
      },
    },
  },
  onAPIError: { errorURL: "/sign-in" },
  plugins: [nextCookies()],
});
