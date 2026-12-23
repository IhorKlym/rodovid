(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const people = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));

  /* ---------- Дерево ---------- */
  const T = TREE, pos = {};
  const H = (lines) => (lines.length > 1 ? 104 : 76);
  T.nodes.forEach(([id, x, y, w, lines]) => (pos[id] = { x, y, w, h: H(lines), cx: x + w / 2 }));
  const L = [];
  const line = (x1, y1, x2, y2, cls = "") => L.push(`<path class="ln ${cls}" d="M${x1} ${y1}L${x2} ${y2}"/>`);
  // прапрадіди → прадіди
  line(pos.hryhorii.cx, pos.hryhorii.y + pos.hryhorii.h, pos.mariia.cx, pos.mariia.y, "dash");
  // подружжя → діти
  const family = (a, b, kids, c = "") => {
    const line = (x1, y1, x2, y2) => L.push(`<path class="ln ${c}" d="M${x1} ${y1}L${x2} ${y2}"/>`);
    const A = pos[a], B = pos[b], yb = A.y + A.h, ym = yb + 30, bus = pos[kids[0]].y - 22, mid = (A.cx + B.cx) / 2;
    line(A.cx, yb, A.cx, ym); line(B.cx, yb, B.cx, ym); line(A.cx, ym, B.cx, ym);
    line(mid, ym, mid, bus);
    const xs = kids.map((k) => pos[k].cx);
    line(Math.min(...xs, mid), bus, Math.max(...xs, mid), bus);
    kids.forEach((k) => line(pos[k].cx, bus, pos[k].cx, pos[k].y));
  };
  family("serhii", "kseniia", ["andrii"]);
  family("tykhon", "zinoviia", ["anastasiia"], "dash"); // індекс, скан не звірено
  family("platon", "mariia-iv", ["yakiv"], "dash");
  family("andrii", "anastasiia", ["hanna", "fedir", "mykola"]);
  family("yakiv", "mariia", ["olha", "liubov", "lidiia"]);
  family("mykola", "liubov", ["viktor"]);
  line(pos.viktor.cx, pos.viktor.y + pos.viktor.h, pos.me.cx, pos.me.y);

  const SOLID = ["doc", "metric"];
  const N = T.nodes.map(([id, x, y, w, lines, sub, sm]) => {
    const p = people[id] || { fam: "k", main: true, src: "mem" };
    const h = H(lines), cx = x + w / 2;
    const cls = ["nd", p.fam, p.main ? "main" : "", !SOLID.includes(p.src) && !p.main ? "mem" : "", sm || ""].join(" ");
    const doc = p.docs && p.docs[0];
    const names = lines.map((t, i) => `<text class="nm" x="${cx}" y="${y + 32 + i * 26}">${esc(t)}</text>`).join("");
    const subY = y + 32 + lines.length * 26;
    const dot = doc ? `<circle class="docdot" cx="${x + w - 14}" cy="${y + 14}" r="5"/>` : "";
    const body = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${names}<text class="sb" x="${cx}" y="${subY}">${esc(sub)}</text>${dot}`;
    const title = `<title>${esc(p.name || lines.join(" "))}</title>`;
    return doc
      ? `<a href="#${doc}" class="${cls}">${title}${body}</a>`
      : `<a href="${people[id] ? "#p-" + id : "#tree"}" class="${cls}">${title}${body}</a>`;
  });
  $("#tree-svg").innerHTML =
    `<svg viewBox="-4 -4 ${T.w + 8} ${T.h + 8}" role="img" aria-label="Родинне дерево Клименків і Фесенків">${L.join("")}${N.join("")}</svg>`;

  /* ---------- Люди ---------- */
  const SRC = { doc: ["є архівний запис", "ok"], metric: ["метрика, оригінал", "ok"], idx: ["індекс — звірити скан", "warn"], mem: ["зі спогадів", ""], pat: ["з по батькові", ""] };
  $("#people-list").innerHTML = PEOPLE.map((p) => {
    const [lbl, c] = SRC[p.src];
    const docs = (p.docs || []).map((d) => {
      const D = DOCS.find((x) => x.id === d);
      return `<a href="#${d}">${D.kind.toLowerCase()}, акт № ${D.act}</a>`;
    });
    if (p.metric) docs.unshift(`<a href="#${p.metric}">метрика ${METRICS.find((m) => m.id === p.metric).date.slice(-4)}</a>`);
    return `<article class="person ${p.fam}${p.main ? " main" : ""}" id="p-${p.id}">
      <span class="tag ${c}">${lbl}</span>
      <h3>${esc(p.name)}</h3>
      ${p.orig ? `<p class="orig">у джерелі: «${esc(p.orig)}»</p>` : ""}
      <p class="meta">${esc(p.role)}${p.born ? " · нар. " + esc(p.born) : ""}</p>
      <ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      ${p.source ? `<dl class="prov"><dt>Джерело</dt><dd>${esc(p.source)}</dd><dt>Тотожність</dt><dd>${esc(p.conf)}</dd></dl>` : ""}
      ${docs.length ? `<p class="doclinks">Записи: ${docs.join(" · ")}</p>` : ""}
    </article>`;
  }).join("");

  /* ---------- Документи ---------- */
  const shots = [];
  $("#docs-list").innerHTML = DOCS.map((d) => {
    const fig = (side, i) => {
      const n = shots.push({
        src: `scans/${d.id}-${side}.jpg`,
        cap: `${d.title} · ${d.kind.toLowerCase()}, акт № ${d.act} · ${i ? "зворот" : "лицьовий бік"} · PDF с. ${d.pages[i]}`,
      }) - 1;
      return `<figure>
        <button class="scan" data-i="${n}" aria-label="Збільшити скан"><img src="scans/thumbs/${d.id}-${side}.jpg" alt="${esc(d.title)} — ${i ? "зворот" : "лицьовий бік"} запису"></button>
        <figcaption><span class="side">${i ? "Зворот" : "Лицьовий бік"} / PDF ${d.pages[i]}</span>${esc(i ? d.back : d.front)}
          <a href="${commonsUrl(d.sprava, d.pages[i])}" target="_blank" rel="noopener">Ця сторінка в книзі</a></figcaption>
      </figure>`;
    };
    return `<article class="doc" id="${d.id}">
      <header><p class="kicker">${d.kind} / акт № ${d.act}</p><h3>${esc(d.title)}</h3><time>${d.date}</time></header>
      <div class="pair">${fig("a", 0)}${fig("b", 1)}</div>
      <p class="ref">ДАСО / ф. Р-7720, оп. 5, спр. ${d.sprava} / Шаповалівка / PDF с. ${d.pages[0]}–${d.pages[1]}
        · <a href="${commonsUrl(d.sprava)}" target="_blank" rel="noopener">уся книга на Wikimedia Commons</a></p>
    </article>`;
  }).join("");

  /* ---------- Метричні записи ---------- */
  $("#metrics-list").innerHTML = METRICS.map((m) => `<article class="metric" id="${m.id}">
      <span class="tag ${m.verified ? "ok" : "warn"}">${m.status}</span>
      <h3>${esc(m.title)}</h3>
      <time>${m.date}</time>
      <p>${esc(m.text)}</p>
      <p class="ref">${esc(m.ref)}</p>
      <ul>${m.links.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul>
    </article>`).join("");

  /* ---------- Лічильники ---------- */
  const stats = {
    acts: DOCS.length, metrics: METRICS.length, people: T.nodes.length,
    gens: new Set(T.nodes.map((n) => n[2])).size, books: BOOKS.length,
  };
  document.querySelectorAll("[data-stat]").forEach((el) => (el.textContent = stats[el.dataset.stat]));

  /* ---------- Лайтбокс ---------- */
  const lb = $("#lightbox"), lbImg = $("img", lb), lbCap = $("figcaption", lb);
  let cur = 0;
  const show = (i) => {
    cur = (i + shots.length) % shots.length;
    lbImg.src = shots[cur].src; lbCap.textContent = shots[cur].cap;
    lb.hidden = false; document.body.style.overflow = "hidden";
  };
  const hide = () => { lb.hidden = true; lbImg.src = ""; document.body.style.overflow = ""; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".scan");
    if (b) return show(+b.dataset.i);
    if (e.target.closest(".lb-nav.prev")) return show(cur - 1);
    if (e.target.closest(".lb-nav.next")) return show(cur + 1);
    if (e.target.closest(".lb-close") || e.target === lb) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") hide();
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });

  /* ---------- Джерела ---------- */
  const fileUrl = (f) => "https://commons.wikimedia.org/wiki/" + encodeURIComponent("File:" + f);
  $("#books-count").textContent = `· ${BOOKS.length}`;
  $("#books-body").innerHTML = BOOKS.map((b) =>
    `<tr class="${FOUND_IN.includes(b.n) ? "hit" : ""}"><td>${b.y}</td><td><a href="${fileUrl(b.file)}" target="_blank" rel="noopener">спр. ${b.n}</a></td><td>${esc(b.t)}${FOUND_IN.includes(b.n) ? ' <span class="tag ok">наші записи</span>' : ""}</td></tr>`).join("");
  $("#other-sources").innerHTML = OTHER_SOURCES.map((u) => {
    const host = new URL(u).hostname.replace(/^www\./, "");
    const tail = decodeURIComponent(u.split("/").filter(Boolean).pop()).replace(/_/g, " ");
    return `<li><a href="${esc(encodeURI(u))}" target="_blank" rel="noopener"><b>${host}</b> ${esc(tail)}</a></li>`;
  }).join("");
})();
