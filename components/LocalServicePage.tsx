import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Building2, Check, Clock3, KeyRound, MapPin, Phone, Sparkles } from "lucide-react";
import { PostcodeChecker } from "@/components/PostcodeChecker";
import { QuoteForm } from "@/components/QuoteForm";
import type { LocalPage } from "@/lib/londonPages";
import { getServiceArea } from "@/lib/areas";
import { canonicalUrl, siteConfig } from "@/lib/site";

/** Metadata for a service-in-a-town page, e.g. /preston/end-of-tenancy-cleaning. */
export function localPageMetadata(page: LocalPage, areaSlug: string): Metadata {
  const url = `/${areaSlug}/${page.slug}`;
  return {
    title: { absolute: page.seoTitle },
    description: page.metaDescription,
    alternates: { canonical: url },
    openGraph: { title: page.seoTitle, description: page.metaDescription, url, images: [{ url: "/images/services/end-of-tenancy-cleaning.jpeg", width: 1376, height: 768, alt: page.h1 }] },
  };
}

const pointIcons = [Sparkles, Building2, KeyRound, Clock3];

export function LocalServicePage({ page, areaSlug, pages }: { page: LocalPage; areaSlug: string; pages: readonly LocalPage[] }) {
  const area = getServiceArea(areaSlug)!;
  const name = area.name;
  const url = canonicalUrl(`/${areaSlug}/${page.slug}`);
  const others = pages.filter((item) => item.slug !== page.slug);
  const short = page.menuLabel.replace(new RegExp(` ${name}$`), "");

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: page.h1,
      description: page.metaDescription,
      serviceType: short,
      areaServed: { "@type": "City", name },
      provider: { "@id": `${canonicalUrl()}#business` },
      url,
      ...(page.priceFrom ? { offers: { "@type": "Offer", priceCurrency: "GBP", price: page.priceFrom.toFixed(2), priceSpecification: { "@type": "PriceSpecification", priceCurrency: "GBP", minPrice: page.priceFrom.toFixed(2) }, url } } : {}),
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl() }, { "@type": "ListItem", position: 2, name, item: canonicalUrl(`/areas-we-cover/${areaSlug}`) }, { "@type": "ListItem", position: 3, name: page.h1, item: url }] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: page.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
  ];

  return (
    <main id="main-content">
      {schemas.map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />)}

      <section className="area-detail-hero">
        <div className="area-detail-hero__pattern" />
        <div className="shell area-detail-hero__grid">
          <div className="area-detail-hero__copy">
            <nav className="area-breadcrumb area-breadcrumb--light" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={`/areas-we-cover/${areaSlug}`}>{name}</Link><span>/</span><span>{short}</span></nav>
            <Link className="back-link" href={`/areas-we-cover/${areaSlug}`}><ArrowLeft size={17} /> All {name} cleaning</Link>
            <span className="eyebrow eyebrow--light">{page.eyebrow}{page.priceFrom ? ` · from £${page.priceFrom}` : ""}</span>
            <h1>{page.h1}</h1>
            <p>{page.lead}</p>
            {area.postcodeAreas.length ? <div className="area-postcode-pills" aria-label={`${name} postcode areas we cover`}>{(page.postcodes ?? area.postcodeAreas).slice(0, 10).map((postcode) => <span key={postcode}>{postcode}</span>)}</div> : null}
            <div className="hero__actions">
              <a className="button button--primary" href="#quote-form">Get a free quote <ArrowRight size={18} /></a>
              <a className="button button--ghost" href={siteConfig.phoneHref}><Phone size={18} /> {siteConfig.phoneDisplay}</a>
            </div>
          </div>
          <PostcodeChecker areaSlug={areaSlug} heading={`Check your ${name} postcode`} />
        </div>
      </section>

      <section className="section area-intro">
        <div className="shell area-intro__grid">
          <div>
            <span className="eyebrow">{page.menuLabel}</span>
            <h2>{page.introTitle}</h2>
            {page.intro.map((paragraph) => <p className="lead-copy" key={paragraph.slice(0, 24)}>{paragraph}</p>)}
            <p><Link className="text-link" href={`/services/${page.serviceSlug}`}>{page.serviceLinkLabel ?? "Full service details"} <ArrowRight size={17} /></Link></p>
          </div>
          <ul className="area-highlight-list">{page.included.map((item) => <li key={item}><Check size={18} /><span>{item}</span></li>)}</ul>
        </div>
      </section>

      <section className="section section--pale service-details-section" aria-labelledby="local-points-title">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">Cleaning in {name}</span><h2 id="local-points-title">{page.pointsTitle}</h2></div>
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

      <section className="section">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">How it works</span><h2>From quote to finished clean in four steps.</h2></div>
          <ol className="stage-grid">{page.steps.map((step, index) => <li key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{step.title}</h3><p>{step.detail}</p></li>)}</ol>
        </div>
      </section>

      <section className="section cleaning-form-section area-quote" id="quote-form">
        <div className="shell cleaning-form-layout">
          <div className="cleaning-form-intro">
            <span className="eyebrow">Free {name} quote</span>
            <h2>Tell us about the property.</h2>
            <p>Add your full postcode, the property size and your preferred date. We reply with an itemised quote, and nothing is booked until you're happy with it.</p>
            <ul className="check-list"><li><Check /> Itemised price before you book</li><li><Check /> Open 7 days, 9am to 7pm</li><li><Check /> No payment details needed to enquire</li></ul>
          </div>
          <QuoteForm defaultLocation={name} />
        </div>
      </section>

      <section className="section section--pale area-faq">
        <div className="shell faq-layout">
          <div className="faq-layout__intro">
            <span className="eyebrow">Questions</span>
            <h2>{page.menuLabel}: common questions.</h2>
            {page.blog ? <Link className="text-link" href={page.blog.href}><BookOpen size={17} /> {page.blog.label}</Link> : <Link className="text-link" href="/faqs">All FAQs <ArrowRight size={17} /></Link>}
          </div>
          <div className="faq-list">{page.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div>
        </div>
      </section>

      <section className="section section--compact related-areas">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">More {name} cleaning</span><h2>Other services our {name} team offers.</h2></div>
          <div className="related-area-grid">
            {(page.related ?? []).map((item) => <Link href={item.href} key={item.href}><MapPin size={19} /><div><small>{item.detail}</small><strong>{item.label}</strong></div><ArrowRight size={18} /></Link>)}
            {others.map((item) => <Link href={`/${areaSlug}/${item.slug}`} key={item.slug}><MapPin size={19} /><div><small>{item.menuDetail}</small><strong>{item.menuLabel}</strong></div><ArrowRight size={18} /></Link>)}
          </div>
        </div>
      </section>
    </main>
  );
}
