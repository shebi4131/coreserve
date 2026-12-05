import type { Metadata } from "next";
import Link from "next/link";
import { Camera, ClipboardList, Phone, ShieldCheck } from "lucide-react";
import { QuoteForm } from "@/components/QuoteForm";
import { SocialIcon } from "@/components/SocialIcon";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get a Free Cleaning Quote",
  description: "Get a free, itemised cleaning quote in three short steps. End of tenancy from £110, deep cleaning from £105, plus office, Airbnb and appliance cleaning.",
  alternates: { canonical: "/quote" },
  openGraph: {
    title: "Get a free cleaning quote from Coreserve",
    description: "Three short steps. We only ask what we need to price your clean.",
    url: "/quote",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Coreserve Facilities Group" }],
  },
};

export default function QuotePage() {
  return (
    <main id="main-content" className="quote-page">
      <section className="quote-page__section" aria-labelledby="quote-page-title">
        <div className="quote-page__inner">
          <nav className="quote-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">›</span><span>Get a free quote</span></nav>
          <h1 id="quote-page-title">Get a free cleaning quote</h1>
          <p className="quote-page__lead">Three short steps. We only ask what we need to price your clean, and nothing is booked until you&apos;re happy with the quote.</p>
          <QuoteForm source="Quote page form" />
          <ul className="quote-page__trust">
            <li><ClipboardList size={18} aria-hidden="true" /> Itemised quote before you book</li>
            <li><Camera size={18} aria-hidden="true" /> Completion photos the same day</li>
            <li><ShieldCheck size={18} aria-hidden="true" /> Our own cleaning teams</li>
          </ul>
          <div className="quote-page__alt">
            <span>Prefer to talk?</span>
            <a href={siteConfig.phoneHref}><Phone size={16} aria-hidden="true" /> Call {siteConfig.phoneDisplay}</a>
            <a href={siteConfig.social.whatsapp} target="_blank" rel="noreferrer"><SocialIcon platform="whatsapp" /> WhatsApp us</a>
          </div>
        </div>
      </section>
    </main>
  );
}
