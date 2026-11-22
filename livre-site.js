// On the players' site, during the game: a link to the game, and on a place page, the game's actions there.
(function () {
  if (typeof BOOK === "undefined") return;
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const nav = document.querySelector("header nav");
  if (nav && !nav.querySelector(".livre-link"))
    (nav.firstElementChild || nav).insertAdjacentHTML(nav.firstElementChild ? "afterend" : "afterbegin", '<a href="livre.html" class="livre-link">🎲 Jouer</a>');
  // The game clock keeps running while the player reads the site: shown in the menu and on the home page card.
  const me = load("livre-nuit-index-moi");
  const st = me && me.code ? load("livre-nuit-index") : null;
  if (st && st.t0) {
    const tick = () => {
      const m = Math.max(0, Math.ceil((st.t0 + BOOK.seance.minutes * 60000 - (st.pen || 0) * 60000 - Date.now()) / 60000));
      const t = "⏳ " + Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
      document.querySelectorAll(".livre-link").forEach(a => a.textContent = "🎲 Jouer · " + t);
      const card = document.querySelector(".livre-card small");
      if (card) card.textContent = "Reprendre l'aventure · " + t;
    };
    tick(); setInterval(tick, 10000);
  }
  // The game's music plays on every site page too (the site pages have no music of their own in the game).
  let src = null;
  for (let i = (st && st.path ? st.path.length : 0) - 1; i >= 0 && !src; i--) src = (BOOK.sections[st.path[i]] || {}).music || null;
  if (src && load("livre-musique") !== false) {
    const a = new Audio(src), t = load("livre-musique-temps");
    a.loop = true; a.volume = 0.6;
    if (t && t.src === src) a.currentTime = t.t;
    addEventListener("pagehide", () => { try { localStorage.setItem("livre-musique-temps", JSON.stringify({src, t: a.currentTime})); } catch (e) {} });
    a.play().catch(() => addEventListener("pointerdown", () => a.play().catch(() => {}), {once: true}));
  }
  const page = location.pathname.split("/").pop() || "index.html";
  const entry = Object.entries(BOOK.sections).find(([id, s]) => s.page === page);
  const S = st;
  if (!entry || !S || !S.at) return;
  const [id, sec] = entry, codes = S.codes || [];
  const present = BOOK.party;
  const isHero = w => BOOK.heroes.some(h => h.key === w.toLowerCase());
  const ok = (cond, choice) => !cond || cond.split(/\s+/).every(w => {
    const count = w.match(/^#([\w-]+)([<>])(\d+)$/);
    if (count) { const n = codes.filter(c => c.startsWith(count[1].toUpperCase())).length;
                 return count[2] === "<" ? n < +count[3] : n > +count[3]; }
    const neg = w[0] === "!", x = neg ? w.slice(1) : w;
    const has = isHero(x) ? choice && present.includes(x.toLowerCase()) : codes.includes(x.toUpperCase());
    return neg ? !has : has;
  });
  if (!ok(sec.vis)) return;
  const free = S.at.startsWith("carte") || (BOOK.sections[S.at] || {}).place;
  let out = `<h3>🎲 L'aventure (partie ${me.code})</h3>`;
  if (S.at === id) {
    const acts = sec.ch.map((c, i) => [c, i]).filter(([c]) => ok(c.c, true));
    out += "<p>Vous êtes ici. Que faites-vous ?</p>" + acts.map(([c, i]) => (S.path || []).includes(c.to)
      ? `<span class="done">✓ ${c.t}</span>` : `<a class="act" href="livre.html#do=${id}:${i}">${c.t}${c.stat ? " 🎲" : ""}</a>`).join("") +
      (sec.opens ? "" : (S.fouilles || []).includes(id) ? `<span class="done">✓ Fouillé</span>` : `<a class="act" href="livre.html#do=${id}:fouiller">🔍 Fouiller (🎲 −1d4 min)</a>`) +
      `<a class="act ghost" href="livre.html">Retour à l'aventure</a>`;
  } else if (free) {
    const a = (BOOK.sections[S.lieu] || {}).w, b = sec.w, T = BOOK.travel;
    const km = a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) * T.kmPerPx : 0;
    const min = km < 1 ? 0 : Math.max(1, Math.round(km / T.kmPerDay * T.minPerDay));
    out += `<p>Vous n'êtes pas ici.</p><a class="act" href="livre.html#do=${id}:go">🗺 Vous rendre ici` +
      (min ? ` (🚶 ${Math.round(km)} km, −${min} min)` : "") + "</a>";
  } else {
    out += `<p>Vous êtes en pleine scène.</p><a class="act" href="livre.html">Retour à l'aventure</a>`;
  }
  const box = document.createElement("aside");
  box.className = "livre-box"; box.innerHTML = out;
  const main = document.querySelector("main");
  if (main) main.prepend(box);
})();
