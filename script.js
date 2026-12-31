/* ==================================================================
   For Julie — behaviour for the interactive love letter
   ------------------------------------------------------------------
   Everything you may want to change is in the settings below.
   You do not need to touch the rest of the file.
   ================================================================== */


/* ===================== SETTINGS (edit here) ===================== */

/* 1. POEM — one entry per fade-in, in order. Each entry is one paragraph
      (or one line). Add, remove or reword entries freely. */
const POEM_LINES = [
  "Dear Julie,",

  "Since the day Noble found you, this world has worn a softer light—though it is a mercy that nearly blinds a man who was never built for peace. Of all the seasons he has lived through, knowing you is the one he would keep, even if keeping it costs him his sleep.",

  "Even when you and he have drifted aside, Noble is left with nothing but his thoughts—and what terrible, loyal company they are. They are the same sentences he sets down in the dark whenever you wander quietly into his heart, like a light left burning for him alone.",

  "So many dreams he never dared give a voice to remain folded inside him, heavy enough to bruise yet delicate as petals pressed between dry pages. He does not even ask for certainty; his wish is smaller and more stubborn than that—only that one day those quiet things might survive the crossing into reality.",

  "He is grateful for all he has shared with you, with that feverish gratitude a man feels when he knows he was given more than his nerves could hold. What you are to his heart, Noble carries the way a desperate man carries a single flame through open wind—cupped in both hands, trembling at the thought of losing it, refusing to set it down even as the heat blisters his palms.",

  "What remains of Noble now is unknown—perhaps only a shadow kept upright by habit and memory. Yet it is recorded that he was once happy, truly happy, in the unguarded way he appears behind these very lines: faded into the background of the page, almost swallowed by the paper, yet undeniably real. He keeps that faint ghost there as the sole evidence that, for one brief season, joy was effortless.",

  "He holds you dear, to the end, whatever end the year brings.",

  "Happy New Year, Julie.",
  "Yours—in every fever and every hush,",
  "Noble ♥"
];

/* 2. TEASING LINES — one is shown on each playful tap, in order.
      If there are more taps than lines, the list starts again from the top. */
const TEASE_LINES = [
  "Not yet...",
  "Almost...",
  "One more...",
  "You’re so close...",
  "Patience, my Julie..."
];

/* 3. TAPS BEFORE THE LETTER OPENS.
      The button jumps this many times, then reads "Open".
      The next tap opens the letter. Set 0 to open on the first tap. */
const TEASING_TAPS = 5;

/* 4. MUSIC — music.mp3 plays softly in a loop after the first tap. */
const MUSIC_VOLUME = 0.3;        // starting volume (0 to 1), about 30 percent
const MUSIC_FADE_MS = 2500;      // gentle fade-in time in milliseconds

/* 5. POEM PACE — time between poem lines in milliseconds.
      Paragraphs are long, so give each one a little more time. */
const LINE_DELAY_MS = 1400;

/* =================== END OF SETTINGS =================== */


/* ---------- Element references ---------- */
const intro = document.getElementById("intro");
const playfield = document.getElementById("playfield");
const openBtn = document.getElementById("open-btn");
const teaseEl = document.getElementById("tease");
const letterScreen = document.getElementById("letter");
const paper = document.getElementById("paper");
const poemEl = document.getElementById("poem");
const ending = document.getElementById("letter-ending");
const photoLayer = document.getElementById("bg-photo");
const dustLayer = document.getElementById("dust");
const muteBtn = document.getElementById("mute-btn");

/* ---------- Small state ---------- */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const BUTTON_MARGIN = 14;        // smallest gap (px) between the button and the playfield edge
let taps = 0;                    // how many playful taps have happened
let opened = false;              // has the letter been opened yet?
let teaseTimer = null;


/* ==================================================================
   1. Photo background
   ================================================================== */

/* Four photos, in two pairs:
   - photo3.jpg and photo4.jpg show on the intro screen (before the letter opens)
   - photo.jpg and photo2.jpg show on the letter screen (after it opens)
   The photo wrapper fades in when the first photo loads. Each pair starts its
   slow crossfade when the second photo of that pair loads. A missing photo is
   ignored, so the page never shows an error. */
function loadPhoto() {
  const watch = (src, className) => {
    const img = new Image();
    img.onload = () => {
      photoLayer.classList.add("is-loaded");
      if (className) photoLayer.classList.add(className);
    };
    img.onerror = () => {};      // missing photo: the other photos still show
    img.src = src;
  };

  watch("photo3.jpg");           // intro pair, first picture
  watch("photo4.jpg", "has-intro");   // intro pair, second picture: crossfade on
  watch("photo.jpg");            // letter pair, first picture
  watch("photo2.jpg", "has-letter");  // letter pair, second picture: crossfade on
}


/* ==================================================================
   2. Golden dust
   ================================================================== */

/* Create small drifting golden motes with random size, speed and path.
   They are skipped when the visitor prefers reduced motion. */
function makeDust() {
  if (reducedMotion.matches) return;

  const count = window.innerWidth < 600 ? 26 : 44;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const mote = document.createElement("span");
    const size = 2 + Math.random() * 4;                 // 2 to 6 px
    mote.style.width = size + "px";
    mote.style.height = size + "px";
    mote.style.left = (Math.random() * 100).toFixed(2) + "vw";
    mote.style.animationDuration = (28 + Math.random() * 34).toFixed(1) + "s";
    mote.style.animationDelay = (-Math.random() * 62).toFixed(1) + "s";
    mote.style.setProperty("--dx", (Math.random() * 120 - 60).toFixed(0) + "px");
    mote.style.setProperty("--peak", (0.35 + Math.random() * 0.45).toFixed(2));
    fragment.appendChild(mote);
  }
  dustLayer.appendChild(fragment);
}


/* ==================================================================
   3. Music
   ================================================================== */

let audio = null;                // the Audio object (created on first tap)
let musicFailed = false;         // true when music.mp3 cannot be loaded
let fadeTimer = null;
let isMuted = false;

/* Start the music on the very first tap. Browsers block autoplay, so this
   runs inside a tap handler. If music.mp3 is missing, the page continues
   silently and the mute button stays hidden. */
function startMusic() {
  if (audio || musicFailed) return;

  audio = new Audio("music.mp3");
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = 0;
  audio.addEventListener("error", onMusicError);

  const started = audio.play();
  if (started && typeof started.catch === "function") {
    started.catch(onMusicError);
  }

  muteBtn.hidden = false;
  fadeMusicTo(MUSIC_VOLUME, MUSIC_FADE_MS);
}

function onMusicError() {
  musicFailed = true;
  clearInterval(fadeTimer);
  muteBtn.hidden = true;
  audio = null;
}

/* Smoothly move the volume from its current value to a target value. */
function fadeMusicTo(target, duration) {
  if (!audio) return;
  clearInterval(fadeTimer);

  const start = audio.volume;
  const begin = performance.now();

  fadeTimer = setInterval(() => {
    if (!audio) { clearInterval(fadeTimer); return; }

    const k = Math.min(1, (performance.now() - begin) / duration);
    audio.volume = Math.max(0, Math.min(1, start + (target - start) * k));

    if (k >= 1) clearInterval(fadeTimer);
  }, 40);
}

/* Mute / unmute button */
muteBtn.addEventListener("click", () => {
  if (!audio) return;
  isMuted = !isMuted;
  audio.muted = isMuted;
  muteBtn.classList.toggle("is-muted", isMuted);
  muteBtn.setAttribute("aria-label", isMuted ? "Unmute music" : "Mute music");
});


/* ==================================================================
   4. The playful button
   ================================================================== */

/* Put the button at a pixel position inside the playfield. */
function setButtonPosition(x, y) {
  openBtn.style.left = x + "px";
  openBtn.style.top = y + "px";
}

/* Largest allowed left/top for the button, so it always stays fully visible. */
function buttonLimits() {
  const field = playfield.getBoundingClientRect();
  return {
    field: field,
    maxX: Math.max(BUTTON_MARGIN, field.width - openBtn.offsetWidth - BUTTON_MARGIN),
    maxY: Math.max(BUTTON_MARGIN, field.height - openBtn.offsetHeight - BUTTON_MARGIN)
  };
}

/* Start in the centre of the playfield. */
function centerButton() {
  const limit = buttonLimits();
  setButtonPosition(
    Math.max(BUTTON_MARGIN, (limit.field.width - openBtn.offsetWidth) / 2),
    Math.max(BUTTON_MARGIN, (limit.field.height - openBtn.offsetHeight) / 2)
  );
}

/* Keep the button inside the playfield (used on resize, font load and
   when the teasing line changes). */
function clampButton() {
  const limit = buttonLimits();
  const x = Math.min(Math.max(parseFloat(openBtn.style.left) || 0, BUTTON_MARGIN), limit.maxX);
  const y = Math.min(Math.max(parseFloat(openBtn.style.top) || 0, BUTTON_MARGIN), limit.maxY);
  setButtonPosition(x, y);
}

/* Jump to a new random spot inside the playfield. The CSS transition on
   left/top makes the button glide there. The new spot is kept a little
   away from the current one, so the jump is clearly visible. */
function jumpButton() {
  const limit = buttonLimits();
  const currentX = parseFloat(openBtn.style.left) || 0;
  const currentY = parseFloat(openBtn.style.top) || 0;
  const minDistance = Math.min(130, limit.field.width * 0.35);

  let x = BUTTON_MARGIN;
  let y = BUTTON_MARGIN;

  for (let attempt = 0; attempt < 24; attempt++) {
    x = BUTTON_MARGIN + Math.random() * (limit.maxX - BUTTON_MARGIN);
    y = BUTTON_MARGIN + Math.random() * (limit.maxY - BUTTON_MARGIN);
    if (Math.hypot(x - currentX, y - currentY) >= minDistance) break;
  }

  setButtonPosition(x, y);
}

/* Show a teasing line with a soft fade-in. */
function showTease(text) {
  clearTimeout(teaseTimer);
  teaseEl.classList.remove("is-show");
  teaseEl.textContent = text;

  // Wait one frame so the fade-in plays again on every tap.
  teaseTimer = setTimeout(() => {
    teaseEl.classList.add("is-show");
    clampButton();
  }, 60);
}

/* Tap handler: the heart of the experience. */
openBtn.addEventListener("click", () => {
  if (opened) return;

  // The first tap starts the music (browsers only allow this after a tap).
  startMusic();

  if (taps < TEASING_TAPS) {
    taps++;
    jumpButton();
    showTease(TEASE_LINES[(taps - 1) % TEASE_LINES.length]);

    // All teasing taps are done: the button stops, reads "Open", and waits.
    if (taps >= TEASING_TAPS) {
      openBtn.textContent = "Open";
      openBtn.classList.add("is-ready");
      openBtn.setAttribute("aria-label", "Open the letter");
      clampButton();
    }
    return;
  }

  // The next tap opens the letter.
  opened = true;
  openLetter();
});


/* ==================================================================
   5. The letter
   ================================================================== */

/* Build the poem lines once, from the POEM_LINES array. */
function buildPoem() {
  const fragment = document.createDocumentFragment();
  POEM_LINES.forEach((line) => {
    const p = document.createElement("p");
    p.className = "poem-line";
    p.textContent = line;
    fragment.appendChild(p);
  });
  poemEl.appendChild(fragment);
}

/* Fade the poem lines in one by one, then show the closing heart. */
function revealPoem(stepDelay) {
  const lines = poemEl.children;
  let index = 0;

  const next = () => {
    if (index < lines.length) {
      lines[index].classList.add("is-visible");
      index++;
      setTimeout(next, stepDelay);
    } else {
      setTimeout(() => ending.classList.add("is-visible"), 700);
    }
  };
  next();
}

/* Open the letter with a soft fade: the intro fades away, the photo clears,
   and the letter fades in directly over it (rising a little as it appears).
   Then the blocks of text fade in one by one. */
function openLetter() {
  intro.classList.add("is-leaving");
  // body.letter-open starts the photo wave, the colour wash and the dark veil.
  document.body.classList.add("letter-open");
  letterScreen.classList.add("is-open");
  letterScreen.setAttribute("aria-hidden", "false");
  letterScreen.scrollTop = 0;

  // Reduced motion: no fade delays and no rising. Show the letter at once.
  if (reducedMotion.matches) {
    paper.classList.add("is-rising");
    revealPoem(0);
    return;
  }

  paper.classList.add("is-rising");                     // title fades in with the letter screen
  setTimeout(() => revealPoem(LINE_DELAY_MS), 1300);    // text blocks start once the fade is under way
}


/* ==================================================================
   6. Start-up
   ================================================================== */

buildPoem();
loadPhoto();
makeDust();
centerButton();

// Keep the button inside the playfield when the screen changes size.
window.addEventListener("resize", clampButton);
window.addEventListener("orientationchange", () => setTimeout(clampButton, 250));

// Fonts can change the button width a little; re-check once they are ready.
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(clampButton);
}
