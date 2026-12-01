const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector("#nav-links");
const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

window.addEventListener(
  "scroll",
  () => nav.classList.toggle("scrolled", window.scrollY > 8),
  { passive: true }
);

toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.textContent = open ? "Close" : "Menu";
});

links.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Menu";
  }
});

const LINES = {
  idle: ["On device · ready", "Santa is in the workshop, ready when you are."],
  listening: ["On device · listen", "He’s leaning in. Tell him your name."],
  laughing: ["On device · laugh", "Ho ho ho — that’s real Nice List magic."],
  nice_list: ["On device · nice list", "A joyful nod. The nice list already has their name."],
  waving: ["On device · wave", "A wave from the workshop, and the golden line glows out."],
};

const loops = [...document.querySelectorAll(".santa-loop")];
const stateButtons = [...document.querySelectorAll("#states [data-state]")];
const callMode = document.querySelector("#call-mode");
const callLine = document.querySelector("#call-line");
let santaState = "idle";
let santaTouched = 0;

function showSanta(state) {
  santaState = state;
  loops.forEach((video) => {
    const on = video.dataset.state === state;
    video.classList.toggle("is-on", on);
    if (on) {
      const play = video.play();
      if (play) play.catch(() => {});
    } else {
      video.pause();
    }
  });
  stateButtons.forEach((button) => {
    button.setAttribute("aria-selected", button.dataset.state === state ? "true" : "false");
  });
  const [mode, line] = LINES[state];
  callMode.textContent = mode;
  callLine.textContent = line;
}

stateButtons.forEach((button) => {
  button.addEventListener("click", () => {
    santaTouched = Date.now();
    showSanta(button.dataset.state);
  });
});

const order = ["idle", "listening", "laughing", "nice_list", "waving"];
if (!reduced) {
  setInterval(() => {
    if (Date.now() - santaTouched < 9000) return;
    const next = order[(order.indexOf(santaState) + 1) % order.length];
    showSanta(next);
  }, 5200);
}

const clock = document.querySelector("#call-clock");
if (clock && !reduced) {
  let seconds = 0;
  setInterval(() => {
    seconds += 1;
    const m = String(Math.floor(seconds / 60)).padStart(2, "0");
    const s = String(seconds % 60).padStart(2, "0");
    clock.textContent = `${m}:${s}`;
  }, 1000);
}

const film = document.querySelector("#film");
document.querySelector("#film-next")?.addEventListener("click", () => {
  film.scrollBy({ left: 300, behavior: reduced ? "auto" : "smooth" });
});
document.querySelector("#film-prev")?.addEventListener("click", () => {
  film.scrollBy({ left: -300, behavior: reduced ? "auto" : "smooth" });
});

const CAM_BASE =
  "https://xpskfcminfrloqtyykwk.supabase.co/storage/v1/object/public/north-pole-cams/";
const cam = document.querySelector("#cam");
const camCaption = document.querySelector("#cam-caption");
const camButtons = [...document.querySelectorAll(".cam-tabs [data-file]")];

function playCam(button) {
  camButtons.forEach((item) => item.setAttribute("aria-selected", item === button ? "true" : "false"));
  camCaption.textContent = button.dataset.caption;
  const next = CAM_BASE + button.dataset.file;
  if (cam.dataset.current === next) return;
  cam.dataset.current = next;
  cam.src = next;
  const play = cam.play();
  if (play) play.catch(() => {});
}

camButtons.forEach((button) => {
  button.addEventListener("click", () => playCam(button));
});

const camSection = document.querySelector("#cams");
if (camSection && "IntersectionObserver" in window) {
  const watcher = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        playCam(camButtons[0]);
        watcher.disconnect();
      }
    },
    { rootMargin: "200px" }
  );
  watcher.observe(camSection);
}

const PAIRS = [
  ["rudolph", "Rudolph", "assets/images/games/memory/front-rudolph.png"],
  ["santa", "Santa", "assets/images/games/memory/front-santa.png"],
  ["tree", "Christmas tree", "assets/images/games/memory/front-tree.png"],
  ["present", "Present", "assets/images/games/memory/front-present.png"],
];
const BACK = "assets/images/games/memory/card-back.png";
const table = document.querySelector("#match-table");
const status = document.querySelector("#match-status");
let lock = false;
let flipped = [];

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function deal() {
  table.replaceChildren();
  flipped = [];
  lock = false;
  status.textContent = "Tap a card. Find its twin.";
  const deck = shuffle([...PAIRS, ...PAIRS]);
  deck.forEach(([id, label, src]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "flip";
    button.dataset.id = id;
    button.setAttribute("aria-label", "Hidden card");
    button.innerHTML = `<span class="flip-inner"><img class="back" src="${BACK}" alt="" /><img class="front" src="${src}" alt="${label}" /></span>`;
    button.addEventListener("click", () => turn(button, label));
    table.append(button);
  });
}

function turn(button, label) {
  if (lock || button.classList.contains("is-up") || button.classList.contains("is-matched")) return;
  button.classList.add("is-up");
  button.setAttribute("aria-label", label);
  flipped.push(button);
  if (flipped.length < 2) return;
  const [a, b] = flipped;
  flipped = [];
  if (a.dataset.id === b.dataset.id) {
    a.classList.add("is-matched");
    b.classList.add("is-matched");
    const left = table.querySelectorAll(".flip:not(.is-matched)").length;
    status.textContent = left === 0 ? "Every pair found. Merry magic!" : "A pair. Keep the cheer going.";
    return;
  }
  lock = true;
  status.textContent = "Not twins — try another.";
  setTimeout(() => {
    a.classList.remove("is-up");
    b.classList.remove("is-up");
    a.setAttribute("aria-label", "Hidden card");
    b.setAttribute("aria-label", "Hidden card");
    lock = false;
  }, reduced ? 0 : 800);
}

document.querySelector("#match-reset").addEventListener("click", deal);
deal();

const RIBBON = [
  "assets/images/games/game-sleigh.png",
  "assets/images/games/game-reindeer.png",
  "assets/images/games/game-tree.png",
  "assets/images/games/game-star.png",
  "assets/images/games/game-bell.png",
  "assets/images/games/game-cookie.png",
  "assets/images/games/game-present.png",
  "assets/images/games/game-sack.png",
  "assets/images/games/game-carrot.png",
  "assets/images/games/game-chimney.png",
  "assets/images/games/game-ornament-gold.png",
  "assets/images/games/game-ornament-red.png",
  "assets/images/games/game-ornament-green.png",
  "assets/images/games/game-ornament-blue.png",
  "assets/images/games/memory/front-elf-green.png",
  "assets/images/games/memory/front-santa-hat.png",
  "assets/images/games/match-star.png",
  "assets/images/games/match-present.png",
];

const track = document.querySelector("#marquee");
if (track) {
  const make = () =>
    RIBBON.map((src) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      return img;
    });
  track.append(...make(), ...make());
}

const canvas = document.querySelector("#snow");
if (!reduced && canvas) {
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let frame = 0;
  const spawn = (anywhere) => ({
    x: Math.random() * canvas.width,
    y: anywhere ? Math.random() * canvas.height : -8,
    r: Math.random() * 1.7 + 0.4,
    s: Math.random() * 0.55 + 0.18,
    drift: Math.random() * Math.PI * 2,
  });
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(110, Math.max(36, Math.floor(window.innerWidth / 16)));
    flakes = Array.from({ length: count }, () => spawn(true));
  };
  const tick = () => {
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const flake of flakes) {
      flake.y += flake.s;
      flake.x += Math.sin(flake.drift + frame * 0.01) * 0.35;
      if (flake.y > canvas.height + 4) Object.assign(flake, spawn(false));
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 253, 247, ${0.25 + flake.r * 0.16})`;
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  resize();
  window.addEventListener("resize", resize);
  tick();
}
