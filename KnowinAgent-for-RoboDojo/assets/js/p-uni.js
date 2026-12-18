// Uni Lite homepage: official RoboDojo-Agent results from data/uni_official.json.
(async function () {
  const D = await K.json("data/uni_official.json");
  const $ = (id) => document.getElementById(id);
  const AXES = D.dims.map((d) => [d.id, d.en, d.zh]);
  const DIMS = [["avg", "Average", "平均"], ...AXES];
  const I = { score: 0, sr: 1 };
  const state = { metric: "score", dim: "avg" };
  const me = D.entries.find((e) => e.me);
  const pct = (v) => `${K.f2(v)}%`;
  const fmt = (v, m = state.metric) => (m === "sr" ? pct(v) : K.f2(v));
  const name = (e) => K.esc(e.solution) + (e.solution_note ? ` <span class="note">(${K.L(...e.solution_note)})</span>` : "");
  const COLORS = ["#5f7a99", "#7f9c86", "#b08a8f", "#8e86ad"];
  const color = new Map(D.entries.filter((e) => !e.me).map((e, i) => [e.solution, COLORS[i % COLORS.length]]));
  color.set(me.solution, "#8c6b45");
  let hot = null;

  $("u-dim").innerHTML = DIMS.map(([k, en, zh]) => `<button data-v="${k}" class="${k === state.dim ? "on" : ""}">${K.both(en, zh)}</button>`).join("");
  K.seg($("u-dim"), (v) => { state.dim = v; drawRank(); drawRadar(); });
  K.seg($("u-metric"), (v) => { state.metric = v; drawRank(); drawRadar(); });

  const rowEls = new Map();
  function drawRank() {
    const key = (e) => e[state.dim][I[state.metric]];
    const list = D.entries.slice().sort((a, b) => key(b) - key(a));
    const box = $("u-rank");
    box.style.height = `${list.length * 38}px`;
    list.forEach((e, i) => {
      let el = rowEls.get(e.solution);
      if (!el) {
        el = document.createElement("div");
        el.className = `row${e.me ? " me" : ""}`;
        el.innerHTML = `<span class="i"></span><span class="n"></span><div class="t"><i></i></div><span class="v"></span>`;
        el.style.top = `${i * 38}px`;
        box.append(el);
        rowEls.set(e.solution, el);
      }
      el.style.top = `${i * 38}px`;
      el.querySelector(".i").textContent = i + 1;
      el.querySelector(".n").textContent = e.solution;
      el.querySelector(".v").textContent = fmt(key(e));
      requestAnimationFrame(() => (el.querySelector(".t i").style.width = `${key(e)}%`));
    });
  }

  function drawRadar() {
    const W = 460, H = 400, cx = W / 2, cy = 200, Rad = 140, n = AXES.length;
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const at = (i, v) => [cx + Rad * (v / 100) * Math.cos(ang(i)), cy + Rad * (v / 100) * Math.sin(ang(i))];
    const pts = (arr) => arr.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
    const val = (e, k) => e[k][I[state.metric]];
    const poly = (e) => {
      const c = color.get(e.solution), mine = !!e.me, p = AXES.map(([k], i) => at(i, val(e, k)));
      const tip = `${K.esc(e.solution)}: ${AXES.map(([k, en, zh]) => `${K.L(en, zh)} ${fmt(val(e, k))}`).join(" · ")}`;
      return `<g class="poly${mine ? " me" : ""}${hot === e.solution ? " hot" : ""}" data-m="${K.esc(e.solution)}" style="transform-origin:${cx}px ${cy}px"><title>${tip}</title>
        <polygon points="${pts(p)}" fill="${c}" fill-opacity="${mine ? 0.16 : 0.04}" stroke="${c}" stroke-width="${mine ? 2.4 : 1.5}" stroke-linejoin="round"/>
        ${p.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${mine ? 3.6 : 2.4}" fill="${mine ? "#fff" : c}" stroke="${c}" stroke-width="${mine ? 2 : 0}"/>`).join("")}</g>`;
    };
    const grid = [20, 40, 60, 80, 100].map((v) => `<polygon class="ring${v === 100 ? " outer" : " dash"}" points="${pts(AXES.map((_, i) => at(i, v)))}"/>`).join("")
      + AXES.map(([k], i) => { const [x, y] = at(i, 100); return `<line class="spoke${state.dim === k ? " on" : ""}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join("");
    const ticks = [20, 40, 60, 80, 100].map((v) => `<text class="tick" x="${cx + 4}" y="${(cy - Rad * v / 100 - 3).toFixed(1)}">${v}</text>`).join("");
    const labels = AXES.map(([k, en, zh], i) => {
      const [x, y] = at(i, 114), c = Math.cos(ang(i)), s = Math.sin(ang(i));
      const anchor = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
      const dy = s < -0.5 ? -14 : s > 0.5 ? 8 : -4;
      return `<text class="ax${state.dim === k ? " on" : ""}" x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}">${K.L(en, zh)}</text>
        <text class="axv" x="${x.toFixed(1)}" y="${(y + dy + 17).toFixed(1)}" text-anchor="${anchor}">${fmt(val(me, k))}</text>`;
    }).join("");
    const others = D.entries.filter((e) => !e.me);
    $("u-radar").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${K.L("Four-dimension radar chart", "四维雷达图")}">${grid}${others.map(poly).join("")}${poly(me)}${ticks}${labels}</svg>`;
    $("u-legend").innerHTML = [me, ...others].map((e) => `<button class="${e.me ? "me" : ""}" data-m="${K.esc(e.solution)}"><i style="background:${color.get(e.solution)}"></i>${K.esc(e.solution)}</button>`).join("");
  }
  const setHot = (m) => {
    if (hot === m) return; hot = m;
    $("u-radar").classList.toggle("hl", !!m);
    $("u-radar").querySelectorAll(".poly").forEach((g) => g.classList.toggle("hot", g.dataset.m === m));
  };
  $("u-legend").addEventListener("mouseover", (e) => setHot(e.target.closest("button")?.dataset.m ?? null));
  $("u-legend").addEventListener("mouseleave", () => setHot(null));
  $("u-radar").addEventListener("mouseover", (e) => setHot(e.target.closest(".poly")?.dataset.m ?? null));
  $("u-radar").addEventListener("mouseleave", () => setHot(null));

  function render() {
    $("dim-tbl").innerHTML = `<thead><tr><th>${K.L("Dimension", "维度")}</th><th class="r">${K.L("Tasks", "任务数")}</th><th class="r">Score</th><th class="r">SR</th></tr></thead><tbody>`
      + D.dims.map((d) => `<tr><td>${K.L(d.en, d.zh)}</td><td class="r">${d.tasks}</td><td class="r">${K.f2(d.score)}</td><td class="r">${pct(d.sr)}</td></tr>`).join("")
      + `<tr class="me"><td><span class="m">${K.L("Average (without Open)", "平均（不含 Open）")}</span></td><td class="r">${D.average.tasks}</td><td class="r"><span class="m">${K.f2(D.average.score)}</span></td><td class="r"><span class="m">${pct(D.average.sr)}</span></td></tr></tbody>`;

    const { standard: s, random: r } = D.gen_split;
    $("split-cap").innerHTML = K.L(
      `<b>Standard vs randomized layouts.</b> On the 12 Generalization tasks (25 episodes each per layout type), standard layouts score ${K.f2(s.score)} (${pct(s.sr)} SR) and randomized cluttered layouts ${K.f2(r.score)} (${pct(r.sr)} SR). We did not observe an overall drop under clutter in this evaluation; this does not show that randomization improves performance.`,
      `<b>标准布局与随机布局。</b>在 12 个泛化任务上（每种布局各 25 局），标准布局为 ${K.f2(s.score)}（SR ${pct(s.sr)}），随机杂乱布局为 ${K.f2(r.score)}（SR ${pct(r.sr)}）。本次评测中未见随机杂乱布局下的整体下降；这并不说明随机化会提升表现。`);

    const cell = (v) => `${K.f2(v[0])} / ${pct(v[1])}`;
    $("cmp-tbl").innerHTML = `<thead><tr><th class="r">${K.L("Rank", "排名")}</th><th>${K.L("Solution", "方案")}</th><th>${K.L("Contributor", "提交方")}</th><th>${K.L("Base model", "基座模型")}</th>`
      + DIMS.map(([, en, zh]) => `<th class="r">${K.L(en, zh)}</th>`).join("") + `</tr></thead><tbody>`
      + D.entries.map((e) => `<tr class="${e.me ? "me" : ""}"><td class="r">${e.rank}</td><td>${e.me ? `<span class="m">${name(e)}</span>` : name(e)}</td><td>${K.esc(e.contributor)}</td><td>${K.esc(e.base)}</td>`
        + DIMS.map(([k]) => `<td class="r">${e.me && k === "avg" ? `<span class="m">${cell(e[k])}</span>` : cell(e[k])}</td>`).join("") + `</tr>`).join("") + `</tbody>`;

    const pack = D.tasks.find((t) => t.id === "pack_objects_into_box");
    $("task-cap").innerHTML = K.L(
      `SR (%) and Score per task, 50 episodes each. For Generalization tasks the two right-hand columns split SR into 25 standard and 25 randomized episodes (for ${pack.id}, the score is ${K.f2(pack.score_std)} standard and ${K.f2(pack.score_rand)} randomized). Cell shading follows SR.`,
      `每个任务 50 局的 SR（%）与 Score。泛化任务右侧两列把 SR 拆分为标准布局 25 局与随机布局 25 局（${pack.id} 的 Score 分别为 ${K.f2(pack.score_std)} 与 ${K.f2(pack.score_rand)}）。单元格底色按 SR 深浅。`);
    const sub = (v) => (v == null ? `<td class="r" style="color:var(--quiet)">—</td>` : `<td class="h" style="background:${K.heat(v)}">${K.f2(v)}</td>`);
    $("task-tbl").innerHTML = `<thead><tr><th>${K.L("Task", "任务")}</th><th class="r">SR (%)</th><th class="r">Score</th><th class="r">${K.L("Standard SR", "标准布局 SR")}</th><th class="r">${K.L("Randomized SR", "随机布局 SR")}</th></tr></thead><tbody>`
      + D.dims.map((d) => `<tr class="grp"><td colspan="5">${K.L(d.en, d.zh)} · ${K.f2(d.score)} / ${pct(d.sr)}</td></tr>`
        + D.tasks.filter((t) => t.dim === d.id).map((t) => `<tr><td class="tid">${t.id}</td><td class="h" style="background:${K.heat(t.sr)}">${K.f2(t.sr)}</td><td class="h">${K.f2(t.score)}</td>${sub(t.sr_std)}${sub(t.sr_rand)}</tr>`).join("")).join("")
      + `</tbody>`;

    drawRank();
    drawRadar();
  }

  K.page(render);
  K.reveal();
})();
