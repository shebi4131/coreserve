import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, ListOrdered, ShoppingBasket, Sparkles } from "lucide-react";
import { PrintButton } from "@/components/PrintButton";
import { PRICES } from "@/lib/prices";
import { canonicalUrl } from "@/lib/site";

const title = "Deep Cleaning Checklist UK: Room by Room (Printable)";
const description = "A printable room-by-room deep cleaning checklist for your house or flat: kitchen, bathroom, bedrooms and living areas, plus what to do first and how long it takes.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/deep-cleaning-checklist" },
  openGraph: { title, description, url: "/deep-cleaning-checklist", images: [{ url: "/images/services/deep-move-cleaning.jpeg", width: 1376, height: 768, alt: "Deep cleaning a kitchen" }] },
};

const supplies = [
  "Microfibre cloths (separate ones for kitchen, bathroom and glass)",
  "Vacuum with crevice and brush tools",
  "Mop and bucket, or a steam mop for hard floors",
  "Degreaser for the kitchen and limescale remover for the bathroom",
  "Non-scratch scourer, old toothbrush and grout brush",
  "Glass cleaner or a squeegee",
  "Rubber gloves and bin bags",
  "A step stool for high cupboards, light fittings and cobwebs",
];

const rooms = [
  {
    id: "kitchen",
    name: "Kitchen",
    note: "The kitchen takes longest. Start with the oven so it can soak while you do everything else.",
    items: [
      "Oven: racks and trays soaking, inside, door glass and seals degreased",
      "Hob, knobs and the wall or splashback behind it",
      "Extractor hood, underside and grease filter",
      "Microwave inside and out, including the turntable",
      "Fridge and freezer emptied, shelves out, seals and inside wiped (defrost the freezer first)",
      "Dishwasher filter, door seal and spray arms",
      "Washing machine drawer, door seal and drum",
      "Cupboards and drawers emptied and wiped inside and out",
      "Tops of wall cupboards and the gap above them",
      "Worktops, sink, taps and plughole descaled",
      "Kick boards, skirting, light switches and sockets",
      "Bin cleaned and disinfected",
      "Floor vacuumed in the corners and under appliances, then mopped",
    ],
  },
  {
    id: "bathroom",
    name: "Bathroom",
    note: "Spray limescale remover on the shower and taps first and let it work while you clean the rest.",
    items: [
      "Shower head descaled and shower screen cleared of limescale",
      "Tiles and grout scrubbed, including the corners",
      "Silicone sealant checked for mould",
      "Bath, sink, taps and overflows",
      "Toilet inside, outside, behind and the base",
      "Extractor fan cover dusted and wiped",
      "Mirror, cabinet and shelves inside and out",
      "Radiator or towel rail",
      "Door, handle, frame and light switch",
      "Floor, edges and behind the toilet mopped",
    ],
  },
  {
    id: "bedrooms",
    name: "Bedrooms",
    note: "Strip the beds first and put the bedding in the wash, so it is done by the time you finish.",
    items: [
      "Bedding washed, mattress vacuumed and turned",
      "Under the bed vacuumed",
      "Wardrobes and drawers emptied and wiped inside",
      "Tops of wardrobes and high shelves dusted",
      "Headboard, bedside tables and lamps",
      "Light fittings and lampshades",
      "Window sills, frames and the inside of the windows",
      "Skirting boards, doors and door frames",
      "Radiators, front, back and the gap behind",
      "Carpet vacuumed around the edges, or hard floor mopped",
    ],
  },
  {
    id: "living-areas",
    name: "Living room and dining areas",
    note: "Work from the ceiling down: cobwebs and lights first, floors last.",
    items: [
      "Cobwebs in ceiling corners and coving",
      "Light fittings, lampshades and ceiling fan",
      "Shelves, ornaments and picture frames",
      "TV, TV unit and the cables behind",
      "Sofa cushions lifted, sofa vacuumed underneath and down the sides",
      "Curtains vacuumed or blinds wiped slat by slat",
      "Windows, sills and frames",
      "Radiators, skirting boards and plug sockets",
      "Furniture moved and the floor underneath cleaned",
      "Carpet or rug vacuumed slowly in both directions, hard floor mopped",
    ],
  },
  {
    id: "hallways",
    name: "Hallways, stairs and the whole house",
    note: "These are the touch points everyone uses and nobody notices until they are clean.",
    items: [
      "Front door, letterbox and door handle inside and out",
      "Light switches, sockets and door handles in every room",
      "Banisters, spindles and handrail",
      "Stairs vacuumed edge to edge",
      "Skirting boards along the hallway and landing",
      "Smoke alarm covers and air vents dusted",
      "Coat hooks, shoe rack and under-stairs cupboard",
      "Bins emptied and taken out",
    ],
  },
];

const faqs = [
  { question: "What is included in a deep clean?", answer: "A deep clean goes beyond a regular tidy. It covers the places that build up over months: inside the oven and appliances, limescale in the bathroom, grout, skirting boards, the tops of cupboards, behind and under furniture, light fittings, radiators and the inside of cupboards and drawers." },
  { question: "How long does it take to deep clean a house?", answer: "Doing it yourself, a one-bedroom flat usually takes most of a day and a three-bedroom house can take two days or more, depending on the condition and how many appliances you include. A professional team with the right equipment works faster, and your quote confirms the time and price." },
  { question: "What order should you deep clean a house in?", answer: "Start with the jobs that need soaking time, like the oven and limescale. Then work room by room, from top to bottom and from the back of the house towards the front door. Dust before you vacuum, and leave floors until last in each room." },
  { question: "How often should you deep clean your home?", answer: "Most homes benefit from a full deep clean once or twice a year, often in spring and before Christmas. You will also want one when you move in or out, after building work, or after illness in the house." },
  { question: "How much does a professional deep clean cost?", answer: `Our deep cleaning starts from £${PRICES.deepCleaning}. The final price depends on the number of bedrooms and bathrooms, the condition and any extras such as oven cleaning from £${PRICES.oven}. Your quote is itemised, so you see the cost of each part before you book.` },
  { question: "Is a deep clean the same as an end of tenancy clean?", answer: "They are similar, but an end of tenancy clean is matched to the check-in inventory so you get your deposit back. If you are moving out, use our end of tenancy cleaning checklist instead." },
];

export default function DeepCleaningChecklistPage() {
  const url = canonicalUrl("/deep-cleaning-checklist");
  const schemas = [
    { "@context": "https://schema.org", "@type": "FAQPage", url, mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl() }, { "@type": "ListItem", position: 2, name: "Deep cleaning checklist", item: url }] },
  ];

  return (
    <main id="main-content" className="dc-checklist">
      {schemas.map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />)}

      <section className="page-hero dc-hero">
        <div className="shell page-hero__grid">
          <div>
            <nav className="quote-breadcrumb quote-breadcrumb--light" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">›</span><span>Deep cleaning checklist</span></nav>
            <span className="eyebrow eyebrow--light">Free printable checklist</span>
            <h1>Deep cleaning checklist, room by room.</h1>
          </div>
          <div>
            <p>Everything to clean in a proper top-to-bottom deep clean of a UK house or flat, in the order that saves you time. Tick it off on screen or print it out.</p>
            <div className="hero__actions">
              <PrintButton />
              <Link className="button button--primary" href="/quote?service=deep-move-cleaning">Book a deep clean from £{PRICES.deepCleaning} <ArrowRight size={18} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section dc-intro">
        <div className="shell dc-intro__grid">
          <div className="dc-answer">
            <span className="eyebrow">The short answer</span>
            <p>A deep clean covers the places a weekly clean skips: <strong>inside the oven and appliances, limescale and grout in the bathroom, skirting boards, the tops of cupboards, under and behind furniture, light fittings and radiators.</strong> Gather your supplies first, start with the jobs that need soaking time, then work room by room from top to bottom, finishing with the floors.</p>
          </div>
          <nav className="dc-jump" aria-label="Jump to a room">
            <strong>Jump to</strong>
            <a href="#before-you-start">Before you start</a>
            {rooms.map((room) => <a key={room.id} href={`#${room.id}`}>{room.name}</a>)}
            <a href="#how-long">How long it takes</a>
            <a href="#faqs">Questions</a>
          </nav>
        </div>
      </section>

      <section className="section section--pale" id="before-you-start">
        <div className="shell dc-prep">
          <div>
            <span className="eyebrow"><ShoppingBasket size={15} aria-hidden="true" /> Before you start</span>
            <h2>What you need for a deep clean</h2>
            <ul className="dc-list">{supplies.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <span className="eyebrow"><ListOrdered size={15} aria-hidden="true" /> The order that saves time</span>
            <h2>Deep clean in this order</h2>
            <ol className="dc-steps">
              <li><strong>Declutter first.</strong> Clear surfaces, floors and the insides of cupboards, or you will clean around things.</li>
              <li><strong>Start the soaking jobs.</strong> Oven degreaser, oven racks and bathroom limescale remover go on first.</li>
              <li><strong>Top to bottom.</strong> Ceilings, lights and high shelves, then surfaces, then skirting boards.</li>
              <li><strong>Dry before wet.</strong> Dust and vacuum before you wipe and mop, so you are not pushing dust into wet surfaces.</li>
              <li><strong>Back to front.</strong> Finish each room at its door and the house at the front door, so you do not walk over clean floors.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="section-heading split-heading">
            <div><span className="eyebrow">Room by room</span><h2>The full deep cleaning checklist</h2></div>
            <p>Tick each task as you go. Your ticks stay on this page until you refresh, and the printed version has empty boxes to tick by hand.</p>
          </div>
          <div className="dc-rooms">
            {rooms.map((room, index) => (
              <article className="dc-room" id={room.id} key={room.id}>
                <span className="dc-room__number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{room.name}</h3>
                <p className="dc-room__note">{room.note}</p>
                <ul>
                  {room.items.map((item) => <li key={item}><label><input type="checkbox" /><span>{item}</span></label></li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--pale" id="how-long">
        <div className="shell dc-time">
          <div>
            <span className="eyebrow"><Clock3 size={15} aria-hidden="true" /> How long it takes</span>
            <h2>How long does a deep clean take?</h2>
            <p className="lead-copy">It depends on the size of the home, how long since the last deep clean and how many appliances you include. As a rough guide for doing it yourself:</p>
            <table className="dc-table">
              <thead><tr><th scope="col">Property</th><th scope="col">Doing it yourself</th></tr></thead>
              <tbody>
                <tr><td>Studio or 1-bed flat</td><td>Most of a day</td></tr>
                <tr><td>2-bed flat or house</td><td>A full day, often more</td></tr>
                <tr><td>3-bed house</td><td>Around two days</td></tr>
                <tr><td>4-bed house or larger</td><td>Two days or more</td></tr>
              </tbody>
            </table>
            <p>Ovens with baked-on grease, heavy limescale and full cupboards add the most time.</p>
          </div>
          <aside className="dc-cta">
            <Sparkles aria-hidden="true" />
            <h2>Rather hand it over?</h2>
            <p>Our own teams deep clean homes across Lancashire, Greater Manchester, Merseyside and London, working through this list with professional equipment. You get an itemised quote before you book, and completion photos the same day.</p>
            <ul>
              <li>Deep cleaning from <strong>£{PRICES.deepCleaning}</strong></li>
              <li>Oven cleaning from <strong>£{PRICES.oven}</strong></li>
              <li>Fridge or freezer from <strong>£{PRICES.fridgeFreezer}</strong></li>
              <li>Washing machine from <strong>£{PRICES.washingMachine}</strong></li>
            </ul>
            <Link className="button button--primary" href="/quote?service=deep-move-cleaning">Get a free deep clean quote <ArrowRight size={18} /></Link>
            <Link className="text-link" href="/services/deep-move-cleaning">About our deep cleaning service <ArrowRight size={16} /></Link>
            <Link className="text-link" href="/preston/deep-cleaning">Deep cleaning in Preston <ArrowRight size={16} /></Link>
          </aside>
        </div>
      </section>

      <section className="section" id="faqs">
        <div className="shell faq-layout">
          <div className="faq-layout__intro">
            <span className="eyebrow">Questions</span>
            <h2>Deep cleaning questions.</h2>
            <div className="dc-related">
              <Link className="text-link" href="/blog/how-to-prepare-your-home-for-a-professional-deep-clean"><BookOpen size={17} aria-hidden="true" /> How to prepare your home for a deep clean</Link>
              <Link className="text-link" href="/end-of-tenancy-cleaning-checklist"><BookOpen size={17} aria-hidden="true" /> End of tenancy cleaning checklist</Link>
              <Link className="text-link" href="/services/washing-machine-cleaning"><BookOpen size={17} aria-hidden="true" /> Washing machine cleaning</Link>
            </div>
          </div>
          <div className="faq-list">{faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div>
        </div>
      </section>
    </main>
  );
}
