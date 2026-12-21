// KnowinAgent-Uni homepage: official RoboDojo-Agent results, generalization chart, and clean rollout gallery.
(async function () {
  const D = await K.json("data/uni_official.json");
  const $ = (id) => document.getElementById(id);
  const AXES = D.dims.map((d) => [d.id, d.en, d.zh]);
  const DIMS = [["avg", "Overall", "综合"], ...AXES];
  const I = { score: 0, sr: 1 };
  const state = { metric: "sr", dim: "avg" };
  const me = D.entries.find((e) => e.me);
  const pct = (v) => `${K.f2(v)}%`;
  const fmt = (v, m = state.metric) => (m === "sr" ? pct(v) : K.f2(v));
  const name = (e) => K.esc(e.solution) + (e.solution_note ? ` <span class="note">(${K.L(...e.solution_note)})</span>` : "");
  const COLORS = ["#5f7a99", "#7f9c86", "#b08a8f", "#8e86ad"];
  const othersAll = D.entries.filter((e) => !e.me);
  const color = new Map(othersAll.map((e, i) => [e.solution, COLORS[i % COLORS.length]]));
  color.set(me.solution, "#8c6b45");
  const shown = new Set(D.entries.map((e) => e.solution));
  let hot = null;

  $("u-dim").innerHTML = DIMS.map(([k, en, zh]) => `<button data-v="${k}" class="${k === state.dim ? "on" : ""}">${K.both(en, zh)}</button>`).join("");
  K.seg($("u-dim"), (v) => { state.dim = v; drawRank(); drawRadar(); });
  K.seg($("u-metric"), (v) => { state.metric = v; drawRank(); drawRadar(); });

  const rowEls = new Map();
  function drawRank() {
    const key = (e) => e[state.dim][I[state.metric]];
    const list = D.entries.slice().sort((a, b) => key(b) - key(a));
    const box = $("u-rank");
    box.style.height = `${list.length * 40}px`;
    list.forEach((e, i) => {
      let el = rowEls.get(e.solution);
      if (!el) {
        el = document.createElement("div");
        el.className = `row${e.me ? " me" : ""}`;
        el.innerHTML = `<span class="i"></span><span class="n"></span><div class="t"><i></i></div><span class="v"></span>`;
        el.style.top = `${i * 40}px`;
        box.append(el);
        rowEls.set(e.solution, el);
      }
      el.style.top = `${i * 40}px`;
      el.querySelector(".i").textContent = i + 1;
      el.querySelector(".n").textContent = e.solution;
      el.querySelector(".v").textContent = fmt(key(e));
      requestAnimationFrame(() => (el.querySelector(".t i").style.width = `${Math.max(0, key(e))}%`));
    });
  }

  function drawRadar() {
    const W = 470, H = 400, cx = W / 2, cy = 202, Rad = 138, n = AXES.length;
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const at = (i, v) => [cx + Rad * (v / 100) * Math.cos(ang(i)), cy + Rad * (v / 100) * Math.sin(ang(i))];
    const pts = (arr) => arr.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
    const val = (e, k) => e[k][I[state.metric]];
    const poly = (e) => {
      const c = color.get(e.solution), mine = !!e.me, p = AXES.map(([k], i) => at(i, val(e, k)));
      const tip = `${K.esc(e.solution)}: ${AXES.map(([k, en, zh]) => `${K.L(en, zh)} ${fmt(val(e, k))}`).join(" · ")}`;
      return `<g class="poly${mine ? " me" : ""}${hot === e.solution ? " hot" : ""}" data-m="${K.esc(e.solution)}" style="transform-origin:${cx}px ${cy}px"><title>${tip}</title>
        <polygon points="${pts(p)}" fill="${c}" fill-opacity="${mine ? 0.17 : 0.04}" stroke="${c}" stroke-width="${mine ? 2.4 : 1.5}" stroke-linejoin="round"/>
        ${p.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${mine ? 3.6 : 2.4}" fill="${mine ? "#fff" : c}" stroke="${c}" stroke-width="${mine ? 2 : 0}"/>`).join("")}</g>`;
    };
    const grid = [20, 40, 60, 80, 100].map((v) => `<polygon class="ring${v === 100 ? " outer" : " dash"}" points="${pts(AXES.map((_, i) => at(i, v)))}"/>`).join("")
      + AXES.map(([k], i) => { const [x, y] = at(i, 100); return `<line class="spoke${state.dim === k ? " on" : ""}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join("");
    const ticks = [20, 40, 60, 80, 100].map((v) => `<text class="tick" x="${cx + 4}" y="${(cy - Rad * v / 100 - 3).toFixed(1)}">${v}</text>`).join("");
    const labels = AXES.map(([k, en, zh], i) => {
      const [x, y] = at(i, 115), c = Math.cos(ang(i)), s = Math.sin(ang(i));
      const anchor = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
      const dy = s < -0.5 ? -14 : s > 0.5 ? 8 : -4;
      return `<text class="ax${state.dim === k ? " on" : ""}" x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}">${K.L(en, zh)}</text>
        <text class="axv" x="${x.toFixed(1)}" y="${(y + dy + 17).toFixed(1)}" text-anchor="${anchor}">${fmt(val(me, k))}</text>`;
    }).join("");
    $("u-radar").classList.toggle("hl", !!hot);
    $("u-radar").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${K.L("Four-dimension radar chart", "四维雷达图")}">${grid}${othersAll.filter((e) => shown.has(e.solution)).map(poly).join("")}${poly(me)}${ticks}${labels}</svg>`;
    $("u-legend").innerHTML = [me, ...othersAll].map((e) => `<button class="${e.me ? "me" : shown.has(e.solution) ? "" : "off"}" data-m="${K.esc(e.solution)}"><i style="background:${color.get(e.solution)}"></i>${K.esc(e.solution)}</button>`).join("");
  }

  $("u-legend").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.classList.contains("me")) return;
    const m = b.dataset.m; shown.has(m) ? shown.delete(m) : shown.add(m); drawRadar();
  });
  const setHot = (m) => {
    if (hot === m) return; hot = m;
    $("u-radar").classList.toggle("hl", !!m);
    $("u-radar").querySelectorAll(".poly").forEach((g) => g.classList.toggle("hot", g.dataset.m === m));
  };
  $("u-legend").addEventListener("mouseover", (e) => {
    const b = e.target.closest("button");
    setHot(b && (b.classList.contains("me") || shown.has(b.dataset.m)) ? b.dataset.m : null);
  });
  $("u-legend").addEventListener("mouseleave", () => setHot(null));
  $("u-radar").addEventListener("mouseover", (e) => setHot(e.target.closest(".poly")?.dataset.m ?? null));
  $("u-radar").addEventListener("mouseleave", () => setHot(null));

  function drawClutterChart() {
    const box = $("clutter-svg");
    if (!box) return;
    const genTasks = D.tasks.filter((t) => t.dim === "generalization").slice()
      .sort((a, b) => (b.sr_rand - a.sr_rand) || (b.sr_std - a.sr_std));
    const W = 596, rowH = 29, topPad = 32, botPad = 30;
    const H = topPad + genTasks.length * rowH + botPad;
    const x0 = 216, x1 = 516, span = x1 - x0;
    const xAt = (v) => x0 + (v / 100) * span;
    const stdMean = D.gen_split.standard.sr;
    const rndMean = D.gen_split.random.sr;

    const gridTicks = [0, 20, 40, 60, 80, 100].map((v) => {
      const x = xAt(v).toFixed(1);
      return `<line x1="${x}" y1="${topPad - 6}" x2="${x}" y2="${H - botPad}" stroke="#ece9e1" stroke-width="1"/>
        <text x="${x}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="#9a978f">${v}%</text>`;
    }).join("");

    const meanLines = `
      <line x1="${xAt(stdMean).toFixed(1)}" y1="${topPad - 10}" x2="${xAt(stdMean).toFixed(1)}" y2="${H - botPad}" stroke="#9a978f" stroke-width="1.1" stroke-dasharray="3 3"/>
      <line x1="${xAt(rndMean).toFixed(1)}" y1="${topPad - 10}" x2="${xAt(rndMean).toFixed(1)}" y2="${H - botPad}" stroke="#8c6b45" stroke-width="1.3" stroke-dasharray="4 3"/>
      <text x="${xAt(rndMean).toFixed(1)}" y="${topPad - 15}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#8c6b45">${K.L(`Clutter mean ${K.f2(rndMean)}%`, `随机杂乱均值 ${K.f2(rndMean)}%`)}</text>
    `;

    const rowsSvg = genTasks.map((t, idx) => {
      const y = topPad + idx * rowH + rowH / 2;
      const xs = xAt(t.sr_std), xr = xAt(t.sr_rand);
      const gain = t.sr_rand >= t.sr_std;
      const segColor = gain ? "#8c6b45" : "#b8b4ab";
      const label = t.id;
      const tip = `${t.id}: ${K.L("Standard", "标准")} ${t.sr_std}% → ${K.L("Randomized clutter", "随机杂乱")} ${t.sr_rand}%`;
      return `<g><title>${tip}</title>
        <line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" stroke="#f6f4ef" stroke-width="1"/>
        <text x="${x0 - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11.5" fill="#2c2b28" font-family="var(--mono)">${K.esc(label)}</text>
        <line x1="${xs.toFixed(1)}" y1="${y.toFixed(1)}" x2="${xr.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${segColor}" stroke-width="2.1" stroke-linecap="round"/>
        <circle cx="${xs.toFixed(1)}" cy="${y.toFixed(1)}" r="4.1" fill="#ffffff" stroke="#8a867d" stroke-width="1.8"/>
        <circle cx="${xr.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#8c6b45" stroke="#ffffff" stroke-width="1.1"/>
        <text x="${x1 + 10}" y="${(y + 4).toFixed(1)}" text-anchor="start" font-size="11" fill="${gain ? "#8c6b45" : "#74726c"}" font-weight="${gain ? "600" : "400"}">${t.sr_std}→${t.sr_rand}%</text>
      </g>`;
    }).join("");

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${K.L("Standard vs randomized clutter success rate", "标准布局与随机杂乱布局成功率对比")}">${gridTicks}${meanLines}${rowsSvg}</svg>`;
  }

  function render() {
    $("dim-tbl").innerHTML = `<thead><tr><th>${K.L("Dimension", "能力维度")}</th><th class="r">${K.L("Tasks", "任务数")}</th><th class="r">Score</th><th class="r">SR</th></tr></thead><tbody>`
      + D.dims.map((d) => `<tr><td>${K.L(d.en, d.zh)}</td><td class="r">${d.tasks}</td><td class="r">${K.f2(d.score)}</td><td class="r">${pct(d.sr)}</td></tr>`).join("")
      + `<tr class="me"><td><span class="m">${K.L("Average (without Open)", "四维等权平均（不含 Open）")}</span></td><td class="r">${D.average.tasks}</td><td class="r"><span class="m">${K.f2(D.average.score)}</span></td><td class="r"><span class="m">${pct(D.average.sr)}</span></td></tr></tbody>`;

    const cell = (v) => `${K.f2(v[0])} / ${pct(v[1])}`;
    $("cmp-tbl").innerHTML = `<thead><tr><th>${K.L("Solution", "方案")}</th><th>${K.L("Contributor", "提交团队")}</th><th>${K.L("Base model", "基座模型")}</th>`
      + DIMS.map(([, en, zh]) => `<th class="r">${K.L(en, zh)}</th>`).join("") + `</tr></thead><tbody>`
      + D.entries.slice().sort((a, b) => b.avg[1] - a.avg[1]).map((e) => `<tr class="${e.me ? "me" : ""}"><td>${e.me ? `<span class="m">${name(e)}</span>` : name(e)}</td><td>${K.esc(e.contributor)}</td><td>${K.esc(e.base)}</td>`
        + DIMS.map(([k]) => `<td class="r">${e.me && (k === "avg" || k === "generalization" || k === "precision" || k === "longHorizon") ? `<span class="m">${cell(e[k])}</span>` : cell(e[k])}</td>`).join("") + `</tr>`).join("") + `</tbody>`;

    const { standard: s, random: r } = D.gen_split;
    $("uni-facts").innerHTML = [
      [`${K.f2(r.sr)}<small>%</small>`, K.L(
        `<b>Randomized clutter success rate</b> across 300 official episodes (score ${K.f2(r.score)}), matching standard layouts (${K.f2(s.sr)}% SR, score ${K.f2(s.score)}) with no overall degradation observed.`,
        `<b>随机杂乱布局成功率</b>（300 局官方盲测，均分 ${K.f2(r.score)}），与标准布局（SR ${K.f2(s.sr)}%，均分 ${K.f2(s.score)}）持平，本次评测未见整体退化。`
      )],
      [`7<small>/34</small>`, K.L(
        `<b>Tasks solved in all 50 official episodes</b> (100.00% SR) across Precision, Long-Horizon, and Memory, plus 25/25 on <code class="k">hang_mugs</code> under randomized clutter.`,
        `<b>50 局官方盲测全满通关任务</b>（100.00% SR），横跨精度、长程与记忆三大维度；另有随机杂乱布局下的 <code class="k">hang_mugs</code> 达成 25/25 全胜。`
      )],
      [`22<small>/34</small>`, K.L(
        `<b>Tasks reaching at least 90% success rate</b> over 50 episodes per task, executed by one task-agnostic codebase without per-task skill files.`,
        `<b>成功率达到 90% 及以上的任务占比</b>（每任务 50 局），全程由同一套任务无关代码与通用 SDK 驱动。`
      )],
      [`83.75<small>%</small>`, K.L(
        `<b>Long-Horizon success rate</b> (first among rule-conforming Agent entries); remaining bottlenecks concentrate in impact-timing (<code class="k">play_Xylophone</code> 10.00%) and multi-slot depth packing (<code class="k">fill_egg_holder</code> 12.00% SR, 23.10 score).`,
        `<b>长程多阶段任务成功率</b>（合规 Agent 方案第一）；当前余留短板主要集中于瞬态敲击（<code class="k">play_Xylophone</code> 10.00%）与多孔深腔装填（<code class="k">fill_egg_holder</code> 12.00% SR / 23.10 分）。`
      )],
    ].map(([v, p]) => `<div><div class="v">${v}</div><p>${p}</p></div>`).join("");

    drawRank();
    drawRadar();
    drawClutterChart();
  }

  // Featured 8 official 25fps continuous-physics KnowinAgent-Uni rollouts (uniform warm-wood tabletop, matching RSI)
  const FEATURED = [
    ["fold_clothes", "Deformable", "柔性折叠"],
    ["pour_liquid_into_cup", "Fluid pouring", "液体倾倒"],
    ["pour_balls_into_vase", "Granular pouring", "颗粒倾倒"],
    ["fasten_screws", "Multi-turn thread", "螺母旋紧"],
    ["insert_tubes", "Transparent tube", "透明插管"],
    ["build_tower", "Precision stacking", "精密搭塔"],
    ["hang_mugs", "Bimanual handover", "双臂挂杯"],
    ["organize_table", "Long-Horizon", "长程整理"],
  ];
  const tilesBox = $("uni-tiles");
  const modal = $("vmodal");
  const mvid = $("vmodal-vid");
  const mtitle = $("vmodal-title");

  function renderTiles() {
    if (!tilesBox) return;
    tilesBox.innerHTML = FEATURED.map(([id, tagEn, tagZh]) => {
      const src = `media/uni_rollouts/${id}.mp4?v=5`;
      const poster = `media/uni_rollouts/${id}.jpg?v=5`;
      return `<div class="tile" role="button" tabindex="0" data-id="${id}" data-src="${src}"><img src="${poster}" alt="${id}" loading="lazy"><div class="c"><span>${id}</span><em>${K.L(tagEn, tagZh)}</em></div></div>`;
    }).join("");
    tilesBox.querySelectorAll(".tile").forEach((el) => {
      let v;
      if (matchMedia("(hover: hover)").matches) {
        el.addEventListener("mouseenter", () => {
          v ||= el.insertBefore(Object.assign(document.createElement("video"), { src: el.dataset.src, muted: true, loop: true, playsInline: true }), el.firstChild);
          v.play().then(() => el.classList.add("playing")).catch(() => {});
        });
        el.addEventListener("mouseleave", () => { v?.pause(); el.classList.remove("playing"); });
      }
      const openModal = () => {
        if (!modal) return;
        mtitle.textContent = el.dataset.id;
        mvid.src = el.dataset.src;
        modal.classList.add("open");
        mvid.play().catch(() => {});
      };
      el.addEventListener("click", openModal);
      el.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openModal(); } });
    });
  }

  if (modal) {
    const closeModal = () => { modal.classList.remove("open"); mvid.pause(); mvid.removeAttribute("src"); };
    $("vmodal-close")?.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("open")) closeModal(); });
  }

  K.page(() => { render(); renderTiles(); });
  K.reveal();
})();
