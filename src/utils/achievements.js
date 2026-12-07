export const LEVELS = [
  { slug: "bronze", name: "Bronze Explorer", short: "Bronze", min: 0, icon: "◆", description: "Your campus journey starts here" },
  { slug: "silver", name: "Silver Explorer", short: "Silver", min: 5, icon: "★", description: "5+ events attended" },
  { slug: "gold", name: "Gold Explorer", short: "Gold", min: 10, icon: "✦", description: "10+ events attended" },
  { slug: "legend", name: "Campus Legend", short: "Legend", min: 20, icon: "♛", description: "Top-tier campus explorer" }
];

export function levelInfo(attended) {
  const n = Math.max(0, Number(attended) || 0);
  let idx = 0;
  LEVELS.forEach((lvl, i) => {
    if (n >= lvl.min) idx = i;
  });
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] || null;
  const percent = next ? Math.round(((n - current.min) / (next.min - current.min)) * 100) : 100;
  return { idx, current, next, percent, remaining: next ? next.min - n : 0 };
}

export function getEventLevel(attended) {
  const { current, next, remaining } = levelInfo(attended);
  return {
    name: current.name,
    slug: current.slug,
    description: current.description,
    next: next ? `${remaining} more for ${next.name}` : "You are at the top level"
  };
}

export function getMedalForRole(role, attended) {
  if (role === "organiser") {
    return { slug: "legend", icon: "♛", name: "Organizer", detail: "Organizer" };
  }
  const info = levelInfo(attended);
  return {
    slug: info.current.slug,
    icon: info.current.icon,
    name: info.current.name,
    detail: info.next
      ? `${info.current.name} · ${info.remaining} more event${info.remaining === 1 ? "" : "s"} for ${info.next.name}`
      : `${info.current.name} · top level`
  };
}

export function buildAchievements(isOrganiser, data) {
  const badge = (icon, title, desc, value, goal) => ({
    icon,
    title,
    desc,
    value: Math.min(value, goal),
    goal,
    unlocked: value >= goal
  });

  if (isOrganiser) {
    return [
      badge("＋", "First Event", "Create your first event", data.created, 1),
      badge("▦", "Event Host", "Create 3 events", data.created, 3),
      badge("◒", "Crowd Puller", "Get 10 registrations across your events", data.regs, 10),
      badge("⌁", "Door Keeper", "Check in 5 attendees", data.checkedIn, 5),
      badge("✦", "Recognition", "Issue your first certificate", data.certsIssued, 1),
      badge("▧", "Storyteller", "Add 3 photos to your event galleries", data.photos, 3)
    ];
  }

  return [
    badge("◒", "First Step", "Register for your first event", data.registered, 1),
    badge("✓", "Checked In", "Get checked in at an event", data.attended, 1),
    badge("⚑", "Regular", "Attend 3 events", data.attended, 3),
    badge("☷", "Team Player", "Register for a team event", data.teamRegs, 1),
    badge("◎", "All-Rounder", "Register in 3 different categories", data.categories, 3),
    badge("✦", "Certified", "Earn your first certificate", data.certs, 1),
    badge("▧", "Memory Maker", "Have 3 gallery photos from your events", data.photos, 3),
    badge("♛", "Campus Legend", "Attend 20 events", data.attended, 20)
  ];
}
