// -------------------- SORULAR --------------------
const questions = [
  {
    question: "Bir ev satın alırken müşterilerin en çok dikkat ettiği şey nedir?",
    answers: [
      { text: "fiyat", points: 8, synonyms: ["fiyatı", "ücret", "bedel", "para"] },
      { text: "konum", points: 6, synonyms: ["lokasyon", "yer", "bölge", "mahalle"] },
      { text: "metrekare", points: 3, synonyms: ["m2", "büyüklük", "alan"] },
      { text: "oda sayısı", points: 2, synonyms: ["oda", "oda adedi", "oda miktarı"] },
      { text: "bina yaşı", points: 1, synonyms: ["yaş", "inşaat yılı", "bina yılı"] }
    ]
  },
  {
    question: "Bir evi daha hızlı satmak için ne yapılabilir?",
    answers: [
      { text: "fiyat düşürmek", points: 8, synonyms: ["indir", "düşür", "fiyat azalt", "kampanya"] },
      { text: "fotoğraf", points: 6, synonyms: ["görsel", "resim", "çekim"] },
      { text: "temizlik", points: 3, synonyms: ["düzen", "ev temizliği", "derli toplu"] },
      { text: "dekorasyon", points: 2, synonyms: ["tasarım", "dizayn", "ev düzeni"] },
      { text: "pazarlama", points: 1, synonyms: ["ilan", "tanıtım", "reklam"] }
    ]
  },
  {
    question: "Müşteriler ilk defa bir evi gezerken en çok neye dikkat eder?",
    answers: [
      { text: "mutfak", points: 8, synonyms: ["ankastre", "tezgah", "dolap"] },
      { text: "banyo", points: 6, synonyms: ["wc", "tuvalet"] },
      { text: "manzara", points: 3, synonyms: ["görünüm", "peyzaj", "bakış açısı"] },
      { text: "ışık", points: 2, synonyms: ["aydınlık", "güneş", "güneş ışığı"] },
      { text: "balkon", points: 1, synonyms: ["teras", "veranda"] }
    ]
  },
  {
    question: "Bir gayrimenkul danışmanında olması gereken en önemli özellik nedir?",
    answers: [
      { text: "güven", points: 8, synonyms: ["güvenilirlik", "itimat", "dürüstlük"] },
      { text: "iletişim", points: 6, synonyms: ["konuşma", "empati", "dinleme"] },
      { text: "sabır", points: 3, synonyms: ["tahammül", "soğukkanlılık"] },
      { text: "ikna", points: 2, synonyms: ["ikna kabiliyeti", "persuasyon"] },
      { text: "motivasyon", points: 1, synonyms: ["istek", "azim", "hedef"] }
    ]
  }
];

// -------------------- DEĞİŞKENLER --------------------
let currentQuestionIndex = 0;
let revealedAnswers = [];
let score = 0;
let lives = 3;
let timer = 60;
let countdown;

const playerInfoEl = document.getElementById("playerInfo");
const playerOfficeEl = document.getElementById("playerOffice");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const timerEl = document.getElementById("timer");
const quizContainer = document.getElementById("quizContainer");
const startBtn = document.getElementById("startBtn");
const questionEl = document.getElementById("question");
const answersEl = document.getElementById("answers");
const input = document.getElementById("guessInput");
const submitBtn = document.getElementById("submitBtn");
const messageEl = document.getElementById("message");
const endScreen = document.getElementById("endScreen");
const finalScoreEl = document.getElementById("finalScore");
const leaderboardEl = document.getElementById("leaderboard");

// -------------------- KAYIT KONTROL --------------------
const name = localStorage.getItem("remax_kayit_fullname");
const office = localStorage.getItem("remax_kayit_office");

if (!name || !office) {
  playerInfoEl.textContent = "Lütfen kayıt olun!";
  playerOfficeEl.textContent = "";
} else {
  playerInfoEl.textContent = `👤 ${name}`;
  playerOfficeEl.textContent = `🏢 ${office}`;
}

// -------------------- CANLAR --------------------
function updateLives(animated = false) {
  let hearts = "";
  for (let i = 0; i < 3; i++) {
    if (i < lives) {
      hearts += `<span class="heart ${animated && i === lives ? "lost" : ""}">❤️</span>`;
    } else {
      hearts += "<span class='heart'>🤍</span>";
    }
  }
  livesEl.innerHTML = hearts;
}

// -------------------- SÜRE --------------------
function startTimer() {
  timer = 60;
  timerEl.textContent = `⏱️ ${timer}s`;
  clearInterval(countdown);
  countdown = setInterval(() => {
    timer--;
    timerEl.textContent = `⏱️ ${timer}s`;
    if (timer <= 0) {
      clearInterval(countdown);
      revealRemaining();
      showNextButton();
    }
  }, 1000);
}

// -------------------- BENZERLİK --------------------
function similarity(a, b) {
  a = a.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  b = b.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  let same = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) if (a[i] === b[i]) same++;
  return same / Math.max(a.length, b.length);
}

function isSimilar(word, target, synonyms) {
  const all = [target, ...synonyms];
  return all.some(t => {
    const sim = similarity(word, t);
    return sim > 0.8 || word === t;
  });
}

// -------------------- SORU YÜKLE --------------------
function loadQuestion() {
  const q = questions[currentQuestionIndex];
  questionEl.textContent = q.question;
  answersEl.innerHTML = "";
  revealedAnswers = Array(q.answers.length).fill(false);

  lives = 3; // 🔁 HER SORUDA CANLAR YENİLENİR
  updateLives();
  clearInterval(countdown);
  startTimer();

  q.answers.forEach(() => {
    const div = document.createElement("div");
    div.className = "answer-box";
    div.textContent = "?????";
    answersEl.appendChild(div);
  });

  messageEl.textContent = "";
  input.value = "";
  input.focus();
}

// -------------------- CEVAP KONTROL --------------------
function checkAnswer() {
  const guess = input.value.trim().toLowerCase();
  if (!guess) return;

  const q = questions[currentQuestionIndex];
  let found = false;

  q.answers.forEach((ans, i) => {
    if (
      (ans.text.toLowerCase() === guess ||
        isSimilar(guess, ans.text.toLowerCase(), ans.synonyms)) &&
      !revealedAnswers[i]
    ) {
      revealedAnswers[i] = true;
      const box = answersEl.children[i];
      box.textContent = `${ans.text.toUpperCase()} (+${ans.points})`;
      box.classList.add("revealed");
      found = true;
      score += ans.points;
      scoreEl.textContent = score;
    }
  });

  if (found) {
    messageEl.textContent = "✅ Doğru!";
  } else {
    lives--;
    updateLives(true);
    messageEl.textContent = `❌ Yanlış (${lives} can kaldı)`;
  }

  input.value = "";
  input.focus();

  if (lives === 0) {
    revealRemaining();
    showNextButton();
  } else if (revealedAnswers.every(a => a)) {
    showNextButton();
  }
}

// -------------------- CEVAPLARI GÖSTER --------------------
function revealRemaining() {
  const q = questions[currentQuestionIndex];
  q.answers.forEach((ans, i) => {
    if (!revealedAnswers[i]) {
      const box = answersEl.children[i];
      box.textContent = `${ans.text.toUpperCase()} (+${ans.points})`;
      box.classList.add("revealed");
    }
  });
}

// -------------------- SONRAKİ SORU BUTONU --------------------
function showNextButton() {
  if (!document.getElementById("nextQ")) {
    messageEl.innerHTML +=
      "<br><button id='nextQ' class='btn-primary' style='width:auto;margin-top:8px'>Sonraki Soru</button>";
    document.getElementById("nextQ").onclick = nextQuestion;
  }
}

// -------------------- SONRAKİ SORU --------------------
function nextQuestion() {
  clearInterval(countdown);
  currentQuestionIndex++;
  if (currentQuestionIndex < questions.length) {
    loadQuestion();
  } else {
    endGame();
  }
}

// -------------------- OYUN BİTİŞİ --------------------
function endGame() {
  clearInterval(countdown);
  quizContainer.style.display = "none";
  endScreen.style.display = "block";
  finalScoreEl.textContent = `Toplam Puanın: ${score}`;

  saveLeaderboard(name, score);
  showLeaderboard();
}

// -------------------- LİDER TABLOSU --------------------
function saveLeaderboard(player, score) {
  let leaderboard = JSON.parse(localStorage.getItem("remax_leaderboard") || "[]");
  leaderboard.push({ player, score });
  leaderboard.sort((a, b) => b.score - a.score);
  leaderboard = leaderboard.slice(0, 3);
  localStorage.setItem("remax_leaderboard", JSON.stringify(leaderboard));
}

function showLeaderboard() {
  let leaderboard = JSON.parse(localStorage.getItem("remax_leaderboard") || "[]");
  leaderboardEl.innerHTML = "<h4>🏆 En İyiler</h4>" +
    leaderboard.map((p, i) => `<div>${i + 1}. ${p.player} — ${p.score}</div>`).join("");
}

// -------------------- OYUN BAŞLAT --------------------
startBtn.addEventListener("click", () => {
  startBtn.disabled = true;
  quizContainer.style.display = "block";
  showLeaderboard();
  loadQuestion();
});

// -------------------- EVENTLER --------------------
submitBtn.addEventListener("click", checkAnswer);
input.addEventListener("keypress", e => {
  if (e.key === "Enter") checkAnswer();
});
