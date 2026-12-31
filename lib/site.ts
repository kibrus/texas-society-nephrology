// Central site configuration. Edit this file to update nav, sponsors,
// leadership, and the annual symposium details. No component changes needed.

export const siteConfig = {
  name: "Texas Society of Nephrology",
  shortName: "TSN",
  tagline: "Education · Advocacy · Community",
  description:
    "The professional home for kidney care professionals across Texas, advancing patient care, education, and the future of nephrology.",
  email: "contact@txsocietyofnephrology.org",
  social: {
    linkedin: "https://www.linkedin.com/",
    x: "https://x.com/",
  },
};

export type NavChild = { label: string; href: string; phase: number };
export type NavItem = {
  label: string;
  href: string;
  phase: number;
  children?: NavChild[];
};

export const navigation: NavItem[] = [
  { label: "Home", href: "/", phase: 1 },
  {
    label: "About",
    href: "/about",
    phase: 1,
    children: [
      { label: "Our Mission", href: "/about", phase: 1 },
      { label: "Leadership", href: "/about/leadership", phase: 1 },
      { label: "Corporate Partners", href: "/about/corporate-partners", phase: 1 },
      { label: "Contact", href: "/contact", phase: 1 },
    ],
  },
  {
    label: "Membership",
    href: "/membership",
    phase: 1,
    children: [
      { label: "Why Join", href: "/membership", phase: 1 },
      { label: "Membership Tiers", href: "/membership/tiers", phase: 1 },
      { label: "Join / Renew", href: "/join", phase: 2 },
    ],
  },
  {
    label: "Resources",
    href: "/resources",
    phase: 1,
    children: [
      // Clinical Resources and Education & CME are hidden for now (placeholder
      // content). Re-add here when they have real material.
      { label: "Member Resources", href: "/resources/member", phase: 2 },
      { label: "News", href: "/news", phase: 1 },
      { label: "Careers", href: "/careers", phase: 1 },
    ],
  },
  { label: "All Events", href: "/events", phase: 1 },
  {
    label: "Annual Symposium",
    href: "/annual-symposium",
    phase: 1,
    children: [
      { label: "Overview", href: "/annual-symposium", phase: 1 },
      { label: "Register", href: "/annual-symposium/register", phase: 1 },
      { label: "Agenda", href: "/annual-symposium/agenda", phase: 1 },
      { label: "Hotel", href: "/annual-symposium/hotel", phase: 1 },
      { label: "Abstract Submission", href: "/annual-symposium/abstracts", phase: 1 },
    ],
  },
];

export const pillars = [
  {
    icon: "school",
    title: "Education",
    body: "Annual symposia, webinars, and CME that keep you current with evolving nephrology practice.",
    accent: "teal" as const,
  },
  {
    icon: "speakerphone",
    title: "Advocacy",
    body: "A unified voice on the legislative, payer, and regulatory issues shaping kidney care in Texas.",
    accent: "gold" as const,
  },
  {
    icon: "users",
    title: "Community",
    body: "Mentorship and connection for fellows, trainees, and practicing peers across the state.",
    accent: "gold" as const,
  },
  {
    icon: "research",
    title: "Research",
    body: "Abstract submission and a statewide platform to present and discuss your work.",
    accent: "teal" as const,
  },
];

export type Leader = {
  name: string;
  role: string;
  photo: string;
  bio: string;
  profileUrl: string;
};

export const leadership: Leader[] = [
  {
    name: "Farhad Danesh, MD, FASN",
    role: "President",
    photo: "/images/leadership/farhad-danesh.jpg",
    bio: "Chief of the Section of Nephrology at UT MD Anderson Cancer Center and a tenured Professor of Medicine at MD Anderson and Baylor College of Medicine. His research investigates the molecular mechanisms that drive diabetic kidney disease, and he serves as an Associate Editor of the Journal of the American Society of Nephrology.",
    profileUrl: "https://faculty.mdanderson.org/profiles/farhad_danesh.html",
  },
  {
    name: "Kumar Sharma, MD, FASN",
    role: "Vice President",
    photo: "/images/leadership/kumar-sharma.jpg",
    bio: "Chief of the Division of Nephrology at UT Health San Antonio, where he also serves as Vice Chair for Research and Director of the Center for Precision Medicine. A leader in diabetic kidney disease and precision medicine, he holds major NIH funding and contributes to the NIH Kidney Precision Medicine Project.",
    profileUrl: "https://directory.uthscsa.edu/academics/profile/sharmak3",
  },
  {
    name: "Sreedhar Mandayam, MD, FASN",
    role: "Secretary",
    photo: "/images/leadership/sreedhar-mandayam.jpg",
    bio: "Professor in the Section of Nephrology at UT MD Anderson Cancer Center, specializing in cancer-related kidney complications, chronic kidney disease, and kidney care for patients with cancer. An award-winning clinician and educator, he has authored more than 40 peer-reviewed publications.",
    profileUrl: "https://faculty.mdanderson.org/profiles/sreedhar_mandayam.html",
  },
  {
    name: "Biruh Workeneh, MD, FASN",
    role: "Treasurer",
    photo: "/images/leadership/biruh-workeneh.jpg",
    bio: "Professor in the Section of Nephrology and Medical Director of Nephrology at UT MD Anderson Cancer Center, with expertise in onco-nephrology, the care of kidney disease in patients with cancer. He co-founded and chairs MD Anderson's annual Onco-Nephrology Symposium and is a recognized teaching faculty member.",
    profileUrl: "https://faculty.mdanderson.org/profiles/biruh_workeneh.html",
  },
];

export type CorporatePartner = { name: string; slug: string; url?: string; ext?: string; hidden?: boolean };

export const corporatePartners: CorporatePartner[] = [
  { name: "Alexion",                                slug: "partner1",  url: "https://alexion.com/",                        ext: "svg",  hidden: true },
  { name: "US Medical Affairs – Hematology & Nephrology", slug: "partner2", url: "https://alexion.com/"                             },
  { name: "Otsuka",                                 slug: "partner3",  url: "https://www.otsuka-us.com/",                  ext: "webp" },
  { name: "CareDx",                                 slug: "partner4",  url: "https://www.caredx.com/"                                 },
  { name: "Kyowa Kirin",                            slug: "partner5",  url: "https://www.kyowakirin.com/index.html"                   },
  { name: "Natera",                                 slug: "partner6",  url: "https://www.natera.com/",                     ext: "svg"  },
  { name: "Apellis",                                slug: "partner7",  url: "https://apellis.com/"                                    },
  { name: "Calliditas Therapeutics",                slug: "partner8",  url: "https://www.calliditas.se/en/"                           },
  { name: "Vera Therapeutics",                      slug: "partner9",  url: "https://veratx.com/",                         ext: "svg"  },
  { name: "Kaneka",                                 slug: "partner10", url: "https://www.kaneka.com/kaneka-americas/"                 },
  { name: "Keenova",                                slug: "partner11", url: "https://www.keenova.com/"                                },
  { name: "Vertex",                                 slug: "partner12", url: "https://www.vrtx.com/"                                   },
];

export const membershipTiers = [
  {
    name: "Trainee",
    price: "Reduced",
    audience: "Fellows & residents in training",
    features: [
      "Discounted annual symposium registration",
      "Access to member resources",
      "Mentorship & networking",
      "CME and education opportunities",
    ],
  },
  {
    name: "Full",
    price: "Standard",
    audience: "Practicing physicians & clinicians",
    features: [
      "All trainee benefits",
      "Member directory listing",
      "Discounted event pricing statewide",
      "A voice in society advocacy",
    ],
    featured: true,
  },
];

// session is "Title – Speaker · Speaker" (speakers optional). track is the part
// of the day the slot is listed under; "Break" rows are shown smaller.
export type SymposiumSlot = {
  time: string;
  session: string;
  track: "Early morning" | "Morning sessions" | "Afternoon sessions";
  moderators?: string;
  isBreak?: boolean;
};

export const annualSymposium = {
  title: "2027 Second Annual Symposium",
  fullTitle: "Texas Society of Nephrology – 2027 Second Annual Symposium",
  summary:
    "A statewide day of education and connection for physicians, advanced practice providers, trainees, and kidney care professionals in San Antonio.",
  dateLabel: "Saturday, March 27, 2027",
  isoDate: "2027-03-27",
  timeLabel: "8:45 AM – 5:00 PM",
  location: "Signia by Hilton La Cantera Resort & Spa, 16641 La Cantera Parkway, San Antonio, Texas 78256",
  // Room block at the resort. The wording is the resort's own; do not reword
  // the policies.
  hotel: {
    bookingUrl: "https://book.passkey.com/gt/221950531?gtid=e21be5808f94c0f6c8b848d1d23a2e3a",
    phone: "210-558-6500",
    phoneHref: "tel:+12105586500",
    // The offer, as shown on the site. The rate is the resort's group rate.
    offerTitle: "Special hotel rate for symposium guests",
    rate: "$189 per night",
    // The room block is small (see the resort's table).
    limited: "Rooms at this rate are limited and are first come, first served, so book early.",
    offer:
      "Symposium guests get the TSN group rate at the resort: $189 per night for the nights of Friday, March 26 and Saturday, March 27, 2027. Book by February 24, 2027.",
    groupName: "Texas Society of Nephrology",
    groupCode: "90R",
    deadlineLabel: "February 24, 2027",
    intro: "Guests may make their reservations online using the booking link below.",
    byPhone:
      "Guests who prefer to book by phone may contact the resort's in-house Reservations Team at 210-558-6500. When calling, guests should reference the Texas Society of Nephrology and provide the group code 90R.",
    card: "A credit card will be required at the time of booking to guarantee the reservation.",
    policies: [
      {
        title: "Cancellations",
        text: "Reservations canceled within 3 days of arrival will be subject to a penalty equal to one night's room and tax or half of the total room and tax for the reservation, whichever is greater.",
      },
      {
        title: "No-Shows",
        text: "Guests who fail to check in on their scheduled arrival date will be subject to a penalty equal to one night's room and tax or half of the total room and tax for the reservation, whichever is greater.",
      },
      {
        title: "Early Departures",
        text: "Guests who depart prior to their scheduled departure date will be subject to a penalty equal to one night's room and tax or half of the remaining room and tax for the reservation, whichever is greater.",
      },
      // "Non-Payment by Guest" (master account) is left out on purpose: that is
      // between TSN and the resort.
    ],
    // From the resort's room block table. Room counts are left out.
    rooms: [
      { type: "Deluxe King bedroom", rate: "$189 per night" },
      { type: "Deluxe 2 Queen bedroom", rate: "$189 per night" },
    ],
    nights: "Group rate nights: Friday, March 26 and Saturday, March 27, 2027. Check out Sunday, March 28, 2027.",
    roomBlock:
      "Per the contract, the final date to secure room accommodations at the group rate is February 24, 2027. After this date, any unused rooms will be released back into the resort's general inventory. Additional reservations will be accepted based on rate and availability at the time of booking.",
    billing:
      "Per the contract, guests are responsible for their own room, tax, resort fee, and incidental charges. A credit card will be requested at check-in to cover these expenses.",
  },
  chair: "Tareq Nassar, MD",
  focus: ["IgAN", "AMKD", "Complement", "CKDu"],
  planningCommittee: [
    "Biruh Workeneh, MD",
    "Sreedhar Mandayam, MD",
    "Farhad Danesh, MD",
    "Kumar Sharma, MD",
    "Tareq Nassar, MD",
    "Tina Kochar, MD",
  ],
  // From the conference agenda (TSN_GN_Conference_Agenda.pdf). Names are as
  // written there. Slots with no speaker listed are still to be announced.
  schedule: [
    { time: "7:00 AM – 8:30 AM", track: "Early morning", session: "Breakfast Buffet" },
    { time: "7:45 AM – 8:30 AM", track: "Early morning", session: "Sponsored Breakfast Lecture" },
    { time: "8:30 AM – 8:45 AM", track: "Early morning", session: "Seating", isBreak: true },
    { time: "8:45 AM – 9:00 AM", track: "Early morning", session: "Welcome and Introduction – Tareq Nassar, MD · Kumar Sharma, MD · Farhad Danesh, MD" },
    { time: "9:00 AM – 9:45 AM", track: "Early morning", session: "Keynote: Lupus Nephritis Update – Brad Rovin, MD", moderators: "Tina Kochar, MD" },
    { time: "10:00 AM – 10:30 AM", track: "Morning sessions", session: "IgA Nephropathy Update: KDIGO 2025 and disease-specific therapies – Tareq Nassar, MD" },
    { time: "10:30 AM – 11:00 AM", track: "Morning sessions", session: "Biomarkers, Metabolomics & Proteomics in the Era of AI and Machine Learning – Kumar Sharma, MD", moderators: "Brian Reeves, MD · Farhad Danesh, MD" },
    { time: "11:00 AM – 11:30 AM", track: "Morning sessions", session: "CKDu (Chronic Kidney Disease of Unknown Etiology) – Marvin Gonzalez Quiroz, MD, PhD · Donald Molony, MD", moderators: "Miguel Vazquez, MD" },
    { time: "11:30 AM – 12:30 PM", track: "Morning sessions", session: "Lunch Buffet" },
    { time: "11:45 AM – 12:30 PM", track: "Morning sessions", session: "Sponsored Lunch Lecture" },
    { time: "12:30 PM – 1:00 PM", track: "Afternoon sessions", session: "Poster Viewing" },
    { time: "1:00 PM – 2:00 PM", track: "Afternoon sessions", session: "Glomerular Disease Interactive Discussions – Luis Velez, MD · Roque Diaz-Wong, MD", moderators: "Mohanram Narayanan, MD · Anjay Rastogi, MD" },
    { time: "2:00 PM – 2:30 PM", track: "Afternoon sessions", session: "Hemodiafiltration vs Medium Cut-Off Dialyzer – Timothy Meyer, MD", moderators: "Ghassan Bandak, MD · Shweta Bansal, MD" },
    { time: "2:30 PM – 3:00 PM", track: "Afternoon sessions", session: "Cracking the Code: Genetic Drivers of Kidney Disease – Ashley Garcia-Everett, MD" },
    { time: "3:00 PM – 3:15 PM", track: "Afternoon sessions", session: "Break", isBreak: true },
    { time: "3:15 PM – 3:45 PM", track: "Afternoon sessions", session: "Detective Nephron: Challenges in Onconephrology" },
    { time: "3:45 PM – 4:15 PM", track: "Afternoon sessions", session: "Post-Transplant GN Recurrence in the Era of Advanced GN Therapies – Irfan Agha, MD", moderators: "Ajay Israni, MD · Suverta Bhayana, MD" },
    { time: "4:15 PM – 4:45 PM", track: "Afternoon sessions", session: "Complement in Glomerular Disease – Swetha Kanduri, MD" },
    { time: "4:45 PM – 5:00 PM", track: "Afternoon sessions", session: "Introducing TSN GN Workshop & Closing Remarks – Tina Kochar, MD · Tareq Nassar, MD" },
    { time: "5:00 PM – 7:00 PM", track: "Afternoon sessions", session: "Cocktail Reception" },
  ] as SymposiumSlot[],
};

export const callForAbstracts = {
  title: "Call for Abstracts",
  subtitle: "Texas Society of Nephrology 2027 Second Annual Symposium",
  // Set open: true and fill in the deadline when 2027 submissions open.
  open: false,
  deadlineLabel: "To be announced",
  deadlineIso: "",
  categories: ["Basic Science", "Clinical/Translational Research", "Quality Improvement"],
  openTo:
    "Faculty, fellows, residents, students, physician assistants and advanced nurse practitioners",
  awards:
    "Prizes for Best Clinical Science and Best Basic Science (plus runner-ups)",
  formatRules: [
    "Arial or Times New Roman, 12 point",
    "Single-spaced, 1-inch margins",
    "Left justify all text",
    "One page text (excluding tables, figures, images)",
    "Must list corresponding authors (senior author last)",
    "File type: Word document",
  ],
  submitEmail: "research.txnephrology@gmail.com",
  questionsEmail: "contact@txsocietyofnephrology.org",
};
