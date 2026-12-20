export const uid = () => crypto.randomUUID();
export const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const today = iso(new Date());
export function shift(date, n) {
  let d = new Date(date + "T12:00");
  d.setDate(d.getDate() + n);
  return iso(d);
}
export const diff = (a, b) =>
  Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export const fmt = (s, options = { month: "short", day: "numeric" }) =>
  s ? new Date(s + "T12:00").toLocaleDateString("en-US", options) : "Dates TBD";
export const length = (t) =>
  t.start && t.end ? 1 + diff(t.end, t.start) : +t.days || 3;
export const dates = (t) =>
  !t.start
    ? t.target || "Dates TBD"
    : fmt(t.start) +
      (t.end && t.end !== t.start
        ? " – " +
          (t.start.slice(0, 7) === t.end.slice(0, 7)
            ? +t.end.slice(-2)
            : fmt(t.end))
        : "");
export const covers = [
  "New York",
  "Café",
  "Pizza",
  "Venice",
  "Singapore",
  "Guatemala",
];
export const catalog = [
  [
    "New York City",
    0,
    "Foodie",
    "Bagels in SoHo|Walk the High Line|Chelsea Market|West Village dinner|Rooftop drinks",
    -74,
    40.7,
  ],
  [
    "Venice",
    3,
    "City",
    "Rialto Market|Grand Canal vaporetto|Doge’s Palace|Cicchetti in Cannaregio",
    12,
    45,
  ],
  [
    "Guatemala",
    5,
    "Adventure",
    "Antigua walking tour|Pacaya hike|Lake Atitlán boat ride|San Juan coffee tour",
    -90,
    15,
  ],
  [
    "Singapore",
    4,
    "Foodie",
    "Maxwell Food Centre|Gardens by the Bay|Marina Bay walk|Haji Lane",
    104,
    1,
  ],
  [
    "Brooklyn",
    1,
    "City",
    "DUMBO waterfront|Brooklyn Bridge Park|Williamsburg cafés|Pizza crawl",
    -74,
    40,
  ],
  [
    "Naples",
    2,
    "Foodie",
    "Historic centre|Pizza class|Pompeii|Seafront promenade",
    14,
    41,
  ],
];
export const blank = () => ({
  id: uid(),
  name: "",
  place: "",
  cover: 0,
  status: "Planning",
  mode: "Collaborate",
  days: 3,
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  plans: [],
  polls: [],
  stays: [],
  tasks: [],
  members: {},
});
export const personal = (name, rsvp = "Going") => ({
  name,
  rsvp,
  travel: [],
  ideas: [],
  comments: [],
  votes: {},
  packing: [],
  tasks: [],
  photos: [],
});
export const demoProfile = {
  name: "Joie Li",
  city: "Los Angeles",
  vibes: "Early bird, Planner, Foodie, Beach, City",
};
export function demo() {
  let date = (n) => shift(today, n);
  function make(
    name,
    place,
    cover,
    n,
    days,
    status = "Planning",
    emoji = "",
    rsvp = "Going",
  ) {
    return {
      ...blank(),
      name,
      place,
      cover,
      emoji,
      status,
      start: n == null ? "" : date(n),
      end: n == null ? "" : date(n + days - 1),
      days,
      owner: "demo",
      members: { demo: personal(demoProfile.name, rsvp) },
    };
  }
  let ny = make(
    "NYC girls’ trip",
    "Manhattan, New York",
    0,
    12,
    4,
    "Confirmed",
  );
  Object.assign(ny, {
    zone: "America/New_York",
    vibes: "Foodie, City, Nightlife",
    description:
      "Bagels, rooftops, vintage shopping and one very good Italian dinner.",
    stays: [
      {
        id: uid(),
        title: "SoHo apartment",
        day: 1,
        time: "15:00",
        kind: "Stay",
      },
    ],
    tasks: [
      "Pay Rosie for the SoHo apartment",
      "Add your flight",
      "Book Broadway tickets",
    ].map((title, i) => ({ id: uid(), title, done: i === 2 })),
    polls: [
      {
        id: uid(),
        title: "Saturday brunch",
        options: ["Sadelle’s", "Jack’s Wife Freda"],
      },
    ],
  });
  [
    "Jackie Reed",
    "Aisha Khan",
    "Priya Shah",
    "Tina Nguyen",
    "Rosie James",
    "George Lee",
  ].forEach((name, i) => {
    let m = (ny.members[i] = personal(name, i === 3 ? "Tentative" : "Going"));
    if (i < 4)
      m.travel.push({
        id: uid(),
        title: [
          "JetBlue · JFK",
          "Amtrak · Penn Station",
          "Delta · LGA",
          "United · EWR",
        ][i],
        kind: "Arrival",
        day: 1,
        time: ["09:40", "11:00", "10:15", "12:00"][i],
      });
    m.votes[ny.polls[0].id] = [i % 2];
  });
  ny.plans = [
    "SoHo coffee run",
    "Bagels + iced lattes",
    "Walk the High Line",
    "Lunch at Chelsea Market",
    "Free afternoon",
    "Friday dinner",
    "Rooftop drinks",
    "Vintage shopping",
    "Central Park picnic",
  ].map((title, i) => ({
    id: uid(),
    day: [1, 2, 2, 2, 2, 2, 2, 3, 4][i],
    time: [
      "13:00",
      "09:00",
      "11:00",
      "13:30",
      "16:00",
      "20:00",
      "22:30",
      "11:00",
      "12:00",
    ][i],
    title,
    kind: [
      "Food",
      "Food",
      "Activity",
      "Food",
      "Free time",
      "Food",
      "Drinks",
      "Activity",
      "Food",
    ][i],
    duration: i === 2 ? 120 : 60,
  }));
  let a = make(
    "Austin college reunion!!",
    "Austin, TX",
    1,
    null,
    3,
    "Planning",
    "🤠",
  );
  a.polls = [
    {
      id: uid(),
      title: "Vote on dates",
      dates: true,
      options: [30, 37].map((n) => date(n) + " → " + date(n + 2)),
    },
  ];
  return [
    ny,
    a,
    make("guatemala getaway", "Antigua", 5, 80, 6, "Planning", "🌋"),
    make("EURO SUMMER " + date(180).slice(0, 4), "Rome & Paris", 2, 180, 7),
    make(
      "Tulum birthday trip",
      "Tulum, Mexico",
      5,
      null,
      5,
      "Planning",
      "",
      "Tentative",
    ),
    make("Singapore + Thailand", "Singapore", 4, -50, 7, "Confirmed"),
    make("Venice", "Venice, Italy", 3, -110, 5, "Confirmed"),
    make("Chicago", "Chicago, IL", 0, -150, 4, "Confirmed"),
    make("Lake Atitlán", "Guatemala", 5, -200, 6, "Confirmed"),
  ];
}
