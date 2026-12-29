/* Kairos IT SAS — rediseño con KAI (versión de desarrollo)
   Configuración pendiente de confirmar con Carlos: */
const CONFIG = {
  // Número de WhatsApp comercial en formato internacional sin "+" ni espacios, p. ej. "573001234567".
  // Mientras esté vacío, los botones de WhatsApp no se muestran.
  whatsapp: "573057492410",
  whatsappText: "Hola Kairos IT, quiero solicitar una cotización de ",
  // Destino del formulario (FormSubmit o Web3Forms). Mientras esté vacío, el formulario
  // abre el programa de correo del visitante con el mensaje ya escrito.
  // FormSubmit (gratuito): el primer envío manda un correo de activación a soporte@kairosit.com.co
  formEndpoint: "https://formsubmit.co/ajax/soporte@kairosit.com.co",
  formMailto: "soporte@kairosit.com.co",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sections = [...document.querySelectorAll(".sec")];

/* ---------- Menú móvil ---------- */
const toggle = document.querySelector(".nav-toggle");
const links = document.getElementById("nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.addEventListener("click", (e) => { if (e.target.closest("a")) { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); } });

/* ---------- WhatsApp ---------- */
if (CONFIG.whatsapp) {
  const href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.whatsappText)}`;
  document.querySelectorAll("[data-wa]").forEach((a) => { a.href = href; a.target = "_blank"; a.rel = "noopener"; a.hidden = false; });
  document.body.classList.add("has-wa");
}

/* ---------- Formulario ---------- */
const form = document.getElementById("contact-form");
const statusEl = form.querySelector(".form-status");
const startedAt = Date.now();
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.className = "form-status";
  if (!form.checkValidity()) { statusEl.textContent = "Revisa los campos obligatorios."; statusEl.classList.add("err"); form.reportValidity(); return; }
  const data = Object.fromEntries(new FormData(form));
  if (data._honey || Date.now() - startedAt < 3000) return; // antispam
  delete data._honey;

  if (!CONFIG.formEndpoint) {
    const body = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href = `mailto:${CONFIG.formMailto}?subject=${encodeURIComponent("Solicitud de cotización - " + data.servicio)}&body=${encodeURIComponent(body)}`;
    statusEl.textContent = "Se abrió tu programa de correo con la solicitud lista para enviar.";
    statusEl.classList.add("ok");
    return;
  }
  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true; statusEl.textContent = "Enviando…";
  try {
    const res = await fetch(CONFIG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...data, _subject: "Solicitud de cotización - " + data.servicio }) });
    if (!res.ok) throw new Error(res.status);
    statusEl.textContent = "¡Gracias! Recibimos tu solicitud y te responderemos pronto.";
    statusEl.classList.add("ok"); form.reset();
    document.dispatchEvent(new CustomEvent("kai:sent"));
  } catch (err) {
    statusEl.textContent = `No pudimos enviar el mensaje. Escríbenos a ${CONFIG.formMailto}.`;
    statusEl.classList.add("err");
  } finally { btn.disabled = false; }
});

/* ---------- KAI y animaciones ---------- */
window.addEventListener("load", () => {
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
    sections.forEach((s) => s.classList.add("in"));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Carga progresiva: las poses que no son del inicio se descargan cuando el navegador queda libre
  const lazyPoses = [...document.querySelectorAll(".kai-pose[data-src]")];
  const loadPoses = () => lazyPoses.forEach((img, i) => setTimeout(() => {
    img.srcset = img.dataset.srcset; img.src = img.dataset.src;
  }, i * 150));
  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(loadPoses);

  const move = document.querySelector(".kai-move");
  const tilt = document.querySelector(".kai-tilt");
  const glow = document.querySelector(".kai-glow");
  const devtag = document.querySelector(".kai-devtag");
  const showDev = new URLSearchParams(location.search).has("dev");

  // Poses: cuando lleguen las imágenes definitivas se agregan como <img class="kai-pose" data-pose="kai-XX-...">.
  const poses = Object.fromEntries([...document.querySelectorAll(".kai-pose:not(.kai-blink)")].map((i) => [i.dataset.pose, i]));
  let currentPose = "kai-01-saludo";
  function setPose(name) {
    const target = poses[name] ? name : currentPose;
    if (showDev) { devtag.hidden = false; devtag.textContent = `Pose: ${name}`; }
    if (target === currentPose) return;
    poses[currentPose].classList.remove("is-active");
    poses[target].classList.add("is-active");
    gsap.fromTo(poses[target], { scale: 0.97 }, { scale: 1, duration: 0.3, ease: "power2.out" });
    currentPose = target;
  }

  // Escenas: se dibujan al entrar cada sección
  sections.forEach((s) => ScrollTrigger.create({ trigger: s, start: "top 65%", onEnter: () => s.classList.add("in") }));

  // Segunda pose dentro de una sección (p. ej. soporte: tablet → herramienta)
  sections.filter((s) => s.dataset.pose2).forEach((s) => ScrollTrigger.create({
    trigger: s, start: "center 45%", end: "bottom top",
    onEnter: () => setPose(s.dataset.pose2), onLeaveBack: () => setPose(s.dataset.pose),
  }));

  // Parallax del fondo
  gsap.to(".bg-dots-1", { yPercent: -20, ease: "none", scrollTrigger: { scrub: true } });
  gsap.to(".bg-dots-2", { yPercent: -40, ease: "none", scrollTrigger: { scrub: true } });

  // Contacto: KAI señala el botón principal
  ScrollTrigger.create({ trigger: "#contacto", start: "top 40%", once: true, onEnter: () => {
    const b = document.querySelector("#contact-form .btn"); b.classList.add("is-pointed");
  } });
  document.addEventListener("kai:sent", () => setPose("kai-14-despedida"));

  const mm = gsap.matchMedia();

  /* Escritorio y tableta: KAI recorre la página en zigzag */
  mm.add("(min-width: 768px)", () => {
    const flights = window.innerWidth >= 1024;
    // x de llegada = centro del espacio reservado (.sec-slot) de cada sección, relativo al centro de la pantalla
    const slotX = (s) => { const r = s.querySelector(".sec-slot").getBoundingClientRect(); return r.left + r.width / 2 - window.innerWidth / 2; };
    const scaleOf = (s) => parseFloat(s.dataset.scale || 1);

    gsap.set(move, { xPercent: -50, yPercent: -50, x: () => slotX(sections[0]), scale: scaleOf(sections[0]) });
    gsap.set(glow, { x: () => slotX(sections[0]) });

    // Entrada en el inicio: planea desde arriba y aterriza
    gsap.from(move, { y: -window.innerHeight * 0.6, rotation: -8, opacity: 0, duration: 1.4, ease: "power3.out" });
    setPose(sections[0].dataset.pose);

    sections.slice(1).forEach((s, i) => {
      const prev = sections[i];
      const fly = flights && s.dataset.move === "fly";
      const flyPose = () => (slotX(s) < slotX(prev) - 1 ? "kai-13-vuelo" : "kai-13-vuelo-der");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: s, start: "top 85%", end: "top 20%", scrub: 0.6, invalidateOnRefresh: true,
          onEnter: () => setPose(fly ? flyPose() : s.dataset.pose),
          onLeaveBack: () => setPose(prev.dataset.pose),
          onUpdate: (self) => { if (self.progress > 0.75) setPose(s.dataset.pose); else if (fly && self.progress > 0.05) setPose(flyPose()); },
        },
      });
      const dir = Math.sign(slotX(s) - slotX(prev)) || 1;
      if (fly) {
        tl.to(move, { keyframes: [
          { x: () => (slotX(prev) + slotX(s)) / 2, y: () => -window.innerHeight * 0.14, rotation: 6 * dir, scale: () => scaleOf(s) * 0.85, ease: "sine.out" },
          { x: () => slotX(s), y: 0, rotation: 0, scale: () => scaleOf(s), ease: "sine.in" },
        ], ease: "none" }, 0);
      } else {
        tl.to(move, { keyframes: [
          { x: () => (slotX(prev) + slotX(s)) / 2, rotation: 4 * dir, ease: "sine.inOut" },
          { x: () => slotX(s), rotation: 0, scale: () => scaleOf(s), ease: "sine.inOut" },
        ], ease: "none" }, 0);
      }
      tl.to(glow, { x: () => slotX(s), ease: "none" }, 0);
    });

    // Seguimiento sutil del cursor (solo con mouse)
    let off = () => {};
    if (window.matchMedia("(pointer: fine)").matches) {
      const rx = gsap.quickTo(tilt, "rotation", { duration: 0.8, ease: "power3" });
      const tx = gsap.quickTo(tilt, "x", { duration: 0.8, ease: "power3" });
      const onMove = (e) => { const k = e.clientX / window.innerWidth - 0.5; rx(k * 8); tx(k * 16); };
      window.addEventListener("pointermove", onMove);
      off = () => window.removeEventListener("pointermove", onMove);
    }
    return () => { off(); gsap.set([move, tilt, glow], { clearProps: "all" }); };
  });

  /* Móvil: KAI vuela de una esquina a la otra entre secciones */
  mm.add("(max-width: 767px)", () => {
    const sideX = (s) => (s.dataset.side === "right" ? window.innerWidth - move.offsetWidth - 8 : 8);
    gsap.set(move, { x: () => sideX(sections[0]) });
    gsap.from(move, { y: 120, opacity: 0, duration: 0.9, ease: "back.out(1.6)" });
    setPose(sections[0].dataset.pose);

    sections.slice(1).forEach((s, i) => {
      const prev = sections[i];
      const cross = prev.dataset.side !== s.dataset.side;
      const flyPose = () => (s.dataset.side === "left" ? "kai-13-vuelo" : "kai-13-vuelo-der");
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: s, start: "top 85%", end: "top 35%", scrub: 0.5, invalidateOnRefresh: true,
          onLeaveBack: () => setPose(prev.dataset.pose),
          onUpdate: (self) => {
            if (self.progress > 0.8) setPose(s.dataset.pose);
            else if (self.progress > 0.05) setPose(cross ? flyPose() : s.dataset.pose);
          },
        },
      });
      if (cross) {
        tl.to(move, { keyframes: [
          { x: () => (sideX(prev) + sideX(s)) / 2, y: () => -window.innerHeight * 0.18, rotation: s.dataset.side === "left" ? -8 : 8, ease: "sine.out" },
          { x: () => sideX(s), y: 0, rotation: 0, ease: "sine.in" },
        ], ease: "none" });
      } else {
        tl.to(move, { keyframes: [{ y: -40, ease: "power2.out" }, { y: 0, ease: "bounce.out" }], ease: "none" });
      }
    });
    // En el formulario se aparta para no taparlo
    const hide = gsap.to(move, { autoAlpha: 0, scale: 0.6, paused: true, duration: 0.3 });
    ScrollTrigger.create({ trigger: "#contact-form", start: "top 85%", end: "bottom top", onToggle: (self) => (self.isActive ? hide.play() : hide.reverse()) });
    return () => gsap.set(move, { clearProps: "all" });
  });

  /* ---------- Interacción: tocar a KAI, globo de diálogo y reacción al scroll ---------- */
  const lean = document.querySelector(".kai-lean");
  const hit = document.querySelector(".kai-hit");
  const bubble = document.querySelector(".kai-bubble");
  const say = bubble.querySelector(".kai-say");
  const cta = bubble.querySelector(".kai-cta");
  const select = document.querySelector('#contact-form select[name="servicio"]');
  let current = sections[0], hideTimer, hovering = false, shownAt = 0;
  const greeted = new Set();
  hit.hidden = false;

  function showBubble(sec, auto) {
    current = sec;
    say.textContent = sec.dataset.say || "";
    if (sec.id === "inicio") { cta.textContent = "Ver servicios"; cta.href = "#respaldo"; cta.hidden = false; }
    else if (sec.id === "contacto") { cta.hidden = true; }
    else { cta.textContent = "Cotizar esto"; cta.href = "#contacto"; cta.hidden = false; }
    bubble.hidden = false; shownAt = Date.now();
    gsap.fromTo(bubble, { autoAlpha: 0, y: 10, scale: 0.95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(2)" });
    clearTimeout(hideTimer);
    if (auto) hideTimer = setTimeout(() => !hovering && hideBubble(), 5000);
  }
  function hideBubble() {
    gsap.to(bubble, { autoAlpha: 0, y: 6, duration: 0.2, onComplete: () => { bubble.hidden = true; } });
  }
  bubble.addEventListener("pointerenter", () => { hovering = true; clearTimeout(hideTimer); });
  bubble.addEventListener("pointerleave", () => { hovering = false; hideTimer = setTimeout(hideBubble, 2500); });
  bubble.querySelector(".kai-close").addEventListener("click", hideBubble);
  cta.addEventListener("click", () => {
    if (current.dataset.service && select) select.value = current.dataset.service;
    hideBubble();
  });

  // Tocar a KAI: da un salto y habla
  hit.addEventListener("click", () => {
    gsap.fromTo(tilt, { y: 0 }, { keyframes: [{ y: -28, duration: 0.18, ease: "power2.out" }, { y: 0, duration: 0.5, ease: "bounce.out" }] });
    if (!bubble.hidden && current === activeSection) hideBubble(); else showBubble(activeSection, false);
  });

  // Sección activa y saludo automático la primera vez que KAI llega a cada una
  let activeSection = sections[0];
  sections.forEach((s) => ScrollTrigger.create({
    trigger: s, start: "top 45%", end: "bottom 45%",
    onToggle: (self) => {
      if (!self.isActive) return;
      activeSection = s;
      if (!bubble.hidden && current !== s) hideBubble();
      if (!greeted.has(s.id) && s.id !== "contacto") {
        greeted.add(s.id);
        setTimeout(() => activeSection === s && showBubble(s, true), 700);
      }
    },
  }));
  setTimeout(() => { greeted.add("inicio"); showBubble(sections[0], true); }, 1700);

  // Se inclina según la velocidad del scroll
  const leanTo = gsap.quickTo(lean, "rotation", { duration: 0.5, ease: "power3" });
  let leanReset;
  ScrollTrigger.create({ onUpdate: (self) => {
    const v = self.getVelocity();
    leanTo(gsap.utils.clamp(-7, 7, v / 250));
    // Si el visitante sigue bajando, KAI deja de hablar
    if (!bubble.hidden && !hovering && Math.abs(v) > 400 && Date.now() - shownAt > 800) hideBubble();
    clearTimeout(leanReset); leanReset = setTimeout(() => leanTo(0), 140);
  } });

  // La zona tocable y el globo siguen a KAI en pantalla
  gsap.ticker.add(() => {
    const r = move.getBoundingClientRect();
    const visible = Number(gsap.getProperty(move, "opacity")) > 0.05 && r.bottom > 0 && r.top < innerHeight;
    hit.style.display = visible ? "block" : "none";
    Object.assign(hit.style, { left: r.left + r.width * 0.2 + "px", top: r.top + r.height * 0.12 + "px", width: r.width * 0.6 + "px", height: r.height * 0.8 + "px" });
    if (bubble.hidden) return;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight, nav = 72;
    let top = r.top + r.height * 0.1 - bh - 10;
    let left = r.left + r.width / 2 - bw / 2;
    if (top < nav) { // sin espacio arriba: al lado de KAI
      top = Math.max(nav, r.top + r.height * 0.25);
      left = r.left + r.width / 2 > innerWidth / 2 ? r.left - bw + r.width * 0.15 : r.right - r.width * 0.15;
    }
    bubble.style.top = Math.min(top, innerHeight - bh - 8) + "px";
    bubble.style.left = gsap.utils.clamp(16, innerWidth - bw - 16, left) + "px";
  });

  // Parpadeo (se activa cuando exista la pose kai-02-parpadeo)
  const blinkImg = document.querySelector(".kai-blink");
  if (blinkImg) {
    const blink = () => {
      if (currentPose === "kai-01-saludo") {
        blinkImg.classList.add("is-active");
        setTimeout(() => blinkImg.classList.remove("is-active"), 130);
      }
      setTimeout(blink, 3000 + Math.random() * 3000);
    };
    setTimeout(blink, 3000);
  }
});
