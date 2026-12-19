"use client";

import { Globe } from "lucide-react";
import { publishEverything } from "@/app/admin/actions";
import { useAction } from "./ui";

export function PublishEverything({ count }: { count: number }) {
  const { pending, run } = useAction();
  return <button type="button" className="a-btn gold small" disabled={pending} onClick={() => run(publishEverything)}><Globe />{pending ? "Publishing…" : `Publish all changes (${count})`}</button>;
}
