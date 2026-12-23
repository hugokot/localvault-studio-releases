{
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

  // Ролик в шапке играет, только пока он на экране.
  for (const v of document.querySelectorAll("[data-loop]")) {
    if (calm) v.controls = true;
    else new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.2 }).observe(v);
  }

  // Сравнение кадров.
  const pair = $("pair");
  pair.querySelector("input").addEventListener("input", (e) => pair.style.setProperty("--k", `${e.target.value}%`));

  // После скачивания показываем, что делать с синим окном.
  for (const a of document.querySelectorAll("[data-get]")) a.addEventListener("click", () => setTimeout(() => $("install").scrollIntoView({ behavior: calm ? "auto" : "smooth" }), 700));

  // С телефона: переслать ссылку себе.
  for (const b of document.querySelectorAll("[data-send]")) {
    const label = b.textContent;
    b.addEventListener("click", async () => {
      const url = document.querySelector("link[rel=canonical]").href;
      try {
        if (navigator.share) return await navigator.share({ title: "LocalVault Studio: сжать видео для Discord", url });
        await navigator.clipboard.writeText(url);
        b.textContent = "Ссылка скопирована";
      } catch (e) {
        if (e.name === "AbortError") return;
        prompt("Скопируйте ссылку:", url);
      }
      setTimeout(() => (b.textContent = label), 2500);
    });
  }

  // Проверка файла: те же числа, что в fit_to_size (compress.rs). Файл не покидает браузер.
  const LIMIT = 9_600_000, MB = 1048576;
  const mb = (n) => `${(n / MB).toLocaleString("ru", { maximumFractionDigits: 1 })} МБ`;
  const time = (s) => (s >= 60 ? `${Math.floor(s / 60)} мин ${Math.floor(s % 60)} с` : `${Math.round(s)} с`);
  const say = (a, b) => { $("r1").textContent = a; $("r2").textContent = b; $("result").hidden = false; };
  const read = (file) => new Promise((ok, no) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    const end = (f, x) => { clearTimeout(t); URL.revokeObjectURL(url); f(x); };
    const t = setTimeout(() => end(no), 8000);
    v.preload = "metadata";
    v.onloadedmetadata = () => (Number.isFinite(v.duration) && v.duration > 0 ? end(ok, { d: v.duration, side: Math.min(v.videoWidth, v.videoHeight) }) : end(no));
    v.onerror = () => end(no);
    v.src = url;
  });
  let turn = 0;
  const check = async (file) => {
    if (!file) return;
    const my = ++turn;
    if (file.size <= 10 * MB) return say("Уже влезает", `Файл весит ${mb(file.size)}, Discord примет его как есть.`);
    say("Считаю…", `Файл весит ${mb(file.size)}.`);
    let info;
    try { info = await read(file); } catch { if (my === turn) say(`Сейчас ${mb(file.size)}`, "Браузер не смог прочитать длину этого видео. Программа понимает больше форматов, а примерное качество видно в таблице ниже."); return; }
    if (my !== turn) return;
    const d = Math.max(info.d, 1), total = Math.floor((LIMIT * 8) / d / 1000 * 0.94);
    const sound = total < 300 ? 48 : total < 900 ? 64 : 96, video = total - sound;
    if (video < 90) return say("Целиком не влезет", `Видео длится ${time(d)}, а в 10 МБ помещается до ${time(Math.floor((LIMIT * 8 * 0.94) / 1000 / (90 + sound)))}. Обрежьте лишнее или разделите на части: программа делает это бесплатно.`);
    const side = video >= 3000 ? 1080 : video >= 1400 ? 720 : video >= 700 ? 540 : video >= 350 ? 480 : 360;
    say(`Влезет в ${info.side ? Math.min(side, info.side) : side}p`, `Сейчас ${mb(file.size)}, станет не больше ${mb(LIMIT)}. Длина ${time(d)}.`);
  };
  $("file").addEventListener("change", (e) => check(e.target.files[0]));
  const drop = $("drop");
  for (const e of ["dragenter", "dragover"]) drop.addEventListener(e, (x) => { x.preventDefault(); drop.classList.add("over"); });
  for (const e of ["dragleave", "drop"]) drop.addEventListener(e, (x) => { x.preventDefault(); drop.classList.remove("over"); });
  drop.addEventListener("drop", (e) => check(e.dataTransfer.files[0]));
}
