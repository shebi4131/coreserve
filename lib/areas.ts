export type ServiceArea = {
  slug: string;
  name: string;
  /** Optional full <title> (keep under ~60 characters). */
  seoTitle?: string;
  /** Optional meta description (120–155 characters). */
  metaDescription?: string;
  region: string;
  eyebrow: string;
  summary: string;
  introduction: string;
  locations: readonly { name: string; postcode: string }[];
  postcodeAreas: readonly string[];
  postcodeExamples: readonly string[];
  highlights: readonly string[];
  faqs: readonly { question: string; answer: string }[];
};

export const serviceAreas: readonly ServiceArea[] = [
  {
    slug: "preston",
    name: "Preston",
    seoTitle: "Cleaning Company Preston | End of Tenancy & Office Cleaning",
    metaDescription: "Preston cleaning company at 131 Bootle Street. End of tenancy from £110, deep, office and oven cleaning across Preston and Lancashire. Open 7 days.",
    region: "Lancashire",
    eyebrow: "Preston cleaning company · 131 Bootle Street",
    summary: "Preston-based cleaners for end of tenancy, deep, office and appliance cleaning across Preston, Blackburn and the rest of Lancashire.",
    introduction: "Coreserve is a Preston cleaning company, working from 131 Bootle Street, PR1 5NS. Our own team cleans homes, rentals and workplaces across Preston, Fulwood, Penwortham, Leyland, Chorley and Blackburn, from end-of-tenancy and deep cleans to regular office cleaning. You get an itemised quote before you book, the team works to a room-by-room checklist, and completion photos with a written summary arrive the same day. We are open 7 days a week, 9am to 7pm.",
    locations: [
      { name: "Preston city centre", postcode: "PR1" }, { name: "Fulwood", postcode: "PR2" },
      { name: "Ribbleton", postcode: "PR2" }, { name: "Penwortham", postcode: "PR1" },
      { name: "Bamber Bridge", postcode: "PR5" }, { name: "Walton-le-Dale", postcode: "PR5" },
      { name: "Lostock Hall", postcode: "PR5" }, { name: "Leyland", postcode: "PR25" },
      { name: "Chorley", postcode: "PR7" }, { name: "Longridge", postcode: "PR3" },
      { name: "Burnley", postcode: "BB10" }, { name: "Padiham", postcode: "BB12" },
      { name: "Nelson", postcode: "BB9" }, { name: "Colne", postcode: "BB8" },
      { name: "Accrington", postcode: "BB5" }, { name: "Blackburn", postcode: "BB1" },
      { name: "Darwen", postcode: "BB3" }, { name: "Clitheroe", postcode: "BB7" },
      { name: "Rossendale", postcode: "BB4" }, { name: "Blackpool", postcode: "FY1" },
      { name: "Lytham St Annes", postcode: "FY8" }, { name: "Fleetwood", postcode: "FY7" },
      { name: "Lancaster", postcode: "LA1" }, { name: "Morecambe", postcode: "LA4" },
    ],
    postcodeAreas: ["PR", "BB", "FY", "LA"],
    postcodeExamples: ["PR1", "PR2", "PR5", "PR7", "PR25", "BB1", "BB10", "BB11", "FY1", "LA1"],
    highlights: ["Preston office at 131 Bootle Street", "End of tenancy from £110", "Office cleaning across Preston and Blackburn", "Open 7 days, 9am–7pm"],
    faqs: [
      { question: "Where is your Preston office?", answer: "We work from 131 Bootle Street, Preston, PR1 5NS. Our team travels to properties across Preston and Lancashire, so you do not need to visit us. Call, WhatsApp or send a quote request and we will come to you." },
      { question: "Which parts of Preston do you cover?", answer: "We clean across all PR postcodes, including Preston city centre, Fulwood, Ribbleton, Ashton-on-Ribble, Penwortham, Bamber Bridge, Leyland, Chorley and Longridge, plus Blackburn, Blackpool and Lancaster." },
      { question: "How much does end of tenancy cleaning cost in Preston?", answer: "End of tenancy cleaning in Preston starts from £110. The final price depends on bedrooms, bathrooms, condition and extras such as oven (£35) or fridge (£25) cleaning, and your itemised quote shows every line before you book." },
      { question: "Do you provide office cleaning in Preston and Blackburn?", answer: "Yes. We clean offices, shops and communal areas in Preston, Blackburn and across Lancashire, on a schedule that suits you, including early mornings, evenings and weekends." },
      { question: "Can you clean at short notice in Preston?", answer: "Often, yes. We are based in Preston and open 7 days, so short-notice cleans are frequently possible. Send your postcode and date and we will tell you straight away." },
      { question: "Can I arrange recurring cleaning in Preston?", answer: "Yes. Weekly, fortnightly and monthly cleaning can be arranged for homes, offices and managed properties, alongside one-off deep and end-of-tenancy cleans." },
    ],
  },
  {
    slug: "manchester",
    name: "Manchester",
    region: "Greater Manchester",
    eyebrow: "Greater Manchester coverage",
    summary: "Coordinated residential and commercial cleaning across Manchester and the wider Greater Manchester area.",
    introduction: "We assess Manchester enquiries by postcode, property type and timing. This helps us match the work to a suitable team and provide a clear scope before anything is booked.",
    locations: [
      { name: "Manchester city centre", postcode: "M1" }, { name: "Salford", postcode: "M5" },
      { name: "Trafford", postcode: "M16" }, { name: "Stockport", postcode: "SK1" },
      { name: "Oldham", postcode: "OL1" }, { name: "Rochdale", postcode: "OL11" },
      { name: "Bury", postcode: "BL9" }, { name: "Bolton", postcode: "BL1" },
      { name: "Wigan", postcode: "WN1" }, { name: "Tameside", postcode: "OL6" },
    ],
    postcodeAreas: ["M", "OL", "SK", "BL", "WN"],
    postcodeExamples: ["M1", "M2", "M3", "M15", "M20", "M30", "M50", "OL1", "SK1", "SK4"],
    highlights: ["City-centre and suburban enquiries", "Home, office and managed properties", "Availability confirmed by postcode"],
    faqs: [
      { question: "Do you cover all of Greater Manchester?", answer: "We welcome enquiries from Manchester, Salford, Trafford, Stockport and surrounding boroughs. Coverage depends on the full postcode, scope and team availability." },
      { question: "Can cleaning be arranged outside office hours?", answer: "For offices and commercial premises, share your preferred access window. Early, evening or weekend availability is confirmed as part of the quotation." },
      { question: "Can several cleaning services be combined?", answer: "Yes. Select every service you need in the enquiry form so we can review the full property scope and coordinate the visit properly." },
    ],
  },
  {
    slug: "liverpool",
    name: "Liverpool",
    region: "Merseyside",
    eyebrow: "Merseyside coverage",
    summary: "Cleaning for homes, tenancies, offices and managed properties across Liverpool and Merseyside.",
    introduction: "Liverpool and wider Merseyside enquiries are planned around location, access and the work required. We confirm coverage before quotation so customers receive a realistic response rather than a generic promise.",
    locations: [
      { name: "Liverpool city centre", postcode: "L1" }, { name: "Bootle", postcode: "L20" },
      { name: "Crosby", postcode: "L23" }, { name: "Formby", postcode: "L37" },
      { name: "Southport", postcode: "PR8" }, { name: "Huyton", postcode: "L36" },
      { name: "Prescot", postcode: "L34" }, { name: "St Helens", postcode: "WA10" },
      { name: "Knowsley", postcode: "L34" }, { name: "Wirral", postcode: "CH41" },
    ],
    postcodeAreas: ["L", "CH", "WA"],
    postcodeExamples: ["L1", "L3", "L7", "L15", "L20", "L23", "L31", "L36", "L39", "CH41"],
    highlights: ["Liverpool and wider Merseyside", "Tenancy and property cleaning", "Clear scope before booking"],
    faqs: [
      { question: "Which Liverpool areas can I enquire about?", answer: "We consider work across Liverpool, Bootle, Crosby, Huyton, Prescot, St Helens, Wirral and surrounding locations. The full postcode is needed to confirm coverage." },
      { question: "Do you work with landlords and letting agents?", answer: "Yes. Landlords, letting agents and property managers can request end-of-tenancy, changeover, communal-area and planned cleaning." },
      { question: "How quickly will availability be confirmed?", answer: "Send the postcode, required service and preferred date. The team will review travel, access and scheduling before confirming the next step." },
    ],
  },
  {
    slug: "london",
    name: "London",
    seoTitle: "Cleaning Services London | End of Tenancy, Airbnb & Deep",
    metaDescription: "London cleaning by our own team: end of tenancy from £110, deep cleaning from £105, Airbnb changeovers and lettings cleans. Itemised quotes, open 7 days.",
    region: "Greater London",
    eyebrow: "Our London cleaning team",
    summary: "End of tenancy, deep, Airbnb and lettings cleaning across central London and the boroughs, by our own London team.",
    introduction: "Our London team cleans flats and houses across central London and the boroughs, from studio move-outs in Zone 1 to family homes in the suburbs. Most of our London work is end of tenancy cleaning, deep cleans, Airbnb changeovers and cleans for letting agents. Send your postcode, the property size and your date, and you'll get an itemised quote before anything is booked. We plan for the London details too: parking permits, flats with no lift, key safes and month-end check-outs.",
    locations: [
      { name: "Central London", postcode: "WC1" }, { name: "Westminster", postcode: "SW1" },
      { name: "Camden", postcode: "NW1" }, { name: "Islington", postcode: "N1" },
      { name: "Kensington & Chelsea", postcode: "SW3" }, { name: "Hammersmith & Fulham", postcode: "W6" },
      { name: "Lambeth", postcode: "SE11" }, { name: "Southwark", postcode: "SE1" },
      { name: "Wandsworth", postcode: "SW18" }, { name: "Croydon", postcode: "CR0" },
      { name: "Ealing", postcode: "W5" }, { name: "Greenwich", postcode: "SE10" },
      { name: "Richmond", postcode: "TW9" }, { name: "Sutton", postcode: "SM1" },
      { name: "Bromley", postcode: "BR1" },
    ],
    postcodeAreas: ["E", "EC", "N", "NW", "SE", "SW", "W", "WC", "BR", "CR", "DA", "EN", "HA", "IG", "KT", "RM", "SM", "TW", "UB", "WD"],
    postcodeExamples: ["SW1", "W1", "EC1", "E14", "N1", "NW1", "SE1", "CR0", "BR1", "SM1"],
    highlights: ["Our own London cleaning team", "End of tenancy from £110, deep cleaning from £105", "Airbnb changeovers and lettings cleans", "Photos and a written summary the same day"],
    faqs: [
      { question: "Which parts of London do you cover?", answer: "Central London and the boroughs, including Westminster, Camden, Islington, Hackney, Tower Hamlets, Kensington and Chelsea, Hammersmith and Fulham, Lambeth, Southwark, Wandsworth, Lewisham, Greenwich, Ealing, Richmond, Croydon and Bromley. Enter your postcode to check your date." },
      { question: "How much is end of tenancy cleaning in London?", answer: "End of tenancy cleaning starts from £110 and deep cleaning from £105. The final price depends on the size, condition, access and any extras, and your quote lists every part." },
      { question: "Can I request urgent cleaning in London?", answer: "Share the required date and access details. Short-notice work may be considered, but it is always subject to postcode, scope and team availability." },
      { question: "What information should I provide for a London quote?", answer: "Include the full postcode, property type and size, selected cleaning services, preferred date and any access, parking or condition details." },
    ],
  },
] as const;

export function getServiceArea(slug: string) {
  return serviceAreas.find((area) => area.slug === slug);
}

