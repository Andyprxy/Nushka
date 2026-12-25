import { additions } from "./trips.js?v=adt33";
export const mode = "production",
  base = "https://engine.automania.cloud";
export const business = {
  name: "Afrika Dzonga Travel & Tours (Pty) Ltd",
  email: "info@afrikadzongatravel.co.za",
  phone: "27799138831",
};
export const paths = {
  "booking/create": "https://adt-secure-api.abmaphumulo20.workers.dev/api/booking",
  "enquiry/create": "https://adt-secure-api.abmaphumulo20.workers.dev/api/booking",
  sniffer: "/webhook/adt-sniffer",
  payment: "/webhook/adt-payment",
  history: "/webhook/adt-history",
};
business.tel = "27115288073";
business.socials = {
  Facebook: "https://www.facebook.com/afrikadzongatravels/",
  Instagram: "https://www.instagram.com/afrikadzongatravellers/",
  YouTube: "https://www.youtube.com/@africadzongatravel",
  TikTok: "https://www.tiktok.com/@afrikadzongatravel",
  "X · DzongaTours": "https://x.com/DzongaTours",
  "X · africa_dzonga": "https://x.com/africa_dzonga",
};
// One set of outbound Fridays. Return dates follow each package's length.
const weekends = [
  "01-22",
  "01-29",
  "02-26",
  "03-26",
  "04-23",
  "05-28",
  "06-25",
  "07-23",
  "08-27",
  "09-24",
  "10-29",
  "11-26",
  "12-24",
].map((d) => "2027-" + d);
const standard = {
  country: "Mozambique",
  theme: "Beach",
  year: 2027,
  threshold: 10,
  discount: 5,
  supplement: 75000,
  published: true,
  dates: weekends,
  transport: "Return road transport",
  includes:
    "Accommodation, daily breakfast, Maputo city tour, local markets, South Beach and a nightclub experience",
  excludes:
    "Lunch, dinner, drinks and optional activities are at your own cost.",
};
export const packages = [
  ...additions,
  {
    ...standard,
    id: "maputo-ponta",
    places: ["Maputo", "Ponta D’Ouro"],
    name: "Maputo & Ponta D’Ouro",
    image: "ponta",
    price: 385000,
    deposit: 50000,
    nights: 2,
    description:
      "Spend Friday to Sunday exploring Maputo and the beaches of Ponta D’Ouro.",
  },
  {
    ...standard,
    id: "mozambique-trio",
    places: ["Maputo","Bilene","Ponta D’Ouro"],
    name: "Maputo, Bilene & Ponta D’Ouro",
    image: "coast",
    price: 550000,
    deposit: 75000,
    nights: 3,
    description:
      "Make a long weekend of it, from Friday to Monday, with stops in Maputo, Bilene and Ponta D’Ouro.",
  },
  {
    ...standard,
    id: "maputo-bilene",
    places: ["Maputo","Bilene"],
    name: "Maputo & Bilene",
    image: "bilene",
    price: 485000,
    deposit: null,
    nights: 2,
    dates: [],
    description: "A two-night getaway to the capital and the lagoon at Bilene.",
    includes: "Two nights on a sharing basis",
    transport: "To be confirmed",
    excludes: "Ask the team about dates, deposits and what is included.",
  },
  {
    ...standard,
    id: "new-year-bilene",
    places: ["Maputo","Bilene"],
    name: "New Year in Maputo & Bilene",
    image: "bilene",
    year: 2026,
    dates: ["2026-12-30"],
    nights: 3,
    price: 650000,
    deposit: 75000,
    transport: "Return transport",
    description: "Welcome 2027 with one night in Maputo and two in Bilene.",
    includes:
      "Three nights’ accommodation, daily breakfast, Maputo city tour, South Beach, the beach lagoon and Coco Beach",
    excludes: "Ask for the full list of exclusions.",
  },
  {
    ...standard,
    id: "new-year-ponta",
    places: ["Maputo","Ponta D’Ouro","Macaneta"],
    name: "New Year in Maputo & Ponta D’Ouro",
    image: "ponta",
    year: 2026,
    dates: ["2026-12-31"],
    nights: 3,
    price: 550000,
    deposit: 75000,
    transport: "Return transport",
    description:
      "Ring in 2027 with day trips to Ponta D’Ouro and Macaneta Beach.",
    includes:
      "Three nights’ accommodation, daily breakfast, Maputo city tour, local markets, a nightclub experience and South Beach",
    excludes: "Lunch, dinner and drinks are at your own cost.",
  },
];
