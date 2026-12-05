(() => {
  const byId = (id) => document.getElementById(id);
  const poster = document.querySelector(".poster");
  const voice = byId("voice");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const lines = {
    meme: [
      "Deadline? I gotchu.",
      "Final_final_v7.pdf? A classic.",
      "My attendance? Always on paper.",
      "Your margins have more discipline than my timetable.",
    ],
    tamil: [
      "Deadline-aa? Naan irukken!",
      "Record mudichacha, illa title page mattum dhaana?",
      "Naalaikku submission. Innaikku dhaan inspiration!",
    ],
    plain: [
      "Ready to print.",
      "Upload a PDF to see your price.",
      "Choose B/W to print every page in grayscale.",
    ],
  };
  const ticketMascot = document.querySelector(".ticket-mascot");
  ticketMascot.append(poster.querySelector("svg").cloneNode(true));
  let line = 0;
  let nap;
  function react(mood, text) {
    poster.dataset.mood = mood;
    ticketMascot.dataset.mood = mood;
    byId("quip").textContent = text;
    clearTimeout(nap);
    nap = setTimeout(() => {
      poster.dataset.mood = "sleep";
      byId("quip").textContent = "Zzz…";
    }, 65000);
  }
  function speak() {
    const phrases = lines[voice.value];
    react("happy", phrases[line % phrases.length]);
    line++;
  }
  function setVoice() {
    line = 0;
    byId("dropCopy").textContent = {
      meme: "Drop your academic trauma here.",
      tamil: "Assignment ready-aa? PDF podu.",
      plain: "Drop your PDF here.",
    }[voice.value];
    speak();
  }
  const savedVoice = localStorage.getItem("printu-voice");
  if (Object.hasOwn(lines, savedVoice)) voice.value = savedVoice;
  setVoice();
  voice.addEventListener("change", () => {
    localStorage.setItem("printu-voice", voice.value);
    setVoice();
  });
  byId("surprise").addEventListener("click", speak);
  poster.querySelector("svg").addEventListener("click", speak);
  poster.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || reduceMotion.matches) return;
    const rect = poster.getBoundingClientRect();
    poster.style.setProperty(
      "--look-x",
      ((event.clientX - rect.left) / rect.width) * 7 - 3.5 + "px",
    );
    poster.style.setProperty(
      "--look-y",
      ((event.clientY - rect.top) / rect.height) * 5 - 2.5 + "px",
    );
    if (poster.dataset.mood === "sleep") speak();
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey && event.key.toLowerCase() === "j") speak();
  });
  byId("deadline").addEventListener("click", () => {
    document.body.classList.add("deadline");
    byId("exitDeadline").hidden = false;
    byId("uploadForm").scrollIntoView();
    byId("fileInput").focus({ preventScroll: true });
  });
  byId("exitDeadline").addEventListener("click", () => {
    document.body.classList.remove("deadline");
    byId("exitDeadline").hidden = true;
    byId("fileInput").focus();
  });
  let touch;
  const preview = document.querySelector(".pdf-preview-stage");
  preview.addEventListener(
    "touchstart",
    (event) => {
      touch = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  preview.addEventListener(
    "touchend",
    (event) => {
      if (!touch || preview.scrollWidth > preview.clientWidth + 2) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > 60 && Math.abs(dy) < 35)
        byId(dx < 0 ? "previewNext" : "previewPrevious").click();
      touch = null;
    },
    { passive: true },
  );
  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("reveal-enter");
        reveal.unobserve(entry.target);
      }
    });
    document
      .querySelectorAll(
        ".desk-grid article,.proof-card,.info-card,.contact-card",
      )
      .forEach((card) => reveal.observe(card));
  }
  let taps = 0;
  poster.querySelector("svg").addEventListener("click", () => {
    if (++taps % 5 === 0)
      react(
        "angry",
        voice.value === "plain" ? "Paper jam!" : "Dei! That tickles.",
      );
  });
  if (!reduceMotion.matches && matchMedia("(pointer:fine)").matches) {
    for (const button of document.querySelectorAll(".hero-actions .btn")) {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        button.style.translate =
          ((event.clientX - rect.left) / rect.width) * 5 -
          2.5 +
          "px " +
          (((event.clientY - rect.top) / rect.height) * 4 - 2) +
          "px";
      });
      button.addEventListener("pointerleave", () => {
        button.style.translate = "";
      });
    }
  }
  document.addEventListener("printu:working", () =>
    react(
      "confused",
      voice.value === "plain" ? "Checking PDF…" : "Printu is locked in.",
    ),
  );
  document.addEventListener("printu:ready", () =>
    react("happy", voice.value === "plain" ? "PDF ready." : "Panic reduced!"),
  );
  document.addEventListener("printu:error", () =>
    react("sad", "Check the order message."),
  );
  document.addEventListener("printu:confirmed", () => {
    react("excited", "Order confirmed!");
    if (reduceMotion.matches) return;
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement("i");
      piece.className = "confetti-piece";
      piece.setAttribute("aria-hidden", "true");
      piece.style.left = Math.random() * 100 + "%";
      piece.style.background = ["#cbfa48", "#ab95ff", "#ffb9dc"][i % 3];
      piece.style.animationDelay = Math.random() * 0.25 + "s";
      document.body.append(piece);
      piece.addEventListener("animationend", () => piece.remove(), {
        once: true,
      });
    }
  });

  // Keep lookup details in memory and clear the previous result on edits.
  function connectLookup(form, result, endpoint, render, poll) {
    let timer;
    let controller;
    function reset() {
      clearTimeout(timer);
      controller?.abort();
      result.replaceChildren();
    }
    form.addEventListener("input", reset);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      reset();
      const params = new URLSearchParams(new FormData(form));
      controller = new AbortController();
      const signal = controller.signal;
      async function refresh() {
        try {
          const response = await fetch(endpoint + "?" + params, {
            signal,
            cache: "no-store",
          });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "Lookup failed.");
          result.replaceChildren();
          render(result, payload, params);
          if (
            poll &&
            !["Cancelled", "Completed"].includes(payload.order.status)
          )
            timer = setTimeout(refresh, 30000);
        } catch (error) {
          if (!signal.aborted) result.textContent = error.message;
        }
      }
      result.textContent = "Looking up your order…";
      refresh();
    });
  }
  connectLookup(
    byId("trackForm"),
    byId("trackResult"),
    "/api/orders/lookup",
    (result, { order }) => {
      const title = document.createElement("strong");
      title.textContent = order.orderId + " · " + order.status;
      const list = document.createElement("ol");
      for (const step of order.progress) {
        const item = document.createElement("li");
        item.textContent = (step.complete ? "✓ " : "") + step.label;
        item.classList.toggle("done", step.complete);
        list.append(item);
      }
      result.append(title, list);
    },
    true,
  );
  connectLookup(
    byId("historyForm"),
    byId("historyResult"),
    "/api/orders/customer",
    (result, { orders }, params) => {
      if (!orders.length)
        result.textContent =
          voice.value === "meme"
            ? "A suspiciously peaceful semester. No orders found."
            : "No orders found.";
      for (const order of orders) {
        const row = document.createElement("p");
        row.textContent =
          order.orderId +
          " · " +
          order.status +
          " · " +
          order.document.fileName +
          " ";
        if (order.artifacts.invoiceAvailable) {
          const link = document.createElement("a");
          link.textContent = "Download invoice";
          link.href =
            "/api/orders/" +
            encodeURIComponent(order.orderId) +
            "/invoice?" +
            params;
          row.append(link);
        }
        result.append(row);
      }
    },
    false,
  );
})();
