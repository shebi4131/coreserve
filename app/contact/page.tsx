import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3, MapPin, Navigation, Phone, Star } from "lucide-react";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { SocialIcon } from "@/components/SocialIcon";
import { canonicalUrl, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Coreserve, the Preston cleaning company at 131 Bootle Street. Call, WhatsApp or get a free itemised quote for end of tenancy, deep, office and Airbnb cleaning.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Coreserve Facilities Group",
    description: "Call, WhatsApp or get a free cleaning quote online.",
    url: "/contact",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Coreserve Facilities Group" }],
  },
};

const faqs = [
  { question: "What is the quickest way to get a cleaning price?", answer: "Use our online quote form, which takes about a minute. You can also call or WhatsApp us with the postcode, property size, type of clean and your preferred date, and we'll confirm the price in writing before anything is booked." },
  { question: "Which areas do you clean?", answer: "We clean homes and businesses across the UK, with our own teams in Preston and Lancashire, Greater Manchester, Merseyside and London. Enter your postcode on the quote form or our areas page to check your date." },
  { question: "Who carries out the cleaning?", answer: "Our own Coreserve cleaning teams. You get an itemised quote first, then completion photos and a written summary the same day." },
  { question: "How much does a clean cost?", answer: "End of tenancy cleaning starts from £110 and deep cleaning from £105. The final price depends on the size, condition, access and any extras, and your quote lists every part." },
  { question: "How do I raise a problem with a job?", answer: "Call or WhatsApp us with the address and booking date as soon as possible, and include photos if you can. Our complaints page explains how we review it and what happens next." },
  { question: "Are you hiring cleaners?", answer: "Yes. If you'd like to work with us, apply through our careers page and tell us which area you're based in." },
];

export default function ContactPage() {
  const whatsappQuote = `${siteConfig.social.whatsapp}?text=${encodeURIComponent("Hi Coreserve, I'd like a cleaning quote.")}`;
  const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", url: canonicalUrl("/contact"), mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return (
    <main id="main-content" className="contact-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }} />

      <section className="contact-top">
        <div className="shell">
          <nav className="quote-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">›</span><span>Contact</span></nav>
          <div className="contact-top__grid">
            <div>
              <span className="eyebrow">Contact</span>
              <h1>Contact Coreserve</h1>
              <p>Call, WhatsApp or visit us for end of tenancy, deep, office and Airbnb cleaning. For a price, the quote form is the quickest route: it takes about a minute.</p>
              <div className="contact-top__actions">
                <Link className="button button--primary" href="/quote">Get a free quote <ArrowRight size={18} /></Link>
                <a className="button button--outline" href={siteConfig.phoneHref}><Phone size={18} /> Call {siteConfig.phoneDisplay}</a>
              </div>
            </div>
            <ResponsiveImage className="contact-top__image" src="/images/about/about-operations.jpeg" alt="Coreserve cleaning team going through the job checklist" width={1264} height={848} sizes="(max-width: 980px) calc(100vw - 48px), 45vw" priority />
          </div>
        </div>
      </section>

      <section className="section contact-ways" aria-labelledby="contact-ways-title">
        <div className="shell">
          <h2 id="contact-ways-title">Ways to reach us</h2>
          <ul className="contact-ways__grid">
            <li><a href={siteConfig.phoneHref}><span className="contact-ways__icon"><Phone aria-hidden="true" /></span><strong>Phone</strong><b>{siteConfig.phoneDisplay}</b><small>Best for urgent and same-day requests</small></a></li>
            <li><a href={whatsappQuote} target="_blank" rel="noreferrer"><span className="contact-ways__icon"><SocialIcon platform="whatsapp" /></span><strong>WhatsApp</strong><b>{siteConfig.phoneDisplay}</b><small>Send photos of the property or job</small></a></li>
            <li><a href={siteConfig.maps.directions} target="_blank" rel="noreferrer"><span className="contact-ways__icon"><MapPin aria-hidden="true" /></span><strong>Office</strong><b>{siteConfig.address.street}, {siteConfig.address.locality} {siteConfig.address.postcode}</b><small>Preston, Lancashire</small></a></li>
            <li><a href={siteConfig.social.instagram} target="_blank" rel="noreferrer"><span className="contact-ways__icon"><SocialIcon platform="instagram" /></span><strong>Social</strong><b>@coreserve_group</b><small>Message us on Instagram or Facebook</small></a></li>
          </ul>

          <div className="contact-info-row">
            <div className="contact-hours">
              <h3><Clock3 size={20} aria-hidden="true" /> Opening hours</h3>
              <dl>
                <div><dt>Monday to Friday</dt><dd>9am to 7pm</dd></div>
                <div><dt>Saturday and Sunday</dt><dd>9am to 7pm</dd></div>
              </dl>
              <div className="contact-hours__actions">
                <a className="button button--dark button--small" href={siteConfig.phoneHref}><Phone size={16} /> Call now</a>
                <a className="button button--outline button--small" href={whatsappQuote} target="_blank" rel="noreferrer"><SocialIcon platform="whatsapp" /> WhatsApp</a>
              </div>
            </div>
            <div className="contact-other">
              <h3>Other enquiries</h3>
              <ul>
                <li><Link href="/quote">Get a free cleaning quote <ArrowRight size={16} /></Link></li>
                <li><Link href="/prices">See our cleaning prices <ArrowRight size={16} /></Link></li>
                <li><Link href="/complaints">Something not right with a job? Our complaints procedure <ArrowRight size={16} /></Link></li>
                <li><Link href="/join-us">Looking for work? Apply for cleaning jobs <ArrowRight size={16} /></Link></li>
                <li><a href={siteConfig.maps.reviews} target="_blank" rel="noreferrer">Read or leave a Google review <Star size={16} /></a></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-location" aria-labelledby="contact-location-title">
        <div className="shell contact-location__grid">
          <div className="contact-location__copy">
            <span className="eyebrow eyebrow--light">Our Preston office</span>
            <h2 id="contact-location-title">Find Coreserve in Preston.</h2>
            <p>We clean properties across the UK, with our own teams in Lancashire, Greater Manchester, Merseyside and London.</p>
            <address><MapPin aria-hidden="true" /><span><strong>Coreserve Facilities Group</strong>{siteConfig.address.street}<br />{siteConfig.address.locality}, {siteConfig.address.postcode}</span></address>
            <a className="button button--primary" href={siteConfig.maps.directions} target="_blank" rel="noreferrer">Get directions <Navigation size={18} /></a>
          </div>
          <div className="contact-map">
            <iframe src={siteConfig.maps.embed} title="Map showing Coreserve Facilities Group at 131 Bootle Street, Preston" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
        </div>
      </section>

      <section className="section contact-faqs" aria-labelledby="contact-faqs-title">
        <div className="shell">
          <div className="contact-faqs__head"><span className="eyebrow">Frequently asked questions</span><h2 id="contact-faqs-title">Contact FAQs</h2><p>Who to contact and how quickly you can get a price.</p></div>
          <div className="contact-faqs__list">
            {faqs.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary><span>{String(index + 1).padStart(2, "0")}</span>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
