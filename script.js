/* ============================================================
   EDIT ONLY THIS BLOCK (from "const DATA" down to the closing "};").
   Wrap a word in *stars* inside "about" to highlight it.
   To hide a section, make its list empty, e.g. projects: [].
   ============================================================ */
const DATA = {
  name: "Your Name",
  initials: "YN",
  greeting: "Hi, I am Your Name!",
  headline: "One sentence on what you do and the impact you create.",
  intro: "Two sentences: your current role, past companies, and what drives you.",
  email: "you@example.com",
  resumePdf: "resume.pdf",
  links: [
    { label: "LinkedIn", url: "https://linkedin.com/in/your-id" }
  ],
  experience: [
    {
      period: "2023 to now", company: "Company Name", role: "Senior Product Manager",
      location: "City", logo: "",            // logo example: "img/company.png"
      summary: "One or two lines on the scope of the role.",
      points: ["Achievement with a number.", "Product you launched.", "Team or stakeholder impact."],
      link: ""
    },
    {
      period: "2020 to 2023", company: "Earlier Company", role: "Product Manager",
      location: "City", logo: "",
      summary: "What you owned and delivered.",
      points: ["Key achievement.", "Another achievement."], link: ""
    }
  ],
  projects: [
    { name: "Product or case study", description: "Problem, what you did, result.", tech: ["Strategy", "Analytics"], link: "" }
  ],
  highlights: [
    { group: "Awards and recognition", items: [{ title: "Award name", text: "Why you got it.", url: "" }] },
    { group: "Certifications", items: [{ title: "Certification name", text: "Issuer, year", url: "" }] }
  ],
  about: [
    "I am a *product manager* in *City*, building *what you build*. Add your story here.",
    "Before this I worked at *Company* on *something specific*.",
    "Outside work: hobbies, mentoring, writing."
  ],
  focus: ["Product strategy", "Growth", "Mentoring"],
  facts: [["Based in", "City, Country"], ["Currently", "Company, role"], ["Previously", "Company A, Company B"], ["Focus", "Your focus area"], ["Open to", "Speaking, mentoring"]],
  skills: { "Product": ["Roadmapping", "Discovery"], "Tools": ["Jira", "SQL"], "Leadership": ["Stakeholder management"] },
  education: [{ degree: "Degree Name", school: "University", period: "2014 to 2018", details: "" }],
  contactIntro: "My inbox is open. Say hello.",
  contactTopics: ["Product conversations", "Career moves", "Collaboration"]
};

/* ---------------- Rendering (no need to edit below) ---------------- */
const h = (tag, cls, ...kids) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  kids.flat(Infinity).forEach((k) => { if (k !== null && k !== undefined && k !== false) n.append(k); });
  return n;
};
const a = (label, url, cls) => {
  const n = h("a", cls, label); n.href = url;
  if (/^https?:/.test(url)) { n.target = "_blank"; n.rel = "noopener noreferrer"; }
  return n;
};
const rich = (t) => t.split(/\*(.+?)\*/g).map((s, i) => (i % 2 ? h("em", "", s) : s));
const plain = (t) => t.replace(/\*/g, "");

document.title = DATA.name;
const main = document.getElementById("main");
const secs = [];
const add = (id, title, body, cls) => secs.push({ id, title, body, cls });

/* Hero */
const cta = h("div", "cta");
if (DATA.resumePdf) { const r = a("Download resume", DATA.resumePdf, "btn primary"); r.setAttribute("download", ""); cta.append(r); }
DATA.links.forEach((l) => cta.append(a(l.label, l.url, "btn")));
const termBtn = h("button", "btn", "Terminal ", h("kbd", "", "\u2318K")); termBtn.type = "button";
cta.append(termBtn);
main.append(h("div", "hero", h("p", "hello", DATA.greeting), h("h1", "", DATA.headline), h("p", "intro", DATA.intro), cta));

/* Experience */
if (DATA.experience.length) add("experience", "Experience", DATA.experience.map((j) => {
  const logo = j.logo ? Object.assign(h("img", "logo"), { src: j.logo, alt: "" }) : h("div", "logo", j.company[0]);
  const body = h("div", "job-body", j.summary && h("p", "", j.summary),
    j.points && j.points.length ? h("ul", "", j.points.map((p) => h("li", "", p))) : null,
    j.link ? a("Know more", j.link) : null);
  return h("details", "job", h("summary", "", h("span", "period", j.period),
    h("div", "who", logo, h("div", "", h("strong", "", j.company), h("span", "", j.role + ", " + j.location)))), body);
}));

/* Selected work */
if (DATA.projects.length) add("work", "Selected work", h("div", "cards", DATA.projects.map((p) =>
  h("div", "card", h("h3", "", p.name), h("p", "", p.description),
    h("div", "tags", p.tech.map((t) => h("span", "tag", t))), p.link ? a("View", p.link) : null))));

/* Highlights */
if (DATA.highlights.length) add("highlights", "Highlights", h("div", "hl", DATA.highlights.map((g) => [
  h("h3", "", g.group),
  h("ul", "", g.items.map((i) => h("li", "", i.url ? a(i.title, i.url) : i.title, i.text ? h("span", "", i.text) : null)))
])));

/* About */
add("about", "About", h("div", "about",
  h("div", "", DATA.about.map((p) => h("p", "", rich(p))), h("div", "focus", DATA.focus.map((f) => h("span", "tag", f)))),
  h("ul", "facts", DATA.facts.map(([k, v]) => h("li", "", h("span", "", k), h("b", "", v))))));

/* Skills and education */
if (Object.keys(DATA.skills).length) add("skills", "Skills", Object.entries(DATA.skills).map(([g, items]) =>
  h("div", "skill", h("h3", "", g), h("p", "", items.join(", ")))));
if (DATA.education.length) add("education", "Education", DATA.education.map((e) =>
  h("div", "edu", h("h3", "", e.degree), h("p", "", e.school + ", " + e.period + (e.details ? ". " + e.details : "")))));

/* Terminal */
const out = h("div", "t-out"); out.setAttribute("aria-live", "polite");
const input = h("input", "t-in"); input.setAttribute("aria-label", "Terminal command"); input.autocomplete = "off"; input.spellcheck = false;
add("terminal", "Terminal", h("div", "term", h("div", "t-head", "visitor@portfolio  (type help)"), out, h("div", "t-row", h("span", "", "$"), input)));
const cmds = {
  help: () => "Commands: about, experience, skills, education, contact, clear",
  about: () => DATA.about.map(plain).join("\n\n"),
  experience: () => DATA.experience.map((j) => j.period + "  " + j.role + ", " + j.company).join("\n"),
  skills: () => Object.entries(DATA.skills).map(([g, i]) => g + ": " + i.join(", ")).join("\n"),
  education: () => DATA.education.map((e) => e.degree + ", " + e.school + " (" + e.period + ")").join("\n"),
  contact: () => DATA.email + "\n" + DATA.links.map((l) => l.label + ": " + l.url).join("\n")
};
const say = (t) => { out.append(h("div", "", t)); out.scrollTop = out.scrollHeight; };
say("Type help to see what you can ask.");
input.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const c = input.value.trim().toLowerCase(); input.value = "";
  if (!c) return;
  say("$ " + c);
  if (c === "clear") out.textContent = "";
  else say(cmds[c] ? cmds[c]() : "Command not found. Type help.");
});
const openTerminal = () => { document.getElementById("terminal").scrollIntoView(); input.focus({ preventScroll: true }); };
termBtn.addEventListener("click", openTerminal);
document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openTerminal(); } });

/* Contact */
const mail = a(DATA.email, "mailto:" + DATA.email);
add("contact", "Contact", h("div", "contact", h("p", "", DATA.contactIntro),
  h("ul", "topics", DATA.contactTopics.map((t) => h("li", "", t))),
  h("div", "cta", a("Email me", "mailto:" + DATA.email, "btn primary"), DATA.links.map((l) => a(l.label, l.url, "btn")))));

secs.forEach((s, i) => {
  const sec = h("section", s.cls || "", h("div", "sh", h("span", "n", String(i + 1).padStart(2, "0")), h("h2", "", s.title)), s.body);
  sec.id = s.id;
  main.append(sec);
});
main.append(h("footer", "", "\u00A9 " + new Date().getFullYear() + " " + DATA.name));

/* Top bar */
const bar = document.getElementById("bar");
const brand = a("", "#"); brand.className = "brand"; brand.append(h("span", "mark", DATA.initials), DATA.name);
const nav = h("nav", "");
[["experience", "Experience"], ["highlights", "Highlights"], ["about", "About"], ["terminal", "Terminal"], ["contact", "Contact"]]
  .filter(([id]) => secs.some((s) => s.id === id)).forEach(([id, l]) => nav.append(a(l, "#" + id)));
bar.append(brand, nav, a("Connect with me", "#contact", "btn primary"));
