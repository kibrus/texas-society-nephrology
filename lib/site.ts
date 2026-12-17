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
      { label: "Schedule", href: "/annual-symposium/schedule", phase: 1 },
      { label: "Abstract Submission", href: "/annual-symposium/abstracts", phase: 1 },
      { label: "Register", href: "/annual-symposium/register", phase: 3 },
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

export type SymposiumSlot = { time: string; session: string; track: string };

export const annualSymposium = {
  title: "2027 Second Annual Symposium",
  fullTitle: "Texas Society of Nephrology – 2027 Second Annual Symposium",
  summary:
    "A statewide day of education and connection for physicians, advanced practice providers, trainees, and kidney care professionals in San Antonio.",
  dateLabel: "Saturday, March 27, 2027",
  isoDate: "2027-03-27",
  timeLabel: "Time TBA",
  location: "La Cantera Resort & Spa, 16641 La Cantera Parkway, San Antonio, Texas 78256",
  // Set to false once the venue is confirmed.
  venueAnticipated: true,
  // Fill this in when the program is ready; pages show "coming soon" until then.
  schedule: [] as SymposiumSlot[],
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
};
