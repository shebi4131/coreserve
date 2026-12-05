"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { initialiseMetaPixel, MARKETING_CONSENT_KEY } from "@/lib/meta-pixel";

const OPEN_COOKIE_PREFERENCES = "coreserve:open-cookie-preferences";

export function CookiePreferencesLink() {
  return <button type="button" className="cookie-preferences-link" aria-controls="cookie-preferences" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES))}>Cookie preferences</button>;
}

type Choice = "accepted" | "rejected";

export function MarketingConsent() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const lastPage = useRef<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MARKETING_CONSENT_KEY);
      const value = saved === "accepted" || saved === "rejected" ? saved : null;
      setChoice(value);
      setMarketing(value === "accepted");
    } catch { /* Leave tracking off when storage is unavailable. */ }
    setReady(true);
    const openPreferences = () => {
      setOpen(true);
      setManaging(true);
    };
    window.addEventListener(OPEN_COOKIE_PREFERENCES, openPreferences);
    return () => window.removeEventListener(OPEN_COOKIE_PREFERENCES, openPreferences);
  }, []);

  useEffect(() => {
    if (choice !== "accepted" || pathname.startsWith("/admin")) return;
    try {
      initialiseMetaPixel();
      if (lastPage.current !== pathname) {
        window.fbq?.("track", "PageView");
        lastPage.current = pathname;
      }
    } catch { /* Tracking must not affect navigation. */ }
  }, [choice, pathname]);

  function saveChoice(nextChoice: Choice) {
    try { localStorage.setItem(MARKETING_CONSENT_KEY, nextChoice); } catch {
      setChoice("rejected");
      setOpen(false);
      return;
    }
    if (nextChoice === "rejected") {
      window.fbq?.("consent", "revoke");
      lastPage.current = null;
    }
    setChoice(nextChoice);
    setMarketing(nextChoice === "accepted");
    setOpen(false);
    setManaging(false);
  }

  if (!ready || pathname.startsWith("/admin")) return null;
  if (choice !== null && !open) return null;

  return (
    <section id="cookie-preferences" className="cookie-card" role="dialog" aria-modal="false" aria-labelledby="cookie-card-title">
      <h2 id="cookie-card-title">We use cookies</h2>
      <p>Some cookies are needed for the site to work. With your OK we also use marketing cookies to measure our Facebook and Instagram adverts. You can still use the site and get a quote if you say no. <Link href="/privacy#cookies">Privacy policy</Link></p>

      {managing ? (
        <div className="cookie-card__options">
          <div className="cookie-card__option">
            <div><strong>Strictly necessary</strong><small>Needed for the site, your cookie choice and forms to work.</small></div>
            <span className="cookie-card__always">Always on</span>
          </div>
          <label className="cookie-card__option">
            <div><strong>Marketing</strong><small>Meta Pixel, to measure Facebook and Instagram adverts.</small></div>
            <input className="cookie-switch" type="checkbox" role="switch" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} aria-label="Marketing cookies" />
          </label>
        </div>
      ) : null}

      <div className="cookie-card__actions">
        {managing
          ? <button type="button" className="cookie-btn" onClick={() => saveChoice(marketing ? "accepted" : "rejected")}>Save choices</button>
          : <button type="button" className="cookie-btn" onClick={() => setManaging(true)} aria-expanded={false}>Manage</button>}
        <button type="button" className="cookie-btn" onClick={() => saveChoice("rejected")}>Reject all</button>
        <button type="button" className="cookie-btn cookie-btn--primary" onClick={() => saveChoice("accepted")}>Accept all</button>
      </div>
    </section>
  );
}
