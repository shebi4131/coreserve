import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ClipboardCheck, MapPin, Phone, PoundSterling, ShieldCheck, Tag } from "lucide-react";
import { QuoteForm } from "@/components/QuoteForm";
import { ServiceMark } from "@/components/ServiceMark";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { TrustStrip } from "@/components/TrustStrip";
import { getService, services } from "@/lib/services";
import { canonicalUrl, siteConfig } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }));
}

type ServicePageProps = { params: Promise<{ slug: string }> };

const detailIcons = [ClipboardCheck, PoundSterling, ShieldCheck, MapPin] as const;

const serviceImages = {
  "end-of-tenancy-cleaning": { src: "/images/services/end-of-tenancy-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve team carrying out an end-of-tenancy clean" },
  "bnb-housekeeping": { src: "/images/services/bnb-housekeeping.jpeg", width: 1312, height: 816, alt: "Guest-ready B&B bedroom prepared for a short let arrival" },
  "deep-move-cleaning": { src: "/images/services/deep-move-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve team deep cleaning a kitchen" },
  "commercial-office-cleaning": { src: "/images/services/regular-commercial-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve team providing commercial and office cleaning" },
  "carpet-upholstery-cleaning": { src: "/images/services/specialist-cleaning.jpeg", width: 1312, height: 816, alt: "Coreserve professional carrying out carpet and upholstery cleaning" },
  "oven-cleaning": { src: "/images/services/deep-move-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve professional oven cleaning in a domestic kitchen" },
  "fridge-freezer-cleaning": { src: "/images/services/end-of-tenancy-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve team cleaning kitchen appliances including a fridge freezer" },
  "washing-machine-cleaning": { src: "/images/services/end-of-tenancy-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve team cleaning kitchen appliances including a washing machine" },
  "microwave-cleaning": { src: "/images/services/deep-move-cleaning.jpeg", width: 1264, height: 848, alt: "Coreserve professional cleaning a kitchen microwave" },
  "jet-washing": { src: "/images/services/services-hero.jpeg", width: 1376, height: 768, alt: "Coreserve jet washing and pressure washing team with equipment" },
  "after-builders-cleaning": { src: "/images/services/services-hero.jpeg", width: 1376, height: 768, alt: "Coreserve cleaning team prepared for an after-builders clean" },
} as const;

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  const image = serviceImages[service.slug as keyof typeof serviceImages];

  return {
    title: service.seoTitle ? { absolute: service.seoTitle } : service.title,
    description: service.metaDescription,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title: service.seoTitle || `${service.title} | Coreserve`,
      description: service.metaDescription,
      url: `/services/${service.slug}`,
      images: [{ url: image.src, width: image.width, height: image.height, alt: image.alt }],
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();
  const serviceImage = serviceImages[service.slug as keyof typeof serviceImages];

  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.summary,
    serviceType: service.title,
    areaServed: ["Lancashire", "Greater Manchester", "Merseyside", "Greater London"],
    provider: {
      "@id": `${canonicalUrl()}#business`,
    },
    ...(service.prices?.length ? {
      offers: service.prices.map((price) => ({
        "@type": "Offer",
        name: price.item,
        priceCurrency: "GBP",
        price: price.from.toFixed(2),
        priceSpecification: { "@type": "PriceSpecification", priceCurrency: "GBP", minPrice: price.from.toFixed(2) },
        url: canonicalUrl(`/services/${service.slug}`),
      })),
    } : {}),
  };
  const headlinePrice = service.prices?.[0];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: service.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
  };

  const related = services.filter((item) => item.slug !== service.slug && item.category === service.category).slice(0, 2);
  const faqIllustration = { src: "/illustrations/schedule-cleanup.svg", width: 480, height: 272 };

  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }} />
      <section className="service-page-hero">
        <div className="shell service-page-hero__grid">
          <div>
            <Link className="back-link" href="/services"><ArrowLeft size={17} /> All services</Link>
            <span className="eyebrow eyebrow--light">{service.category}</span>
            <h1>{service.title}</h1>
            <p>{service.headline}</p>
            <div className="hero__actions">
              <a className="button button--primary" href="#quote-form">Request this service <ArrowUpRight size={18} /></a>
              <a className="button button--ghost" href={siteConfig.phoneHref}><Phone size={18} /> Call us</a>
            </div>
          </div>
          <div className="service-hero-visual">
            <ResponsiveImage src={serviceImage.src} alt={serviceImage.alt} width={serviceImage.width} height={serviceImage.height} sizes="(max-width: 980px) calc(100vw - 48px), 42vw" priority />
            <aside className="service-brief">
              <ServiceMark icon={service.icon} />
              <span>Most useful for</span>
              <strong>{service.audience}</strong>
              <hr />
              {headlinePrice ? <p className="service-brief__price">From <strong>£{headlinePrice.from}</strong></p> : null}
              <p>Across the UK</p>
            </aside>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className="section cleaning-form-section" id="quote-form">
        <div className="shell cleaning-form-layout">
          <div className="cleaning-form-intro">
            <span className="eyebrow">Request a quotation</span>
            <h2>Get an itemised quote</h2>
            <p>Choose the cleaning you need and tell us about the property, timing and access. We reply with an itemised quote listing each room, task and extra, so you can see the cost of each part before booking.</p>
            <ul className="check-list">
              <li><Check /> Multiple cleaning services in one enquiry</li>
              <li><Check /> Cleaning across the UK</li>
              <li><Check /> Residential, commercial and managed properties</li>
              <li><Check /> Completion photos and a written summary the same day</li>
            </ul>
          </div>
          <QuoteForm variant="service" serviceSlug={service.slug} serviceTitle={service.title} />
        </div>
      </section>

      <section className="section">
        <div className="shell service-content-grid">
          <article>
            <span className="eyebrow">The service</span>
            <h2>What to expect</h2>
            <p className="lead-copy">{service.intro}</p>
            <h3>What the agreed scope can include</h3>
            <ul className="detail-list detail-list--large">
              {service.includes.map((item) => <li key={item}><Check size={18} /> <span>{item}</span></li>)}
            </ul>
            {service.guide ? <p><Link className="text-link" href={service.guide.href}>{service.guide.label} <ArrowRight size={17} /></Link></p> : null}
            {service.areaLinks?.length ? <div className="service-area-links">{service.areaLinks.map((link) => <Link key={link.href} href={link.href}>{link.label} <ArrowRight size={15} /></Link>)}</div> : null}
          </article>
          <aside className="preparation-card">
            <ClipboardCheck />
            <span className="eyebrow">Before we quote</span>
            <h2>Details that help us respond properly</h2>
            <ul>{service.preparation.map((item) => <li key={item}>{item}</li>)}</ul>
            <a className="button button--dark" href="#quote-form">Prepare your enquiry <ArrowRight size={18} /></a>
          </aside>
        </div>
      </section>

      {service.prices?.length ? (
        <section className="section section--compact service-prices-section" aria-labelledby="service-prices-title">
          <div className="shell">
            <div className="section-heading split-heading">
              <div><span className="eyebrow">Prices</span><h2 id="service-prices-title">{service.shortTitle} prices</h2></div>
              <p>Starting prices for a standard job. Size, condition and access can change the price, so your itemised quote confirms the exact cost before you book. No hidden extras.</p>
            </div>
            <ul className="price-grid">
              {service.prices.map((price, index) => (
                <li key={price.item} className={index === 0 ? "price-card price-card--main" : "price-card"}>
                  <Tag aria-hidden="true" />
                  <span>{price.item}</span>
                  <strong><small>from</small> £{price.from}</strong>
                </li>
              ))}
            </ul>
            <a className="button button--dark" href="#quote-form">Get your exact price <ArrowRight size={18} /></a>
          </div>
        </section>
      ) : null}

      {service.details?.length ? (
        <section className="section service-details-section" aria-labelledby="service-details-title">
          <div className="shell">
            <div className="section-heading">
              <span className="eyebrow">{service.shortTitle}</span>
              <h2 id="service-details-title">{service.detailsTitle || `${service.shortTitle}: what to know`}</h2>
            </div>
            <div className="service-details">
              {service.details.map((detail, index) => {
                const Icon = detailIcons[index % detailIcons.length];
                return (
                  <article key={detail.heading} className="service-detail-card">
                    <div className="service-detail-card__top"><span className="service-detail-card__icon"><Icon aria-hidden="true" /></span><span className="service-detail-card__number">{String(index + 1).padStart(2, "0")}</span></div>
                    <h3>{detail.heading}</h3>
                    <p>{detail.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section section--pale">
        <div className="shell">
          <div className="section-heading">
            <span className="eyebrow">How it works</span>
            <h2>From enquiry to sign-off in four steps.</h2>
          </div>
          <ol className="stage-grid">
            {service.process.map((step, index) => (
              <li key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{step.title}</h3><p>{step.detail}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="shell faq-layout">
          <div className="faq-layout__intro"><span className="eyebrow">Questions</span><h2 className="service-faq-title">Useful details before you book.</h2><img className="faq-illustration" src={faqIllustration.src} alt="" width={faqIllustration.width} height={faqIllustration.height} loading="lazy" decoding="async" /></div>
          <div className="faq-list">
            {service.faqs.map((faq) => (
              <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>
            ))}
          </div>
        </div>
      </section>

      {service.slug === "end-of-tenancy-cleaning" ? (
        <section className="checklist-callout">
          <div className="shell checklist-callout__inner">
            <div><span className="eyebrow eyebrow--light">Room-by-room scope</span><h2>See the end-of-tenancy checklist.</h2><p>Review the areas we discuss when preparing an itemised quotation.</p></div>
            <Link className="button button--primary" href="/end-of-tenancy-cleaning-checklist">Open the checklist <ArrowRight size={18} /></Link>
          </div>
        </section>
      ) : null}

      <section className="section section--compact related-services">
        <div className="shell">
          <div className="section-heading"><span className="eyebrow">Related services</span><h2>You may also need</h2></div>
          <div className="related-grid">
            {related.map((item) => (
              <Link href={`/services/${item.slug}`} key={item.slug}><ServiceMark icon={item.icon} /><div><h3>{item.title}</h3><p>{item.summary}</p></div><ArrowUpRight /></Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
