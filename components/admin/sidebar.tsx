"use client";

import {
  Award, BookOpen, CircleHelp, ListOrdered, Newspaper, ExternalLink, FileText, FolderTree, Home, Images, Inbox, KeyRound, LayoutDashboard, Link2, LogOut, Mail,
  Menu, MonitorPlay, Package, PanelBottom, Quote, ScrollText, Search, Settings, Star, Factory, Users, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/admin/actions";
import type { Permission } from "@/lib/permissions";

type Item = { label: string; href: string; icon: LucideIcon; permission?: Permission; also?: string[]; exact?: boolean };
type Group = { label: string; items: Item[] };

const groups = (about: string, why: string): Group[] => [
  { label: "", items: [{ label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard }] },
  {
    label: "Website",
    items: [
      { label: "Website Content", href: "/admin/pages", icon: FileText, permission: "content.edit" },
      { label: "Homepage Sections", href: "/admin/sections", icon: Home, permission: "content.edit" },
      { label: "Hero & Banners", href: "/admin/banners", icon: MonitorPlay, permission: "content.edit" },
      { label: "About Us", href: about, icon: BookOpen, permission: "content.edit", exact: true },
      { label: "Why Nirusha", href: why, icon: Star, permission: "content.edit", exact: true },
      { label: "Benefits & Trust Indicators", href: "/admin/trust", icon: Award, permission: "content.edit", also: ["/admin/benefits"] },
      { label: "Steps & Partner Benefits", href: "/admin/steps", icon: ListOrdered, permission: "content.edit" },
      { label: "Blogs", href: "/admin/posts", icon: Newspaper, permission: "content.edit" },
      { label: "Testimonials", href: "/admin/testimonials", icon: Quote, permission: "content.edit" },
      { label: "FAQ Management", href: "/admin/faqs", icon: CircleHelp, permission: "content.edit" },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, permission: "content.edit" },
      { label: "Product Categories", href: "/admin/categories", icon: FolderTree, permission: "content.edit" },
      { label: "Industries", href: "/admin/industries", icon: Factory, permission: "content.edit" },
    ],
  },
  {
    label: "Structure",
    items: [
      { label: "Navigation Management", href: "/admin/navigation", icon: Link2, permission: "content.edit" },
      { label: "Footer Management", href: "/admin/footer", icon: PanelBottom, permission: "content.edit" },
      { label: "Media Library", href: "/admin/media", icon: Images, permission: "content.edit" },
    ],
  },
  {
    label: "Contacts",
    items: [
      { label: "Contact Enquiries", href: "/admin/enquiries", icon: Inbox, permission: "enquiries.manage" },
      { label: "Newsletter Subscribers", href: "/admin/newsletter", icon: Mail, permission: "newsletter.manage" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "SEO Settings", href: "/admin/seo", icon: Search, permission: "settings.manage" },
      { label: "Website Settings", href: "/admin/site", icon: Settings, permission: "settings.manage" },
      { label: "Admin Users", href: "/admin/users", icon: Users, permission: "users.manage" },
      { label: "Audit Log", href: "/admin/audit", icon: ScrollText, permission: "audit.view" },
    ],
  },
];

export function Sidebar({ user, about, why, newEnquiries }: {
  user: { name: string; roleName: string; permissions: Permission[] };
  about: string;
  why: string;
  newEnquiries: number;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const inside = (href: string) => path === href || path.startsWith(`${href}/`);
  const active = (i: Item) =>
    i.exact ? path === i.href : [i.href, ...(i.also ?? [])].some(inside) && path !== about && path !== why;

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-2 text-white lg:hidden">
        <span className="serif text-lg">Nirusha Admin</span>
        <button type="button" className="p-2" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-nav" aria-label={open ? "Close menu" : "Open menu"}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <aside
        id="admin-nav"
        className={`${open ? "flex" : "hidden"} fixed inset-x-0 top-[54px] bottom-0 z-30 flex-col overflow-y-auto bg-ink px-3 pb-4 text-[13.5px] text-white lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <p className="serif hidden px-3 pt-5 pb-3 text-xl lg:block">Nirusha Admin</p>
        <nav className="a-nav flex-1" aria-label="Admin" onClick={() => setOpen(false)}>
          {groups(about, why).map((g) => {
            const items = g.items.filter((i) => !i.permission || user.permissions.includes(i.permission));
            if (!items.length) return null;
            return (
              <div key={g.label}>
                {g.label && <p className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-[0.12em] text-[#9b917f] uppercase">{g.label}</p>}
                {items.map((i) => (
                  <Link key={i.label} href={i.href} aria-current={active(i) ? "page" : undefined}>
                    <i.icon aria-hidden />
                    <span className="flex-1">{i.label}</span>
                    {i.href === "/admin/enquiries" && newEnquiries > 0 && (
                      <span className="rounded-full bg-gold-light px-2 text-xs font-bold text-charcoal" aria-label={`${newEnquiries} new`}>{newEnquiries}</span>
                    )}
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="a-nav mt-4 border-t border-white/15 pt-3">
          <a href="/" target="_blank" rel="noopener"><ExternalLink aria-hidden />View website</a>
          <Link href="/admin/account" onClick={() => setOpen(false)} aria-current={path === "/admin/account" ? "page" : undefined}>
            <KeyRound aria-hidden />
            <span className="min-w-0"><span className="block truncate">{user.name}</span><span className="block text-xs text-[#9b917f]">{user.roleName}</span></span>
          </Link>
          <form action={logout}>
            <button className="flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 font-medium text-[#cfc7b9] hover:bg-white/10 hover:text-white"><LogOut size={16} aria-hidden />Sign out</button>
          </form>
        </div>
      </aside>
    </>
  );
}
