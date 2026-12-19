import "server-only";
import { prisma } from "@/lib/db";

export async function audit(user: { id: string; name: string } | null, action: string, target = "", detail = "") {
  await prisma.auditLog.create({
    data: { userId: user?.id, userName: user?.name ?? "", action, target, detail: detail.slice(0, 500) },
  });
}
