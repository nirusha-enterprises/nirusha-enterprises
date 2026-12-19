import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/parts";
import { PasswordForm } from "@/components/admin/password-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your account" };

export default async function Account() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Your account" description={`${user.name}, ${user.email}. Role: ${user.roleName}.`} />
      <PasswordForm />
    </>
  );
}
