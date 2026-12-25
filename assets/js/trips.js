// Catalogue amounts are integer ZAR cents. Nights measure the departure-to-return
// interval. Accommodation may cover fewer nights on a cross-border road trip.
const days = (...values) => values.map(value => "2027-" + value);
const trip = {
  published: true, year: 2027, supplement: 0, threshold: 0, discount: 0,
  transport: "Return road transport",
};
const snow = {
  ...trip, country: "Lesotho", theme: "Snow",
  pickups: ["Hatfield Engen, Pretoria", "Montecasino, Johannesburg", "Sasolburg", "Bethlehem"],
  deposit: 50000, nonRefundable: true,
  excludes: "Snowboarding, bum boarding and tubing are at your own cost.",
};
const desert = {
  ...trip, country: "Namibia", theme: "Desert", nights: 5,
  dates: days("09-22", "11-24", "12-16"),
};
const festival = {
  ...trip, country: "Eswatini", theme: "Festival", nights: 2,
  family: "bushfire", title: "MTN Bushfire Festival", image: "bushfire",
  dates: days("05-28"), deposit: 75000,
  description: "Spend the weekend in Eswatini for MTN Bushfire, with a cultural tour and a choice of camping or a lodge.",
  excludes: "Check with the travel desk for meal and activity costs outside the package.",
};
const festivalStay = "Daily breakfast, one dinner and an Eswatini cultural tour";
export const additions = [
  {
    ...desert, id: "namibia-via-botswana", name: "Namibia via Botswana", image: "namibia",
    places: ["Botswana", "Windhoek", "Swakopmund", "Walvis Bay"],
    family: "namibia", variant: "Road via Botswana", price: 1050000, deposit: 100000, nonRefundable: true,
    pickups: ["Johannesburg", "Pretoria", "Midrand"],
    description: "Cross Botswana by road, stop in Windhoek and spend two nights on Namibia’s Atlantic coast in Swakopmund.",
    includes: "One night in Botswana, one in Windhoek and two in Swakopmund, daily breakfast, a Swakopmund city tour, marine aquarium and a day trip to Walvis Bay",
    excludes: "Other meals, drinks, camel rides, dune quad biking, the flamingo lake visit and the Sandwich Harbour tour cost extra.",
    note: "The six-day itinerary lists four nights of accommodation. Check the overnight travel arrangements with the desk before paying.",
    highlight: "Swakopmund & Walvis Bay",
  },
  {
    ...snow, id: "lesotho-snow-day", name: "Lesotho Snow Day", image: "snowday",
    places: ["Afriski"], family: "lesotho", variant: "Snow day trip",
    dates: days("06-26","07-03","07-24","07-31","08-07","08-14"),
    nights: 0, price: 195000, childPrice: 180000,
    description: "Take the family to the snow at Afriski and return the same day. Bring warm layers and choose your activities on arrival.",
    includes: "Tourism levy, breakfast snacks and Afriski entrance fee",
    highlight: "Afriski entry & breakfast snacks",
    note: "The travel desk will confirm eligibility for the children’s fare.",
  },
  {
    ...trip, id: "durban-vacation", name: "Durban Vacation", image: "durban",
    country: "South Africa", places: ["Durban"], theme: "Beach",
    dates: days("03-19","03-26","06-25","08-06","09-23","11-05","12-16"),
    nights: 3, price: 450000, deposit: 50000, nonRefundable: true,
    description: "Head to the KwaZulu-Natal coast for three nights in Durban and see the city from the water on a harbour cruise.",
    includes: "Three nights of accommodation, daily breakfast and a harbour cruise",
    excludes: "Wine tasting, uShaka Marine World, Kwa Max, the Moses Mabhida tour, other meals and drinks cost extra.",
    highlight: "Harbour cruise & breakfast",
  },
  {
    ...trip, id: "mauritius-island-escape", name: "Mauritius Island Escape",
    country: "Mauritius", places: ["Port Louis", "Chamarel"], image: "mauritius", theme: "Beach",
    dates: days("09-27"), price: 2500000, deposit: 250000, nights: 5,
    description: "Fly from Johannesburg for five nights by the Indian Ocean, with sightseeing in Port Louis and Chamarel.",
    transport: "Return flights from OR Tambo",
    includes: "Five nights in a hotel, two sharing, daily breakfast, return airport transfers in Mauritius and sightseeing in Port Louis and Chamarel",
    excludes: "The Île aux Cerfs boat trip, catamaran cruise and snorkelling are optional and cost extra.",
    note: "Monthly instalments are available after the deposit.",
    highlight: "Hotel & airport transfers",
  },
  {
    ...festival, image: "bushfire-camp", id: "bushfire-camping", name: "MTN Bushfire · Tent only",
    variant: "Tent without ticket", price: 599900, highlight: "Bring your own festival ticket",
    includes: "Two nights in a tent, daily breakfast, one dinner and an Eswatini cultural tour",
    excludes: "Festival tickets are excluded. Arrange your own admission.",
  },
  {
    ...festival, image: "bushfire-camp", id: "bushfire-tent-ticket", name: "MTN Bushfire · Tent + ticket",
    variant: "Tent + Main Arena ticket", price: 800000, highlight: "Main Arena ticket included",
    includes: festivalStay + ", two nights in a tent and a Main Arena festival ticket",
  },
  {
    ...festival, id: "bushfire-lodge-ticket", name: "MTN Bushfire · Lodge + ticket",
    variant: "Lodge + Main Arena ticket", price: 899900, highlight: "Main Arena ticket included",
    includes: festivalStay + ", two nights in a lodge and a Main Arena festival ticket",
  },
  {
    ...snow, id: "lesotho-afriski", name: "Afriski Overnight Tour", image: "afriski",
    places: ["Afriski"], family: "lesotho", variant: "Afriski overnight",
    dates: days("06-26","07-03","07-17","07-31","08-07","08-14"),
    nights: 1, price: 350000,
    description: "Explore Afriski in the Maluti Mountains on an overnight trip to Lesotho.",
    includes: "Tourism levy, one night of accommodation, one breakfast and Afriski entrance fee",
    highlight: "Afriski entry & breakfast",
  },
  {
    ...desert, id: "namibia-by-air", name: "Namibia by Air", image: "walvis",
    places: ["Swakopmund", "Walvis Bay"], family: "namibia", variant: "Fly to Namibia",
    transport: "Return flights", price: 1450000, deposit: 150000,
    description: "Fly to Namibia for five nights, explore Swakopmund and look for flamingos on a day trip to Walvis Bay.",
    includes: "Five nights of accommodation, daily breakfast, Swakopmund, a day trip to Walvis Bay, flamingo viewing and a waterfront visit",
    excludes: "Quad biking, camel rides, boat cruises, desert 4×4 excursions, other meals and drinks cost extra.",
    highlight: "Walvis Bay & flamingo viewing",
  },
  {
    ...snow, id: "lesotho-snowcation", name: "Lesotho Snowcation", image: "snowcation",
    places: ["Afriski", "Clarens"], family: "lesotho", variant: "Snowcation & Clarens",
    dates: days("06-25","07-02","07-23","07-30","08-06","08-13"),
    nights: 2, price: 550000, deposit: 75000,
    description: "Combine a day on the snow at Afriski with a half-day tour in Clarens and the sandstone cliffs of Golden Gate.",
    includes: "Two nights of accommodation, daily breakfast, a day trip to Afriski including entry, a half-day Clarens tour and Golden Gate Highlands National Park",
    excludes: "Other meals and drinks are at your own cost.",
    highlight: "Afriski, Clarens & Golden Gate",
  },
];
