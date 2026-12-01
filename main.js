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

const canvas = document.querySelector("#snow");
if (!reduced && canvas) {
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let frame = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const spawn = (anywhere) => {
    const depth = Math.random();
    const near = depth > 0.82;
    const mid = depth > 0.45;
    return {
      x: Math.random() * window.innerWidth,
      y: anywhere ? Math.random() * window.innerHeight : -24,
      r: near ? 7 + Math.random() * 8 : mid ? 2.4 + Math.random() * 2.2 : 0.6 + Math.random() * 1.1,
      s: near ? 1.15 + Math.random() * 0.8 : mid ? 0.45 + Math.random() * 0.45 : 0.15 + Math.random() * 0.25,
      drift: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (Math.random() - 0.5) * (near ? 0.03 : 0.015),
      kind: near ? "flake" : mid ? "star" : "dot",
      alpha: near ? 0.82 : mid ? 0.7 : 0.45,
    };
  };

  const drawFlake = (flake) => {
    const arm = flake.r;
    ctx.save();
    ctx.translate(flake.x, flake.y);
    ctx.rotate(flake.spin);
    ctx.strokeStyle = `rgba(255, 253, 247, ${flake.alpha})`;
    ctx.fillStyle = `rgba(255, 246, 214, ${flake.alpha})`;
    ctx.lineWidth = Math.max(0.8, arm * 0.12);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI / 3) * i;
      const x = Math.cos(angle) * arm;
      const y = Math.sin(angle) * arm;
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y);
      if (flake.kind === "flake") {
        const bx = Math.cos(angle) * arm * 0.55;
        const by = Math.sin(angle) * arm * 0.55;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle + 0.7) * arm * 0.28, by + Math.sin(angle + 0.7) * arm * 0.28);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle - 0.7) * arm * 0.28, by + Math.sin(angle - 0.7) * arm * 0.28);
      }
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(0.8, arm * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const resize = () => {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(220, Math.max(70, Math.floor(window.innerWidth / 8)));
    flakes = Array.from({ length: count }, () => spawn(true));
  };

  const tick = () => {
    frame += 1;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const wind = Math.sin(frame * 0.004) * 0.65;
    for (const flake of flakes) {
      flake.y += flake.s;
      flake.x += wind * flake.s + Math.sin(flake.drift + frame * 0.01) * (flake.kind === "dot" ? 0.15 : 0.45);
      flake.spin += flake.spinSpeed;
      if (flake.y > window.innerHeight + flake.r) Object.assign(flake, spawn(false));
      if (flake.x < -30) flake.x = window.innerWidth + 20;
      if (flake.x > window.innerWidth + 30) flake.x = -20;
      if (flake.kind === "dot") {
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 253, 247, ${flake.alpha})`;
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawFlake(flake);
      }
    }
    requestAnimationFrame(tick);
  };

  resize();
  window.addEventListener("resize", resize);
  tick();
}
