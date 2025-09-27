const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 400;
canvas.height = 600;

// Basket
let basket = { x: 170, y: 550, width: 60, height: 20, speed: 5 };

// Game State
let objects = [];
let score = 0;
let lives = 3;
let gameOver = false;
let fallSpeed = 2;
let objectInterval, speedInterval;
let scoreSaved = false;
let combo = 0;
let level = 1;
let activeSkin = "🛒"; // Default basket skin

// Object types
const emojis = ["🍎", "🎲", "💎", "🍀", "⚡", "💰", "💣"]; 
// 🍀=life, ⚡=slow, 💰=bonus, 💣=hazard

// 🎵 Audio
const sounds = {
  catch: new Audio("sounds/catch.mp3"),
  gameover: new Audio("sounds/game-over.mp3"),
  bg: new Audio("sounds/bg-music.mp3"),
};

sounds.bg.loop = true; // Background music should loop

/* ================================
   Game Core
================================ */
function createObject() {
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  const x = Math.random() * (canvas.width - 24);
  objects.push({ emoji, x, y: 0 });
}

function drawBasket() {
  ctx.font = "30px Arial";
  ctx.fillText(activeSkin, basket.x, basket.y);
}

function drawObjects() {
  ctx.font = "24px Arial";
  objects.forEach(obj => ctx.fillText(obj.emoji, obj.x, obj.y));
}

function updateObjects() {
  const newObjects = [];

  objects.forEach(obj => {
    obj.y += fallSpeed;

    // ✅ Collision
    if (obj.y + 24 >= basket.y && obj.x >= basket.x && obj.x <= basket.x + basket.width) {
      handleCatch(obj.emoji);
    }
    // ✅ Missed object
    else if (obj.y > canvas.height) {
      if (obj.emoji !== "💣") { // 💣 does NOT cause heart loss when missed
        lives--;
        combo = 0;
        updateLivesUI();
        if (lives <= 0) endGame();
      }
    } else {
      newObjects.push(obj);
    }
  });

  objects = newObjects;
}

function handleCatch(emoji) {
  combo++;
  playSound("catch");

  switch (emoji) {
    case "🍀": 
      lives++; 
      updateLivesUI(); 
      break;
    case "⚡": 
      fallSpeed = Math.max(1, fallSpeed - 1); 
      break;
    case "💰": 
      score += 5 * getMultiplier(); 
      break;
    case "💣": 
      lives--; 
      updateLivesUI(); 
      combo = 0; 
      if (lives <= 0) endGame(); 
      break;
    default: 
      score += 1 * getMultiplier(); 
      break;
  }

  showParticle(emoji);
  checkLevelUp();
}

function getMultiplier() {
  return combo >= 5 ? 2 : 1;
}

function checkLevelUp() {
  if (score >= level * 10) {
    level++;
    fallSpeed += 0.5;
    showToast(`⭐ Level ${level} Up!`);
    if (level === 3) activeSkin = "🎩";
    if (level === 5) activeSkin = "🥡";
    if (level === 7) activeSkin = "🪣";
  }
}

function drawHUD() {
  document.getElementById("scoreDisplay").textContent = `Score: ${score}`;
}

/* ================================
   Start / Game Over
================================ */
function gameLoop() {
  if (gameOver) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBasket();
  drawObjects();
  updateObjects();
  drawHUD();

  requestAnimationFrame(gameLoop);
}

function endGame() {
  gameOver = true;
  clearInterval(objectInterval);
  clearInterval(speedInterval);
  playSound("gameover");
  stopBgMusic();

  document.getElementById("finalScore").innerText = score;
  document.getElementById("gameOver").classList.remove("hidden");
}

function startGame() {
  // Reset state
  objects = [];
  score = 0; lives = 3; level = 1; fallSpeed = 2; combo = 0;
  gameOver = false; scoreSaved = false; activeSkin = "🛒";
  updateLivesUI();

  document.getElementById("startScreen").classList.add("hidden");
  document.getElementById("gameOver").classList.add("hidden");
  document.getElementById("hud").classList.remove("hidden");
  canvas.classList.remove("hidden");

  playBgMusic();

  objectInterval = setInterval(() => { if (!gameOver) createObject(); }, 1500);
  speedInterval = setInterval(() => { if (!gameOver) fallSpeed += 0.2; }, 5000);

  gameLoop();
}

/* ================================
   UI Helpers
================================ */
function updateLivesUI() {
  const livesDiv = document.getElementById("lives");
  livesDiv.innerHTML = "";
  for (let i = 0; i < lives; i++) {
    const heart = document.createElement("span");
    heart.textContent = "❤️";
    livesDiv.appendChild(heart);
  }
}

function showParticle(emoji) {
  const particle = document.createElement("div");
  particle.className = "particle";
  particle.textContent = emoji;
  particle.style.left = basket.x + "px";
  particle.style.top = basket.y + "px";
  document.body.appendChild(particle);
  setTimeout(() => particle.remove(), 1000);
}

function playSound(type) {
  if (sounds[type]) {
    sounds[type].currentTime = 0;
    sounds[type].play();
  }
}

function playBgMusic() {
  sounds.bg.currentTime = 0;
  sounds.bg.play().catch(err => console.log("Autoplay blocked until user interaction", err));
}

function stopBgMusic() {
  sounds.bg.pause();
}

/* ================================
   Controls
================================ */
document.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" && basket.x > 0) basket.x -= basket.speed * 2;
  if (e.key === "ArrowRight" && basket.x < canvas.width - basket.width) basket.x += basket.speed * 2;
});

document.getElementById("startGame").addEventListener("click", startGame);
document.getElementById("replay").addEventListener("click", startGame);

/* ================================
   ℹ️ Info Modal Controls
================================ */
const infoBtn = document.getElementById("infoBtn");
const infoModal = document.getElementById("infoModal");
const closeModal = document.getElementById("closeModal");

infoBtn.addEventListener("click", () => {
  infoModal.classList.remove("hidden");
});

closeModal.addEventListener("click", () => {
  infoModal.classList.add("hidden");
});

window.addEventListener("click", (e) => {
  if (e.target === infoModal) {
    infoModal.classList.add("hidden");
  }
});

/* ================================
   Leaderboard + Toast
================================ */
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;

  toast.classList.remove("error");
  if (type === "error") toast.classList.add("error");

  toast.classList.add("show");
  toast.classList.remove("hidden");

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 500);
  }, 2000);
}

document.getElementById("saveScore").addEventListener("click", async () => {
  if (scoreSaved) return;
  scoreSaved = true;

  const name = document.getElementById("playerName").value || "Anonymous";
  try {
    await fetch("http://localhost:5000/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, score }),
    });
    loadLeaderboard();
    showToast("✅ Score saved!");
  } catch (err) {
    showToast("❌ Failed to save score", "error");
  }
});

async function loadLeaderboard() {
  try {
    const res = await fetch("http://localhost:5000/leaderboard");
    const data = await res.json();
    const list = document.getElementById("leaderboard");
    list.innerHTML = "";

    data.forEach((entry, index) => {
      const li = document.createElement("li");
      let rankIcon = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`;
      li.textContent = `${rankIcon} ${entry.name} - ${entry.score}`;
      list.appendChild(li);
    });
  } catch (err) {
    showToast("⚠️ Could not load leaderboard", "error");
  }
}

loadLeaderboard();
