export type OfficePage = {
  slug: string;
  name: string;
  menuLabel: string;
  seoTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  lead: string;
  introTitle: string;
  intro: string[];
  places: string[];
  placesTitle: string;
  premises: string[];
  pointsTitle: string;
  points: { heading: string; body: string }[];
  faqs: { question: string; answer: string }[];
};

export const officePages: OfficePage[] = [
  {
    slug: "office-cleaning-lancashire",
    name: "Lancashire",
    menuLabel: "Office cleaning Lancashire",
    seoTitle: "Office Cleaning Lancashire | Commercial & Contract Cleaners",
    metaDescription: "Office and commercial cleaning across Lancashire from our Preston base. Contract cleaning in Preston, Blackburn, Chorley, Burnley and beyond. Free quotes.",
    eyebrow: "Commercial cleaning across Lancashire",
    h1: "Office and commercial cleaning in Lancashire",
    lead: "Contract office cleaning for businesses across Lancashire, run from our base at 131 Bootle Street, Preston. A written task list, a schedule that fits around your working day and photos after every visit.",
    introTitle: "One cleaning team for your Lancashire premises.",
    intro: [
      "Most of our commercial work is regular contract cleaning for offices, clinics, showrooms and managed buildings across Preston and East Lancashire. We start with a short walk-round of your premises, then agree the tasks, how often we visit and how we get in, and put it in writing.",
      "Because we are based in Preston, we can reach most of Lancashire without long travel times: Preston, Leyland and Chorley to the south, Blackburn, Darwen and Accrington to the east, Burnley and the Ribble Valley beyond, and the Fylde coast to the west. If your business has more than one site, one task list and one point of contact can cover them all.",
    ],
    placesTitle: "Where we clean offices in Lancashire",
    places: ["Preston", "Fulwood", "Leyland", "Chorley", "Bamber Bridge", "Blackburn", "Darwen", "Accrington", "Burnley", "Padiham", "Clitheroe", "Rossendale", "Blackpool", "Lytham St Annes", "Lancaster"],
    premises: ["Offices and business parks", "Clinics and consulting rooms", "Shops and showrooms", "Communal areas in managed buildings", "Training rooms and shared workspaces", "Small warehouses and trade counters"],
    pointsTitle: "How our contract cleaning works",
    points: [
      { heading: "A written task list for each site", body: "Every site gets its own specification: which rooms, which tasks and how often. Kitchens and washrooms usually need more frequent attention than meeting rooms, so we plan the visits around how your building is actually used rather than a one-size list." },
      { heading: "Cleaning around your working day", body: "Early-morning, evening and weekend visits are available, so desks, kitchens and washrooms are ready before staff arrive. Keys, alarm codes and restricted areas are agreed and recorded before the first clean." },
      { heading: "Photos and a summary after each visit", body: "You do not need to be on site to know the work has been done. We send photos and a short written summary after each visit, which is especially useful for managing agents and businesses with more than one premises." },
      { heading: "Reviewed as your business changes", body: "Headcounts change, offices get rearranged and some months are busier than others. We review the task list and frequency with you, so you are not paying for visits you no longer need or missing ones you do." },
    ],
    faqs: [
      { question: "Which parts of Lancashire do you cover for office cleaning?", answer: "We clean offices and commercial premises across Preston, Leyland, Chorley, Blackburn, Darwen, Accrington, Burnley, the Ribble Valley, Rossendale, Blackpool, the Fylde coast and Lancaster. Send your postcode and we will confirm straight away." },
      { question: "How much does office cleaning cost in Lancashire?", answer: "Office cleaning is priced on the size of your premises, the tasks and how often you need us. After a short walk-round or a call, we send a written quote with the cost per visit, so you can see exactly what you are paying for." },
      { question: "Do you offer contract cleaning or one-off cleans?", answer: "Both. Most businesses book regular contract cleaning, daily or a few times a week, but we also do one-off deep cleans, after-builders cleans and cleans before an office move or inspection." },
      { question: "Can you clean outside office hours?", answer: "Yes. Early-morning, evening and weekend visits are available. Tell us your access window and we will plan the visits around it." },
      { question: "Do we need to sign a long contract?", answer: "We agree the task list, schedule and notice period in writing before we start, and review them with you as your needs change. Ask us about the terms when we send your quote." },
    ],
  },
  {
    slug: "office-cleaning-preston",
    name: "Preston",
    menuLabel: "Office & commercial cleaning Preston",
    seoTitle: "Office & Commercial Cleaning Preston | Local Cleaners",
    metaDescription: "Office and commercial cleaning in Preston by a local team at 131 Bootle Street. Contract cleaners for offices, clinics and shops in Preston, Fulwood and Leyland.",
    eyebrow: "Based at 131 Bootle Street, Preston",
    h1: "Office and commercial cleaning in Preston",
    lead: "A Preston cleaning company cleaning Preston offices. Our team works from 131 Bootle Street, so city-centre offices, Fulwood and Preston East business parks, Leyland and Bamber Bridge are all a short trip away.",
    introTitle: "Local office cleaners, minutes from your premises.",
    intro: [
      "Being based in Preston city centre makes a real difference for regular office cleaning. Visits can be early in the morning or after you close without long travel, and if something needs attention between visits, we are close by.",
      "We clean offices of all sizes, from a single-room practice above a shop to open-plan offices on a business park. Each one gets its own written task list covering desks, kitchens, washrooms, meeting rooms and floors, and a schedule agreed with you: daily, a few times a week or weekly.",
    ],
    placesTitle: "Office cleaning across Preston",
    places: ["Preston city centre", "Fulwood", "Preston East (Bluebell Way)", "Ribbleton", "Ashton-on-Ribble", "Penwortham", "Bamber Bridge", "Walton Summit", "Lostock Hall", "Leyland", "Chorley", "Longridge"],
    premises: ["City-centre offices", "Business park offices", "Accountants, solicitors and agencies", "Dental and medical practices", "Shops and showrooms", "Communal entrances and stairwells"],
    pointsTitle: "What Preston businesses ask us for",
    points: [
      { heading: "City-centre offices", body: "Offices around Fishergate, Winckley Square and the city centre are often in older buildings with stairs, shared entrances and limited parking. We plan access, parking and keys in advance and include shared areas in the task list if you are responsible for them." },
      { heading: "Business park offices", body: "Open-plan offices on Preston's business parks need desks, kitchens and washrooms kept on top of every day. We clean before staff arrive or after they leave, so the office is ready for the next working day without disturbing anyone." },
      { heading: "Practices and clinics", body: "Waiting rooms, consulting rooms and staff washrooms in dental, physio and other practices need frequent, consistent cleaning. We agree the products and any site rules with you first, and keep to the same routine every visit." },
      { heading: "Deep cleans and one-offs", body: "Moving into new premises, getting ready for an inspection or tidying up after building work? Our Preston team also does one-off office deep cleans and after-builders cleans alongside regular contract cleaning." },
    ],
    faqs: [
      { question: "Are you based in Preston?", answer: "Yes. We work from 131 Bootle Street, Preston, PR1 5NS, and our team cleans offices across Preston, Fulwood, Penwortham, Bamber Bridge, Leyland and Chorley." },
      { question: "How much does office cleaning cost in Preston?", answer: "It depends on the size of the office, the tasks and how often you need us. After a short visit or call we send a written quote with the cost per visit, with no hidden extras." },
      { question: "Can you clean before or after office hours?", answer: "Yes. Early-morning, evening and weekend cleaning is available, so the work is done while your office is quiet." },
      { question: "How often should our office be cleaned?", answer: "Busy offices usually book daily or three times a week, smaller offices once or twice a week. We will suggest a frequency that keeps kitchens and washrooms in good order without paying for visits you do not need." },
      { question: "Do you also clean communal areas in Preston?", answer: "Yes. We clean entrances, stairwells, corridors and bin stores in apartment blocks and shared office buildings for landlords and managing agents, with photos after each visit." },
    ],
  },
  {
    slug: "office-cleaning-blackburn",
    name: "Blackburn",
    menuLabel: "Office & commercial cleaning Blackburn",
    seoTitle: "Office & Commercial Cleaning Blackburn | Coreserve",
    metaDescription: "Office and commercial cleaning in Blackburn, Darwen and Accrington. Contract cleaning on your schedule, a written task list and photos after every visit.",
    eyebrow: "Blackburn, Darwen and Accrington",
    h1: "Office and commercial cleaning in Blackburn",
    lead: "Office and commercial cleaning for businesses in Blackburn, Darwen and Accrington. Each site gets its own task list, the same standard every visit and photos so you can see the work has been done.",
    introTitle: "Commercial cleaning for East Lancashire businesses.",
    intro: [
      "Blackburn businesses use us for offices, showrooms, trade counters and shared workspaces. Some need a quick daily clean of desks, kitchens and washrooms. Others need a weekly clean of a larger site, or a mix of both. We put the tasks and frequency in writing so the same work is done at every visit, whoever is on shift.",
      "Our Preston base is a short drive along the M65, so we can schedule early-morning and evening visits in Blackburn, Darwen and Accrington, and add your other Lancashire sites to the same arrangement if you have them.",
    ],
    placesTitle: "Office cleaning around Blackburn",
    places: ["Blackburn town centre", "Darwen", "Accrington", "Oswaldtwistle", "Great Harwood", "Rishton", "Clayton-le-Moors", "Feniscowles", "Wilpshire", "Burnley", "Padiham", "Clitheroe"],
    premises: ["Offices and business centres", "Showrooms and trade counters", "Shared and serviced workspaces", "Clinics and practices", "Small warehouses with offices", "Communal areas in managed buildings"],
    pointsTitle: "How we look after Blackburn premises",
    points: [
      { heading: "The same standard every visit", body: "A written task list for your site covers desks, floors, kitchens, washrooms and anything specific to your premises. It means the clean does not depend on who is on shift, and you know exactly what each visit includes." },
      { heading: "Showrooms and customer areas", body: "Where customers see your premises, first impressions matter. We give extra attention to entrances, glass, display areas and customer toilets, and schedule the clean before you open." },
      { heading: "Offices with warehouses or workshops", body: "Many East Lancashire businesses have an office attached to a warehouse or workshop. We clean the office, staff kitchen and washrooms, and agree with you which working areas, if any, are included." },
      { heading: "Several sites, one arrangement", body: "If you have premises in Blackburn and elsewhere in Lancashire, we can cover them all with one point of contact and one set of written task lists, reviewed with you as your needs change." },
    ],
    faqs: [
      { question: "Do you cover Darwen and Accrington?", answer: "Yes. We clean offices and commercial premises across Blackburn, Darwen, Accrington, Oswaldtwistle, Great Harwood and the surrounding area, as well as Burnley and the Ribble Valley." },
      { question: "How much does office cleaning cost in Blackburn?", answer: "Pricing depends on the size of the premises, the tasks and how often you need us. We send a written quote with the cost per visit after a short walk-round or call." },
      { question: "Can you clean before we open?", answer: "Yes. Early-morning, evening and weekend visits are available, so the clean is done before staff and customers arrive." },
      { question: "Do you clean showrooms and trade counters?", answer: "Yes. We clean showrooms, trade counters and customer areas, with extra attention on entrances, glass and customer toilets." },
      { question: "Can one company clean all our Lancashire sites?", answer: "Yes. We cover Blackburn, Preston and the rest of Lancashire, so several sites can be handled with one point of contact and a written task list for each." },
    ],
  },
  {
    slug: "office-cleaning-ribble-valley",
    name: "Ribble Valley",
    menuLabel: "Office cleaning Ribble Valley",
    seoTitle: "Office Cleaning Ribble Valley | Clitheroe & Whalley Cleaners",
    metaDescription: "Office and commercial cleaning in the Ribble Valley: Clitheroe, Whalley, Longridge and Barrow. Contract cleaning on your schedule, from our Preston base.",
    eyebrow: "Clitheroe, Whalley and Longridge",
    h1: "Office cleaning in the Ribble Valley",
    lead: "Office and commercial cleaning for businesses in Clitheroe, Whalley, Longridge and across the Ribble Valley, with a written task list, a schedule around your working day and photos after every visit.",
    introTitle: "Contract cleaning for Ribble Valley businesses.",
    intro: [
      "Ribble Valley businesses are often in converted buildings, rural business parks or small town-centre offices: an accountant above a shop in Clitheroe, a practice in Whalley, a unit on Barrow Brook or an office in a converted farm building. Each one gets its own written task list covering desks, kitchens, washrooms and floors, agreed with you before the first visit.",
      "Our Preston base is about half an hour away, so we plan Ribble Valley visits on a set day and time, early in the morning, in the evening or at weekends, and can add your sites in Preston, Blackburn or Burnley to the same arrangement.",
    ],
    placesTitle: "Office cleaning across the Ribble Valley",
    places: ["Clitheroe", "Whalley", "Longridge", "Barrow", "Chatburn", "Read", "Sabden", "Billington", "Ribchester", "Waddington", "Gisburn", "Wilpshire"],
    premises: ["Town-centre offices", "Rural business parks", "Converted and listed buildings", "Clinics and practices", "Shops and showrooms", "Holiday-let and estate offices"],
    pointsTitle: "How we look after Ribble Valley premises",
    points: [
      { heading: "Visits on a set schedule", body: "Because we travel from Preston, we agree a fixed day and time for each visit, so you always know when the clean is happening and the same standard is kept every time." },
      { heading: "Older and converted buildings", body: "Stone buildings, stairs, wooden floors and small rooms need a little more care. We agree which products suit your floors and surfaces before we start." },
      { heading: "Photos after each visit", body: "You do not need to be on site. We send photos and a short written summary after every visit, so you can see the work has been done." },
      { heading: "Deep cleans and one-offs", body: "Moving premises, preparing for an inspection or after building work? We also do one-off office deep cleans and after-builders cleans across the Ribble Valley." },
    ],
    faqs: [
      { question: "Do you cover Clitheroe, Whalley and Longridge?", answer: "Yes. We clean offices and commercial premises across the Ribble Valley, including Clitheroe, Whalley, Longridge, Barrow, Chatburn, Read and Ribchester." },
      { question: "How much does office cleaning cost in the Ribble Valley?", answer: "Pricing depends on the size of the premises, the tasks and how often you need us. After a short walk-round or call we send a written quote with the cost per visit." },
      { question: "How often can you visit?", answer: "Daily, a few times a week or weekly. Most Ribble Valley offices book one to three visits a week on a set day and time." },
      { question: "Can you clean outside office hours?", answer: "Yes. Early-morning, evening and weekend visits are available. Tell us your access window and we will plan around it." },
      { question: "Can one company clean our other Lancashire sites too?", answer: "Yes. We cover Preston, Blackburn, Burnley and the rest of Lancashire, so several sites can share one point of contact and a written task list for each." },
    ],
  },
];

export function getOfficePage(slug: string) {
  return officePages.find((page) => page.slug === slug);
}
