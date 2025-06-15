const canvas = document.getElementById("city");
const ctx = canvas.getContext("2d");

const spawnEl = document.getElementById("spawn");
const cycleEl = document.getElementById("cycle");
const priorityEl = document.getElementById("priority");
const vehCountEl = document.getElementById("vehCount");
const avgSpeedEl = document.getElementById("avgSpeed");
const throughputEl = document.getElementById("throughput");
const signalStatusEl = document.getElementById("signalStatus");
const logEl = document.getElementById("log");

let running = true;
let incident = false;
let vehicles = [];
let passed = 0;
let tick = 0;

const intersections = [
  { x: 220, y: 120 },
  { x: 220, y: 300 },
  { x: 480, y: 120 },
  { x: 480, y: 300 },
  { x: 700, y: 210 }
];

function addLog(text) {
  const li = document.createElement("li");
  li.textContent = `${new Date().toLocaleTimeString()} - ${text}`;
  logEl.prepend(li);
  if (logEl.children.length > 14) logEl.removeChild(logEl.lastChild);
}

function spawnVehicle() {
  const isBus = Math.random() < 0.14;
  const fromTop = Math.random() < 0.5;
  vehicles.push({
    x: fromTop ? 80 + Math.random() * 730 : -30,
    y: fromTop ? -20 : 205 + (Math.random() - 0.5) * 120,
    vx: fromTop ? 0 : 1,
    vy: fromTop ? 1 : 0,
    speed: 0.8 + Math.random() * 1.1,
    bus: isBus,
    done: false
  });
}

function signalGreenFor(axis) {
  const cycle = Number(cycleEl.value) * 60;
  const phase = tick % cycle;
  return phase < cycle / 2 ? axis === "vertical" : axis === "horizontal";
}

function isAtIntersection(v) {
  return intersections.some((i) => Math.abs(v.x - i.x) < 14 && Math.abs(v.y - i.y) < 14);
}

function update() {
  tick += 1;

  if (Math.random() < Number(spawnEl.value) / 1800) spawnVehicle();

  const busPriority = Number(priorityEl.value) / 100;
  const greenVertical = signalGreenFor("vertical");
  const greenHorizontal = signalGreenFor("horizontal");

  vehicles.forEach((v) => {
    if (v.done) return;

    const atNode = isAtIntersection(v);
    let move = true;

    if (atNode) {
      if (incident && v.x > 420 && v.x < 560) move = false;

      if (v.vy !== 0 && !greenVertical) move = false;
      if (v.vx !== 0 && !greenHorizontal) move = false;

      if (v.bus && Math.random() < busPriority * 0.2) move = true;
      if (Math.random() < 0.05) {
        const turn = Math.random();
        if (turn < 0.33) {
          v.vx = v.vy;
          v.vy = 0;
        } else if (turn < 0.66) {
          v.vx = -v.vy;
          v.vy = 0;
        }
      }
    }

    const slowdown = incident ? 0.45 : 1;
    if (move) {
      v.x += v.vx * v.speed * slowdown;
      v.y += v.vy * v.speed * slowdown;
    }

    if (v.x > canvas.width + 40 || v.y > canvas.height + 40 || v.x < -60 || v.y < -60) {
      v.done = true;
      passed += 1;
    }
  });

  vehicles = vehicles.filter((v) => !v.done);
  render(greenVertical, greenHorizontal);
}

function render(greenVertical, greenHorizontal) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#0f1918";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawRoad(60, 0, 42, canvas.height);
  drawRoad(200, 0, 42, canvas.height);
  drawRoad(460, 0, 42, canvas.height);
  drawRoad(680, 0, 42, canvas.height);

  drawRoad(0, 90, canvas.width, 42);
  drawRoad(0, 190, canvas.width, 42);
  drawRoad(0, 290, canvas.width, 42);

  intersections.forEach((i) => {
    ctx.fillStyle = "#294241";
    ctx.fillRect(i.x - 14, i.y - 14, 28, 28);
  });

  ctx.fillStyle = greenVertical ? "#4ce2b7" : "#ff7272";
  ctx.fillRect(10, 12, 18, 18);
  ctx.fillStyle = greenHorizontal ? "#4ce2b7" : "#ff7272";
  ctx.fillRect(36, 12, 18, 18);

  if (incident) {
    ctx.fillStyle = "#ffaf5f";
    ctx.fillRect(430, 180, 120, 65);
    ctx.fillStyle = "#20150d";
    ctx.fillText("INCIDENT", 463, 216);
  }

  vehicles.forEach((v) => {
    ctx.fillStyle = v.bus ? "#ffd166" : "#86d6ff";
    ctx.fillRect(v.x - 5, v.y - 5, v.bus ? 13 : 9, v.bus ? 13 : 9);
  });

  const avgSpeed = vehicles.length
    ? (vehicles.reduce((s, v) => s + v.speed * (incident ? 0.45 : 1), 0) / vehicles.length)
    : 0;

  vehCountEl.textContent = String(vehicles.length);
  avgSpeedEl.textContent = avgSpeed.toFixed(2);
  throughputEl.textContent = String(Math.round((passed / Math.max(tick, 1)) * 3600));
  signalStatusEl.textContent = `Signals: vertical ${greenVertical ? "GREEN" : "RED"}, horizontal ${greenHorizontal ? "GREEN" : "RED"}`;
}

function drawRoad(x, y, w, h) {
  ctx.fillStyle = "#223332";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#355150";
  ctx.strokeRect(x, y, w, h);
}

function loop() {
  if (running) update();
  requestAnimationFrame(loop);
}

document.getElementById("toggle").addEventListener("click", (e) => {
  running = !running;
  e.target.textContent = running ? "Pause" : "Resume";
});

document.getElementById("incident").addEventListener("click", () => {
  incident = true;
  addLog("Incident injected near central corridor.");
});

document.getElementById("clear").addEventListener("click", () => {
  incident = false;
  addLog("Incident cleared; operations normalized.");
});

for (let i = 0; i < 45; i += 1) spawnVehicle();
addLog("Simulation booted with adaptive signal controller.");
loop();
