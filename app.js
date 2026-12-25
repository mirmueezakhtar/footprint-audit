import * as A from "./audit.js";

const $ = (s) => document.querySelector(s);
const seen = new Set(), on = new Set();

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function points(box, list, set) {
  for (const [id, title, , why] of list) {
    const label = el("label", "", "point"), input = el("input"), text = el("span");
    input.type = "checkbox";
    input.dataset.id = id;
    input.onchange = () => { input.checked ? set.add(id) : set.delete(id); draw(); };
    text.append(el("strong", title), el("small", why));
    label.append(input, text);
    box.append(label);
  }
}
points($("#details"), A.DETAILS, seen);
points($("#defences"), A.DEFENCES, on);

function mark(id) {
  seen.add(id);
  $(`#details [data-id=${id}]`).checked = true;
}

function draw() {
  const e = A.exposure(seen), d = A.defence(on);
  for (const [k, n, word] of [["e", e, A.exposureWord(e)], ["d", d, A.defenceWord(d)]]) {
    $(`#num-${k}`).textContent = n;
    $(`#word-${k}`).textContent = word;
    $(`#arc-${k}`).style.strokeDasharray = `${n} 100`;
  }
  $("#arc-e").classList.toggle("bad", e >= 55);
  const todo = A.plan(seen, on);
  $("#plan").replaceChildren(...(todo.length ? todo : ["Nothing left. Look again in half a year."]).map((t) => el("li", t)));
}

function auto(name, text, kind) {
  const li = el("li", "", kind);
  li.append(el("strong", name), el("span", text));
  $("#auto").append(li);
}

async function github(user) {
  let r;
  try { r = await A.checkGitHub(user); } catch { r = { state: "error" }; }
  if (r.state === "found") {
    const names = A.DETAILS.filter(([id]) => r.seen.has(id)).map(([, n]) => n.toLowerCase());
    r.seen.forEach(mark);
    auto("GitHub", names.length ? `There is an account with this name. Everybody can see: ${names.join(", ")}. If it is not yours, untick these below.` : "There is an account with this name. It shows no personal fields.", names.length ? "open" : "ok");
  } else auto("GitHub", { none: "No account with this name.", limit: "GitHub does not answer right now. Try again in an hour.", error: "GitHub could not be reached." }[r.state], "none");
}

async function gravatar(email) {
  const url = await A.gravatarUrl(email);
  const found = await new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(true);
    i.onerror = () => ok(false);
    i.src = url;
  });
  if (found) mark("photo");
  auto("Gravatar", found ? "Your email has a public picture. Every site that knows the address can show it." : "No picture was found for this email.", found ? "open" : "ok");
}

$("#form").onsubmit = async (ev) => {
  ev.preventDefault();
  const user = A.cleanUser($("#user").value), email = $("#email").value.trim();
  const wrong = !user && !email ? "Enter a user name or an email." : email && !A.looksLikeEmail(email) ? "This email is not complete." : "";
  $("#error").textContent = wrong;
  if (wrong) return;
  document.querySelectorAll("#details input").forEach((i) => { i.checked = false; });
  seen.clear();
  $("#auto").replaceChildren();
  $("#go").disabled = true;
  document.body.classList.add("busy");
  $("#links").replaceChildren(...(user ? A.PLATFORMS : []).map(([name, link]) => {
    const a = el("a", name);
    a.href = link(user); a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }));
  if (!user) $("#links").append(el("p", "Enter a user name above to get the links."));
  await Promise.all([user && github(user), email && gravatar(email)]);
  document.body.classList.remove("busy");
  $("#go").disabled = false;
  $("#go").textContent = "Start again";
  $("#rest").hidden = false;
  draw();
  $("#rest").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};

$("#save").onclick = () => {
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([A.report({ seen, on, date })], { type: "text/plain" }));
  a.download = "footprint-audit.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
