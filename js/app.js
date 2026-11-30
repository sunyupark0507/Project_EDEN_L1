/* Project_EDEN_L1 — Side-Tab Archive Engine, Dropdowns, Accordions & Optimized Lazy Loading */
(function () {
  "use strict";

  const ARCHIVE = window.EDEN_ARCHIVE;
  if (!ARCHIVE) return;

  const TOTAL_CUTS = ARCHIVE.cuts.length;

  const TAB_META = {
    overview: "01 / OVERVIEW",
    lore: "02 / LORE & STORY",
    archive: "03 / FILM & ARCHIVE",
    characters: "04 / CHARACTERS",
    process: "05 / PROCESS"
  };

  const state = {
    activeTab: "overview",
    coverIndex: 0,
    activeCutIndex: 0,
    lightboxCutIndex: 0,
    hasVideoStarted: false,
    spiralMounted: false,
    gridMounted: false
  };

  /* ------------------------------------------------------------------------
     01. Top Directory Dropdown Menu
     ------------------------------------------------------------------------ */
  const headerDropdownWrap = document.getElementById("headerDropdownWrap");
  const openMenuBtn = document.getElementById("openMenuBtn");
  const headerDropdownMenu = document.getElementById("headerDropdownMenu");
  const headerActiveCrumb = document.getElementById("headerActiveCrumb");
  const jumpWorkBtn = document.getElementById("jumpWorkBtn");

  function setDropdownOpen(isOpen) {
    if (!headerDropdownMenu || !openMenuBtn) return;
    headerDropdownMenu.classList.toggle("is-open", isOpen);
    headerDropdownMenu.setAttribute("aria-hidden", String(!isOpen));
    openMenuBtn.setAttribute("aria-expanded", String(isOpen));
  }

  openMenuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isCurrentlyOpen = headerDropdownMenu?.classList.contains("is-open");
    setDropdownOpen(!isCurrentlyOpen);
  });

  document.addEventListener("click", (e) => {
    if (headerDropdownWrap && !headerDropdownWrap.contains(e.target)) {
      setDropdownOpen(false);
    }
  });

  /* ------------------------------------------------------------------------
     02. Scroll Navigation, Floating Index Scroll-Spy & Sub-Tab Switching
     ------------------------------------------------------------------------ */
  const sideTabs = Array.from(document.querySelectorAll(".floating-index .side-tab"));
  const sections = Array.from(document.querySelectorAll(".eden-section[data-section]"));
  const dropdownItems = Array.from(document.querySelectorAll(".dropdown-item"));
  const scrollProgressBar = document.getElementById("scrollProgressBar");
  const scrollProgressPct = document.getElementById("scrollProgressPct");
  const video = document.getElementById("mainFilmVideo");

  function switchLoreSubtab(subId) {
    document.querySelectorAll("[data-lore-subtab]").forEach((btn) => {
      const match = btn.dataset.loreSubtab === subId;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    const wv = document.getElementById("lore-worldview");
    const syn = document.getElementById("lore-synopsis");
    if (wv) {
      wv.hidden = subId !== "worldview";
      wv.classList.toggle("is-active", subId === "worldview");
    }
    if (syn) {
      syn.hidden = subId !== "synopsis";
      syn.classList.toggle("is-active", subId === "synopsis");
    }
  }

  function switchArchiveSubtab(subId) {
    document.querySelectorAll("[data-archive-subtab]").forEach((btn) => {
      const match = btn.dataset.archiveSubtab === subId;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    ["film", "spiral", "grid"].forEach((id) => {
      const panel = document.getElementById(`archive-${id}`);
      if (panel) {
        panel.hidden = id !== subId;
        panel.classList.toggle("is-active", id === subId);
      }
    });

    if (subId === "spiral") {
      mountSpiralIfNeeded();
      updateSpiralTransforms();
    } else if (subId === "grid") {
      mountGridIfNeeded();
    }
    if (subId !== "film" && video && !video.paused) {
      video.pause();
    }
  }

  function switchCharSubtab(subId) {
    document.querySelectorAll("[data-char-subtab]").forEach((btn) => {
      const match = btn.dataset.charSubtab === subId;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    const luna = document.getElementById("char-luna");
    const toto = document.getElementById("char-toto");
    if (luna) {
      luna.hidden = subId !== "luna";
      luna.classList.toggle("is-active", subId === "luna");
    }
    if (toto) {
      toto.hidden = subId !== "toto";
      toto.classList.toggle("is-active", subId === "toto");
    }
  }

  function setActiveIndexUI(sectionId) {
    if (!TAB_META[sectionId]) return;
    state.activeTab = sectionId;

    sideTabs.forEach((btn) => {
      const active = btn.dataset.navTab === sectionId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "true" : "false");
    });

    dropdownItems.forEach((item) => {
      item.classList.toggle("is-active", item.dataset.navTab === sectionId);
    });

    if (headerActiveCrumb) {
      headerActiveCrumb.textContent = TAB_META[sectionId];
    }
  }

  function switchMainTab(tabId, subtabId, shouldScroll = true) {
    if (!TAB_META[tabId]) tabId = "overview";

    if (subtabId) {
      if (tabId === "lore") switchLoreSubtab(subtabId);
      if (tabId === "archive") switchArchiveSubtab(subtabId);
      if (tabId === "characters") switchCharSubtab(subtabId);
    }

    setActiveIndexUI(tabId);
    setDropdownOpen(false);

    if (shouldScroll) {
      const target = document.getElementById(`panel-${tabId}`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (window.location.hash !== `#${tabId}`) {
        history.replaceState(null, "", `#${tabId}`);
      }
    }
  }

  function updateScrollSpy() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (window.scrollY / maxScroll) * 100));

    if (scrollProgressBar) {
      scrollProgressBar.style.height = `calc(${pct.toFixed(1)}% - 12px)`;
    }
    if (scrollProgressPct) {
      scrollProgressPct.textContent = `${Math.round(pct)}%`;
    }

    const probeY = window.scrollY + window.innerHeight * 0.34;
    let current = sections[0]?.dataset.section || "overview";
    for (const sec of sections) {
      const top = sec.getBoundingClientRect().top + window.scrollY;
      if (top <= probeY) {
        current = sec.dataset.section;
      }
    }
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 24 && sections.length) {
      current = sections[sections.length - 1].dataset.section;
    }

    if (current !== state.activeTab) {
      setActiveIndexUI(current);
    }
  }

  let spyRaf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (spyRaf) return;
      spyRaf = requestAnimationFrame(() => {
        spyRaf = 0;
        updateScrollSpy();
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", updateScrollSpy, { passive: true });
  updateScrollSpy();

  document.querySelectorAll("[data-nav-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      switchMainTab(el.dataset.navTab, el.dataset.subtab || null, true);
    });
  });

  document.querySelectorAll("[data-lore-subtab]").forEach((btn) => {
    btn.addEventListener("click", () => switchLoreSubtab(btn.dataset.loreSubtab));
  });

  document.querySelectorAll("[data-archive-subtab]").forEach((btn) => {
    btn.addEventListener("click", () => switchArchiveSubtab(btn.dataset.archiveSubtab));
  });

  document.querySelectorAll("[data-archive-subtab-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchArchiveSubtab(btn.dataset.archiveSubtabJump));
  });

  document.querySelectorAll("[data-char-subtab]").forEach((btn) => {
    btn.addEventListener("click", () => switchCharSubtab(btn.dataset.charSubtab));
  });

  window.addEventListener("hashchange", () => {
    const hashTab = window.location.hash.replace("#", "");
    if (TAB_META[hashTab]) {
      switchMainTab(hashTab, null, true);
    }
  });

  /* ------------------------------------------------------------------------
     03. Cover Slideshow (Lazy-loads non-first slides on demand)
     ------------------------------------------------------------------------ */
  const coverSlides = Array.from(document.querySelectorAll(".cover-slide"));
  const slideDots = Array.from(document.querySelectorAll(".slide-dot"));

  function showCoverSlide(idx) {
    state.coverIndex = (idx + coverSlides.length) % coverSlides.length;
    coverSlides.forEach((img, i) => {
      if (i === state.coverIndex && !img.src && img.dataset.src) {
        img.src = img.dataset.src;
      }
      img.classList.toggle("is-active", i === state.coverIndex);
    });
    slideDots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === state.coverIndex);
    });
  }

  slideDots.forEach((dot) => {
    dot.addEventListener("click", () => showCoverSlide(Number(dot.dataset.slideIdx || 0)));
  });

  if (coverSlides.length > 1) {
    setInterval(() => {
      if (state.activeTab === "overview") {
        showCoverSlide(state.coverIndex + 1);
      }
    }, 5400);
  }

  /* ------------------------------------------------------------------------
     04. Populate Lore & Story Dropdown Accordions + Character Personality
     ------------------------------------------------------------------------ */
  const worldviewAccordion = document.getElementById("worldviewAccordion");
  const synopsisAccordion = document.getElementById("synopsisAccordion");
  const synopsisPreviewImg = document.getElementById("synopsisPreviewImg");
  const synopsisPreviewCode = document.getElementById("synopsisPreviewCode");
  const synopsisPreviewCaption = document.getElementById("synopsisPreviewCaption");
  const lunaPersonalityText = document.getElementById("lunaPersonalityText");

  if (worldviewAccordion && ARCHIVE.worldviewChapters) {
    worldviewAccordion.innerHTML = ARCHIVE.worldviewChapters
      .map((ch, idx) => {
        const paras = ch.paragraphs.map((p) => `<p>${p}</p>`).join("");
        const purposesHtml = ch.purposes
          ? `<div class="purpose-list">${ch.purposes
              .map(
                (item) => `
                <div class="purpose-row">
                  <span class="accent-micro">${item.num}</span>
                  <div>
                    <strong>${item.title}</strong>
                    <p>${item.desc}</p>
                  </div>
                </div>`
              )
              .join("")}</div>`
          : "";
        return `
          <details class="eden-accordion" ${idx === 0 ? "open" : ""}>
            <summary class="eden-accordion__summary">
              <span class="accent-micro">${ch.code}</span>
              <span class="eden-accordion__title">${ch.title}</span>
              <span class="eden-accordion__sub">${ch.summary}</span>
              <span class="eden-accordion__icon" aria-hidden="true"></span>
            </summary>
            <div class="eden-accordion__body">
              ${paras}
              ${purposesHtml}
            </div>
          </details>
        `;
      })
      .join("");
  }

  if (synopsisAccordion && ARCHIVE.storyChapters) {
    synopsisAccordion.innerHTML = ARCHIVE.storyChapters
      .map((act, idx) => {
        const paras = act.paragraphs.map((p) => `<p>${p}</p>`).join("");
        return `
          <details class="eden-accordion" data-act-idx="${idx}" ${idx === 0 ? "open" : ""}>
            <summary class="eden-accordion__summary">
              <span class="accent-micro">${act.code}</span>
              <span class="eden-accordion__title">${act.title}</span>
              <span class="eden-accordion__sub">${act.summary}</span>
              <span class="eden-accordion__icon" aria-hidden="true"></span>
            </summary>
            <div class="eden-accordion__body">
              ${paras}
              <button type="button" class="story-cut-link-btn" data-open-cut="${act.cutIndex}">
                관련 스토리보드 컷 크게 보기 ↗
              </button>
            </div>
          </details>
        `;
      })
      .join("");

    synopsisAccordion.querySelectorAll("details[data-act-idx]").forEach((det) => {
      det.addEventListener("toggle", () => {
        if (!det.open) return;
        const act = ARCHIVE.storyChapters[Number(det.dataset.actIdx)];
        if (!act) return;
        if (synopsisPreviewImg) synopsisPreviewImg.src = act.img;
        if (synopsisPreviewCode) synopsisPreviewCode.textContent = `${act.code} // KEY SCENE`;
        if (synopsisPreviewCaption) synopsisPreviewCaption.textContent = act.summary;
      });
    });
  }

  // Smooth Height & Fade Animation for all .eden-accordion (<details>)
  const accordionAnims = new WeakMap();

  function animateAccordion(details, shouldOpen) {
    const summary = details.querySelector(":scope > summary");
    const body = details.querySelector(":scope > .eden-accordion__body");
    if (!summary || !body) {
      details.open = shouldOpen;
      return;
    }

    const prev = accordionAnims.get(details);
    if (prev) {
      prev.heightAnim?.cancel();
      prev.bodyAnim?.cancel();
    }

    const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
    const startHeight = details.getBoundingClientRect().height;
    const borderY = details.offsetHeight - details.clientHeight;

    if (shouldOpen) {
      details.classList.remove("is-closing");
      details.open = true;
      const endHeight = details.getBoundingClientRect().height;

      const heightAnim = details.animate(
        [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
        { duration: 380, easing: ease }
      );
      const bodyAnim = body.animate(
        [
          { opacity: 0, transform: "translateY(-8px)" },
          { opacity: 1, transform: "translateY(0)" }
        ],
        { duration: 340, easing: ease }
      );

      accordionAnims.set(details, { heightAnim, bodyAnim });
      heightAnim.onfinish = () => {
        details.style.height = "";
        accordionAnims.delete(details);
      };
    } else {
      details.classList.add("is-closing");
      const endHeight = summary.getBoundingClientRect().height + borderY;

      const heightAnim = details.animate(
        [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
        { duration: 310, easing: ease }
      );
      const bodyAnim = body.animate(
        [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 0, transform: "translateY(-6px)" }
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" }
      );

      accordionAnims.set(details, { heightAnim, bodyAnim });
      heightAnim.onfinish = () => {
        details.open = false;
        details.classList.remove("is-closing");
        details.style.height = "";
        bodyAnim.cancel();
        accordionAnims.delete(details);
      };
    }
  }

  document.addEventListener("click", (e) => {
    const summary = e.target.closest("details.eden-accordion > summary");
    if (!summary) return;
    e.preventDefault();
    const details = summary.parentElement;
    const isCurrentlyOpen = details.open && !details.classList.contains("is-closing");
    animateAccordion(details, !isCurrentlyOpen);
  });

  // Toggle All Accordions Button (with smooth animation)
  document.querySelectorAll("[data-toggle-all]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const container = document.querySelector(btn.dataset.toggleAll);
      if (!container) return;
      const items = Array.from(container.querySelectorAll("details.eden-accordion"));
      const anyClosed = items.some((d) => !d.open || d.classList.contains("is-closing"));
      items.forEach((d) => {
        const currentlyOpen = d.open && !d.classList.contains("is-closing");
        if (currentlyOpen !== anyClosed) {
          animateAccordion(d, anyClosed);
        }
      });
      btn.textContent = anyClosed ? "모두 접기" : "모두 펼치기";
    });
  });

  if (lunaPersonalityText && ARCHIVE.characters?.luna?.personality) {
    lunaPersonalityText.textContent = ARCHIVE.characters.luna.personality;
  }

  /* ------------------------------------------------------------------------
     05. Full Flow Film Player
     ------------------------------------------------------------------------ */
  const videoOverlayPlayBtn = document.getElementById("videoOverlayPlayBtn");
  const vPlayPauseBtn = document.getElementById("vPlayPauseBtn");
  const vMuteBtn = document.getElementById("vMuteBtn");
  const vTimecode = document.getElementById("vTimecode");
  const vScrubber = document.getElementById("vScrubber");
  const vFullscreenBtn = document.getElementById("vFullscreenBtn");
  const videoHudMemory = document.getElementById("videoHudMemory");
  const videoHudTitle = document.getElementById("videoHudTitle");

  function formatSec(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function syncVideoUI() {
    if (!video) return;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 85.08;
    const cur = video.currentTime || 0;
    const ratio = cur / dur;

    if (vTimecode) vTimecode.textContent = `${formatSec(cur)} / ${formatSec(dur)}`;
    if (vScrubber) vScrubber.value = String(Math.round(ratio * 1000));
    if (vPlayPauseBtn) vPlayPauseBtn.textContent = video.paused ? "PLAY" : "PAUSE";
    if (videoOverlayPlayBtn) {
      videoOverlayPlayBtn.classList.toggle("is-hidden", state.hasVideoStarted || !video.paused);
    }

    let matchedCut = ARCHIVE.cuts[0];
    for (const cut of ARCHIVE.cuts) {
      if (ratio >= cut.videoRatio) matchedCut = cut;
    }
    if (matchedCut) {
      if (videoHudMemory) videoHudMemory.textContent = `MEMORY: 0${matchedCut.sceneId} // CUT ${matchedCut.code}`;
      if (videoHudTitle) videoHudTitle.textContent = matchedCut.title;
    }
  }

  function togglePlay() {
    if (!video) return;
    state.hasVideoStarted = true;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    syncVideoUI();
  }

  function seekFilmRatio(ratio) {
    if (!video) return;
    switchMainTab("archive", "film");
    state.hasVideoStarted = true;

    const applySeek = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 85.08;
      video.currentTime = Math.max(0, Math.min(dur - 0.5, dur * ratio));
      video.play().catch(() => {});
      syncVideoUI();
    };

    if (video.readyState >= 1) {
      applySeek();
    } else {
      video.addEventListener("loadedmetadata", applySeek, { once: true });
      video.load();
    }
  }

  video?.addEventListener("loadedmetadata", syncVideoUI);
  video?.addEventListener("timeupdate", syncVideoUI);
  video?.addEventListener("play", () => {
    state.hasVideoStarted = true;
    syncVideoUI();
  });
  video?.addEventListener("pause", syncVideoUI);
  video?.addEventListener("click", togglePlay);
  videoOverlayPlayBtn?.addEventListener("click", togglePlay);
  vPlayPauseBtn?.addEventListener("click", togglePlay);

  vMuteBtn?.addEventListener("click", () => {
    if (!video) return;
    video.muted = !video.muted;
    vMuteBtn.textContent = video.muted ? "SOUND : OFF" : "SOUND : ON";
  });

  vScrubber?.addEventListener("input", () => {
    if (!video) return;
    state.hasVideoStarted = true;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 85.08;
    video.currentTime = (Number(vScrubber.value) / 1000) * dur;
    syncVideoUI();
  });

  vFullscreenBtn?.addEventListener("click", () => {
    const stage = document.querySelector(".concept-video-stage");
    if (stage?.requestFullscreen) stage.requestFullscreen().catch(() => {});
  });

  jumpWorkBtn?.addEventListener("click", () => seekFilmRatio(0));
  document.getElementById("heroWatchFilmLink")?.addEventListener("click", () => seekFilmRatio(0));
  document.getElementById("footerReplayBtn")?.addEventListener("click", () => seekFilmRatio(0));

  /* ------------------------------------------------------------------------
     06. 8 Memory Cards + Lazy-Mounted 2.5D Spiral & 21 Grid Matrix
     ------------------------------------------------------------------------ */
  const memoryStrip8 = document.getElementById("memoryStrip8");
  const sceneSelectDropdown = document.getElementById("sceneSelectDropdown");
  const gridFilterDropdown = document.getElementById("gridFilterDropdown");
  const gridCountLabel = document.getElementById("gridCountLabel");
  const spiralViewport = document.getElementById("spiralViewport");
  const spiralCardsLayer = document.getElementById("spiralCardsLayer");
  const spiralTrackPath = document.getElementById("spiralTrackPath");
  const spiralScrubber = document.getElementById("spiralScrubber");
  const spiralStepIndicator = document.getElementById("spiralStepIndicator");
  const spiralPrevBtn = document.getElementById("spiralPrevBtn");
  const spiralNextBtn = document.getElementById("spiralNextBtn");
  const cutsMatrix = document.getElementById("cutsMatrix");

  const inspMemoryTag = document.getElementById("inspMemoryTag");
  const inspShotBadge = document.getElementById("inspShotBadge");
  const inspImage = document.getElementById("inspImage");
  const inspSceneTag = document.getElementById("inspSceneTag");
  const inspTitle = document.getElementById("inspTitle");
  const inspDesc = document.getElementById("inspDesc");
  const inspLogNote = document.getElementById("inspLogNote");
  const inspFrameTrigger = document.getElementById("inspFrameTrigger");
  const inspOpenLightboxBtn = document.getElementById("inspOpenLightboxBtn");
  const inspJumpFilmBtn = document.getElementById("inspJumpFilmBtn");

  // 8 Memory Cards (in Film subtab -> jumps to that timecode)
  if (memoryStrip8 && ARCHIVE.memories) {
    memoryStrip8.innerHTML = ARCHIVE.memories
      .map(
        (mem) => `
        <button type="button" class="wf-mem-card ${mem.id === 1 ? "is-active" : ""}" data-mem-id="${mem.id}" data-cut-idx="${mem.cutIndex}">
          <span class="wf-mem-card__corner" aria-hidden="true"></span>
          <span class="wf-mem-card__code">${mem.code}</span>
          <span class="wf-mem-card__title">${mem.title}</span>
        </button>`
      )
      .join("");

    memoryStrip8.querySelectorAll(".wf-mem-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cutIdx = Number(btn.dataset.cutIdx || 0);
        const cut = ARCHIVE.cuts[cutIdx];
        memoryStrip8.querySelectorAll(".wf-mem-card").forEach((b) => b.classList.toggle("is-active", b === btn));
        if (cut) seekFilmRatio(cut.videoRatio);
      });
    });
  }

  // Populate Scene Dropdowns
  if (sceneSelectDropdown && ARCHIVE.scenes) {
    sceneSelectDropdown.innerHTML = ARCHIVE.scenes
      .map((sc) => `<option value="${sc.id}">${sc.label} · ${sc.title}</option>`)
      .join("");
    sceneSelectDropdown.addEventListener("change", () => {
      const sc = ARCHIVE.scenes.find((s) => s.id === Number(sceneSelectDropdown.value));
      if (sc) selectCut(sc.cutIndices[0]);
    });
  }

  if (gridFilterDropdown && ARCHIVE.scenes) {
    ARCHIVE.scenes.forEach((sc) => {
      const opt = document.createElement("option");
      opt.value = String(sc.id);
      opt.textContent = `${sc.label} · ${sc.title} (${sc.cutIndices.length} cuts)`;
      gridFilterDropdown.appendChild(opt);
    });
    gridFilterDropdown.addEventListener("change", () => renderGridCards(gridFilterDropdown.value));
  }

  // SVG guide spiral path
  if (spiralTrackPath) {
    let d = "";
    for (let i = 0; i <= 120; i++) {
      const t = i * 0.14;
      const r = 24 + t * 14.5;
      const x = 300 + Math.cos(t) * r;
      const y = 300 + Math.sin(t) * r;
      d += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1) + " ";
    }
    spiralTrackPath.setAttribute("d", d.trim());
  }

  const spiralCardNodes = [];

  function mountSpiralIfNeeded() {
    if (state.spiralMounted || !spiralCardsLayer) return;
    state.spiralMounted = true;
    ARCHIVE.cuts.forEach((cut, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "spiral-card";
      card.innerHTML = `
        <div class="spiral-card__top">
          <span>MEMORY : ${cut.code}</span>
          <span>${cut.shotType}</span>
        </div>
        <img src="${cut.thumb}" alt="${cut.title}" loading="lazy" decoding="async" />
        <div class="spiral-card__title">${cut.title}</div>
      `;
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.activeCutIndex === idx) {
          openLightbox(idx);
        } else {
          selectCut(idx);
        }
      });
      spiralCardsLayer.appendChild(card);
      spiralCardNodes.push(card);
    });
    selectCut(state.activeCutIndex);
  }

  function renderGridCards(sceneFilter = "all") {
    if (!cutsMatrix) return;
    const filtered =
      sceneFilter === "all"
        ? ARCHIVE.cuts
        : ARCHIVE.cuts.filter((c) => c.sceneId === Number(sceneFilter));

    cutsMatrix.innerHTML = filtered
      .map(
        (cut) => `
        <article class="matrix-card" data-cut-id="${cut.id - 1}">
          <div class="matrix-card__head">
            <span>CUT ${cut.code} / ${TOTAL_CUTS}</span>
            <span>${cut.shotType}</span>
          </div>
          <img src="${cut.thumb}" alt="${cut.title}" loading="lazy" decoding="async" />
          <span class="matrix-card__scene">${cut.sceneName}</span>
          <h4>${cut.title}</h4>
          <p class="matrix-card__desc">${cut.desc}</p>
        </article>`
      )
      .join("");

    cutsMatrix.querySelectorAll(".matrix-card").forEach((el) => {
      el.addEventListener("click", () => openLightbox(Number(el.dataset.cutId)));
    });

    if (gridCountLabel) {
      gridCountLabel.textContent = `SHOWING ${filtered.length} / ${TOTAL_CUTS} CUTS`;
    }
  }

  function mountGridIfNeeded() {
    if (state.gridMounted) return;
    state.gridMounted = true;
    renderGridCards(gridFilterDropdown?.value || "all");
  }

  function updateSpiralTransforms() {
    if (!spiralCardNodes.length) return;
    const active = state.activeCutIndex;
    spiralCardNodes.forEach((card, idx) => {
      const offset = idx - active;
      const absOff = Math.abs(offset);

      if (absOff > 8) {
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        card.style.transform = "translate(-50%, -50%) scale(0.2)";
        card.style.zIndex = "1";
        card.classList.remove("is-active");
        return;
      }

      if (offset === 0) {
        card.style.opacity = "1";
        card.style.pointerEvents = "auto";
        card.style.zIndex = "25";
        card.style.transform = "translate(-50%, -50%) scale(1.3) rotate(0deg)";
        card.classList.add("is-active");
      } else {
        const theta = offset * 0.68;
        const radius = 72 + absOff * 26;
        const tx = Math.sin(theta) * radius * 1.24;
        const ty = (Math.cos(theta) * -0.42 + offset * 0.16) * radius;
        const scale = Math.max(0.42, 0.95 - absOff * 0.085);
        const tilt = Math.max(-16, Math.min(16, offset * 3.4));
        const opacity = Math.max(0.16, 0.9 - absOff * 0.12);

        card.style.opacity = opacity.toFixed(2);
        card.style.pointerEvents = "auto";
        card.style.zIndex = String(20 - absOff);
        card.style.transform = `translate(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px)) scale(${scale.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
        card.classList.remove("is-active");
      }
    });
  }

  function selectCut(index) {
    const clamped = Math.max(0, Math.min(TOTAL_CUTS - 1, index));
    state.activeCutIndex = clamped;
    const cut = ARCHIVE.cuts[clamped];

    if (spiralScrubber) spiralScrubber.value = String(clamped);
    if (spiralStepIndicator) spiralStepIndicator.textContent = `CUT ${cut.code} / ${TOTAL_CUTS}`;
    if (sceneSelectDropdown) sceneSelectDropdown.value = String(cut.sceneId);

    if (inspMemoryTag) inspMemoryTag.textContent = `MEMORY : ${cut.code}`;
    if (inspShotBadge) inspShotBadge.textContent = cut.shotType;
    if (inspImage) {
      inspImage.src = cut.thumb;
      inspImage.alt = cut.title;
    }
    if (inspSceneTag) inspSceneTag.textContent = cut.sceneName;
    if (inspTitle) inspTitle.textContent = cut.title;
    if (inspDesc) inspDesc.textContent = cut.desc;
    if (inspLogNote) inspLogNote.textContent = cut.logNote;

    updateSpiralTransforms();
  }

  spiralScrubber?.addEventListener("input", () => selectCut(Number(spiralScrubber.value)));
  spiralPrevBtn?.addEventListener("click", () => selectCut(state.activeCutIndex - 1));
  spiralNextBtn?.addEventListener("click", () => selectCut(state.activeCutIndex + 1));

  if (spiralViewport) {
    let dragStartX = null;
    spiralViewport.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.target.closest("input")) return;
      dragStartX = e.clientX;
    });
    window.addEventListener("pointerup", (e) => {
      if (dragStartX === null) return;
      const dx = e.clientX - dragStartX;
      dragStartX = null;
      if (Math.abs(dx) > 36) selectCut(state.activeCutIndex + (dx < 0 ? 1 : -1));
    });

    let wheelThrottle = 0;
    spiralViewport.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
          e.preventDefault();
          const now = Date.now();
          if (now - wheelThrottle < 160) return;
          wheelThrottle = now;
          selectCut(state.activeCutIndex + ((e.deltaX || e.deltaY) > 0 ? 1 : -1));
        }
      },
      { passive: false }
    );

    spiralViewport.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") selectCut(state.activeCutIndex + 1);
      if (e.key === "ArrowLeft") selectCut(state.activeCutIndex - 1);
    });
  }

  inspFrameTrigger?.addEventListener("click", () => openLightbox(state.activeCutIndex));
  inspOpenLightboxBtn?.addEventListener("click", () => openLightbox(state.activeCutIndex));
  inspJumpFilmBtn?.addEventListener("click", () => {
    const cut = ARCHIVE.cuts[state.activeCutIndex];
    if (cut) seekFilmRatio(cut.videoRatio);
  });

  /* ------------------------------------------------------------------------
     07. Character Sheet Tabs & Filterable Visor Chat Logs
     ------------------------------------------------------------------------ */
  const charGeometryImg = document.getElementById("charGeometryImg");
  const charGeometryLabel = document.getElementById("charGeometryLabel");
  document.querySelectorAll(".clay-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".clay-tab").forEach((t) => t.classList.remove("is-active"));
      tab.classList.add("is-active");
      if (charGeometryImg && tab.dataset.charSheet) charGeometryImg.src = tab.dataset.charSheet;
      if (charGeometryLabel && tab.dataset.charLabel) charGeometryLabel.textContent = tab.dataset.charLabel;
    });
  });

  const graphCardsStrip = document.getElementById("graphCardsStrip");
  const chatLogSelect = document.getElementById("chatLogSelect");

  function renderChatLogs(filterVal = "all") {
    if (!graphCardsStrip || !ARCHIVE.chatCards) return;
    const list =
      filterVal === "all"
        ? ARCHIVE.chatCards
        : ARCHIVE.chatCards.filter((c, i) => String(i) === filterVal);

    graphCardsStrip.innerHTML = list
      .map(
        (c) => `
        <div class="graph-chat-card">
          <div class="graph-chat-card__head">
            <span>${c.id}</span>
            <span>${c.tag}</span>
          </div>
          <div class="graph-chat-card__msg">
            <span class="graph-sender">${c.senderTop}</span>
            <div class="speech-bubble speech-bubble--black">${c.darkBubble}</div>
          </div>
          <div class="graph-chat-card__msg">
            <span class="graph-sender graph-sender--accent">${c.senderBottom}</span>
            <div class="speech-bubble speech-bubble--accent">${c.accentBubble}</div>
          </div>
        </div>`
      )
      .join("");
  }

  if (chatLogSelect && ARCHIVE.chatCards) {
    ARCHIVE.chatCards.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${c.id} · ${c.tag}`;
      chatLogSelect.appendChild(opt);
    });
    chatLogSelect.addEventListener("change", () => renderChatLogs(chatLogSelect.value));
  }
  renderChatLogs("all");

  // Delegated [data-open-cut] handler (works for dynamically rendered buttons too)
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-open-cut]");
    if (trigger) {
      openLightbox(Number(trigger.dataset.openCut || 0));
    }
  });

  /* ------------------------------------------------------------------------
     08. Fullscreen Cut Lightbox Modal (Loads Full-Res WebP on Demand)
     ------------------------------------------------------------------------ */
  const cutLightbox = document.getElementById("cutLightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lbCloseBtn = document.getElementById("lbCloseBtn");
  const lbPrevBtn = document.getElementById("lbPrevBtn");
  const lbNextBtn = document.getElementById("lbNextBtn");
  const lbSeekBtn = document.getElementById("lbSeekBtn");
  const lbCode = document.getElementById("lbCode");
  const lbTitle = document.getElementById("lbTitle");
  const lbImage = document.getElementById("lbImage");
  const lbShot = document.getElementById("lbShot");
  const lbDesc = document.getElementById("lbDesc");
  const lbLog = document.getElementById("lbLog");

  function renderLightboxCut(index) {
    const wrapped = (index + TOTAL_CUTS) % TOTAL_CUTS;
    state.lightboxCutIndex = wrapped;
    const cut = ARCHIVE.cuts[wrapped];

    if (lbCode) lbCode.textContent = `MEMORY : ${cut.code} // ${cut.sceneName}`;
    if (lbTitle) lbTitle.textContent = cut.title;
    if (lbImage) {
      lbImage.src = cut.img;
      lbImage.alt = cut.title;
    }
    if (lbShot) lbShot.textContent = cut.shotType;
    if (lbDesc) lbDesc.textContent = cut.desc;
    if (lbLog) lbLog.textContent = cut.logNote;
  }

  function openLightbox(index) {
    renderLightboxCut(index);
    cutLightbox?.classList.add("is-open");
    cutLightbox?.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    cutLightbox?.classList.remove("is-open");
    cutLightbox?.setAttribute("aria-hidden", "true");
  }

  lightboxBackdrop?.addEventListener("click", closeLightbox);
  lbCloseBtn?.addEventListener("click", closeLightbox);
  lbPrevBtn?.addEventListener("click", () => renderLightboxCut(state.lightboxCutIndex - 1));
  lbNextBtn?.addEventListener("click", () => renderLightboxCut(state.lightboxCutIndex + 1));
  lbSeekBtn?.addEventListener("click", () => {
    const cut = ARCHIVE.cuts[state.lightboxCutIndex];
    closeLightbox();
    if (cut) seekFilmRatio(cut.videoRatio);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setDropdownOpen(false);
      closeLightbox();
    } else if (cutLightbox?.classList.contains("is-open")) {
      if (e.key === "ArrowLeft") renderLightboxCut(state.lightboxCutIndex - 1);
      if (e.key === "ArrowRight") renderLightboxCut(state.lightboxCutIndex + 1);
    }
  });

  // Initialize from URL hash if present
  const initialHash = window.location.hash.replace("#", "");
  if (TAB_META[initialHash]) {
    switchMainTab(initialHash, null, true);
  }
})();
