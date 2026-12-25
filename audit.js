// The checks and the score. No page code in here, so the tests can run it in Node.

export const PLATFORMS = [
  ["GitHub", (u) => `https://github.com/${u}`],
  ["Instagram", (u) => `https://www.instagram.com/${u}/`],
  ["X", (u) => `https://x.com/${u}`],
  ["LinkedIn", (u) => `https://www.linkedin.com/in/${u}/`],
  ["Facebook", (u) => `https://www.facebook.com/${u}`],
  ["TikTok", (u) => `https://www.tiktok.com/@${u}`],
  ["Reddit", (u) => `https://www.reddit.com/user/${u}/`],
  ["Pinterest", (u) => `https://www.pinterest.com/${u}/`],
  ["Medium", (u) => `https://medium.com/@${u}`],
  ["YouTube", (u) => `https://www.youtube.com/@${u}`],
];

// what a stranger may see, how much it weighs, and why it matters
export const DETAILS = [
  ["name", "Full name", 8, "Makes fake accounts and personal scam messages easier"],
  ["photo", "Face photo", 8, "The same photo everywhere links all your accounts"],
  ["email", "Email address", 14, "Where password attacks and phishing start"],
  ["phone", "Phone number", 18, "Used for SIM swap and WhatsApp scams"],
  ["place", "Town or address", 18, "A safety risk, above all together with a daily routine"],
  ["work", "Workplace or university", 10, "Lets a stranger pretend to be a colleague"],
  ["birthday", "Date of birth", 14, "Banks and support desks still ask for it"],
  ["family", "Family and friends", 10, "People trust a message that names someone close"],
];

export const DEFENCES = [
  ["twostep", "Two-step login is on for my email", 25, "A stolen password alone does not open the account"],
  ["unique", "Every account has its own password", 20, "One leaked site does not open the others"],
  ["long", "My passwords are long and random", 15, "They can not be guessed"],
  ["manager", "I use a password manager", 10, "It remembers them and does not fill them in on fake sites"],
  ["recovery", "Recovery email and phone are up to date", 10, "You get back in, not the attacker"],
  ["alerts", "I get a message about new logins", 10, "You notice at once"],
  ["apps", "I removed old connected apps", 10, "Fewer ways in"],
];

const FIX = {
  name: "Use a short form of your name where the full one is not needed.",
  photo: "Use a different picture for private accounts than for work.",
  email: "Take your email out of bios. Use a second address for sign-ups.",
  phone: "Remove your number from profiles, and turn off “find me by phone number”.",
  place: "Remove your town, and post about a place after you have left it.",
  work: "Keep work and study on one profile only, such as LinkedIn.",
  birthday: "Hide your date of birth, or show only day and month.",
  family: "Set your friends list to “only me”.",
};
const TODO = {
  twostep: "Turn on two-step login, first for your email.",
  unique: "Change every password that you use twice.",
  long: "Let a password manager make new passwords for your important accounts.",
  manager: "Start with a password manager, such as Bitwarden or the one in your browser.",
  recovery: "Check the recovery email and phone of your main accounts.",
  alerts: "Turn on login alerts.",
  apps: "Look through “connected apps” and remove what you do not use.",
};

export const cleanUser = (s) => s.trim().replace(/^@/, "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 60);
export const looksLikeEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

const sum = (list, chosen) => list.filter(([id]) => chosen.has(id)).reduce((n, [, , w]) => n + w, 0);

export const exposure = (seen) => sum(DETAILS, seen);
export const defence = (on) => sum(DEFENCES, on);
export const exposureWord = (n) => (n < 25 ? "Low" : n < 55 ? "Medium" : "High");
export const defenceWord = (n) => (n < 40 ? "Weak" : n < 75 ? "Fair" : "Strong");

// the heaviest points first
export function plan(seen, on) {
  const a = DETAILS.filter(([id]) => seen.has(id)).map(([id, , w]) => [w, FIX[id]]);
  const b = DEFENCES.filter(([id]) => !on.has(id)).map(([id, , w]) => [w, TODO[id]]);
  return [...a, ...b].sort((x, y) => y[0] - x[0]).map(([, text]) => text);
}

// what the public GitHub API tells everybody. Only says THAT a field is public, not what is in it.
export function readGitHub(json) {
  const seen = new Set();
  if (json.name) seen.add("name");
  if (json.email) seen.add("email");
  if (json.location) seen.add("place");
  if (json.company) seen.add("work");
  return seen;
}

export async function checkGitHub(user, get = fetch) {
  const r = await get(`https://api.github.com/users/${encodeURIComponent(user)}`);
  if (r.status === 404) return { state: "none" };
  if (r.status === 403 || r.status === 429) return { state: "limit" };
  if (!r.ok) return { state: "error" };
  return { state: "found", seen: readGitHub(await r.json()) };
}

export async function gravatarUrl(email) {
  const bytes = new TextEncoder().encode(email.trim().toLowerCase());
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `https://gravatar.com/avatar/${hash}?d=404&s=80`;
}

export function report({ seen, on, date }) {
  const e = exposure(seen), d = defence(on);
  const names = DETAILS.filter(([id]) => seen.has(id)).map(([, n]) => `- ${n}`);
  return [
    "Digital footprint self-audit", date, "",
    `What strangers can see: ${e} of 100 (${exposureWord(e)})`, ...(names.length ? names : ["- nothing marked"]), "",
    `How well the accounts are locked: ${d} of 100 (${defenceWord(d)})`, "",
    "To do, most important first", ...plan(seen, on).map((t, i) => `${i + 1}. ${t}`), "",
  ].join("\n");
}
