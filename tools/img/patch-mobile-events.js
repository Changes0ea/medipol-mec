const fs = require("fs");
const path = require("path");

const dir = "C:/Users/Xaser/Documents/Medipolmec/mec-app/src/screens";
const patches = [
  {
    file: "EventsScreen.tsx",
    repl: [
      [`import { EVENTS } from "../data";\n`, `import { useApp } from "../context/AppContext";\n`],
      [`  const next = useMemo(() => nextEvent(EVENTS), []);`, `  const { events, online } = useApp();\n  const next = useMemo(() => nextEvent(events), [events]);`],
      [`    const filtered = sortedEvents(EVENTS).filter((ev) => {`, `    const filtered = sortedEvents(events).filter((ev) => {`],
      [`  }, [filter, query]);`, `  }, [filter, query, events]);`],
    ],
  },
  {
    file: "FeedScreen.tsx",
    repl: [
      [`import { EVENTS, GAMES, PARTNERS, POSTS } from "../data";`, `import { GAMES, PARTNERS, POSTS } from "../data";\nimport { useApp } from "../context/AppContext";`],
      [`  const next = useMemo(() => nextEvent(EVENTS), []);`, `  const { events, online } = useApp();\n  const next = useMemo(() => nextEvent(events), [events]);`],
      [`  const pastCLevel = EVENTS[0];`, `  const pastCLevel = events[0];`],
    ],
  },
  {
    file: "EventDetailScreen.tsx",
    repl: [
      [`import { EVENTS } from "../data";\n`, ``],
      [`  const ev = EVENTS.find((e) => e.slug === route.params.slug) ?? EVENTS[0];\n  const { user, applications } = useApp();`, `  const { user, applications, events } = useApp();\n  const ev = events.find((e) => e.slug === route.params.slug) ?? events[0];`],
    ],
  },
  {
    file: "TicketScreen.tsx",
    repl: [
      [`import { EVENTS } from "../data";\n`, ``],
      [`  const { applications, cancelApplication } = useApp();`, `  const { applications, cancelApplication, events } = useApp();`],
      [`  const ev = EVENTS.find((e) => e.slug === app?.eventSlug);`, `  const ev = events.find((e) => e.slug === app?.eventSlug);`],
    ],
  },
  {
    file: "PrivateScreen.tsx",
    repl: [
      [`import { PRIVATE_EARLY, PRIVATE_PERKS, EVENTS } from "../data";`, `import { PRIVATE_EARLY, PRIVATE_PERKS } from "../data";`],
      [`  const { user, privateApplication } = useApp();`, `  const { user, privateApplication, events } = useApp();`],
      [`  const privateEvents = EVENTS.filter((e) => e.private);`, `  const privateEvents = events.filter((e) => e.private);`],
    ],
  },
];

let total = 0;
for (const p of patches) {
  const file = path.join(dir, p.file);
  let src = fs.readFileSync(file, "utf8");
  const before = src;
  for (const [a, b] of p.repl) src = src.split(a).join(b);
  if (src !== before) {
    fs.writeFileSync(file, src, "utf8");
    console.log("guncellendi:", p.file);
    total++;
  } else {
    console.log("DEGISMEDI:", p.file);
  }
}
console.log(`\n${total} dosya guncellendi.`);
