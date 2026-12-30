"use client";

import { AnimatePresence, m } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SmartLink } from "@/components/shared/smart-link";
import type { Media, NavNode } from "@/lib/content/types";

type Props = { siteName: string; logo: Media | null; mobileLogo: Media | null; nav: NavNode[]; ctaLabel: string; ctaUrl: string };

function Logo({ media, name }: { media: Media | null; name: string }) {
  if (!media) return <span className="serif text-xl font-semibold">{name}</span>;
  return <Image src={media.url} alt={media.alt || name} width={media.width} height={media.height} sizes="220px" loading="eager" />;
}

const isActive = (path: string, url: string) => (url === "/" ? path === "/" : path === url || path.startsWith(`${url}/`));

/** A dropdown entry can have its own address outside the parent's, such as /our-story below About. */
const isItemActive = (path: string, item: NavNode) => isActive(path, item.url) || item.children.some((c) => c.url !== "/" && isActive(path, c.url));

export function Header({ siteName, logo, mobileLogo, nav, ctaLabel, ctaUrl }: Props) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawer = drawerPath === path;
  const burger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the drawer is open: lock scrolling, keep Tab inside it, close on Escape and return focus to the button.
  useEffect(() => {
    if (!drawer) return;
    const button = burger.current;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerPath(null);
        button?.focus();
      }
      if (e.key !== "Tab" || !panel.current || !button) return;
      const items = [button, ...panel.current.querySelectorAll<HTMLElement>("a,button")];
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? index - 1 : index + 1;
      if (next < 0 || next >= items.length) {
        e.preventDefault();
        items[(next + items.length) % items.length].focus();
      }
    };
    const onResize = () => window.innerWidth >= 1024 && setDrawerPath(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [drawer]);

  return (
    <>
      <header className={`header ${path === "/" ? "over" : ""} ${scrolled ? "scrolled" : ""}`}>
        <div className="header-inner">
          <Link href="/" className="logo desk" aria-label={`${siteName} – home`}><Logo media={logo} name={siteName} /></Link>
          <Link href="/" className="logo mob" aria-label={`${siteName} – home`}><Logo media={mobileLogo ?? logo} name={siteName} /></Link>

          <nav aria-label="Main" className="desk">
            <ul className="nav" style={{ top: "50%", translate: "0 -50%" }}>
              {nav.map((item) => {
                const open = menu === item.id;
                return (
                  <li
                    key={item.id}
                    className={open ? "open" : ""}
                    onMouseEnter={() => setMenu(item.id)}
                    onMouseLeave={() => setMenu(null)}
                    onFocus={() => setMenu(item.id)}
                    onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setMenu(null)}
                    onKeyDown={(e) => e.key === "Escape" && setMenu(null)}
                    onClick={() => setMenu(null)}
                  >
                    <SmartLink
                      href={item.url}
                      newTab={item.newTab}
                      className="top"
                      aria-current={isItemActive(path, item) ? "page" : undefined}
                      aria-expanded={item.children.length ? open : undefined}
                    >
                      {item.label}
                      {item.children.length > 0 && <ChevronDown aria-hidden />}
                    </SmartLink>
                    <AnimatePresence>
                      {open && item.children.length > 0 && (
                        <m.div
                          className="dropdown"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          transition={{ duration: 0.22 }}
                        >
                          <ul>
                            {item.children.map((child) => (
                              <li key={child.id}><SmartLink href={child.url} newTab={child.newTab}>{child.label}</SmartLink></li>
                            ))}
                          </ul>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </nav>
          {ctaLabel && ctaUrl && (
            <SmartLink href={ctaUrl} className="btn btn-gold quote desk">{ctaLabel} <ArrowRight aria-hidden /></SmartLink>
          )}

          <button
            ref={burger}
            type="button"
            className="burger"
            aria-label={drawer ? "Close menu" : "Open menu"}
            aria-expanded={drawer}
            aria-controls="mobile-menu"
            onClick={() => setDrawerPath(drawer ? null : path)}
          >
            <div aria-hidden><span /><span /><span /></div>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {drawer && (
          <m.div
            id="mobile-menu"
            ref={panel}
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.35 }}
          >
            <nav aria-label="Mobile">
              <ul>
                {nav.map((item) => (
                  <li key={item.id} className="border-b border-[var(--line)]">
                    <MobileItem item={item} path={path} onNavigate={() => setDrawerPath(null)} />
                  </li>
                ))}
              </ul>
              {ctaLabel && ctaUrl && (
                <SmartLink href={ctaUrl} className="btn btn-gold btn-md mt-7 w-full" onClick={() => setDrawerPath(null)}>
                  {ctaLabel} <ArrowRight aria-hidden />
                </SmartLink>
              )}
            </nav>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MobileItem({ item, path, onNavigate }: { item: NavNode; path: string; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center">
        <SmartLink
          href={item.url}
          newTab={item.newTab}
          onClick={onNavigate}
          aria-current={isItemActive(path, item) ? "page" : undefined}
          className="serif flex-1 py-3.5 text-[22px] aria-[current=page]:text-gold-deep"
        >
          {item.label}
        </SmartLink>
        {item.children.length > 0 && (
          <button type="button" className="grid size-12 place-items-center" aria-expanded={open} aria-label={`${item.label} submenu`} onClick={() => setOpen(!open)}>
            <ChevronDown aria-hidden className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <m.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
            {item.children.map((child) => (
              <li key={child.id} className="last:pb-3">
                <SmartLink href={child.url} newTab={child.newTab} onClick={onNavigate} className="block py-2.5 pl-4 text-[16px] text-muted">{child.label}</SmartLink>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </>
  );
}
