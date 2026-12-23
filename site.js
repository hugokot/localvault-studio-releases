{
  // Before / after: the slider covers the right part of the picture on wide screens, all of it on phones.
  const stage = document.getElementById("stage");
  const knob = stage.querySelector(".knob");
  const input = document.getElementById("split");
  const narrow = matchMedia("(max-width:800px)");
  const from = () => (narrow.matches ? 0 : 48);
  const show = () => {
    const at = from() + ((100 - from()) * input.value) / 100;
    stage.style.setProperty("--at", `${at}%`);
    knob.style.setProperty("--k", `${input.value}%`);
  };
  const start = () => {
    input.value = narrow.matches ? 50 : 44.2;
    show();
  };
  input.addEventListener("input", show);
  narrow.addEventListener("change", start);
  start();

  // One slow sweep shows that the line can be moved.
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
    let touched = false;
    for (const e of ["pointerdown", "keydown"]) input.addEventListener(e, () => (touched = true));
    const t0 = performance.now() + 900;
    const base = Number(input.value);
    const step = (now) => {
      const x = Math.max(0, (now - t0) / 2600);
      if (touched || x >= 1) return;
      input.value = base + Math.sin(x * Math.PI * 2) * 22 * (1 - x * 0.35);
      show();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Silent clips play only while they are on screen.
  const clips = new IntersectionObserver((list) => {
    for (const { target, isIntersecting } of list) isIntersecting ? target.play().catch(() => {}) : target.pause();
  }, { threshold: 0.35 });
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (const v of document.querySelectorAll("[data-loop]")) clips.observe(v);
  else for (const v of document.querySelectorAll("[data-loop]")) v.controls = true;

  // The conversation: the line being said is lit.
  const button = document.getElementById("listen");
  const lines = document.getElementById("lines");
  const label = button.textContent;
  let audio = null;
  const mark = () => {
    const on = audio && !audio.paused;
    lines.classList.toggle("on", Boolean(on));
    button.textContent = on ? button.dataset.stop : label;
    const all = [...lines.children];
    const now = on ? all.findLastIndex((l) => Number(l.dataset.at) <= audio.currentTime + 0.05) : -1;
    all.forEach((l, i) => l.classList.toggle("now", i === now));
  };
  button.addEventListener("click", () => {
    if (!audio) {
      audio = new Audio(button.dataset.src);
      for (const e of ["timeupdate", "play", "pause", "ended"]) audio.addEventListener(e, mark);
    }
    if (audio.paused) {
      audio.currentTime = 0;
      audio.play();
    } else audio.pause();
  });
}
