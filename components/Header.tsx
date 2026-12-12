"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Armchair, BedDouble, Building2, ChevronDown, Clock3, CookingPot, Droplets, Hammer, KeyRound, MapPin, Menu, Microwave, Phone, Refrigerator, Sparkles, Tag, WashingMachine, X } from "lucide-react";
import { lowestPrice, PRICES } from "@/lib/prices";
import { Logo } from "@/components/Logo";
import { serviceAreas } from "@/lib/areas";
import { londonPages } from "@/lib/londonPages";
import { officePages } from "@/lib/officePages";
import { SocialIcon } from "@/components/SocialIcon";
import { siteConfig } from "@/lib/site";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/faqs", label: "FAQs" },
  { href: "/blog", label: "Blog" },
  { href: "/join-us", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

const price = (amount: number) => `£${amount}`;

const serviceGroups = [
  {
    title: "Homes & lettings",
    description: "Move-outs, move-ins and changeovers",
    links: [
      { href: "/services/end-of-tenancy-cleaning", label: "End of tenancy", detail: "Move-out cleans for deposits", price: price(PRICES.endOfTenancy), icon: KeyRound },
      { href: "/services/deep-move-cleaning", label: "Deep & move cleaning", detail: "A full top-to-bottom reset", price: price(PRICES.deepCleaning), icon: Sparkles },
      { href: "/services/bnb-housekeeping", label: "Airbnb & housekeeping", detail: "Guest-ready changeovers", icon: BedDouble },
      { href: "/services/after-builders-cleaning", label: "After-builders", detail: "Post-renovation dust", icon: Hammer },
    ],
  },
  {
    title: "Kitchen appliances",
    description: "On their own or added to any clean",
    links: [
      { href: "/services/oven-cleaning", label: "Oven cleaning", detail: "Ovens, hobs and extractors", price: price(PRICES.oven), icon: CookingPot },
      { href: "/services/fridge-freezer-cleaning", label: "Fridge & freezer", detail: "Cleaned and sanitised", price: price(PRICES.fridgeFreezer), icon: Refrigerator },
      { href: "/services/washing-machine-cleaning", label: "Washing machine", detail: "Seal, drawer and drum", price: price(PRICES.washingMachine), icon: WashingMachine },
      { href: "/services/microwave-cleaning", label: "Microwave", detail: "Inside and out", price: price(PRICES.microwave), icon: Microwave },
    ],
  },
  {
    title: "Specialist & commercial",
    description: "Surfaces, outdoors and workplaces",
    links: [
      { href: "/services/carpet-upholstery-cleaning", label: "Carpet & upholstery", detail: "Carpets, sofas, curtains", price: price(PRICES.sofa), icon: Armchair },
      { href: "/services/jet-washing", label: "Jet washing", detail: "Driveways, patios, decking", price: price(PRICES.driveway), icon: Droplets },
      { href: "/services/commercial-office-cleaning", label: "Commercial & office", detail: "Offices and workplaces", icon: Building2 },
      { href: "/prices", label: "All prices", detail: "Full price list", icon: Tag },
    ],
  },
];

export function Header() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<"services" | "areas" | null>(null);
  const mobileMenuRef = useRef<HTMLDetailsElement>(null);
  const isActive = (href: string) => pathname === href
    || (href === "/services" && (pathname.startsWith("/services/") || pathname.startsWith("/office-cleaning-") || pathname.includes("-checklist")))
    || (href === "/areas-we-cover" && (pathname.startsWith("/areas-we-cover/") || pathname.startsWith("/london/")))
    || (href === "/blog" && pathname.startsWith("/blog/"));

  useEffect(() => {
    setOpenMenu(null);
    mobileMenuRef.current?.removeAttribute("open");
  }, [pathname]);

  const closeMenus = () => {
    setOpenMenu(null);
    mobileMenuRef.current?.removeAttribute("open");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  return (
    <>
      <div className="utility-bar">
        <div className="shell utility-bar__inner">
          <p className="utility-bar__tagline"><b>End of tenancy, deep and office</b> cleaning · <Link className="utility-bar__areas" href="/areas-we-cover">Across the UK <ArrowRight size={13} aria-hidden="true" /></Link></p>
          <div className="utility-bar__contact">
            {siteConfig.businessHours ? <span className="utility-bar__hours"><Clock3 size={15} aria-hidden="true" /> {siteConfig.businessHours}</span> : null}
            <a className="utility-bar__phone" href={siteConfig.phoneHref}><Phone size={15} aria-hidden="true" /> {siteConfig.phoneDisplay}</a>
            <ul className="utility-bar__social" aria-label="Coreserve on social media">
              <li><a href={siteConfig.social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><SocialIcon platform="facebook" /></a></li>
              <li><a href={siteConfig.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><SocialIcon platform="instagram" /></a></li>
              <li><a href={siteConfig.social.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp"><SocialIcon platform="whatsapp" /></a></li>
            </ul>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="shell site-header__inner">
          <Logo />
          <nav className="desktop-nav" aria-label="Main navigation">
            <Link className={isActive("/") ? "is-active" : undefined} aria-current={isActive("/") ? "page" : undefined} href="/">Home</Link>
            <div
              className={`nav-mega nav-services${openMenu === "services" ? " is-open" : ""}`}
              onMouseEnter={() => setOpenMenu("services")}
              onMouseLeave={() => setOpenMenu(null)}
              onFocus={() => setOpenMenu("services")}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
              }}
            >
              <Link className={isActive("/services") ? "is-active" : undefined} aria-current={pathname === "/services" ? "page" : undefined} href="/services" onNavigate={closeMenus}>Services <ChevronDown size={15} aria-hidden="true" /></Link>
              <div className="services-menu" aria-label="Cleaning services">
                <div className="mega-menu__heading"><div><span>Cleaning services</span><p>Start with the type of property or work.</p></div><Link href="/services" onNavigate={closeMenus}>View all services <ArrowRight size={15} /></Link></div>
                <div className="mega-menu__body">
                <div className="services-menu__groups">
                  {serviceGroups.map((group) => (
                    <section className="services-menu__group" key={group.title}>
                      <div className="services-menu__group-title"><span>{group.title}</span><small>{group.description}</small></div>
                      <div>
                        {group.links.map((service) => (
                          <Link className={pathname === service.href ? "is-active" : undefined} aria-current={pathname === service.href ? "page" : undefined} key={service.href} href={service.href} onNavigate={closeMenus}>
                            <span className="services-menu__icon"><service.icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
                            <span><strong>{service.label}</strong><small>{service.detail}</small></span>
                            {"price" in service && service.price ? <em className="services-menu__price">from <b>{service.price}</b></em> : null}
                          </Link>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
                <div className="mega-menu__columns">
                  <section aria-label="Office cleaning by area">
                    <span><Building2 size={15} aria-hidden="true" /> Office cleaning by area</span>
                    {officePages.map((page) => <Link className={pathname === `/${page.slug}` ? "is-active" : undefined} href={`/${page.slug}`} key={page.slug} onNavigate={closeMenus}>{page.name}<ArrowRight size={14} aria-hidden="true" /></Link>)}
                  </section>
                  <section aria-label="Free cleaning guides">
                    <span><Sparkles size={15} aria-hidden="true" /> Free guides</span>
                    <Link className={pathname === "/deep-cleaning-checklist" ? "is-active" : undefined} href="/deep-cleaning-checklist" onNavigate={closeMenus}>Deep cleaning checklist<ArrowRight size={14} aria-hidden="true" /></Link>
                    <Link className={pathname === "/end-of-tenancy-cleaning-checklist" ? "is-active" : undefined} href="/end-of-tenancy-cleaning-checklist" onNavigate={closeMenus}>End of tenancy checklist<ArrowRight size={14} aria-hidden="true" /></Link>
                  </section>
                </div>
                </div>
                <Link className="mega-menu__feature" href="/prices" onNavigate={closeMenus}><span>Prices from £{lowestPrice}</span><strong>See our full price list. Free itemised quotes, no hidden extras.</strong><ArrowRight size={18} /></Link>
              </div>
            </div>
            <Link className={isActive("/prices") ? "is-active" : undefined} aria-current={isActive("/prices") ? "page" : undefined} href="/prices">Prices</Link>
            <div
              className={`nav-mega nav-areas${openMenu === "areas" ? " is-open" : ""}`}
              onMouseEnter={() => setOpenMenu("areas")}
              onMouseLeave={() => setOpenMenu(null)}
              onFocus={() => setOpenMenu("areas")}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
              }}
            >
              <Link className={isActive("/areas-we-cover") ? "is-active" : undefined} aria-current={pathname === "/areas-we-cover" ? "page" : undefined} href="/areas-we-cover" onNavigate={closeMenus}>Areas <ChevronDown size={15} aria-hidden="true" /></Link>
              <div className="areas-menu" aria-label="Cleaning service areas">
                <div className="mega-menu__heading"><div><span>Areas we cover</span><p>Our own teams in four regions. UK-wide enquiries welcome.</p></div><Link href="/areas-we-cover" onNavigate={closeMenus}>Explore all areas <ArrowRight size={15} /></Link></div>
                <div className="mega-menu__body">
                <div className="areas-menu__grid">
                  {serviceAreas.map((area) => (
                    <Link className={pathname === `/areas-we-cover/${area.slug}` ? "is-active" : undefined} aria-current={pathname === `/areas-we-cover/${area.slug}` ? "page" : undefined} href={`/areas-we-cover/${area.slug}`} key={area.slug} onNavigate={closeMenus}>
                      <span className="areas-menu__icon"><MapPin size={18} aria-hidden="true" /></span>
                      <span><small>{area.region}</small><strong>{area.name}</strong><em>{area.postcodeAreas.slice(0, 3).join(" · ")}</em></span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
                <div className="mega-menu__columns">
                  <section aria-label="Popular London cleaning services">
                    <span><MapPin size={15} aria-hidden="true" /> Popular in London</span>
                    {londonPages.map((page) => <Link className={pathname === `/london/${page.slug}` ? "is-active" : undefined} aria-current={pathname === `/london/${page.slug}` ? "page" : undefined} href={`/london/${page.slug}`} key={page.slug} onNavigate={closeMenus}>{page.menuLabel}<ArrowRight size={14} aria-hidden="true" /></Link>)}
                  </section>
                  <section aria-label="Office cleaning in Lancashire">
                    <span><Building2 size={15} aria-hidden="true" /> Office cleaning</span>
                    {officePages.map((page) => <Link className={pathname === `/${page.slug}` ? "is-active" : undefined} href={`/${page.slug}`} key={page.slug} onNavigate={closeMenus}>{page.menuLabel}<ArrowRight size={14} aria-hidden="true" /></Link>)}
                  </section>
                </div>
                </div>
                <div className="areas-menu__footer">
                  <div><strong>Not sure which area?</strong><span>Check a postcode in seconds.</span></div>
                  <Link href="/areas-we-cover#coverage-checker" onNavigate={closeMenus}>Check coverage <ArrowRight size={16} /></Link>
                </div>
              </div>
            </div>
            {links.slice(1).map((link) => <Link className={isActive(link.href) ? "is-active" : undefined} aria-current={isActive(link.href) ? "page" : undefined} key={link.href} href={link.href}>{link.label}</Link>)}
            <Link className="button button--primary header-cta" href="/quote">Get a free quote</Link>
          </nav>
          <details className="mobile-menu" ref={mobileMenuRef}>
            <summary aria-label="Open navigation"><Menu className="menu-open" /><X className="menu-close" /></summary>
            <nav aria-label="Mobile navigation">
              <Link className={isActive("/") ? "is-active" : undefined} aria-current={isActive("/") ? "page" : undefined} href="/">Home</Link>
              <div className="mobile-nav-services">
                <Link className={isActive("/services") ? "is-active" : undefined} aria-current={pathname === "/services" ? "page" : undefined} href="/services">Services</Link>
                {serviceGroups.map((group) => <div className="mobile-nav-group" key={group.title}><strong>{group.title}</strong><div>{group.links.map((service) => <Link className={pathname === service.href ? "is-active" : undefined} aria-current={pathname === service.href ? "page" : undefined} key={service.href} href={service.href} onNavigate={closeMenus}><service.icon size={16} strokeWidth={1.8} aria-hidden="true" /><span>{service.label}</span></Link>)}</div></div>)}
              </div>
              <div className="mobile-nav-group"><strong>Office cleaning</strong><div>{officePages.map((page) => <Link className={pathname === `/${page.slug}` ? "is-active" : undefined} href={`/${page.slug}`} key={page.slug} onNavigate={closeMenus}><Building2 size={16} strokeWidth={1.8} aria-hidden="true" /><span>{page.name}</span></Link>)}</div></div>
              <div className="mobile-nav-group"><strong>Free guides</strong><div><Link href="/deep-cleaning-checklist" onNavigate={closeMenus}><Sparkles size={16} strokeWidth={1.8} aria-hidden="true" /><span>Deep cleaning checklist</span></Link><Link href="/end-of-tenancy-cleaning-checklist" onNavigate={closeMenus}><KeyRound size={16} strokeWidth={1.8} aria-hidden="true" /><span>End of tenancy checklist</span></Link></div></div>
              <Link className={isActive("/prices") ? "is-active" : undefined} aria-current={isActive("/prices") ? "page" : undefined} href="/prices">Prices</Link>
              <div className="mobile-nav-areas">
                <Link className={isActive("/areas-we-cover") ? "is-active" : undefined} aria-current={pathname === "/areas-we-cover" ? "page" : undefined} href="/areas-we-cover">Areas we cover</Link>
                <div>{serviceAreas.map((area) => <Link className={pathname === `/areas-we-cover/${area.slug}` ? "is-active" : undefined} aria-current={pathname === `/areas-we-cover/${area.slug}` ? "page" : undefined} href={`/areas-we-cover/${area.slug}`} key={area.slug} onNavigate={closeMenus}><MapPin size={15} /><span>{area.name}</span><small>{area.region}</small></Link>)}{londonPages.map((page) => <Link className={pathname === `/london/${page.slug}` ? "is-active" : undefined} href={`/london/${page.slug}`} key={page.slug} onNavigate={closeMenus}><MapPin size={15} /><span>{page.menuLabel}</span><small>London</small></Link>)}</div>
              </div>
              {links.slice(1).map((link) => <Link className={isActive(link.href) ? "is-active" : undefined} aria-current={isActive(link.href) ? "page" : undefined} key={link.href} href={link.href}>{link.label}</Link>)}
              <Link className="button button--primary" href="/quote">Get a free quote</Link>
              <a href={siteConfig.phoneHref}>Call {siteConfig.phoneDisplay}</a>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
