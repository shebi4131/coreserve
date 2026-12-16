import { PRICES } from "@/lib/prices";

/** Service-in-a-town landing pages. London ones are served at /london/[slug]. */
export type LocalPage = {
  /** Postcode districts shown as pills (defaults to the area's postcode areas). */
  postcodes?: readonly string[];
  /** Extra internal links shown with the related services. */
  related?: readonly { href: string; label: string; detail: string }[];
  slug: string;
  /** Main service page this landing page supports. */
  serviceSlug: string;
  /** Link text from the London page to the main service page. */
  serviceLinkLabel?: string;
  menuLabel: string;
  menuDetail: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  eyebrow: string;
  lead: string;
  priceFrom?: number;
  introTitle: string;
  intro: readonly string[];
  included: readonly string[];
  pointsTitle: string;
  points: readonly { heading: string; body: string }[];
  steps: readonly { title: string; detail: string }[];
  faqs: readonly { question: string; answer: string }[];
  blog?: { href: string; label: string };
};
export type LondonPage = LocalPage;

export const quoteSteps = (what: string, team = "London") => [
  { title: "Send the details", detail: `Your postcode, the property size and ${what}. A few photos help us price it accurately.` },
  { title: "Get an itemised quote", detail: "Every part of the job is listed with its price, so you can add or drop extras before you book." },
  { title: "We clean to a checklist", detail: `Our ${team} team works room by room to an agreed checklist, with parking and access sorted in advance.` },
  { title: "Photos the same day", detail: "You get completion photos and a short written summary, ready to forward to your agent, landlord or guest." },
] as const;

export const londonPages: readonly LondonPage[] = [
  {
    slug: "end-of-tenancy-cleaning",
    serviceSlug: "end-of-tenancy-cleaning",
    serviceLinkLabel: "End of tenancy cleaning: full checklist and prices",
    menuLabel: "End of tenancy London",
    menuDetail: "Move-out cleans for your deposit",
    h1: "End of tenancy cleaning in London",
    seoTitle: "End of Tenancy Cleaning London | From £110, Itemised Quotes",
    metaDescription: `End of tenancy cleaning across London from £${PRICES.endOfTenancy}. Cleaned to your check-in inventory, oven and carpet add-ons, photos sent the same day.`,
    eyebrow: "London move-out cleaning",
    lead: "Moving out of a London flat or house? We clean it to the standard in your check-in inventory, so the check-out goes as smoothly as possible.",
    priceFrom: PRICES.endOfTenancy,
    introTitle: "A move-out clean that matches your inventory.",
    intro: [
      "Most London deposit deductions come down to cleaning, and nearly always the same few things: a greasy oven, limescale on the shower screen, dust on skirting boards and marks inside the kitchen cupboards. Those are exactly the areas our checklist is built around.",
      "Tell us your postcode, the number of bedrooms and bathrooms and your check-out date. You'll get an itemised quote with the main clean, the oven, the fridge and any carpets on separate lines, so you only pay for what the property actually needs.",
    ],
    included: [
      "Kitchen degreased, inside cupboards, hob and extractor",
      "Bathrooms descaled: taps, screens, tiles and grout",
      "Skirting boards, doors, switches and sockets wiped",
      "Inside wardrobes, drawers and window sills",
      "Floors vacuumed and mopped throughout",
      `Oven (from £${PRICES.oven}), fridge (from £${PRICES.fridgeFreezer}) and carpets as extras`,
    ],
    pointsTitle: "Why London move-outs need a little more planning",
    points: [
      { heading: "Hard water and limescale", body: "London's water is hard, so limescale builds up quickly on taps, shower heads and screens. We descale properly rather than just wiping surfaces." },
      { heading: "Flats, stairs and no lift", body: "A fourth-floor flat with no lift takes longer than a house with a driveway. Tell us about access and we'll plan the time and equipment for it." },
      { heading: "Parking and permits", body: "Controlled parking zones are everywhere in London. Let us know if there's a permit, a visitor bay or a car park nearby, so the team isn't stuck circling the block." },
      { heading: "Month-end check-outs", body: "Most London tenancies end in the last few days of the month, and weekends fill up first. Book as early as you can, and tell us if your date moves." },
    ],
    steps: quoteSteps("your check-out date"),
    faqs: [
      { question: "How much is end of tenancy cleaning in London?", answer: `Our end of tenancy cleaning starts from £${PRICES.endOfTenancy}. The final price depends on the number of bedrooms and bathrooms, whether the property is furnished, its condition, access and parking, and extras like oven or carpet cleaning. Your quote lists every part.` },
      { question: "Can my landlord make me pay for a professional clean?", answer: "No. Under the Tenant Fees Act 2019, landlords and letting agents in England can't require you to pay for a professional clean. You do have to return the property as clean as it was at check-in, allowing for fair wear and tear." },
      { question: "Do I need to be there during the clean?", answer: "No. Most London tenants leave a key with the agent, use a key safe or arrange a handover. Tell us how we get in and where the keys go afterwards." },
      { question: "Is carpet cleaning included?", answer: "Carpets are vacuumed as part of every end of tenancy clean. A deep carpet clean is an extra, and it's worth adding if your inventory says the carpets were professionally cleaned at check-in or if there are stains." },
      { question: "What if the inventory clerk flags something?", answer: "Send us the check-out report and photos straight away. We review it against our completion photos and the agreed checklist, and talk you through the next step." },
    ],
    blog: { href: "/blog/end-of-tenancy-cleaning-london", label: "Read our guide: end of tenancy cleaning in London" },
  },
  {
    slug: "airbnb-cleaning",
    serviceSlug: "bnb-housekeeping",
    menuLabel: "Airbnb cleaning London",
    menuDetail: "Short let changeovers",
    h1: "Airbnb and short let cleaning in London",
    seoTitle: "Airbnb Cleaning London | Short Let Changeover Cleaning",
    metaDescription: "Airbnb and short let changeover cleaning in London: beds made, linen changed, bathrooms and kitchens reset, restocking and issues reported between guests.",
    eyebrow: "London short let changeovers",
    lead: "Changeover cleaning for Airbnb hosts and short let managers across London. Beds made, bathrooms and kitchen reset, supplies restocked, and anything wrong reported before the next guest arrives.",
    introTitle: "Guest-ready between every booking.",
    intro: [
      "In London, a short let lives or dies on its reviews, and \"clean\" is the first thing guests rate. The changeover window is often just a few hours between check-out and check-in, so the clean has to be quick, consistent and done to the same checklist every time.",
      "We agree that checklist with you at the start: how you like the beds made, where the spare linen lives, what gets restocked and how you want issues reported. After each clean you get photos, so you can see the place is ready without leaving home.",
    ],
    included: [
      "Beds stripped and remade, linen changed",
      "Bathrooms cleaned and towels replaced",
      "Kitchen reset, dishes done, bins emptied",
      "Floors vacuumed and mopped",
      "Toiletries, tea, coffee and basics restocked",
      "Damage, breakages or missing items reported with photos",
    ],
    pointsTitle: "Built around how London short lets work",
    points: [
      { heading: "Tight turnaround windows", body: "Late check-outs and early check-ins are common. Tell us your usual times and we'll plan around them, including same-day changeovers where we can." },
      { heading: "Keys and lockboxes", body: "Most London hosts use a key safe or smart lock. We confirm access for each property once, then work to it every time." },
      { heading: "Linen and laundry", body: "Let us know whether you use your own linen or a laundry service, and where clean sets are stored, so beds are always made the same way." },
      { heading: "Photos after every clean", body: "Completion photos and a short note after each changeover, so you can check the place before the next guest arrives." },
    ],
    steps: quoteSteps("how many bookings you get each month"),
    faqs: [
      { question: "How much does Airbnb cleaning cost in London?", answer: "Changeovers are priced per property after a quick look at the size, number of beds and bathrooms, linen arrangements and how often you need us. Send the details for a free quote." },
      { question: "Can you do same-day changeovers?", answer: "Yes, where the timing works. Tell us your usual check-out and check-in times and we'll confirm what we can cover." },
      { question: "Do you provide linen and supplies?", answer: "We work with your linen and supplies, or with your laundry service. We restock the basics you leave for us and let you know when anything is running low." },
      { question: "What happens if a guest has caused damage?", answer: "We photograph anything broken, missing or damaged and report it to you straight away, so you have evidence for the platform or the guest." },
      { question: "Do you clean for property managers with several flats?", answer: "Yes. We work with hosts and short let managers with one or several London properties, to the same checklist across every flat." },
    ],
  },
  {
    slug: "letting-agent-cleaning",
    serviceSlug: "end-of-tenancy-cleaning",
    menuLabel: "Lettings cleaning London",
    menuDetail: "For agents and landlords",
    h1: "Lettings cleaning for London agents and landlords",
    seoTitle: "Lettings Cleaning London | For Letting Agents & Landlords",
    metaDescription: "Cleaning for London letting agents and landlords: check-out, pre-let and void property cleans to inventory standard, with photos and a written summary.",
    eyebrow: "London letting agents and landlords",
    lead: "One cleaning partner for check-outs, pre-let cleans and void properties across London. Cleaned to inventory standard, with photos and a written summary you can put straight on the file.",
    priceFrom: PRICES.endOfTenancy,
    introTitle: "Get properties re-let faster.",
    intro: [
      "Every day a London property sits empty costs the landlord money. When a tenant leaves, you need the place cleaned to inventory standard, quickly, and with evidence that it was done, so the next tenant can move in and any deposit discussion is straightforward.",
      "We work with letting agents, landlords and property managers on check-out cleans, pre-let cleans and void properties. You give us the inventory and access details, we clean to them, and you get completion photos with a written summary the same day.",
    ],
    included: [
      "Check-out cleans to the check-in inventory",
      "Pre-let cleans before a new tenancy starts",
      "Void property and in-between-tenancies cleans",
      "Oven, fridge, carpet and appliance extras",
      "Communal areas for blocks and HMOs",
      "Photos and a written summary for your records",
    ],
    pointsTitle: "How we make it easy for your team",
    points: [
      { heading: "One point of contact", body: "Send jobs by phone, email or WhatsApp. We confirm the date, access and price, then keep you updated until the keys are back." },
      { heading: "Keys and access handled", body: "Office key collection, key safes or meeting your inventory clerk. We agree the arrangement once and stick to it." },
      { heading: "Evidence on every job", body: "Completion photos and a written summary for every clean, ready to attach to the property file or the deposit scheme." },
      { heading: "Clear, itemised pricing", body: "Every quote lists the main clean and each extra separately, so you can pass costs to the right party without guesswork." },
    ],
    steps: quoteSteps("the inventory or check-out date"),
    faqs: [
      { question: "Do you work with letting agents across London?", answer: "Yes. We clean for letting agents, landlords and property managers across central London and the boroughs. Send the postcode to confirm availability for your date." },
      { question: "Can you clean before a new tenant moves in?", answer: "Yes. Pre-let and void property cleans are a large part of our work, including after decorating or minor works." },
      { question: "How do we send jobs?", answer: "Call, email or WhatsApp us with the address, property size, access details and date. We confirm a price before anything is booked." },
      { question: "Do you send proof of the clean?", answer: "Every job comes with completion photos and a written summary, sent the same day." },
      { question: "Can you handle regular work for a portfolio?", answer: "Yes. Tell us roughly how many properties and turnovers you have each month and we'll agree a simple way of working." },
    ],
  },
  {
    slug: "deep-cleaning",
    serviceSlug: "deep-move-cleaning",
    menuLabel: "Deep cleaning London",
    menuDetail: "Top-to-bottom resets",
    h1: "Deep cleaning in London",
    seoTitle: "Deep Cleaning London | From £105, Itemised Quotes",
    metaDescription: `Deep cleaning for London homes and flats from £${PRICES.deepCleaning}. Kitchens degreased, bathrooms descaled, floors and fittings done. For move-ins, resets and spring cleans.`,
    eyebrow: "London deep cleaning",
    lead: "A proper top-to-bottom clean for London homes and flats. Ideal before you move in, after a busy few months, or when the place just needs resetting.",
    priceFrom: PRICES.deepCleaning,
    introTitle: "The clean your regular tidy-up never gets to.",
    intro: [
      "A deep clean goes where weekly cleaning doesn't: grease on the extractor and the wall behind the hob, limescale on taps and shower screens, dust on skirting boards and door frames, and the build-up inside cupboards and around the toilet.",
      "It's the clean people book before moving into a new London flat, after renovation dust has settled, or before family come to stay. You get an itemised quote first, and you can add the oven, fridge, sofa or carpets as extras.",
    ],
    included: [
      "Kitchen degreased: hob, extractor, tiles and cupboard fronts",
      "Bathrooms descaled: taps, shower, tiles and grout",
      "Skirting boards, doors, frames and switches",
      "Radiators, window sills and reachable high surfaces",
      "Floors vacuumed and mopped, edges included",
      `Oven (from £${PRICES.oven}), sofa (from £${PRICES.sofa}) and carpets as extras`,
    ],
    pointsTitle: "When London customers book a deep clean",
    points: [
      { heading: "Before moving in", body: "Start fresh in a new flat or house, with kitchens and bathrooms cleaned before your things go in." },
      { heading: "A seasonal reset", body: "Spring cleans and pre-Christmas cleans, when the place needs more than a quick tidy." },
      { heading: "After building work", body: "Fine dust gets everywhere after decorating or renovation. We clean surfaces, fittings and floors so the space is usable again." },
      { heading: "Before selling or letting", body: "A deep clean makes photos and viewings look better and helps a London property sell or let sooner." },
    ],
    steps: quoteSteps("which rooms need the most attention"),
    faqs: [
      { question: "How much is a deep clean in London?", answer: `Our deep cleaning starts from £${PRICES.deepCleaning}. The price depends on the size and condition of the property and any extras such as oven, sofa or carpet cleaning.` },
      { question: "What's the difference between a deep clean and a regular clean?", answer: "A regular clean keeps on top of everyday dust and mess. A deep clean tackles build-up: grease, limescale, inside cupboards, skirting boards and fittings that a weekly clean doesn't reach." },
      { question: "Do I need to be home?", answer: "No. Many customers leave a key or use a key safe. Let us know how we get in and we'll confirm it before the day." },
      { question: "Do you bring your own products and equipment?", answer: "Yes. The team brings its own products and equipment. If you'd like us to use particular products, just tell us when you book." },
      { question: "How long does a deep clean take?", answer: "It depends on the size and condition of the property and the extras you add. Your quote confirms the date and arrival window." },
    ],
  },
] as const;

export function getLondonPage(slug: string) {
  return londonPages.find((page) => page.slug === slug);
}
