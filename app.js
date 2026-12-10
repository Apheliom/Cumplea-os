/**
 * ============================================================================
 * THE ANDRI WORLD TOUR — MOTOR PAGINADO POR NIVELES
 * ============================================================================
 */

(function () {
  const CFG = window.TOUR_CONFIG;
  const ALL_TRACKS = [...CFG.setlist.act1.tracks, ...CFG.setlist.act2.tracks];
  const TOTAL_LEVELS = ALL_TRACKS.length + 2; // 10 canciones + Galería (11) + Encore (12)

  const state = {
    audio: new Audio(),
    audioCtx: null,
    itunesCache: new Map(),
    currentLevel: 0, // 0..9 canciones, 10 galería, 11 encore
    maxUnlockedLevel: 0,
    playingLevelIndex: null,
    playedTrackIds: new Set(),
    isPlaying: false,
    thrillerClicks: 0,
    thrillerTimer: null,
  };

  state.audio.crossOrigin = "anonymous";

  // ==========================================================================
  // AUDIO WEB API (TRANSICIÓN, SHUTTER, APLAUSOS Y "¡IK, IK!")
  // ==========================================================================
  function ensureAudioContext() {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => { });
    }
  }

  // Sonido de transición al pasar de página (Whoosh + Chime dorado)
  function playPageTransitionSound(direction = "next") {
    ensureAudioContext();
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const now = ctx.currentTime;

    // 1. Whoosh suave de cortina/reflector
    const dur = 0.28;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(direction === "next" ? 400 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(direction === "next" ? 1600 : 450, now + dur);
    const nGain = ctx.createGain();
    nGain.gain.value = 0.14;
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 2. Chime cristalino de nivel
    const freqs = direction === "next" ? [523.25, 783.99] : [659.25, 493.88];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  }

  function playShutterSound() {
    if (CFG.soundEffects.shutter) {
      new Audio(CFG.soundEffects.shutter).play().catch(() => { });
      return;
    }
    ensureAudioContext();
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const bufferSize = ctx.sampleRate * 0.09;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.09);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start();
  }

  function playIkIkSound() {
    if (CFG.soundEffects.heeHee) {
      new Audio(CFG.soundEffects.heeHee).play().catch(() => { });
      return;
    }
    ensureAudioContext();
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const now = ctx.currentTime;

    const bursts = [
      { offset: 0.0, fStart: 620, fEnd: 920, dur: 0.11 },
      { offset: 0.18, fStart: 740, fEnd: 1080, dur: 0.14 },
    ];

    bursts.forEach((b) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(b.fStart, now + b.offset);
      osc.frequency.exponentialRampToValueAtTime(b.fEnd, now + b.offset + b.dur * 0.6);

      const f1 = ctx.createBiquadFilter();
      f1.type = "bandpass";
      f1.frequency.value = 380;
      f1.Q.value = 5;

      const f2 = ctx.createBiquadFilter();
      f2.type = "bandpass";
      f2.frequency.value = 2350;
      f2.Q.value = 7;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now + b.offset);
      env.gain.linearRampToValueAtTime(0.32, now + b.offset + 0.018);
      env.gain.exponentialRampToValueAtTime(0.001, now + b.offset + b.dur);

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(env);
      f2.connect(env);
      env.connect(ctx.destination);

      osc.start(now + b.offset);
      osc.stop(now + b.offset + b.dur + 0.02);
    });
  }

  function playApplauseSound() {
    if (CFG.soundEffects.applause) {
      new Audio(CFG.soundEffects.applause).play().catch(() => { });
      return;
    }
    ensureAudioContext();
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const duration = 2.4;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.4;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    source.connect(bandpass).connect(gain).connect(ctx.destination);
    source.start();
  }

  function showToast(message, durationMs = 4000) {
    const toast = document.getElementById("toast-banner");
    toast.textContent = message;
    toast.classList.remove("opacity-0", "pointer-events-none");
    toast.classList.add("opacity-100");
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
      toast.classList.add("opacity-0", "pointer-events-none");
      toast.classList.remove("opacity-100");
    }, durationMs);
  }

  // ==========================================================================
  // FASE 1: SPOTLIGHT Y PASE VIP 3D HOLOGRÁFICO
  // ==========================================================================
  function initStageEntrance() {
    document.getElementById("vip-tour-title").textContent = CFG.tourTitle;
    document.getElementById("vip-honoree").textContent = CFG.honoreeName;
    document.getElementById("vip-date").textContent = CFG.tourDate;
    document.getElementById("vip-city").textContent = CFG.tourCity;
    document.getElementById("vip-serial").textContent = CFG.passSerial;
    document.getElementById("header-tour-date").textContent = CFG.tourDate;

    const entrance = document.getElementById("stage-entrance");
    const spotlight = document.getElementById("spotlight-layer");
    const vipCard = document.getElementById("vip-pass-card");

    const updateSpotlightAndTilt = (clientX, clientY) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      spotlight.style.setProperty("--spot-x", `${(clientX / w) * 100}%`);
      spotlight.style.setProperty("--spot-y", `${(clientY / h) * 100}%`);

      const rotateY = ((clientX / w) - 0.5) * 26;
      const rotateX = -((clientY / h) - 0.5) * 22;
      vipCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      vipCard.style.setProperty("--holo-angle", `${110 + rotateY * 2}deg`);
    };

    entrance.addEventListener("mousemove", (e) => updateSpotlightAndTilt(e.clientX, e.clientY));
    entrance.addEventListener("touchmove", (e) => {
      if (e.touches[0]) updateSpotlightAndTilt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    window.addEventListener("deviceorientation", (e) => {
      if (e.beta == null || e.gamma == null) return;
      const rx = Math.max(-18, Math.min(18, (e.beta - 45) * 0.45));
      const ry = Math.max(-18, Math.min(18, e.gamma * 0.45));
      vipCard.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
    });

    document.getElementById("enter-stage-btn").addEventListener("click", () => {
      ensureAudioContext();
      playPageTransitionSound("next");
      entrance.classList.add("stage-unlocked");
      document.getElementById("concert-main").classList.remove("hidden");
      renderCurrentLevel("next", false);
      setTimeout(() => {
        entrance.style.display = "none";
      }, 900);
    });
  }

  // ==========================================================================
  // NAVEGACIÓN POR NIVELES Y TRANSICIONES
  // ==========================================================================
  function goToLevel(targetLevel, direction = "next") {
    if (targetLevel < 0 || targetLevel >= TOTAL_LEVELS) return;
    if (targetLevel > state.maxUnlockedLevel) {
      showToast("🔒 Reproduce la canción actual para desbloquear el siguiente nivel.");
      return;
    }

    playPageTransitionSound(direction);
    const veil = document.getElementById("level-transition-veil");
    veil.classList.remove("veil-sweep");
    void veil.offsetWidth;
    veil.classList.add("veil-sweep");

    state.currentLevel = targetLevel;
    renderCurrentLevel(direction, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderStepper() {
    const stepper = document.getElementById("level-stepper");
    const items = [];
    for (let i = 0; i < TOTAL_LEVELS; i++) {
      const label = i < 10 ? String(i + 1).padStart(2, "0") : i === 10 ? "📸" : "✨";
      const isActive = i === state.currentLevel;
      const isUnlocked = i <= state.maxUnlockedLevel;
      const cls = isActive
        ? "bg-amber-400 text-black font-bold shadow-[0_0_12px_rgba(249,226,125,0.7)]"
        : isUnlocked
          ? "bg-white/15 text-white hover:bg-white/25"
          : "bg-zinc-900/80 text-zinc-600 cursor-not-allowed";

      items.push(
        `<button data-step="${i}" class="shrink-0 px-2.5 py-1 rounded-full font-mono-tech text-[11px] transition ${cls}">${label}</button>`
      );
    }
    stepper.innerHTML = items.join("");
    stepper.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-step"));
        if (idx === state.currentLevel) return;
        goToLevel(idx, idx > state.currentLevel ? "next" : "prev");
      });
    });
  }

  function renderCurrentLevel(direction = "next", animate = true) {
    const lvl = state.currentLevel;
    document.getElementById("level-counter-badge").textContent = `NIVEL ${String(lvl + 1).padStart(2, "0")} / ${TOTAL_LEVELS}`;
    renderStepper();

    const viewport = document.getElementById("level-viewport");
    if (animate) {
      viewport.classList.remove("page-anim-next", "page-anim-prev");
      void viewport.offsetWidth;
      viewport.classList.add(direction === "next" ? "page-anim-next" : "page-anim-prev");
    }

    const songView = document.getElementById("song-level-view");
    const galleryView = document.getElementById("gallery-level-view");
    const encoreView = document.getElementById("encore-level-view");

    songView.classList.add("hidden");
    galleryView.classList.add("hidden");
    encoreView.classList.add("hidden");

    const bgPhoto = document.getElementById("level-bg-photo");
    const bgOverlay = document.getElementById("level-bg-overlay");

    if (lvl < 10) {
      state.audio.loop = false;
      // NIVEL DE CANCIÓN (01–10)
      songView.classList.remove("hidden");
      const track = ALL_TRACKS[lvl];

      bgPhoto.src = track.bgImage;
      bgOverlay.style.background = track.theme.overlay;

      document.getElementById("stage-act-label").textContent = track.actLabel;
      document.getElementById("stage-mood-tag").textContent = track.theme.stageTag;
      document.getElementById("stage-mood-tag").style.borderColor = track.theme.accent;
      document.getElementById("stage-track-num").textContent = track.number;
      document.getElementById("stage-era-label").textContent = track.eraLabel;
      document.getElementById("stage-track-title").textContent = track.title;
      document.getElementById("stage-dedication").textContent = `"${track.note}"`;
      document.getElementById("stage-mj-lore").textContent = track.mjReference;
      // Botón de regalo es solo ícono

      const cached = state.itunesCache.get(track.id);
      document.getElementById("stage-artwork").src = cached?.artwork || track.bgImage;

      // Actualizar consola si aún no está sonando otra pista
      if (!state.isPlaying) {
        document.getElementById("console-track-title").textContent = `Nivel ${track.number}: ${track.title}`;
        document.getElementById("console-dedication").textContent = `"${track.note}"`;
        document.getElementById("console-era-badge").textContent = track.eraLabel;
        document.getElementById("console-vinyl").className = `vinyl-disc vinyl-era-${track.era}`;
      }

      document.getElementById("prev-level-btn").disabled = lvl === 0;
      const nextBtn = document.getElementById("next-level-btn");
      const canAdvance = lvl < state.maxUnlockedLevel;
      nextBtn.disabled = !canAdvance;
      document.getElementById("next-level-label").textContent =
        lvl === 9 ? "Ir a Galería Polaroid" : `Siguiente: ${ALL_TRACKS[lvl + 1].title}`;

      updatePlayButtonsUI();
    } else if (lvl === 10) {
      // NIVEL 11: LÍNEA DE TIEMPO HORIZONTAL + GALERÍA POLAROID
      galleryView.classList.remove("hidden");
      bgPhoto.src = "./images/mj/mj-7.jpg";
      bgOverlay.style.background = "linear-gradient(135deg, rgba(28, 25, 23, 0.55), rgba(5, 5, 7, 0.85))";
      renderHorizontalTimeline();
      runTimelineMashup();
      playFinaleSoundtrack();
    } else {
      // NIVEL 12: GRAN ENCORE (HISTORIA ROMÁNTICA 30s + CARTA FINAL)
      encoreView.classList.remove("hidden");
      bgPhoto.src = "./images/mj/mj-1.jpg";
      bgOverlay.style.background = "linear-gradient(135deg, rgba(113, 63, 18, 0.45), rgba(5, 5, 7, 0.85))";
      playFinaleSoundtrack();
      playEncoreRomanticStory();
    }

    if (window.lucide) window.lucide.createIcons();
  }

  function renderHorizontalTimeline() {
    const container = document.getElementById("horizontal-timeline-track");
    if (!container) return;
    const nodes = ALL_TRACKS.map((t, idx) => {
      const cached = state.itunesCache.get(t.id);
      const thumb = cached?.artwork || t.bgImage;
      return `
        <button data-tl-idx="${idx}" class="h-timeline-node group" title="Volver a ${t.title}">
          <div class="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-cyan-400 shadow-lg group-hover:scale-110 transition">
            <img src="${thumb}" alt="${t.title}" class="w-full h-full rounded-full object-cover border-2 border-black" />
          </div>
          <span class="font-mono-tech text-[10px] text-amber-300 mt-1.5 font-bold">${t.number}</span>
          <span class="text-[11px] text-white font-semibold leading-tight line-clamp-2 mt-0.5">${t.title}</span>
        </button>
      `;
    }).join("");

    container.innerHTML = `<div class="h-timeline-line"></div>${nodes}`;
    container.querySelectorAll("[data-tl-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        goToLevel(Number(btn.getAttribute("data-tl-idx")), "prev");
      });
    });
  }

  async function playFinaleSoundtrack() {
    const fTrack = CFG.finaleTrack;
    if (!fTrack) return;
    // Si ya está sonando la banda sonora del final, no reiniciar al pasar del 11 al 12
    if (state.isPlaying && document.getElementById("console-track-title").textContent.includes(fTrack.title)) {
      return;
    }
    try {
      const info = await fetchItunesPreview(fTrack);
      if (!info || !info.previewUrl) return;
      state.audio.loop = true;
      state.audio.src = info.previewUrl;
      await state.audio.play();
      state.isPlaying = true;
      document.getElementById("console-track-title").textContent = `♥ ${fTrack.title} • Banda Sonora`;
      document.getElementById("console-dedication").textContent = `"${fTrack.note}"`;
      document.getElementById("console-era-badge").textContent = fTrack.eraLabel;
      document.getElementById("console-vinyl").className = `vinyl-disc vinyl-era-${fTrack.era}`;
      if (info.artwork) {
        const artImg = document.getElementById("console-artwork");
        artImg.src = info.artwork;
        artImg.classList.remove("hidden");
      }
      updatePlayButtonsUI();
    } catch { }
  }

  // ==========================================================================
  // AUDIO ITUNES Y SINCRONIZACIÓN DE REPRODUCTOR
  // ==========================================================================
  async function fetchItunesPreview(track) {
    if (state.itunesCache.has(track.id)) {
      return state.itunesCache.get(track.id);
    }
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(track.query)}&limit=5&entity=song`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    const match =
      results.find(
        (r) =>
          r.previewUrl &&
          r.artistName &&
          r.artistName.toLowerCase().includes(track.artistHint.toLowerCase())
      ) || results.find((r) => r.previewUrl);

    if (!match) return null;
    const payload = {
      previewUrl: match.previewUrl,
      artwork: match.artworkUrl100 ? match.artworkUrl100.replace("100x100bb", "600x600bb") : null,
    };
    state.itunesCache.set(track.id, payload);
    return payload;
  }

  async function playCurrentSongLevel() {
    ensureAudioContext();
    const lvl = Math.min(state.currentLevel, 9);
    const track = ALL_TRACKS[lvl];

    // Si ya está sonando esta misma pista, pausar/reanudar
    if (state.audio.src && state.playedTrackIds.has(track.id) && document.getElementById("console-track-title").textContent.includes(track.title)) {
      togglePlayPause();
      return;
    }

    state.playingLevelIndex = lvl;
    state.playedTrackIds.add(track.id);

    document.getElementById("console-track-title").textContent = `${track.number}. ${track.title} (Cargando...)`;
    document.getElementById("console-dedication").textContent = `"${track.note}"`;
    document.getElementById("console-era-badge").textContent = track.eraLabel;
    document.getElementById("console-vinyl").className = `vinyl-disc vinyl-era-${track.era}`;

    try {
      const info = await fetchItunesPreview(track);
      if (!info || !info.previewUrl) {
        document.getElementById("console-track-title").textContent = `${track.number}. ${track.title}`;
        if (lvl + 1 > state.maxUnlockedLevel) {
          state.maxUnlockedLevel = lvl + 1;
          document.getElementById("next-level-btn").disabled = false;
          renderStepper();
        }
        showToast("Preview no disponible; ya puedes avanzar al siguiente nivel.");
        return;
      }

      if (info.artwork) {
        document.getElementById("stage-artwork").src = info.artwork;
        const artImg = document.getElementById("console-artwork");
        artImg.src = info.artwork;
        artImg.classList.remove("hidden");
      }

      state.audio.src = info.previewUrl;
      await state.audio.play();
      state.isPlaying = true;
      document.getElementById("console-track-title").textContent = `${track.number}. ${track.title}`;
      updatePlayButtonsUI();
    } catch {
      state.isPlaying = false;
      document.getElementById("console-track-title").textContent = `${track.number}. ${track.title}`;
      updatePlayButtonsUI();
      if (lvl + 1 > state.maxUnlockedLevel) {
        state.maxUnlockedLevel = lvl + 1;
        document.getElementById("next-level-btn").disabled = false;
        renderStepper();
      }
      showToast("Error al cargar audio desde iTunes API, pero el siguiente nivel está desbloqueado.");
    }
  }

  function togglePlayPause() {
    if (!state.audio.src) {
      playCurrentSongLevel();
      return;
    }
    if (state.isPlaying) {
      state.audio.pause();
      state.isPlaying = false;
    } else {
      state.audio.play().catch(() => { });
      state.isPlaying = true;
    }
    updatePlayButtonsUI();
  }

  function updatePlayButtonsUI() {
    const vinyl = document.getElementById("console-vinyl");
    const consoleBtn = document.getElementById("console-play-btn");
    const stageBtn = document.getElementById("stage-play-btn");

    if (state.isPlaying) {
      vinyl.classList.add("spinning");
      consoleBtn.innerHTML = `<i data-lucide="pause" class="w-5 h-5 fill-current"></i>`;
      if (stageBtn) stageBtn.innerHTML = `<i data-lucide="pause" class="w-4 h-4 fill-current"></i><span>Pausar Canción</span>`;
    } else {
      vinyl.classList.remove("spinning");
      consoleBtn.innerHTML = `<i data-lucide="play" class="w-5 h-5 fill-current"></i>`;
      if (stageBtn) stageBtn.innerHTML = `<i data-lucide="play" class="w-4 h-4 fill-current"></i><span>Reproducir Canción</span>`;
    }
    if (window.lucide) window.lucide.createIcons();
  }

  function initAudioAndNav() {
    document.getElementById("stage-play-btn").addEventListener("click", playCurrentSongLevel);
    document.getElementById("stage-easter-egg-btn").addEventListener("click", triggerLevelEasterEgg);
    document.getElementById("console-play-btn").addEventListener("click", togglePlayPause);

    document.getElementById("prev-level-btn").addEventListener("click", () => {
      goToLevel(state.currentLevel - 1, "prev");
    });
    document.getElementById("next-level-btn").addEventListener("click", () => {
      goToLevel(state.currentLevel + 1, "next");
    });

    document.getElementById("gallery-prev-btn").addEventListener("click", () => goToLevel(9, "prev"));
    document.getElementById("timeline-mashup-btn")?.addEventListener("click", runTimelineMashup);
    document.getElementById("gallery-next-btn").addEventListener("click", () => {
      if (state.maxUnlockedLevel < 11) state.maxUnlockedLevel = 11;
      goToLevel(11, "next");
    });
    document.getElementById("encore-prev-btn").addEventListener("click", () => goToLevel(10, "prev"));
    document.getElementById("vip-fast-skip-btn")?.addEventListener("click", () => {
      state.maxUnlockedLevel = TOTAL_LEVELS - 1;
      goToLevel(TOTAL_LEVELS - 1, "next");
    });
    document.getElementById("encore-skip-to-letter-btn")?.addEventListener("click", showEncoreHappyBox);
    document.getElementById("happy-box-btn")?.addEventListener("click", handleHappyBoxClick);
    document.getElementById("encore-story-replay-btn")?.addEventListener("click", playEncoreRomanticStory);
    document.getElementById("encore-rewatch-story-btn")?.addEventListener("click", playEncoreRomanticStory);

    state.audio.addEventListener("timeupdate", () => {
      const dur = state.audio.duration || 30;
      const cur = state.audio.currentTime || 0;
      document.getElementById("console-progress").style.width = `${Math.min(100, (cur / dur) * 100)}%`;
      const fmt = (s) => `0:${String(Math.floor(s)).padStart(2, "0")}`;
      document.getElementById("console-time").textContent = `${fmt(cur)} / ${fmt(dur)}`;

      if (state.currentLevel < 10 && state.currentLevel >= state.maxUnlockedLevel && state.playingLevelIndex === state.currentLevel) {
        const rem = Math.max(0, Math.ceil(dur - cur));
        document.getElementById("next-level-label").textContent = `Escucha completa (0:${String(rem).padStart(2, "0")})`;
      }
    });

    state.audio.addEventListener("ended", () => {
      state.isPlaying = false;
      updatePlayButtonsUI();
      const finishedLvl = state.playingLevelIndex;
      if (finishedLvl !== null && finishedLvl + 1 > state.maxUnlockedLevel) {
        state.maxUnlockedLevel = finishedLvl + 1;
        if (state.currentLevel === finishedLvl) {
          document.getElementById("next-level-btn").disabled = false;
          document.getElementById("next-level-label").textContent =
            finishedLvl === 9 ? "Ir a Galería Polaroid" : `Siguiente: ${ALL_TRACKS[finishedLvl + 1].title}`;
        }
        renderStepper();
        playPageTransitionSound("next");
        showToast("🔓 ¡Canción completa! Siguiente nivel desbloqueado.");
      }
    });
  }

  // ==========================================================================
  // FASE 3: GALERÍA DE PRENSA / POLAROID CON FILTROS VINTAGE
  // ==========================================================================
  function triggerPaparazziFlash() {
    const flash = document.getElementById("paparazzi-flash");
    flash.classList.remove("flash-active");
    void flash.offsetWidth;
    flash.classList.add("flash-active");
    playShutterSound();
  }

  function initGallery() {
    const grid = document.getElementById("press-grid");
    grid.innerHTML = CFG.gallery
      .map((item, idx) => {
        const rotation = idx % 2 === 0 ? "-rotate-1" : "rotate-1";
        const imgSrc = encodeURI(item.image);

        return `
          <div class="press-card-scene ${rotation} hover:rotate-0 transition-transform duration-300 cursor-pointer" data-card-id="${item.id}">
            <div class="press-card-inner">
              <div class="press-card-face bg-[#f7f4ec] text-zinc-900 p-3 pb-4 shadow-2xl flex flex-col justify-between border border-stone-300">
                <div class="flex items-center justify-between border-b-2 border-zinc-900 pb-1.5 mb-2">
                  <span class="font-tour text-xl tracking-wider text-rose-700 leading-none">${item.magazine}</span>
                  <span class="font-mono-tech text-[9px] font-bold bg-zinc-900 text-amber-300 px-1.5 py-0.5 rounded-sm">${item.date}</span>
                </div>

                <div class="polaroid-frame flex-1 rounded-sm mb-3">
                  <img src="${imgSrc}" alt="${item.headline}" class="polaroid-photo" />
                  <div class="polaroid-vignette"></div>
                </div>

                <div>
                  <h4 class="font-tour text-lg leading-tight text-zinc-900">${item.headline}</h4>
                  <p class="font-mono-tech text-[10px] text-zinc-500 mt-1">Clic para flash + dedicatoria ↻</p>
                </div>
              </div>

              <div class="press-card-face press-card-back bg-zinc-900 text-slate-100 p-6 border-2 border-amber-400/50 shadow-2xl flex flex-col justify-between">
                <div>
                  <span class="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-amber-400">${item.magazine} • BACKSTAGE NOTE</span>
                  <h4 class="font-tour text-2xl text-white mt-2 mb-3">${item.headline}</h4>
                  <p class="font-dedication italic text-amber-100/95 text-lg sm:text-xl leading-relaxed">
                    "${item.anecdote}"
                  </p>
                </div>
                <span class="font-mono-tech text-[10px] text-amber-300/80 text-right">Clic para volver ↻</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".press-card-scene").forEach((card) => {
      card.addEventListener("click", () => {
        triggerPaparazziFlash();
        card.classList.toggle("is-flipped");
      });
    });
  }

  // ==========================================================================
  // FASE 4: EL ENCORE (CARTA FINAL Y DESCARGA PNG)
  // ==========================================================================
  function initEncore() {
    document.getElementById("encore-badge").textContent = CFG.encore.badge;
    document.getElementById("encore-title").textContent = CFG.encore.title;
    document.getElementById("encore-paragraphs").innerHTML = CFG.encore.paragraphs
      .map((p) => `<p>${p}</p>`)
      .join("");
    document.getElementById("encore-signature").textContent = CFG.encore.signature;
    document.getElementById("coupon-title").textContent = CFG.encore.coupon.title;
    document.getElementById("coupon-desc").textContent = CFG.encore.coupon.description;
    document.getElementById("coupon-code").textContent = CFG.encore.coupon.code;
    document.getElementById("download-vip-btn").addEventListener("click", downloadVipPassPng);
    document.getElementById("download-collage-btn")?.addEventListener("click", downloadCollageTicketPng);
    initBackstageVoice();
  }

  function initBackstageVoice() {
    const btn = document.getElementById("play-backstage-voice-btn");
    const bar = document.getElementById("voice-progress-bar");
    const label = document.getElementById("voice-time-label");
    if (!btn) return;

    const voiceAudio = new Audio(CFG.soundEffects.backstageVoice || "./audio/Dedicatoria.aac");
    let wasMainPlaying = false;
    let voicePlaying = false;

    const fmt = (s) => `0:${String(Math.floor(s || 0)).padStart(2, "0")}`;

    btn.addEventListener("click", async () => {
      if (voicePlaying) {
        voiceAudio.pause();
        voicePlaying = false;
        btn.innerHTML = `<i data-lucide="mic" class="w-5 h-5"></i>`;
        if (window.lucide) window.lucide.createIcons();
        if (wasMainPlaying) { state.audio.play().catch(() => {}); state.isPlaying = true; updatePlayButtonsUI(); }
        return;
      }

      wasMainPlaying = state.isPlaying;
      if (state.isPlaying) {
        state.audio.pause();
        state.isPlaying = false;
        updatePlayButtonsUI();
      }

      try {
        await voiceAudio.play();
        voicePlaying = true;
        btn.innerHTML = `<i data-lucide="pause" class="w-5 h-5 fill-current"></i>`;
        if (window.lucide) window.lucide.createIcons();
      } catch {
        showToast("No se pudo reproducir el mensaje de voz.");
      }
    });

    voiceAudio.addEventListener("timeupdate", () => {
      const dur = voiceAudio.duration || 15;
      const cur = voiceAudio.currentTime || 0;
      if (bar) bar.style.width = `${Math.min(100, (cur / dur) * 100)}%`;
      if (label) label.textContent = `${fmt(cur)} / ${fmt(dur)}`;
    });

    voiceAudio.addEventListener("ended", () => {
      voicePlaying = false;
      btn.innerHTML = `<i data-lucide="mic" class="w-5 h-5"></i>`;
      if (window.lucide) window.lucide.createIcons();
      if (wasMainPlaying) {
        state.audio.play().catch(() => {});
        state.isPlaying = true;
        updatePlayButtonsUI();
      }
    });
  }

  function loadHtmlImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawImageCover(ctx, img, x, y, w, h) {
    const ir = img.width / img.height;
    const tr = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (ir > tr) {
      sw = img.height * tr;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / tr;
      sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawWrappedCenteredText(ctx, text, cx, y, maxWidth, lineHeight) {
    const words = String(text).split(" ");
    let line = "";
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, cx, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, curY);
  }

  async function downloadCollageTicketPng() {
    showToast("🎟️ Generando tu Collage + Golden Ticket...", 2500);
    const W = 1080, H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Fondo escenario oscuro con reflectores MJ (dorado y cian)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#090910");
    bg.addColorStop(0.5, "#110d07");
    bg.addColorStop(1, "#050507");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const beam1 = ctx.createRadialGradient(200, 0, 20, 200, 350, 560);
    beam1.addColorStop(0, "rgba(250, 204, 21, 0.22)");
    beam1.addColorStop(1, "transparent");
    ctx.fillStyle = beam1;
    ctx.fillRect(0, 0, W, H);

    const beam2 = ctx.createRadialGradient(880, 0, 20, 880, 350, 560);
    beam2.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    beam2.addColorStop(1, "transparent");
    ctx.fillStyle = beam2;
    ctx.fillRect(0, 0, W, H);

    // Lentejuelas doradas decorativas
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(250,204,21,0.55)" : "rgba(255,255,255,0.4)";
      ctx.beginPath();
      ctx.arc((i * 173) % W, (i * 197) % H, (i % 3) + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Marco dorado exterior + Encabezado de Gira
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 22px monospace";
    ctx.fillText("KING OF POP TRIBUTE • 18 DE DICIEMBRE", W / 2, 78);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px Georgia, serif";
    ctx.fillText("THE ANDRI WORLD TOUR", W / 2, 136);

    // 3. Cargar y dibujar las 6 fotos en marcos Polaroid inclinados
    const imgs = await Promise.all(CFG.gallery.map((g) => loadHtmlImage(encodeURI(g.image))));
    const slots = [
      { x: 95,  y: 180, rot: -0.05 },
      { x: 405, y: 175, rot: 0.02 },
      { x: 715, y: 185, rot: 0.05 },
      { x: 95,  y: 555, rot: 0.04 },
      { x: 405, y: 550, rot: -0.02 },
      { x: 715, y: 560, rot: -0.04 },
    ];

    slots.forEach((slot, idx) => {
      const img = imgs[idx];
      const item = CFG.gallery[idx];
      ctx.save();
      ctx.translate(slot.x + 135, slot.y + 165);
      ctx.rotate(slot.rot);

      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = 24;
      ctx.fillStyle = "#f7f4ec";
      ctx.fillRect(-135, -165, 270, 330);
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#be123c";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(item.magazine, -120, -140);

      if (img) {
        ctx.save();
        ctx.filter = "brightness(1.05) contrast(1.06) saturate(1.12)";
        drawImageCover(ctx, img, -120, -130, 240, 235);
        ctx.restore();
      }

      ctx.fillStyle = "#18181b";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(item.headline.slice(0, 28), 0, 134);
      ctx.restore();
    });

    // 4. Golden Ticket MJ en la parte inferior
    const tx = 80, ty = 955, tw = W - 160, th = 315;
    const tg = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    tg.addColorStop(0, "#78350f");
    tg.addColorStop(0.5, "#d4af37");
    tg.addColorStop(1, "#713f12");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 22);
    ctx.fill();

    ctx.fillStyle = "#09090d";
    ctx.beginPath();
    ctx.roundRect(tx + 12, ty + 12, tw - 24, th - 24, 16);
    ctx.fill();

    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.strokeRect(tx + 24, ty + 24, tw - 48, th - 48);
    ctx.setLineDash([]);

    // Sombrero Fedora MJ dorado en el ticket
    ctx.fillStyle = "#18181b";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(W / 2, ty + 76, 48, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(W / 2 - 28, ty + 46, 56, 26);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(W / 2 - 28, ty + 64, 56, 5);

    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(CFG.encore.coupon.title, W / 2, ty + 135);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "italic 20px Georgia, serif";
    drawWrappedCenteredText(ctx, CFG.encore.coupon.description, W / 2, ty + 168, tw - 110, 26);

    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 22px monospace";
    ctx.fillText(`INVITADA: ${CFG.honoreeName}  •  CÓDIGO: ${CFG.encore.coupon.code}`, W / 2, ty + 236);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "15px monospace";
    ctx.fillText("ALL ACCESS • VIP BIRTHDAY SOUVENIR • 2026", W / 2, ty + 272);

    const link = document.createElement("a");
    link.download = `RECUERDO-ANDRI-VIP-2026.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("✨ ¡Collage + Golden Ticket descargado!");
  }

  async function downloadVipPassPng() {
    if (!window.html2canvas) {
      showToast("Librería de exportación no disponible.");
      return;
    }
    const entrance = document.getElementById("stage-entrance");
    const vipCard = document.getElementById("vip-pass-card");
    const prevDisplay = entrance.style.display;
    const prevTransform = vipCard.style.transform;

    entrance.style.display = "flex";
    entrance.style.opacity = "0";
    entrance.style.pointerEvents = "none";
    vipCard.style.transform = "none";

    try {
      const canvas = await window.html2canvas(vipCard, { backgroundColor: "#09090d", scale: 2 });
      const link = document.createElement("a");
      link.download = `VIP-PASS-${CFG.honoreeName}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      showToast("¡Pase VIP descargado como PNG!");
    } catch {
      showToast("No se pudo generar la imagen PNG.");
    } finally {
      vipCard.style.transform = prevTransform;
      entrance.style.display = prevDisplay || "none";
      entrance.style.opacity = "";
    }
  }

  // ==========================================================================
  // EASTER EGG ÚNICO POR CADA NIVEL (01–10)
  // ==========================================================================
  function playShortTone(freqStart, freqEnd, type = "sine", dur = 0.22) {
    ensureAudioContext();
    if (!state.audioCtx) return;
    const ctx = state.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + dur);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  // ==========================================================================
  // 10 EASTER EGGS PIXEL-ART EN EL CENTRO DE LA PANTALLA
  // ==========================================================================
  const spriteCache = {};
  function loadSprite(src) {
    if (!spriteCache[src]) {
      const img = new Image();
      img.src = src;
      spriteCache[src] = img;
    }
    return spriteCache[src];
  }

  // Precargar sprites pixel-art
  [
    "./images/ee/ee-01-mj-jump.png",
    "./images/ee/ee-02-glove.png",
    "./images/ee/ee-04-jukebox.png",
    "./images/ee/ee-05-moon.png",
    "./images/ee/ee-06-lighter.png",
    "./images/ee/ee-07-pyramid.png"
  ].forEach(loadSprite);

  let activeRaf = null;
  function stopPixelEngine() {
    if (activeRaf) cancelAnimationFrame(activeRaf);
    activeRaf = null;
    const canvas = document.getElementById("pixel-fx-canvas");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function runPixelEngine(durationMs, onFrame) {
    stopPixelEngine();
    const canvas = document.getElementById("pixel-fx-canvas");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const startTime = performance.now();

    function loop(now) {
      const elapsed = now - startTime;
      if (elapsed > durationMs) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        activeRaf = null;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onFrame(ctx, canvas.width, canvas.height, elapsed);
      activeRaf = requestAnimationFrame(loop);
    }
    activeRaf = requestAnimationFrame(loop);
  }

  function spawnPixelBurst(particles, x, y, colors, count = 16, speed = 7) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.5 + Math.random() * 0.8);
      particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 2,
        size: 6 + Math.floor(Math.random() * 6),
        color: colors[i % colors.length],
        life: 1.0
      });
    }
  }

  function updateAndDrawParticles(ctx, particles, gravity = 0.35) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.vy += gravity;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 0.022;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  // ==========================================================================
  // MOTOR PIXEL-ART GBA (CONTORNO NEGRO 1PX AUTOMÁTICO + SOMBREADO 3 TONOS)
  // ==========================================================================
  const pxBuffer = typeof document !== "undefined" ? document.createElement("canvas") : null;
  const pxCtx = pxBuffer ? pxBuffer.getContext("2d", { willReadFrequently: true }) : null;

  function drawOutlinedSprite(mainCtx, bw, bh, dx, dy, pixelScale, drawFn) {
    if (!pxBuffer || !pxCtx) return;
    pxBuffer.width = bw;
    pxBuffer.height = bh;
    pxCtx.imageSmoothingEnabled = false;
    pxCtx.clearRect(0, 0, bw, bh);
    drawFn(pxCtx, bw, bh);

    // Pase automático de contorno negro pixel-art de 1px (estilo GBA/Pokémon)
    const img = pxCtx.getImageData(0, 0, bw, bh);
    const d = img.data;
    const out = new Uint8ClampedArray(d);
    for (let y = 1; y < bh - 1; y++) {
      for (let x = 1; x < bw - 1; x++) {
        const idx = (y * bw + x) * 4;
        if (d[idx + 3] === 0) {
          const hasNeighbor =
            d[((y - 1) * bw + x) * 4 + 3] > 128 ||
            d[((y + 1) * bw + x) * 4 + 3] > 128 ||
            d[(y * bw + (x - 1)) * 4 + 3] > 128 ||
            d[(y * bw + (x + 1)) * 4 + 3] > 128;
          if (hasNeighbor) {
            out[idx] = 10; out[idx + 1] = 10; out[idx + 2] = 14; out[idx + 3] = 255;
          }
        }
      }
    }
    img.data.set(out);
    pxCtx.putImageData(img, 0, 0);

    mainCtx.save();
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.drawImage(pxBuffer, Math.round(dx), Math.round(dy), Math.round(bw * pixelScale), Math.round(bh * pixelScale));
    mainCtx.restore();
  }

  // Línea pixelada estricta (sin antialiasing, solo cuadraditos)
  function pxLine(c, x0, y0, x1, y1, thick, col) {
    c.fillStyle = col;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const half = Math.floor(thick / 2);
    for (let i = 0; i <= steps; i++) {
      const rx = Math.round(x0 + ((x1 - x0) * i) / steps);
      const ry = Math.round(y0 + ((y1 - y0) * i) / steps);
      c.fillRect(rx - half, ry - half, thick, thick);
    }
  }

  function pxCircle(c, cx, cy, r, col) {
    c.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          c.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
        }
      }
    }
  }

  function drawPixelZombie(ctx, x, y, frame, shirtColor, s = 3) {
    const scale = s * 0.9;
    drawOutlinedSprite(ctx, 36, 44, x, y, scale, (c) => {
      const f = frame % 4;
      const armY = [0, -3, 0, 3][f];
      const leg = [0, 2, 0, -2][f];
      const tilt = f === 1 ? -1 : f === 3 ? 1 : 0;
      const shirtDark = shirtColor === "#7f1d1d" ? "#450a0a" : "#27272a";

      // Piernas + zapatos
      pxLine(c, 14 + leg, 29, 13 + leg, 39, 3, "#18181b");
      pxLine(c, 22 - leg, 29, 23 - leg, 39, 3, "#18181b");
      c.fillStyle = "#27272a"; c.fillRect(10 + leg, 39, 5, 2); c.fillRect(21 - leg, 39, 5, 2);

      // Chaqueta 3 tonos
      c.fillStyle = shirtColor; c.fillRect(12, 16, 12, 14);
      c.fillStyle = shirtDark; c.fillRect(12, 16, 3, 14);
      c.fillStyle = "#22c55e"; c.fillRect(14, 21, 3, 3);

      // Brazos Thriller
      pxLine(c, 12, 18, 3, 16 + armY, 3, "#4ade80");
      pxLine(c, 24, 18, 33, 15 - armY, 3, "#4ade80");

      // Cabeza zombie
      pxCircle(c, 18 + tilt, 9, 6, "#4ade80");
      c.fillStyle = "#22c55e"; c.fillRect(13 + tilt, 10, 3, 4);
      c.fillStyle = "#18181b"; c.fillRect(12 + tilt, 3, 12, 3);
      c.fillStyle = "#ef4444"; c.fillRect(14 + tilt, 8, 2, 2); c.fillRect(20 + tilt, 8, 2, 2);
      c.fillStyle = "#09090b"; c.fillRect(15 + tilt, 12, 6, 1);
    });
  }

  function drawAnimatedPixelGlove(ctx, x, y, step, s = 3) {
    const scale = s * 0.9;
    drawOutlinedSprite(ctx, 34, 34, x, y, scale, (c) => {
      const f1 = step % 2 === 0 ? 0 : -4;
      const f2 = step % 2 === 0 ? -4 : 0;
      // Dedos caminando
      pxLine(c, 10, 19, 10, 29 + f1, 3, "#ffffff");
      pxLine(c, 15, 19, 15, 30 + f2, 3, "#f8fafc");
      pxLine(c, 20, 19, 20, 29 + f1, 3, "#ffffff");
      pxLine(c, 25, 19, 25, 27 + f2, 2, "#cbd5e1");
      pxLine(c, 8, 13, 3, 17, 3, "#f8fafc");
      // Palma + Puño con sombreado y lentejuelas
      c.fillStyle = "#ffffff"; c.fillRect(8, 3, 18, 16);
      c.fillStyle = "#cbd5e1"; c.fillRect(8, 3, 4, 16); c.fillRect(8, 3, 18, 3);
      c.fillStyle = "#38bdf8"; c.fillRect(13, 8, 2, 2); c.fillRect(21, 13, 2, 2);
      c.fillStyle = "#facc15"; c.fillRect(18, 7, 2, 2);
    });
  }

  function drawPixelProp(ctx, type, x, y, frame = 0, lit = false, s = 3) {
    const scale = s * 0.9;
    const f = frame % 4;
    drawOutlinedSprite(ctx, 42, 44, x, y, scale, (c) => {
      if (type === "jukebox") {
        const neon = lit ? (f % 2 === 0 ? "#22d3ee" : "#f472b6") : "#64748b";
        const gold = lit ? "#facc15" : "#a16207";
        const eq = lit ? (f % 2 === 0 ? 2 : -2) : 0;
        pxCircle(c, 21, 14, 13, neon);
        pxCircle(c, 21, 14, 10, gold);
        c.fillStyle = "#78350f"; c.fillRect(8, 14, 26, 26);
        c.fillStyle = neon; c.fillRect(8, 14, 3, 26); c.fillRect(31, 14, 3, 26);
        c.fillStyle = "#09090b"; c.fillRect(12, 7, 18, 11);
        c.fillStyle = lit ? "#22d3ee" : "#334155"; c.fillRect(14, 11 + eq, 3, 5 - eq);
        c.fillStyle = lit ? "#facc15" : "#334155"; c.fillRect(19, 9 - eq, 4, 7 + eq);
        c.fillStyle = lit ? "#f472b6" : "#334155"; c.fillRect(25, 11 + eq, 3, 5 - eq);
        c.fillStyle = gold; c.fillRect(13, 21, 16, 6);
        c.fillStyle = lit ? "#fde047" : "#451a03"; c.fillRect(13, 30, 16, 7);
      } else if (type === "moon") {
        pxCircle(c, 21, 21, 18, "#fef08a");
        pxCircle(c, 20, 21, 15, "#fde047");
        pxCircle(c, 12, 14, 3, "#eab308");
        pxCircle(c, 29, 27, 4, "#eab308");
        // Lobo pixel-art bailando/aullando
        const arm = f === 0 || f === 2 ? 0 : f === 1 ? -4 : 4;
        const howl = f % 2 === 0 ? 0 : -1;
        c.fillStyle = "#09090b";
        c.fillRect(17, 11 + howl, 7, 6);
        c.fillRect(17, 8 + howl, 2, 3); c.fillRect(22, 8 + howl, 2, 3);
        c.fillRect(24, 12 + howl, 5, 3);
        c.fillStyle = "#ef4444"; c.fillRect(20, 13 + howl, 1, 1);
        c.fillStyle = "#1e293b"; c.fillRect(16, 17, 9, 10);
        pxLine(c, 16, 19, 9, 17 + arm, 2, "#09090b");
        pxLine(c, 25, 19, 32, 17 - arm, 2, "#09090b");
        pxLine(c, 18, 27, 17 + (f % 2) * 2, 35, 2, "#09090b");
        pxLine(c, 23, 27, 24 - (f % 2) * 2, 35, 2, "#09090b");
      } else if (type === "lighter") {
        const sw = [0, 2, 0, -2][f];
        const fh = [8, 11, 7, 10][f];
        pxCircle(c, 21 + sw, 13, 5, "#fb923c");
        c.fillStyle = "#fef9c3"; c.fillRect(19 + sw, 15 - fh, 4, fh);
        c.fillStyle = "#cbd5e1"; c.fillRect(13, 19, 16, 20);
        c.fillStyle = "#94a3b8"; c.fillRect(13, 19, 4, 20);
      } else if (type === "pyramid") {
        for (let row = 0; row < 24; row++) {
          const hw = Math.round((row / 24) * 18);
          c.fillStyle = "#ca8a04"; c.fillRect(21 - hw, 10 + row, hw, 1);
          c.fillStyle = "#facc15"; c.fillRect(21, 10 + row, hw, 1);
        }
        c.fillStyle = f % 2 === 0 ? "#22d3ee" : "#fef08a";
        c.fillRect(19, 19, 4, 3);
      } else if (type === "heart") {
        const b = f % 2 === 0 ? 0 : 1;
        pxCircle(c, 15, 15, 7 + b, "#f472b6");
        pxCircle(c, 27, 15, 7 + b, "#f472b6");
        for (let r = 0; r < 14; r++) {
          const w = Math.max(1, 24 - r * 2);
          c.fillStyle = r < 5 ? "#f472b6" : "#ec4899";
          c.fillRect(21 - Math.floor(w / 2), 18 + r, w, 1);
        }
        c.fillStyle = "#22d3ee"; c.fillRect(12, 12, 3, 3);
      } else if (type === "mirror") {
        c.fillStyle = "#d4af37"; c.fillRect(8, 3, 26, 37);
        c.fillStyle = "#0ea5e9"; c.fillRect(12, 7, 18, 29);
        c.fillStyle = "#ffffff"; c.fillRect(13, 8 + f * 6, 16, 3);
      }
    });
  }

  /**
   * Mini Michael Jackson Pixel-Art GBA (42x50 con contorno negro 1px automático)
   */
  function drawAnimatedMJ(ctx, x, y, pose, jacketColor = "#111115", hatColor = "#09090b", trimColor = "#facc15", scale = 3, facing = 1) {
    const s = scale >= 4 ? (scale === 5 ? 3 : 2.5) : scale;
    const pixelScale = s * 0.86;
    ctx.save();
    if (facing < 0) {
      ctx.translate(Math.round(x + 42 * pixelScale), 0);
      ctx.scale(-1, 1);
      x = 0;
    }

    drawOutlinedSprite(ctx, 42, 50, x, y, pixelScale, (c) => {
      const jacketDark = jacketColor === "#dc2626" ? "#991b1b" : jacketColor === "#f8fafc" ? "#cbd5e1" : jacketColor === "#2563eb" ? "#1e3a8a" : "#09090b";
      const trouserCol = hatColor === "#f8fafc" ? "#e2e8f0" : "#18181b";

      let bodyY = 0, lean = 0, hatTip = 0;
      let lHand = [9, 29], rHand = [33, 29];
      let lKnee = [17, 37], rKnee = [25, 37];
      let lFoot = [16, 45], rFoot = [26, 45];

      if (pose === "crouch") {
        bodyY = 5;
        lHand = [7, 32]; rHand = [35, 32];
        lKnee = [14, 39]; rKnee = [28, 39];
      } else if (pose === "jump") {
        bodyY = -3;
        lHand = [9, 6]; // Guante blanco arriba
        rHand = [34, 24];
        lKnee = [13, 33]; lFoot = [15, 41];
        rKnee = [26, 35]; rFoot = [27, 44];
      } else if (pose === "walk1") {
        lHand = [9, 25]; rHand = [33, 31];
        lKnee = [15, 37]; lFoot = [12, 45];
        rKnee = [26, 35]; rFoot = [29, 44];
      } else if (pose === "walk2") {
        lHand = [9, 31]; rHand = [33, 25];
        lKnee = [19, 35]; lFoot = [20, 45];
        rKnee = [22, 37]; rFoot = [23, 44];
      } else if (pose === "kick") {
        lHand = [6, 22]; rHand = [33, 18];
        lKnee = [17, 37]; lFoot = [17, 45];
        rKnee = [28, 33]; rFoot = [37, 30];
      } else if (pose === "lean") {
        lean = 5; bodyY = 2; hatTip = 1;
        lHand = [15, 30]; rHand = [35, 30];
      } else if (pose === "guitar1" || pose === "guitar2") {
        const st = pose === "guitar1" ? 0 : 2;
        lHand = [10, 26]; rHand = [29, 26 + st];
      } else if (pose === "thriller1" || pose === "thriller2") {
        const d = pose === "thriller1" ? -4 : 4;
        lean = d;
        lHand = [9 + d, 20]; rHand = [33 + d, 20];
      } else if (pose === "robot1" || pose === "robot2") {
        lHand = pose === "robot1" ? [6, 24] : [10, 13];
        rHand = pose === "robot1" ? [32, 13] : [36, 24];
      } else if (pose === "point") {
        lHand = [10, 29]; rHand = [38, 20];
      }

      const cx = 21 + lean;
      const topY = 12 + bodyY;

      // Piernas + calcetines blancos + mocasines
      pxLine(c, 17 + Math.round(lean * 0.4), 29 + bodyY, lKnee[0], lKnee[1], 4, trouserCol);
      pxLine(c, lKnee[0], lKnee[1], lFoot[0], lFoot[1] - 2, 4, trouserCol);
      c.fillStyle = "#ffffff"; c.fillRect(lFoot[0] - 2, lFoot[1] - 2, 4, 2);
      c.fillStyle = "#09090b"; c.fillRect(lFoot[0] - 3, lFoot[1], 6, 3);

      pxLine(c, 25 + Math.round(lean * 0.4), 29 + bodyY, rKnee[0], rKnee[1], 4, trouserCol);
      pxLine(c, rKnee[0], rKnee[1], rFoot[0], rFoot[1] - 2, 4, trouserCol);
      c.fillStyle = "#ffffff"; c.fillRect(rFoot[0] - 2, rFoot[1] - 2, 4, 2);
      c.fillStyle = "#09090b"; c.fillRect(rFoot[0] - 2, rFoot[1], 6, 3);

      // Chaqueta 3 tonos + camiseta blanca + hombreras + cinturón
      c.fillStyle = jacketColor; c.fillRect(cx - 7, topY + 7, 14, 14);
      c.fillStyle = jacketDark; c.fillRect(cx - 7, topY + 7, 3, 14);
      c.fillStyle = "#f8fafc"; c.fillRect(cx - 2, topY + 7, 4, 11);
      c.fillStyle = trimColor;
      c.fillRect(cx - 9, topY + 7, 5, 2);
      c.fillRect(cx + 4, topY + 7, 5, 2);
      c.fillRect(cx - 7, topY + 19, 14, 2);
      c.fillStyle = "#fef08a"; c.fillRect(cx - 1, topY + 19, 2, 2);

      // Brazos + Guante Blanco con lentejuela
      pxLine(c, cx - 7, topY + 9, lHand[0], lHand[1], 3, jacketColor);
      c.fillStyle = "#ffffff"; c.fillRect(lHand[0] - 2, lHand[1] - 2, 4, 4);
      c.fillStyle = "#38bdf8"; c.fillRect(lHand[0] - 1, lHand[1] - 1, 1, 1);

      pxLine(c, cx + 7, topY + 9, rHand[0], rHand[1], 3, jacketColor);
      c.fillStyle = "#d99b78"; c.fillRect(rHand[0] - 1, rHand[1] - 1, 3, 3);

      if (pose === "guitar1" || pose === "guitar2") {
        c.fillStyle = "#ef4444"; c.fillRect(10, topY + 13, 15, 6);
        c.fillStyle = "#f8fafc"; c.fillRect(13, topY + 15, 5, 3);
        pxLine(c, 25, topY + 15, 35, topY + 12, 2, "#78350f");
      }

      // Cabello + rostro sombreado + gafas con brillo
      pxCircle(c, cx, topY + 1, 6, "#0f0f12");
      pxCircle(c, cx, topY + 2, 5, "#d99b78");
      c.fillStyle = "#b57654"; c.fillRect(cx - 4, topY, 2, 5);
      c.fillStyle = "#09090b"; c.fillRect(cx - 4, topY + 1, 3, 2); c.fillRect(cx + 1, topY + 1, 3, 2);
      c.fillStyle = "#ffffff"; c.fillRect(cx - 3, topY + 1, 1, 1); c.fillRect(cx + 2, topY + 1, 1, 1);

      // Fedora pixel-art con cinta metálica
      c.fillStyle = hatColor; c.fillRect(cx - 6 + hatTip, topY - 7, 12, 5);
      c.fillStyle = trimColor; c.fillRect(cx - 6 + hatTip, topY - 3, 12, 1);
      c.fillStyle = hatColor; c.fillRect(cx - 10 + hatTip, topY - 2, 20, 2);
    });

    ctx.restore();
  }

  function triggerLevelEasterEgg() {
    if (state.currentLevel >= 10) return;
    const track = ALL_TRACKS[state.currentLevel];
    const ee = track.easterEgg;
    const card = document.getElementById("song-stage-card");
    const cardRect = card.getBoundingClientRect();
    const btnRect = document.getElementById("stage-easter-egg-btn").getBoundingClientRect();
    const stage = document.getElementById("pixel-ee-stage");
    stage.classList.remove("active");
    stage.innerHTML = "";
    const DUR = 10000;
    const isMob = window.innerWidth < 640;
    const sMain = isMob ? 2.1 : 3;
    const sSub = isMob ? 1.7 : 2.5;
    showToast(ee.message, 4500);

    switch (ee.id) {
      case "toaster": {
        playShortTone(140, 680, "sawtooth", 0.35);
        const particles = [];
        let shook = false, midToast = false;
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          const floorY = H - 200;
          const cardTopY = Math.max(85, cardRect.top - 115);
          const leftX = clamp(cardRect.left + 40, 20, W - 120);
          const rightX = clamp(cardRect.right - 120, leftX + 80, W - 110);

          if (t < 0.25 || t > 0.78) {
            const fh = 30 + (Math.floor(elapsed / 80) % 3) * 18;
            ctx.fillStyle = "#f97316";
            ctx.fillRect(Math.round(leftX - 25), Math.round(H - 85 - fh), 16, fh);
            ctx.fillRect(Math.round(rightX + 85), Math.round(H - 85 - fh), 16, fh);
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(Math.round(leftX - 21), Math.round(H - 85 - fh * 0.6), 8, fh * 0.6);
            ctx.fillRect(Math.round(rightX + 89), Math.round(H - 85 - fh * 0.6), 8, fh * 0.6);
          }

          let x = leftX, y = floorY, pose = "jump", facing = 1;
          if (t < 0.18) {
            const p1 = t / 0.18;
            y = lerp(H - 110, cardTopY, p1) - Math.sin(p1 * Math.PI) * 65;
            pose = p1 > 0.85 ? "crouch" : "jump";
            if (p1 > 0.88 && !shook) {
              shook = true;
              spawnPixelBurst(particles, x + 40, cardTopY + 115, ["#facc15", "#f97316", "#ffffff"], 22, 8);
              card.classList.add("fw-screen-shake");
              setTimeout(() => card.classList.remove("fw-screen-shake"), 350);
            }
          } else if (t < 0.36) {
            x = leftX; y = cardTopY; pose = "point";
            if (!midToast) { midToast = true; showToast("🕶️ Pausa legendaria del Dangerous Tour...", 2600); }
          } else if (t < 0.78) {
            const p2 = (t - 0.36) / 0.42;
            x = lerp(leftX, rightX, 0.5 - 0.5 * Math.cos(p2 * Math.PI * 2));
            y = cardTopY - Math.abs(Math.sin(p2 * Math.PI * 4)) * 38;
            pose = Math.floor(elapsed / 140) % 2 === 0 ? "walk1" : "walk2";
            facing = Math.sin(p2 * Math.PI * 2) >= 0 ? 1 : -1;
          } else {
            const p3 = (t - 0.78) / 0.22;
            x = clamp(rightX - p3 * 50, 20, W - 110);
            y = lerp(cardTopY, floorY, Math.min(1, p3 * 1.4)) - Math.sin(Math.min(1, p3 * 1.4) * Math.PI) * 55;
            pose = p3 > 0.65 ? "kick" : "jump";
            facing = -1;
          }
          drawAnimatedMJ(ctx, x, y, pose, "#111115", "#09090b", "#facc15", sMain, facing);
          updateAndDrawParticles(ctx, particles, 0.35);
        });
        break;
      }

      // 02 BILLIE JEAN (10s): MJ entra -> Lanza el guante -> El guante camina encendiendo baldosas -> MJ hace Moonwalk y bailan juntos
      case "tiles": {
        playShortTone(110, 220, "triangle", 0.28);
        const particles = [];
        const numTiles = 10;
        const litTiles = new Array(numTiles).fill(0);
        let prevTile = -1, throwToast = false, duetToast = false;

        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          const tileW = W / numTiles;
          const floorY = H - 92;
          const maxX = W - 110;
          let mjX = 25, gloveX = 25, gloveY = floorY - 82;

          // Reflector cónico
          ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
          ctx.beginPath();
          ctx.moveTo(W / 2, 0);
          ctx.lineTo(mjX - 30, floorY);
          ctx.lineTo(mjX + 160, floorY);
          ctx.closePath();
          ctx.fill();

          if (t < 0.22) {
            // Acto 1: MJ entra y lanza su guante blanco en parábola hacia la derecha
            const p1 = t / 0.22;
            mjX = lerp(25, 110, Math.min(1, p1 * 1.6));
            gloveX = lerp(mjX + 30, maxX * 0.45, p1);
            gloveY = lerp(floorY - 90, floorY - 82, p1) - Math.sin(p1 * Math.PI) * 110;
            if (p1 > 0.2 && !throwToast) { throwToast = true; showToast("🧤 ¡MJ lanza su guante mágico a la pista!", 2600); }
          } else if (t < 0.56) {
            // Acto 2: El guante camina solo encendiendo las baldosas hasta el extremo derecho
            const p2 = (t - 0.22) / 0.34;
            mjX = 110;
            gloveX = lerp(maxX * 0.45, maxX, p2);
            gloveY = floorY - 82 + (Math.floor(elapsed / 140) % 2 === 0 ? -4 : 0);
          } else {
            // Acto 3: MJ hace el Moonwalk y se reúne con el guante bailando los dos juntos
            const p3 = (t - 0.56) / 0.44;
            if (!duetToast) { duetToast = true; showToast("✨ ¡Moonwalk + dúo épico con el guante!", 2800); }
            mjX = lerp(110, maxX * 0.45, Math.min(1, p3 * 1.5));
            gloveX = lerp(maxX, maxX * 0.45 + 95, Math.min(1, p3 * 1.5));
            gloveY = floorY - 82 + (Math.floor(elapsed / 140) % 2 === 0 ? -6 : 0);
          }

          const activeX = t < 0.56 ? gloveX : mjX;
          const tIdx = clamp(Math.floor((activeX + 30) / tileW), 0, numTiles - 1);
          if (tIdx !== prevTile) {
            prevTile = tIdx;
            litTiles[tIdx] = 1.0;
            playShortTone(300 + tIdx * 35, 450 + tIdx * 35, "sine", 0.1);
            spawnPixelBurst(particles, activeX + 35, floorY, ["#38bdf8", "#facc15", "#ffffff"], 10, 4);
          }

          for (let i = 0; i < numTiles; i++) {
            litTiles[i] = Math.max(0.18, litTiles[i] - 0.01);
            ctx.fillStyle = litTiles[i] > 0.5 ? `rgba(249, 226, 125, ${litTiles[i]})` : `rgba(56, 189, 248, ${litTiles[i]})`;
            ctx.fillRect(Math.round(i * tileW + 4), floorY, Math.round(tileW - 8), 20);
          }

          const mjPose = t < 0.22 ? "point" : t < 0.56 ? "walk1" : t > 0.88 ? "kick" : (Math.floor(elapsed / 150) % 2 === 0 ? "walk1" : "walk2");
          drawAnimatedMJ(ctx, mjX, floorY - (isMob ? 85 : 115), mjPose, "#111115", "#09090b", "#e2e8f0", sMain, 1);
          drawAnimatedPixelGlove(ctx, gloveX, gloveY + (isMob ? 18 : 0), Math.floor(elapsed / 140), sMain);
          updateAndDrawParticles(ctx, particles, 0.35);
        });
        break;
      }

      case "guitar": {
        playShortTone(440, 920, "sawtooth", 0.35);
        const particles = [];
        let soloToast = false;
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          if (Math.floor(elapsed / 180) % 2 === 0) {
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 4;
            ctx.beginPath();
            let lx = clamp(cardRect.left + Math.random() * cardRect.width, 40, W - 40);
            ctx.moveTo(lx, 0);
            for (let y = 40; y < cardRect.top + 60; y += 45) {
              lx = clamp(lx + (Math.random() - 0.5) * 80, 20, W - 20);
              ctx.lineTo(lx, y);
            }
            ctx.stroke();
          }
          if (t > 0.35 && !soloToast) {
            soloToast = true;
            showToast("🎸 ¡Duelo de bandas y solo de Eddie Van Halen!", 2800);
            spawnPixelBurst(particles, W / 2, H - 150, ["#ef4444", "#facc15", "#ffffff"], 30, 9);
          }
          const x = clamp(W / 2 - 45 + Math.sin(t * Math.PI * 2) * 80, 120, W - 200);
          const pose = t > 0.88 ? "jump" : Math.floor(elapsed / 140) % 2 === 0 ? "guitar1" : "guitar2";
          const dPose = Math.floor(elapsed / 200) % 2 === 0 ? "walk1" : "kick";
          const off = isMob ? 65 : 110;
          const fy = H - (isMob ? 170 : 205);
          drawAnimatedMJ(ctx, clamp(x - off, 8, W - 160), fy + 5, dPose, "#1d4ed8", "#1e3a8a", "#93c5fd", sSub, 1);
          drawAnimatedMJ(ctx, clamp(x + off, 90, W - 75), fy + 5, dPose, "#991b1b", "#450a0a", "#fca5a5", sSub, -1);
          drawAnimatedMJ(ctx, clamp(x, 60, W - 120), fy, pose, "#dc2626", "#09090b", "#f8fafc", sMain, 1);
          updateAndDrawParticles(ctx, particles, 0.35);
        });
        break;
      }

      case "coin": {
        playShortTone(1320, 1980, "sine", 0.16);
        const particles = [];
        const jukeX = window.innerWidth - (isMob ? 98 : 130);
        const jukeY = window.innerHeight - (isMob ? 175 : 205);
        const mjX = clamp(jukeX - (isMob ? 90 : 135), isMob ? 55 : 90, window.innerWidth - 180);
        const startX = clamp(btnRect.left + btnRect.width / 2, 30, window.innerWidth - 30);
        const startY = clamp(btnRect.top + btnRect.height / 2, 40, window.innerHeight - 120);
        const targetX = jukeX + 45;
        const targetY = jukeY + 55;
        let hit = false, leanToast = false;

        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          const coinP = clamp(t / 0.25, 0, 1);
          if (coinP >= 1 && !hit) {
            hit = true;
            playShortTone(523, 784, "triangle", 0.35);
            spawnPixelBurst(particles, targetX, targetY, ["#22d3ee", "#facc15", "#f472b6", "#ffffff"], 28, 8);
          }
          if (t > 0.45 && !leanToast) {
            leanToast = true;
            showToast("🎩 ¡Trío Smooth Criminal en inclinación 45°!", 3200);
          }
          drawPixelProp(ctx, "jukebox", jukeX, jukeY + (hit ? Math.sin(elapsed * 0.03) * 4 : 0), Math.floor(elapsed / 160), hit, sMain);
          const pose = t > 0.45 ? "lean" : hit ? "walk1" : "point";
          drawAnimatedMJ(ctx, clamp(mjX - (isMob ? 50 : 85), 8, W - 190), H - (isMob ? 165 : 195), pose, "#e2e8f0", "#f8fafc", "#38bdf8", sSub, 1);
          drawAnimatedMJ(ctx, mjX, H - (isMob ? 170 : 205), pose, "#f8fafc", "#f8fafc", "#38bdf8", sMain, 1);
          if (!hit) {
            const cx = lerp(startX, targetX, coinP);
            const cy = lerp(startY, targetY, coinP) - Math.sin(coinP * Math.PI) * 140;
            const sw = Math.max(6, Math.abs(Math.cos(elapsed * 0.025)) * 24);
            ctx.fillStyle = "#facc15";
            ctx.fillRect(Math.round(cx - sw / 2), Math.round(cy - 12), Math.round(sw), 24);
          }
          updateAndDrawParticles(ctx, particles, 0.3);
        });
        break;
      }

      case "fullmoon": {
        playShortTone(300, 560, "sine", 0.6);
        document.body.classList.add("thriller-mode");
        setTimeout(() => document.body.classList.remove("thriller-mode"), DUR);
        let zToast = false;

        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          const frame = Math.floor(elapsed / 220);
          drawPixelProp(ctx, "moon", clamp(W * 0.1, 16, W - 110), lerp(120, 68, Math.min(1, t * 4)), frame, false, sMain);
          if (t > 0.25 && !zToast) { zToast = true; showToast("🧟 ¡El lobo y los zombies bailan Thriller contigo!", 3200); }
          const swayX = Math.sin(t * Math.PI * 4) * Math.min(95, W * 0.13);
          const rise = Math.min(1, t * 5);
          const baseZ = H - 180 * rise;
          const mjPose = frame % 2 === 0 ? "thriller1" : "thriller2";

          drawAnimatedMJ(ctx, clamp(W / 2 - 40 + swayX, 20, W - 95), baseZ - 12, mjPose, "#dc2626", "#09090b", "#18181b", sMain, 1);
          [0.12, 0.28, 0.72, 0.88].forEach((pos, idx) => {
            const zx = clamp(W * pos - 35 + swayX, 8, W - 80);
            drawPixelZombie(ctx, zx, baseZ + (isMob ? 16 : 0), frame + (idx % 2), idx % 2 === 0 ? "#3f3f46" : "#7f1d1d", sMain);
          });
        });
        break;
      }

      case "lights": {
        playShortTone(523, 784, "sine", 0.35);
        const fireflies = Array.from({ length: 32 }, (_, i) => ({
          x: (window.innerWidth / 33) * (i + 1),
          y: window.innerHeight - 90 - (i % 4) * 45,
          vy: -(0.7 + (i % 3) * 0.4),
          phase: i * 0.6
        }));
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          const cx = W / 2 - 45;
          drawPixelProp(ctx, "lighter", cx + 80, H - 175, Math.floor(elapsed / 180), true, 3);
          const pose = t < 0.25 ? (Math.floor(elapsed / 160) % 2 === 0 ? "walk1" : "walk2") : "jump";
          drawAnimatedMJ(ctx, clamp(cx - 95, 15, W - 200), H - 195, "point", "#78350f", "#09090b", "#fb923c", sSub, 1);
          drawAnimatedMJ(ctx, cx, H - 205, pose, "#111115", "#09090b", "#fb923c", 3, 1);
          fireflies.forEach((f) => {
            f.y += f.vy;
            if (f.y < 20) f.y = H - 80;
            const fx = clamp(f.x + Math.sin(elapsed * 0.004 + f.phase) * 18, 15, W - 20);
            ctx.fillStyle = "#fde047";
            ctx.fillRect(Math.round(fx), Math.round(f.y), 8, 8);
          });
        });
        break;
      }

      case "goldsand": {
        playShortTone(660, 440, "triangle", 0.32);
        const grains = Array.from({ length: 50 }, (_, i) => ({
          x: (i * 37) % window.innerWidth,
          y: 80 + ((i * 53) % Math.max(120, window.innerHeight - 160)),
          vx: 6 + (i % 4) * 2
        }));
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          ctx.fillStyle = "#a16207";
          ctx.fillRect(28, H - 220, 22, 130);
          ctx.fillRect(W - 50, H - 220, 22, 130);
          drawPixelProp(ctx, "pyramid", W / 2 - 45, H - 175, Math.floor(elapsed / 200), false, 3);
          const x = clamp(W / 2 - 120 + Math.sin(t * Math.PI * 4) * 85, 55, W - 135);
          const pose = Math.floor(elapsed / 200) % 2 === 0 ? "walk1" : "point";
          drawAnimatedMJ(ctx, x, H - 205, pose, "#f59e0b", "#d97706", "#fef08a", 3, Math.cos(t * Math.PI * 4) >= 0 ? 1 : -1);
          grains.forEach((g) => {
            g.x = (g.x + g.vx) % W;
            ctx.fillStyle = "#facc15";
            ctx.fillRect(Math.round(g.x), Math.round(g.y), 6, 6);
          });
        });
        break;
      }

      case "hearts": {
        playShortTone(440, 660, "sine", 0.25);
        card.classList.add("ee-heartbeat");
        setTimeout(() => card.classList.remove("ee-heartbeat"), 1700);
        const particles = [];
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          if (Math.floor(elapsed / 1200) > Math.floor((elapsed - 20) / 1200)) {
            spawnPixelBurst(particles, W / 2 + 70, H - 190, ["#22d3ee", "#f472b6", "#ffffff"], 18, 7);
          }
          ctx.fillStyle = "#334155";
          ctx.fillRect(Math.round(W / 2 - 130), H - 230, 8, 140);
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(Math.round(W / 2 - 138), H - 242, 24, 16);

          const x = t < 0.25 ? lerp(25, W / 2 - 45, t / 0.25) : W / 2 - 45;
          const pose = t < 0.25 ? (Math.floor(elapsed / 150) % 2 === 0 ? "walk1" : "walk2") : (Math.floor(elapsed / 260) % 2 === 0 ? "point" : "kick");
          drawAnimatedMJ(ctx, x, H - 205, pose, "#2563eb", "#09090b", "#f8fafc", 3, 1);
          drawPixelProp(ctx, "heart", W / 2 + 55, H - 190 - Math.sin(elapsed * 0.006) * 20, Math.floor(elapsed / 180), false, 3);
          updateAndDrawParticles(ctx, particles, 0.22);
        });
        break;
      }

      case "mirror": {
        playShortTone(587, 880, "sine", 0.3);
        const main = document.getElementById("concert-main");
        setTimeout(() => { main.style.transition = "transform 0.7s ease"; main.style.transform = "scaleX(-1)"; }, 2500);
        setTimeout(() => { main.style.transform = ""; }, 6500);

        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          ctx.fillStyle = "rgba(253, 230, 138, 0.08)";
          ctx.fillRect(Math.round(W / 2 - 140), 0, 280, H - 80);
          const mirrorX = clamp(W / 2 + 20, 120, W - 130);
          drawPixelProp(ctx, "mirror", mirrorX, H - 210, Math.floor(elapsed / 220), false, 3);
          const x = t < 0.25 ? lerp(mirrorX - 180, mirrorX - 95, t / 0.25) : mirrorX - 95;
          const pose = t < 0.25 ? (Math.floor(elapsed / 160) % 2 === 0 ? "walk1" : "walk2") : (Math.floor(elapsed / 400) % 2 === 0 ? "jump" : "point");
          drawAnimatedMJ(ctx, x, H - 205, pose, "#111115", "#09090b", "#fde68a", 3, 1);
          drawAnimatedMJ(ctx, mirrorX + 5, H - 205, pose, "#111115", "#09090b", "#fde68a", 3, -1);
        });
        break;
      }

      case "robot": {
        playShortTone(220, 110, "square", 0.28);
        document.body.classList.add("fw-cyber-glitch");
        setTimeout(() => document.body.classList.remove("fw-cyber-glitch"), 2000);
        runPixelEngine(DUR, (ctx, W, H, elapsed) => {
          const t = elapsed / DUR;
          for (let i = 0; i < 14; i++) {
            const bh = 35 + ((i * 29) % 55);
            const bx = Math.round((W / 14) * i);
            ctx.fillStyle = "rgba(88, 28, 135, 0.55)";
            ctx.fillRect(bx, H - 72 - bh, Math.ceil(W / 14) - 2, bh);
            ctx.fillStyle = "#facc15";
            if (i % 2 === 0) ctx.fillRect(bx + 8, H - 72 - bh + 10, 5, 5);
          }
          const x = clamp(W / 2 - 40 + Math.sin(t * Math.PI * 4) * 105, 20, W - 110);
          const step = Math.floor(elapsed / 240) % 4;
          const pose = ["robot1", "robot2", "point", "lean"][step];
          drawAnimatedMJ(ctx, x, H - 205, pose, "#6b21a8", "#09090b", "#c084fc", 3, Math.cos(t * Math.PI * 4) >= 0 ? 1 : -1);
        });
        break;
      }
    }
  }

  // ==========================================================================
  // NIVEL 11: SHOW INTERACTIVO 16-BIT DONDE LOS 10 NIVELES INTERACTÚAN ENTRE SÍ
  // ==========================================================================
  let mashupRaf = null;
  function runTimelineMashup() {
    const canvas = document.getElementById("timeline-mashup-canvas");
    if (!canvas) return;
    canvas.classList.remove("hidden");
    canvas.width = canvas.clientWidth || 820;
    const isMobM = canvas.width < 520;
    canvas.height = isMobM ? 144 : 176;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (mashupRaf) cancelAnimationFrame(mashupRaf);
    const startTime = performance.now();

    function loop(now) {
      const elapsed = now - startTime;
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      const frame = Math.floor(elapsed / 180);

      for (let i = 0; i < 10; i++) {
        const tw = W / 10;
        const active = (frame % 10) === i;
        ctx.fillStyle = active ? "#facc15" : "rgba(56, 189, 248, 0.25)";
        ctx.fillRect(Math.round(i * tw + 4), H - 18, Math.round(tw - 8), 12);
      }

      const ms = isMobM ? 1.45 : 2;
      const mjS = isMobM ? 1.6 : 2.2;
      drawPixelProp(ctx, "moon", 10, 6, frame, false, ms);
      drawPixelProp(ctx, "pyramid", W * 0.26, H - (isMobM ? 56 : 72), frame, false, ms);
      drawPixelProp(ctx, "jukebox", W - (isMobM ? 62 : 85), H - (isMobM ? 74 : 96), frame, true, ms);
      drawPixelProp(ctx, "heart", W * 0.72, 12 + Math.sin(elapsed * 0.005) * 5, frame, false, ms);

      const gx = (elapsed * 0.09) % (W - 50);
      drawAnimatedPixelGlove(ctx, gx, H - (isMobM ? 56 : 74) + (frame % 2 === 0 ? -3 : 0), frame, ms);

      drawPixelZombie(ctx, W * 0.12, H - (isMobM ? 68 : 88), frame, "#7f1d1d", ms);
      drawAnimatedMJ(ctx, W * 0.36, H - (isMobM ? 78 : 100), frame % 2 === 0 ? "guitar1" : "guitar2", "#dc2626", "#09090b", "#f8fafc", mjS, 1);
      drawAnimatedMJ(ctx, W - (isMobM ? 115 : 155), H - (isMobM ? 78 : 100), "lean", "#f8fafc", "#f8fafc", "#38bdf8", mjS, 1);
      const jy = H - (isMobM ? 78 : 100) - Math.abs(Math.sin(elapsed * 0.006)) * (isMobM ? 16 : 24);
      drawAnimatedMJ(ctx, W * 0.55, jy, Math.sin(elapsed * 0.006) > 0.5 ? "jump" : "kick", "#111115", "#09090b", "#facc15", mjS, 1);

      mashupRaf = requestAnimationFrame(loop);
    }
    mashupRaf = requestAnimationFrame(loop);
  }

  // ==========================================================================
  // NIVEL 12: HISTORIA ROMÁNTICA DE 30 SEGUNDOS ("AMOR A PRIMERA VISTA")
  // ==========================================================================
  // Bubbles: el icónico chimpancé de Michael Jackson en pixel-art con contorno 1px
  function drawAnimatedBubbles(ctx, x, y, pose, scale = 2.6, facing = -1) {
    const pixelScale = scale * 0.86;
    ctx.save();
    if (facing < 0) {
      ctx.translate(Math.round(x + 42 * pixelScale), 0);
      ctx.scale(-1, 1);
      x = 0;
    }

    drawOutlinedSprite(ctx, 42, 50, x, y, pixelScale, (c) => {
      let bodyY = 4;
      let lArm = [11, 29], rArm = [31, 29];
      let lFoot = [16, 45], rFoot = [26, 45];
      let tailY = 30;

      if (pose === "walk1") {
        lArm = [9, 26]; rArm = [33, 32];
        lFoot = [13, 45]; rFoot = [28, 44];
      } else if (pose === "walk2") {
        lArm = [9, 32]; rArm = [33, 26];
        lFoot = [19, 44]; rFoot = [23, 45];
      } else if (pose === "dance1") {
        bodyY = 1; tailY = 26;
        lArm = [7, 19]; rArm = [35, 25];
        lFoot = [14, 44]; rFoot = [27, 45];
      } else if (pose === "dance2") {
        bodyY = 3; tailY = 32;
        lArm = [7, 25]; rArm = [35, 19];
        lFoot = [17, 45]; rFoot = [26, 44];
      } else if (pose === "happy") {
        bodyY = 0; tailY = 25;
        lArm = [9, 14]; rArm = [33, 14];
      }

      const cx = 21;
      const topY = 12 + bodyY;

      // Cola rizada de mono
      pxLine(c, cx - 5, tailY + bodyY, cx - 12, tailY - 4 + bodyY, 3, "#78350f");
      pxLine(c, cx - 12, tailY - 4 + bodyY, cx - 10, tailY - 8 + bodyY, 2, "#78350f");

      // Piernas marrones + zapatitos blancos/negros
      pxLine(c, 17, 34 + bodyY, lFoot[0], lFoot[1] - 2, 3, "#78350f");
      pxLine(c, 25, 34 + bodyY, rFoot[0], rFoot[1] - 2, 3, "#78350f");
      c.fillStyle = "#f8fafc"; c.fillRect(lFoot[0] - 2, lFoot[1] - 1, 5, 3);
      c.fillStyle = "#f8fafc"; c.fillRect(rFoot[0] - 2, rFoot[1] - 1, 5, 3);

      // Chaqueta roja icónica de Bubbles estilo Thriller / Bad + peto azul
      c.fillStyle = "#dc2626"; c.fillRect(cx - 7, topY + 11, 14, 13);
      c.fillStyle = "#991b1b"; c.fillRect(cx - 7, topY + 11, 3, 13);
      c.fillStyle = "#facc15"; c.fillRect(cx - 7, topY + 21, 14, 2);

      // Brazos marrones con manitas claras
      pxLine(c, cx - 6, topY + 13, lArm[0], lArm[1], 3, "#78350f");
      c.fillStyle = "#d99b78"; c.fillRect(lArm[0] - 1, lArm[1] - 1, 3, 3);
      pxLine(c, cx + 6, topY + 13, rArm[0], rArm[1], 3, "#78350f");
      c.fillStyle = "#d99b78"; c.fillRect(rArm[0] - 1, rArm[1] - 1, 3, 3);

      // Orejas grandes redondas de Bubbles
      pxCircle(c, cx - 7, topY + 2, 3, "#d99b78");
      pxCircle(c, cx + 7, topY + 2, 3, "#d99b78");

      // Cabeza pelaje marrón + cara clara + ojos expresivos + sonrisa
      pxCircle(c, cx, topY + 2, 6, "#78350f");
      pxCircle(c, cx, topY + 4, 4, "#d99b78");
      c.fillStyle = "#09090b"; c.fillRect(cx - 3, topY + 1, 2, 2); c.fillRect(cx + 1, topY + 1, 2, 2);
      c.fillStyle = "#ffffff"; c.fillRect(cx - 3, topY + 1, 1, 1); c.fillRect(cx + 1, topY + 1, 1, 1);
      c.fillStyle = "#7c2d12"; c.fillRect(cx - 2, topY + 5, 4, 1);
    });

    ctx.restore();
  }

  let encoreStoryRaf = null;
  let happyBoxClicks = 0;
  const HAPPY_BOX_REQUIRED = 5;

  function showEncoreHappyBox() {
    if (encoreStoryRaf) cancelAnimationFrame(encoreStoryRaf);
    encoreStoryRaf = null;
    document.getElementById("encore-story-stage")?.classList.add("hidden");
    document.getElementById("encore-letter-container")?.classList.add("hidden");
    const boxStage = document.getElementById("encore-happy-box-stage");
    if (boxStage) boxStage.classList.remove("hidden");

    happyBoxClicks = 0;
    const svg = document.getElementById("happy-box-svg");
    const lid = document.getElementById("happy-box-lid");
    if (svg) svg.classList.remove("happy-box-open", "happy-box-shake");
    if (lid) lid.style.transform = "";
    const hint = document.getElementById("happy-box-hint");
    if (hint) hint.textContent = "Necesita varios toques mágicos para liberar la sorpresa (0 / 5)";
    const prog = document.getElementById("happy-box-progress");
    if (prog) prog.style.width = "0%";
  }

  function handleHappyBoxClick() {
    if (happyBoxClicks >= HAPPY_BOX_REQUIRED) return;
    happyBoxClicks += 1;

    const svg = document.getElementById("happy-box-svg");
    const lid = document.getElementById("happy-box-lid");
    const hint = document.getElementById("happy-box-hint");
    const prog = document.getElementById("happy-box-progress");

    if (prog) prog.style.width = ((happyBoxClicks / HAPPY_BOX_REQUIRED) * 100) + "%";
    if (lid) lid.style.transform = `rotate(${-happyBoxClicks * 6}deg) translateY(${-happyBoxClicks * 3}px)`;

    playShortTone(380 + happyBoxClicks * 95, 580 + happyBoxClicks * 110, "triangle", 0.18);

    if (svg) {
      svg.classList.remove("happy-box-shake");
      void svg.offsetWidth;
      svg.classList.add("happy-box-shake");
    }

    if (window.confetti) {
      window.confetti({
        particleCount: 18 + happyBoxClicks * 8,
        spread: 55,
        origin: { y: 0.65 },
        colors: ["#facc15", "#ef4444", "#ffffff"]
      });
    }

    if (happyBoxClicks < HAPPY_BOX_REQUIRED) {
      const msgs = [
        "¡Algo brilla adentro...! (1 / 5)",
        "¡Sigue tocando, ya casi cede la tapa! (2 / 5)",
        "¡Se escuchan aplausos del estadio! (3 / 5)",
        "¡Un toque más para abrir la Cajita VIP! (4 / 5)"
      ];
      if (hint) hint.textContent = msgs[happyBoxClicks - 1];
    } else {
      if (hint) hint.textContent = "✨ ¡SORPRESA LIBERADA! (5 / 5)";
      if (svg) svg.classList.add("happy-box-open");
      setTimeout(revealEncoreLetter, 650);
    }
  }

  function revealEncoreLetter() {
    if (encoreStoryRaf) cancelAnimationFrame(encoreStoryRaf);
    encoreStoryRaf = null;
    document.getElementById("encore-story-stage")?.classList.add("hidden");
    document.getElementById("encore-happy-box-stage")?.classList.add("hidden");
    const letter = document.getElementById("encore-letter-container");
    if (letter) {
      letter.classList.remove("hidden", "letter-emerge");
      void letter.offsetWidth;
      letter.classList.add("letter-emerge");
    }
    playApplauseSound();
    if (window.confetti) {
      window.confetti({
        particleCount: 160,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#f9e27d", "#d4af37", "#ffffff", "#00d2ff"],
      });
    }
  }

  function playEncoreRomanticStory() {
    const storyStage = document.getElementById("encore-story-stage");
    const letter = document.getElementById("encore-letter-container");
    const canvas = document.getElementById("encore-story-canvas");
    if (!storyStage || !canvas) return;

    storyStage.classList.remove("hidden");
    if (letter) letter.classList.add("hidden");
    document.getElementById("encore-happy-box-stage")?.classList.add("hidden");

    canvas.width = canvas.clientWidth || 720;
    const isMobE = canvas.width < 520;
    canvas.height = isMobE ? 224 : 300;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (encoreStoryRaf) cancelAnimationFrame(encoreStoryRaf);

    const TOTAL_MS = 30000;
    const startTime = performance.now();
    const stars = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 73) % (canvas.width - 20) + 10,
      y: 14 + ((i * 37) % 120),
      phase: i * 0.7
    }));
    const particles = [];
    let lastAct = -1;

    const captions = [
      '"Desde el primer segundo en que te vi, el estadio entero se quedó en silencio..."',
      '"No hicieron falta mil palabras; bastó tu sonrisa para cambiar mi mundo."',
      '"Contigo, cada día se siente como vivir mi canción favorita en primera fila."',
      '"Feliz 18 de diciembre, Andri. Te amo para siempre... ¡y te amo tanto como Michael a Bubbles!"'
    ];

    function loop(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / TOTAL_MS);
      const W = canvas.width, H = canvas.height;
      const floorY = H - 36;
      const frame = Math.floor(elapsed / 200);

      document.getElementById("encore-story-timer").textContent = String(Math.min(30, Math.floor(elapsed / 1000))).padStart(2, "0") + "s / 30s";
      document.getElementById("encore-story-bar").style.width = (t * 100) + "%";

      ctx.clearRect(0, 0, W, H);

      stars.forEach((st) => {
        ctx.fillStyle = Math.sin(elapsed * 0.004 + st.phase) > 0 ? "#fef08a" : "#94a3b8";
        ctx.fillRect(st.x, st.y, 3, 3);
      });
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, floorY, W, 36);
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(0, floorY, W, 2);

      ctx.fillStyle = "#334155"; ctx.fillRect(38, floorY - 135, 6, 135);
      ctx.fillStyle = "#38bdf8"; ctx.fillRect(30, floorY - 148, 22, 14);

      const act = t < 0.24 ? 0 : t < 0.48 ? 1 : t < 0.76 ? 2 : 3;
      if (act !== lastAct) {
        lastAct = act;
        document.getElementById("encore-story-caption").textContent = captions[act];
        if (act === 1) playShortTone(523, 784, "sine", 0.25);
        if (act === 2) playShortTone(587, 880, "sine", 0.3);
        if (act === 3) {
          playShortTone(659, 1046, "triangle", 0.4);
          spawnPixelBurst(particles, W / 2, 85, ["#facc15", "#22d3ee", "#f472b6", "#ffffff"], 32, 8);
        }
      }

      const eS = isMobE ? 1.85 : 2.5;
      const charH = isMobE ? 80 : 108;
      const mjY = floorY - charH;
      const andriY = floorY - charH;

      if (act === 0) {
        const p = t / 0.24;
        const mjX = lerp(45, W * 0.28, Math.min(1, p * 1.3));
        const aX = lerp(W - 120, W * 0.64, Math.min(1, p * 1.3));
        ctx.fillStyle = "rgba(253, 230, 138, 0.1)";
        ctx.beginPath(); ctx.moveTo(W * 0.68, 0); ctx.lineTo(aX - 20, floorY); ctx.lineTo(aX + 100, floorY); ctx.closePath(); ctx.fill();

        drawAnimatedMJ(ctx, mjX, mjY, p < 0.75 ? (frame % 2 === 0 ? "walk1" : "walk2") : "point", "#111115", "#09090b", "#facc15", eS, 1);
        drawAnimatedBubbles(ctx, aX, andriY, p < 0.75 ? (frame % 2 === 0 ? "walk1" : "walk2") : "happy", eS, -1);
        if (p > 0.75) {
          drawPixelProp(ctx, "heart", mjX + 55, mjY - 50, frame, false, 1.5);
        }
      } else if (act === 1) {
        const p = (t - 0.24) / 0.24;
        const mjX = lerp(W * 0.28, W * 0.48, Math.min(1, p * 1.2));
        const aX = W * 0.64;
        drawAnimatedMJ(ctx, mjX, mjY, p < 0.6 ? (frame % 2 === 0 ? "walk1" : "walk2") : "point", "#111115", "#09090b", "#facc15", eS, 1);
        drawAnimatedBubbles(ctx, aX, andriY, p > 0.65 ? "happy" : "dance1", eS, -1);
        if (p > 0.45) {
          drawPixelProp(ctx, "heart", lerp(mjX + 60, aX - 18, Math.min(1, (p - 0.45) / 0.4)), mjY + 10, frame, false, 1.5);
        }
      } else if (act === 2) {
        const p = (t - 0.48) / 0.28;
        drawPixelProp(ctx, "moon", W / 2 - 36, lerp(60, 14, Math.min(1, p * 2)), frame, false, 2);
        const sway = Math.sin(p * Math.PI * 3) * 70;
        const mjX = clamp(W * 0.44 + sway, 30, W - 180);
        const aX = mjX + 75;
        const mjPose = frame % 2 === 0 ? "walk1" : "kick";
        const aPose = frame % 2 === 0 ? "dance1" : "dance2";
        drawAnimatedMJ(ctx, mjX, mjY, mjPose, "#111115", "#09090b", "#facc15", eS, 1);
        drawAnimatedBubbles(ctx, aX, andriY, aPose, eS, -1);
        if (Math.floor(elapsed / 900) > Math.floor((elapsed - 20) / 900)) {
          spawnPixelBurst(particles, mjX + 65, mjY + 20, ["#facc15", "#22d3ee", "#f472b6"], 12, 5);
        }
      } else {
        drawPixelProp(ctx, "moon", W / 2 - 36, 14, frame, false, 2);
        drawAnimatedMJ(ctx, W / 2 - 68, mjY, "jump", "#111115", "#09090b", "#facc15", eS, 1);
        drawAnimatedBubbles(ctx, W / 2 + 6, andriY, "happy", eS, -1);
        drawPixelProp(ctx, "heart", W / 2 - 22, mjY - 52, frame, false, 1.6);
        if (Math.floor(elapsed / 1200) > Math.floor((elapsed - 20) / 1200)) {
          spawnPixelBurst(particles, 90 + Math.random() * (W - 180), 40 + Math.random() * 80, ["#facc15", "#22d3ee", "#f472b6", "#ffffff"], 20, 7);
        }
      }

      updateAndDrawParticles(ctx, particles, 0.22);

      if (elapsed >= TOTAL_MS) {
        showEncoreHappyBox();
        return;
      }
      encoreStoryRaf = requestAnimationFrame(loop);
    }

    encoreStoryRaf = requestAnimationFrame(loop);
  }

// ==========================================================================
// EASTER EGGS GLOBALES
// ==========================================================================
function initEasterEggs() {
  const glove = document.getElementById("glove-cursor");
  let lastSparkle = 0;

  const spawnSparkle = (x, y, size = 6) => {
    const dot = document.createElement("div");
    dot.className = "sparkle-particle";
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.background = Math.random() > 0.4 ? "#ffffff" : "#f9e27d";
    dot.style.boxShadow = "0 0 8px #ffffff";
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 650);
  };

  window.addEventListener("mousemove", (e) => {
    glove.style.left = `${e.clientX}px`;
    glove.style.top = `${e.clientY}px`;
    const now = Date.now();
    if (now - lastSparkle > 45) {
      lastSparkle = now;
      spawnSparkle(e.clientX + 6, e.clientY + 6, 5);
    }
  });

  window.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (!t) return;
    for (let i = 0; i < 4; i++) {
      spawnSparkle(t.clientX + (Math.random() * 24 - 12), t.clientY + (Math.random() * 24 - 12), 7);
    }
  }, { passive: true });

  const walker = document.getElementById("moonwalk-walker");
  walker.addEventListener("click", () => {
    if (walker.classList.contains("is-moonwalking")) return;
    playIkIkSound();
    walker.classList.add("is-moonwalking");
    setTimeout(() => walker.classList.remove("is-moonwalking"), 3450);
  });

  const fedoraBtn = document.getElementById("fedora-tilt-btn");
  const stageCard = document.getElementById("song-stage-card");
  fedoraBtn.addEventListener("click", () => {
    const target = stageCard.offsetParent ? stageCard : document.getElementById("hero-tilt-card");
    target.style.transition = "transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)";
    target.style.transform = "rotate(45deg)";
    setTimeout(() => {
      target.style.transform = "";
    }, 3000);
  });

  const handleThrillerTrigger = () => {
    state.thrillerClicks += 1;
    clearTimeout(state.thrillerTimer);
    state.thrillerTimer = setTimeout(() => {
      state.thrillerClicks = 0;
    }, 900);

    if (state.thrillerClicks >= 3) {
      state.thrillerClicks = 0;
      document.body.classList.add("thriller-mode");
      showToast("🧟 ¡Cuidado! Un año más viejo... ¡pero igual de legendario!", 5500);
      setTimeout(() => document.body.classList.remove("thriller-mode"), 6000);
    }
  };

  document.getElementById("header-tour-date").addEventListener("click", handleThrillerTrigger);
  document.getElementById("header-tour-logo").addEventListener("click", handleThrillerTrigger);
}

document.addEventListener("DOMContentLoaded", () => {
  initStageEntrance();
  initAudioAndNav();
  initGallery();
  initEncore();
  initEasterEggs();
  if (window.lucide) window.lucide.createIcons();
});
}) ();
