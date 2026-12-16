import { PRICES } from "@/lib/prices";
import { quoteSteps, type LocalPage } from "@/lib/londonPages";

/** Preston service landing pages, served at /preston/[slug]. Linked from the Preston area page and the footer, not the main menu. */
export const prestonPages: readonly LocalPage[] = [
  {
    slug: "end-of-tenancy-cleaning",
    serviceSlug: "end-of-tenancy-cleaning",
    serviceLinkLabel: "End of tenancy cleaning: full checklist and prices",
    menuLabel: "End of tenancy cleaning Preston",
    menuDetail: "Move-out cleans across PR postcodes",
    h1: "End of tenancy cleaning in Preston",
    seoTitle: "End of Tenancy Cleaning Preston | From £110 | Coreserve",
    metaDescription: `End of tenancy cleaning in Preston from £${PRICES.endOfTenancy}, by a local team at 131 Bootle Street. Cleaned to your check-in inventory, with photos the same day.`,
    eyebrow: "Preston move-out cleaning",
    lead: "Moving out of a house or flat in Preston? Our local team cleans it room by room to the standard in your check-in inventory, and sends completion photos for your landlord or letting agent the same day.",
    priceFrom: PRICES.endOfTenancy,
    postcodes: ["PR1", "PR2", "PR3", "PR4", "PR5", "PR25", "PR26", "PR7"],
    introTitle: "A move-out clean from a Preston team.",
    intro: [
      "We are based at 131 Bootle Street, so most Preston move-outs are a short drive away: terraced houses around Deepdale and Ashton-on-Ribble, student lets near the university, new-build flats in the city centre and family homes in Fulwood, Penwortham and Leyland.",
      "Check-out reports in Preston usually pick up the same things: grease in the oven and extractor, limescale on taps and shower screens, marks inside kitchen cupboards and dust along skirting boards. Our checklist is built around those areas, and your quote lists the main clean, the oven, the fridge and any carpets on separate lines.",
    ],
    included: [
      "Kitchen degreased, inside cupboards, hob and extractor",
      "Bathrooms descaled: taps, screens, tiles and grout",
      "Skirting boards, doors, switches and sockets wiped",
      "Inside wardrobes, drawers and window sills",
      "Floors vacuumed and mopped throughout",
      `Oven (from £${PRICES.oven}), fridge (from £${PRICES.fridgeFreezer}) and carpets as extras`,
    ],
    pointsTitle: "What helps a Preston move-out go smoothly",
    points: [
      { heading: "Book around your check-out date", body: "Student lets near the university change over in summer, and most other tenancies end at the end of the month. Book early for those dates and tell us if yours moves." },
      { heading: "Clean after the furniture goes", body: "An empty property cleans faster and better. If you are still moving out on the day, tell us and we will plan the time around the van." },
      { heading: "Keys and access", body: "Many Preston tenants leave keys with the letting agent or in a key safe. Tell us how we get in and where the keys go afterwards." },
      { heading: "Photos for your agent", body: "You get completion photos and a short written summary the same day, ready to forward to your landlord or agent before the inspection." },
    ],
    steps: quoteSteps("your check-out date", "Preston"),
    faqs: [
      { question: "How much is end of tenancy cleaning in Preston?", answer: `End of tenancy cleaning in Preston starts from £${PRICES.endOfTenancy}. The price depends on bedrooms, bathrooms, whether the property is furnished, its condition and extras such as oven (£${PRICES.oven}) or fridge (£${PRICES.fridgeFreezer}) cleaning. Your quote lists every part before you book.` },
      { question: "Which areas of Preston do you cover?", answer: "All PR postcodes, including Preston city centre, Deepdale, Ashton-on-Ribble, Fulwood, Ribbleton, Penwortham, Bamber Bridge, Lostock Hall, Leyland, Chorley and Longridge." },
      { question: "Can my landlord make me pay for a professional clean?", answer: "No. Under the Tenant Fees Act 2019, landlords and letting agents in England cannot require you to pay for a professional clean. You do have to return the property as clean as it was at check-in, allowing for fair wear and tear." },
      { question: "Do I need to be there during the clean?", answer: "No. Most tenants leave a key with the agent, use a key safe or arrange a handover. Tell us how we get in and where the keys go afterwards." },
      { question: "What if the check-out report flags something?", answer: "Send us the report and photos straight away. We compare it with our completion photos and the agreed checklist, and talk you through the next step." },
    ],
    blog: { href: "/end-of-tenancy-cleaning-checklist", label: "Use our end of tenancy cleaning checklist" },
    related: [
      { href: "/areas-we-cover/preston", label: "All cleaning in Preston", detail: "Homes, rentals and offices" },
      { href: "/blog/end-of-tenancy-cleaning-cost-preston", label: "End of tenancy cleaning cost in Preston", detail: "Price guide" },
      { href: "/office-cleaning-preston", label: "Office & commercial cleaning Preston", detail: "Contract cleaning" },
    ],
  },
  {
    slug: "deep-cleaning",
    serviceSlug: "deep-move-cleaning",
    serviceLinkLabel: "Deep cleaning: full service details",
    menuLabel: "Deep cleaning Preston",
    menuDetail: "Top-to-bottom home resets",
    h1: "Deep cleaning in Preston",
    seoTitle: "Deep Cleaning Preston | Homes & Flats From £105 | Coreserve",
    metaDescription: `Deep cleaning for Preston homes and flats from £${PRICES.deepCleaning}. Kitchens degreased, bathrooms descaled, inside cupboards and fittings. Local team, itemised quotes.`,
    eyebrow: "Preston deep cleaning",
    lead: "A proper top-to-bottom clean for homes and flats across Preston. For moving in, a seasonal reset, getting a house ready to sell or let, or when the place just needs more than a weekly tidy.",
    priceFrom: PRICES.deepCleaning,
    postcodes: ["PR1", "PR2", "PR3", "PR4", "PR5", "PR25", "PR26", "PR7"],
    introTitle: "The clean your weekly tidy-up never reaches.",
    intro: [
      "A deep clean goes where everyday cleaning does not: grease on the extractor and the wall behind the hob, limescale on taps and shower screens, the build-up inside cupboards and around the toilet, and dust on skirting boards, radiators and door frames.",
      "Our Preston team works from 131 Bootle Street, so we can reach most of Preston, Fulwood, Penwortham, Leyland and Chorley quickly. Tell us which rooms need the most attention and you get an itemised quote first, with the oven, fridge, sofa or carpets as optional extras.",
    ],
    included: [
      "Kitchen degreased: hob, extractor, tiles and cupboard fronts",
      "Bathrooms descaled: taps, shower, tiles and grout",
      "Skirting boards, doors, frames and switches",
      "Radiators, window sills and reachable high surfaces",
      "Floors vacuumed and mopped, edges included",
      `Oven (from £${PRICES.oven}), sofa (from £${PRICES.sofa}) and carpets as extras`,
    ],
    pointsTitle: "When Preston customers book a deep clean",
    points: [
      { heading: "Before moving in", body: "Start fresh in a new house or flat, with the kitchen and bathrooms cleaned before your things go in." },
      { heading: "A seasonal reset", body: "Spring cleans and pre-Christmas cleans, when the house needs more than the usual weekly clean." },
      { heading: "After decorating or building work", body: "Fine dust settles everywhere after decorating. We clean surfaces, fittings and floors so the rooms are usable again." },
      { heading: "Before selling or letting", body: "A deep clean makes photos and viewings look better, which helps when a Preston property goes on the market." },
    ],
    steps: quoteSteps("which rooms need the most attention", "Preston"),
    faqs: [
      { question: "How much is a deep clean in Preston?", answer: `Deep cleaning in Preston starts from £${PRICES.deepCleaning}. The price depends on the size and condition of the property and any extras such as oven, sofa or carpet cleaning.` },
      { question: "What is the difference between a deep clean and a regular clean?", answer: "A regular clean keeps on top of everyday dust and mess. A deep clean tackles build-up: grease, limescale, inside cupboards, skirting boards and fittings that a weekly clean does not reach." },
      { question: "Do I need to be home?", answer: "No. Many customers leave a key or use a key safe. Tell us how we get in and we will confirm it before the day." },
      { question: "Do you bring your own products and equipment?", answer: "Yes. The team brings its own products and equipment. If you would like particular products used, tell us when you book." },
      { question: "Can I book regular cleaning after the deep clean?", answer: "Yes. Many Preston customers start with a deep clean and then book weekly or fortnightly cleaning to keep on top of it." },
    ],
    blog: { href: "/deep-cleaning-checklist", label: "Use our room-by-room deep cleaning checklist" },
    related: [
      { href: "/areas-we-cover/preston", label: "All cleaning in Preston", detail: "Homes, rentals and offices" },
    ],
  },
];

export function getPrestonPage(slug: string) {
  return prestonPages.find((page) => page.slug === slug);
}
