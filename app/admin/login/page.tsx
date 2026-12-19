import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin/dashboard");
  return (
    <main className="grid min-h-screen place-items-center p-5">
      <div className="a-card w-full max-w-sm p-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-gold-deep uppercase">Nirusha Enterprises</p>
        <h1 className="mt-1 mb-6">Sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
