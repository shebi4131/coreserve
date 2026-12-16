import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SocialIcon } from "@/components/SocialIcon";
import { TrustpilotReviewLink } from "@/components/TrustpilotReviewLink";
import { CookiePreferencesLink } from "@/components/MarketingConsent";
import { siteConfig } from "@/lib/site";
import { serviceAreas } from "@/lib/areas";
import { prestonPages } from "@/lib/prestonPages";
import { officePages } from "@/lib/officePages";
import { londonPages } from "@/lib/londonPages";
import { getFooterBlogCategories } from "@/sanity/lib/fetch";

export async function Footer() {
  const categories = await getFooterBlogCategories();

  return (
    <footer className="footer" id="site-footer">
      <div className="shell">
        <div className="footer__grid">
          <div>
            <Logo inverse />
            <p>End-of-tenancy, deep, office and Airbnb cleaning across the UK, with our own teams in Lancashire, Greater Manchester, Merseyside and London.</p>
          </div>
          <div>
            <h2>Explore</h2>
            <nav aria-label="Footer navigation">
              <Link href="/">Home</Link>
              <Link href="/services">Services</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/about">About</Link>
              <Link href="/faqs">FAQs</Link>
              <Link href="/join-us">Join us</Link>
              <Link href="/quote">Get a free quote</Link>
              <Link href="/contact">Contact us</Link>
            </nav>
          </div>
          <div className="footer__areas">
            <h2>Areas we cover</h2>
            <nav aria-label="Cleaning service areas">
              {serviceAreas.map((area) => <Link href={`/areas-we-cover/${area.slug}`} key={area.slug}><span>{area.name}</span><small>{area.region}</small></Link>)}
              <Link className="footer__all-areas" href="/areas-we-cover">Explore all areas <span aria-hidden="true">→</span></Link>
            </nav>
          </div>
          <div className="footer__popular">
            <h2>Popular in Lancashire</h2>
            <nav aria-label="Popular cleaning services in Lancashire">
              {prestonPages.map((page) => <Link href={`/preston/${page.slug}`} key={page.slug}>{page.menuLabel}</Link>)}
              {officePages.map((page) => <Link href={`/${page.slug}`} key={page.slug}>{page.menuLabel}</Link>)}
            </nav>
            <h2>Popular in London</h2>
            <nav aria-label="Popular cleaning services in London">
              {londonPages.map((page) => <Link href={`/london/${page.slug}`} key={page.slug}>{page.menuLabel}</Link>)}
            </nav>
          </div>
          <div>
            <h2>Guides & advice</h2>
            <nav aria-label="Cleaning guides and advice">
              <Link href="/deep-cleaning-checklist">Deep cleaning checklist</Link>
              <Link href="/end-of-tenancy-cleaning-checklist">End of tenancy checklist</Link>
              {categories.map((category) => <Link href={`/blog/category/${category.slug}`} key={category.slug}>{category.title}</Link>)}
              <Link className="footer__all-articles" href="/blog">Explore all articles <span aria-hidden="true">→</span></Link>
            </nav>
          </div>
          <div>
            <h2>Contact</h2>
            <nav aria-label="Contact details">
              <a href={siteConfig.phoneHref}>{siteConfig.phoneDisplay}</a>
              <span>{siteConfig.address.street}, {siteConfig.address.locality}, {siteConfig.address.postcode}</span>
              <span>{siteConfig.coverage.short}</span>
              {siteConfig.businessHours ? <span>{siteConfig.businessHours}</span> : null}
            </nav>
            <div className="footer__socials" role="group" aria-label="Coreserve social media">
              <a href={siteConfig.social.instagram} target="_blank" rel="noreferrer" aria-label="Follow Coreserve on Instagram" title="Instagram"><SocialIcon platform="instagram" /></a>
              <a href={siteConfig.social.facebook} target="_blank" rel="noreferrer" aria-label="Follow Coreserve on Facebook" title="Facebook"><SocialIcon platform="facebook" /></a>
              <a href={siteConfig.social.whatsapp} target="_blank" rel="noreferrer" aria-label="Message Coreserve on WhatsApp" title="WhatsApp"><SocialIcon platform="whatsapp" /></a>
            </div>
            <TrustpilotReviewLink variant="compact" />
            <a className="trustpilot-link trustpilot-link--compact" href={siteConfig.maps.reviews} target="_blank" rel="noopener noreferrer">
              <span>Google reviews</span>
            </a>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} Coreserve Facilities Group. All rights reserved.</span>
          <span className="footer__credit">Developed by <a href="https://www.linkedin.com/in/shoaib-ahmed-bb4186158/" target="_blank" rel="noopener noreferrer">Shoaib Ahmed</a></span>
          <nav className="footer__legal" aria-label="Legal information"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><CookiePreferencesLink /><Link href="/complaints">Complaints</Link></nav>
        </div>
      </div>
    </footer>
  );
}
