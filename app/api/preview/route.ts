import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Only same-site paths are allowed as a target, otherwise this would be an open redirect. */
const safePath = (value: string | null) => (value && /^\/(?![/\\])[\w\-/?=&#]*$/.test(value) ? value : "/");

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const path = safePath(searchParams.get("path"));
  const draft = await draftMode();
  if (searchParams.get("exit")) {
    draft.disable();
    redirect(path);
  }
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!user.permissions.includes("content.edit")) return new Response("Forbidden", { status: 403 });
  draft.enable();
  redirect(path);
}
