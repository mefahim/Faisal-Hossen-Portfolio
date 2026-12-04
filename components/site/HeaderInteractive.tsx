"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { ThemeToggle } from "./ThemeToggle";

export type PublicNavLink = { href: string; label: string };
export function HeaderInteractive({ links, siteName }: { links: PublicNavLink[]; siteName: string }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Header shadow on scroll (Phase 02 mockup, Phase 04): an instant state
  // change, no transition — the transform/opacity-only motion rule is
  // not broken by animating a shadow.
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Closing the mobile menu returns focus to the trigger, so keyboard
  // users are never left on an unmounted link.
  const closeMenu = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeMenu]);

  return <header className={`site-header${scrolled ? " is-scrolled" : ""}`}><div className="header-inner">
    <Link className="wordmark" href="/" aria-label={`${siteName} home`}>{siteName.toUpperCase()}<span aria-hidden="true">·</span></Link>
    <nav className="desktop-nav" aria-label="Primary navigation">{links.map((link) => <Link key={`${link.href}:${link.label}`} href={link.href}>{link.label}</Link>)}</nav>
    <div className="header-actions">
      <ThemeToggle />
      <Link className="header-project-link" href="/contact">Start a project <span aria-hidden="true">↗</span></Link>
      <button ref={triggerRef} className="menu-trigger" type="button" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => (open ? closeMenu() : setOpen(true))}>{open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}</button>
    </div>
  </div>{open ? <div className="mobile-nav-panel" id="mobile-navigation"><nav aria-label="Mobile navigation">{links.map((link) => <Link key={`${link.href}:${link.label}`} href={link.href} onClick={() => closeMenu()}><span>{link.label}</span><span aria-hidden="true">↗</span></Link>)}</nav><Button href="/contact" variant="primary" className="mobile-nav-cta" onClick={() => closeMenu()}>Start a project</Button></div> : null}</header>;
}
