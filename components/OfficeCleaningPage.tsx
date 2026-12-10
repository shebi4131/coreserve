import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Camera, Check, ClipboardList, Clock3, MapPin, Phone, RefreshCw } from "lucide-react";
import { QuoteForm } from "@/components/QuoteForm";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { officePages, type OfficePage } from "@/lib/officePages";
import { canonicalUrl, siteConfig } from "@/lib/site";

const pointIcons = [ClipboardList, Clock3, Camera, RefreshCw];

export function officePageMetadata(page: OfficePage): Metadata {
  const url = `/${page.slug}`;
  return {
    title: { absolute: page.seoTitle },
    description: page.metaDescription,
    alternates: { canonical: url },
    openGraph: { title: page.seoTitle, description: page.metaDescription, url, images: [{ url: "/images/services/regular-commercial-cleaning.jpeg", width: 1376, height: 768, alt: page.h1 }] },
  };
}

export function OfficeCleaningPage({ page }: { page: OfficePage }) {
  const url = canonicalUrl(`/${page.slug}`);
  const others = officePages.filter((item) => item.slug !== page.slug);
  const schemas = [
    { "@context": "https://schema.org", "@type": "Service", name: page.h1, description: page.metaDescription, serviceType: "Office cleaning", areaServed: page.places.map((name) => ({ "@type": "Place", name })), provider: { "@id": `${canonicalUrl()}#business` }, url },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl() }, { "@type": "ListItem", position: 2, name: "Commercial and office cleaning", item: canonicalUrl("/services/commercial-office-cleaning") }, { "@type": "ListItem", position: 3, name: page.h1, item: url }] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: page.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
  ];

  return (
    <main id="main-content">
      {schemas.map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />)}

      <section className="area-detail-hero">
        <div className="area-detail-hero__pattern" />
        <div className="shell area-detail-hero__grid office-hero__grid">
          <div className="area-detail-hero__copy">
            <nav className="area-breadcrumb area-breadcrumb--light" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/services/commercial-office-cleaning">Commercial cleaning</Link><span>/</span><span>{page.name}</span></nav>
            <Link className="back-link" href="/services/commercial-office-cleaning"><ArrowLeft size={17} /> Commercial and office cleaning</Link>
            <span className="eyebrow eyebrow--light">{page.eyebrow}</span>
            <h1>{page.h1}</h1>
            <p>{page.lead}</p>
            <div className="hero__actions">
              <a className="button button--primary" href="#quote-form">Get an office cleaning quote <ArrowRight size={18} /></a>
              <a className="button button--ghost" href={siteConfig.phoneHref}><Phone size={18} /> {siteConfig.phoneDisplay}</a>
            </div>
          </div>
          <ResponsiveImage className="office-hero__image" src="/images/services/regular-commercial-cleaning.jpeg" alt={`Office cleaning in ${page.name}`} width={1376} height={768} sizes="(max-width: 980px) calc(100vw - 48px), 42vw" priority />
        </div>
      </section>

      <section className="section area-intro">
        <div className="shell area-intro__grid">
          <div>
            <span className="eyebrow">{page.menuLabel}</span>
            <h2>{page.introTitle}</h2>
            {page.intro.map((paragraph) => <p className="lead-copy" key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          </div>
          <div>
            <h3 className="office-subhead"><Building2 size={18} aria-hidden="true" /> Premises we clean</h3>
            <ul className="area-highlight-list">{page.premises.map((item) => <li key={item}><Check size={18} /><span>{item}</span></li>)}</ul>
          </div>
        </div>
      </section>

      <section className="section section--pale service-details-section" aria-labelledby="office-points-title">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">Contract cleaning</span><h2 id="office-points-title">{page.pointsTitle}</h2></div>
          <div className="service-details">
            {page.points.map((point, index) => {
              const Icon = pointIcons[index % pointIcons.length];
              return (
                <article key={point.heading} className="service-detail-card">
                  <div className="service-detail-card__top"><span className="service-detail-card__icon"><Icon aria-hidden="true" /></span><span className="service-detail-card__number">{String(index + 1).padStart(2, "0")}</span></div>
                  <h3>{point.heading}</h3>
                  <p>{point.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section--compact">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">Areas</span><h2>{page.placesTitle}</h2></div>
          <ul className="office-places">{page.places.map((place) => <li key={place}><MapPin size={15} aria-hidden="true" /> {place}</li>)}</ul>
        </div>
      </section>

      <section className="section cleaning-form-section" id="quote-form">
        <div className="shell cleaning-form-layout">
          <div className="cleaning-form-intro">
            <span className="eyebrow">Free office cleaning quote</span>
            <h2>Tell us about your premises.</h2>
            <p>Add your postcode, the type of premises and how often you would like us to clean. We will arrange a short walk-round or call, then send a written quote with the cost per visit.</p>
            <ul className="check-list"><li><Check /> Written task list for your site</li><li><Check /> Early-morning, evening and weekend visits</li><li><Check /> Photos after each visit</li></ul>
          </div>
          <QuoteForm variant="service" serviceSlug="commercial-office-cleaning" serviceTitle={page.h1} defaultLocation={page.name === "Lancashire" ? "" : page.name} source={`${page.menuLabel} page`} />
        </div>
      </section>

      <section className="section section--pale area-faq">
        <div className="shell faq-layout">
          <div className="faq-layout__intro">
            <span className="eyebrow">Questions</span>
            <h2>{page.menuLabel}: common questions.</h2>
            <Link className="text-link" href="/services/commercial-office-cleaning">Commercial and office cleaning <ArrowRight size={17} /></Link>
          </div>
          <div className="faq-list">{page.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div>
        </div>
      </section>

      <section className="section section--compact related-areas">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">More office cleaning</span><h2>Office cleaning near you.</h2></div>
          <div className="related-area-grid">
            {others.map((item) => <Link href={`/${item.slug}`} key={item.slug}><MapPin size={19} /><div><small>Commercial cleaning</small><strong>{item.menuLabel}</strong></div><ArrowRight size={18} /></Link>)}
            <Link href="/areas-we-cover/preston"><MapPin size={19} /><div><small>All cleaning services</small><strong>Cleaning in Preston & Lancashire</strong></div><ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
