import { Sidebar } from "@/components/admin/sidebar";
import { UiProvider } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [about, why, newEnquiries] = await Promise.all([
    prisma.page.findUnique({ where: { key: "about" }, select: { id: true } }),
    prisma.pageSection.findFirst({ where: { type: "WHY" }, select: { id: true } }),
    user.permissions.includes("enquiries.manage") ? prisma.contactEnquiry.count({ where: { status: "NEW" } }) : 0,
  ]);
  return (
    <UiProvider>
      <div className="lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <Sidebar
          user={{ name: user.name, roleName: user.roleName, permissions: user.permissions }}
          about={about ? `/admin/pages/${about.id}` : "/admin/pages"}
          why={why ? `/admin/sections/${why.id}` : "/admin/sections"}
          newEnquiries={newEnquiries}
        />
        <main className="mx-auto w-full max-w-[1280px] min-w-0 px-4 py-6 sm:px-7 lg:py-8">{children}</main>
      </div>
    </UiProvider>
  );
}
