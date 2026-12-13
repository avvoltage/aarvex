import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";

// Customer sign-in only. Signing in never grants staff access: that comes from an Admin record
// (see src/modules/auth/admin.ts) that a Super Admin created by invitation.
export const { handlers, auth, signIn, signOut } = NextAuth({
  // The adapter's types expect the default Prisma client location; ours is generated into src/generated.
  adapter: PrismaAdapter(db as never),
  providers: [Google],
  session: { strategy: "database", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/sign-in" },
  callbacks: {
    // Refuse Google accounts whose email Google has not verified.
    signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return false;
    },
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
