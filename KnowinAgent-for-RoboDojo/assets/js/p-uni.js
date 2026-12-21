// KnowinAgent-Uni homepage: official RoboDojo-Agent results, per-dimension radar breakdowns, generalization chart, and clean rollout gallery.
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

  // Higher-contrast academic series styling
  const STYLE = {
    "KnowinAgent-Uni Lite": { c: "#8c6b45", w: 2.5, dash: "" },
    "HERON-WorldRUA": { c: "#2f6b9a", w: 1.85, dash: "" },
    "SOLVE-Base": { c: "#3f826d", w: 1.75, dash: "" },
    "ActBridge v1.0": { c: "#c26d53", w: 1.65, dash: "" },
    "GPT-6 Astra": { c: "#7b6ea8", w: 1.6, dash: "4.5 3" },
  };
  const FALLBACK_COLORS = ["#2f6b9a", "#3f826d", "#c26d53", "#7b6ea8"];
  const othersAll = D.entries.filter((e) => !e.me);
  const styleOf = (sol, idx = 0) => STYLE[sol] || { c: FALLBACK_COLORS[idx % FALLBACK_COLORS.length], w: 1.65, dash: "" };
  const color = new Map(othersAll.map((e, i) => [e.solution, styleOf(e.solution, i).c]));
  color.set(me.solution, styleOf(me.solution).c);

  // Visibility set for the 5 Agent entries on the unified 4D radar
  const shown = new Set(D.entries.map((e) => e.solution));
  let hot = null;
  let radarReady = false;

  const dimMetaOf = (id) => DIMS.find(([k]) => k === id) || DIMS[0];

  function selectDim(v) {
    state.dim = v;
    hot = null;
    $("u-dim")?.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    drawRank();
    drawRadar();
    renderDimTable();
  }

  $("u-dim").innerHTML = DIMS.map(([k, en, zh]) => `<button data-v="${k}" class="${k === state.dim ? "on" : ""}">${K.both(en, zh)}</button>`).join("");
  K.seg($("u-dim"), (v) => selectDim(v));
  K.seg($("u-metric"), (v) => { hot = null; state.metric = v; drawRank(); drawRadar(); });

  const rowEls = new Map();
  function drawRank() {
    const [, dimEn, dimZh] = dimMetaOf(state.dim);
    const rankHead = $("u-rank-head");
    if (rankHead) {
      rankHead.innerHTML = `<strong>${K.L(`${dimEn} · Conforming Agent Ranking`, `${dimZh} · 合规 Agent 方案排名`)}</strong><span>${state.metric === "sr" ? "SR (%)" : "Score"}</span>`;
    }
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
    const W = 520, H = 424, cx = 260, cy = 212, Rad = 132, n = AXES.length;
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const at = (i, v) => [cx + Rad * (Math.max(0, v) / 100) * Math.cos(ang(i)), cy + Rad * (Math.max(0, v) / 100) * Math.sin(ang(i))];
    const pts = (arr) => arr.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
    const val = (e, k) => e[k][I[state.metric]];

    const focusIdx = AXES.findIndex(([k]) => k === state.dim);
    const hasFocus = focusIdx >= 0;

    // Background grid diamonds & faint spokes
    const grid = [20, 40, 60, 80, 100].map((v) => `<polygon class="ring${v === 100 ? " outer" : " dash"}" points="${pts(AXES.map((_, i) => at(i, v)))}"/>`).join("")
      + AXES.map(([k], i) => {
        const [x, y] = at(i, 100);
        return `<line class="spoke" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${hasFocus && i !== focusIdx ? "#e8e4db" : "#e3dfd6"}" stroke-width="1"/>`;
      }).join("");

    // Soft warm glow band behind the selected spoke (sits beneath polygons)
    let focusHalo = "";
    let xf = 0, yf = 0;
    if (hasFocus) {
      [xf, yf] = at(focusIdx, 104);
      focusHalo = `<line x1="${cx}" y1="${cy}" x2="${xf.toFixed(1)}" y2="${yf.toFixed(1)}" stroke="#eadfcd" stroke-width="11" stroke-linecap="round" opacity="0.88"/>`;
    }

    const poly = (e, idx = 0) => {
      const st = styleOf(e.solution, idx), c = st.c, mine = !!e.me;
      const p = AXES.map(([k], i) => at(i, val(e, k)));
      const tip = `${K.esc(e.solution)}: ${AXES.map(([k, en, zh]) => `${K.L(en, zh)} ${fmt(val(e, k))}`).join(" · ")}`;
      const dashAttr = st.dash ? ` stroke-dasharray="${st.dash}"` : "";
      const fillOp = hasFocus ? (mine ? 0.11 : 0.025) : (mine ? 0.17 : 0.045);
      const strokeOp = hasFocus ? (mine ? 0.72 : 0.45) : 1;
      const vCircles = p.map(([x, y], i) => {
        const vOp = hasFocus && i !== focusIdx ? ` opacity="0.38"` : (hasFocus ? ` opacity="0"` : "");
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${mine ? 3.8 : 2.5}" fill="${mine ? "#fff" : c}" stroke="${c}" stroke-width="${mine ? 2.1 : 0}"${vOp}/>`;
      }).join("");
      return `<g class="poly${mine ? " me" : ""}${hot === e.solution ? " hot" : ""}" data-m="${K.esc(e.solution)}" style="transform-origin:${cx}px ${cy}px"><title>${tip}</title>
        <polygon points="${pts(p)}" fill="${c}" fill-opacity="${fillOp}" stroke="${c}" stroke-opacity="${strokeOp}" stroke-width="${st.w}" stroke-linejoin="round"${dashAttr}/>
        ${vCircles}</g>`;
    };

    const ticks = [20, 40, 60, 80, 100].map((v) =>
      `<text class="tick" x="${cx + 4}" y="${(cy - Rad * v / 100 - 3).toFixed(1)}" opacity="${hasFocus && focusIdx === 0 ? 0.4 : 1}">${v}</text>`
    ).join("");

    // Foreground emphasized spoke & crisp enlarged markers along the focused dimension
    let focusTop = "";
    if (hasFocus) {
      const [fk, fEn, fZh] = AXES[focusIdx];
      const activeOthers = othersAll.filter((e) => shown.has(e.solution));
      const otherDots = activeOthers.map((e, i) => {
        const [px, py] = at(focusIdx, val(e, fk));
        const st = styleOf(e.solution, i);
        const op = hot && hot !== e.solution ? ` opacity="0.22"` : "";
        return `<g class="poly${hot === e.solution ? " hot" : ""}" data-m="${K.esc(e.solution)}"${op}><title>${K.esc(e.solution)} · ${K.L(fEn, fZh)}: ${fmt(val(e, fk))}</title>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${st.c}" stroke="#fff" stroke-width="1.6"/></g>`;
      }).join("");
      const [mx, my] = at(focusIdx, val(me, fk));
      const meOp = hot && hot !== me.solution ? ` opacity="0.35"` : "";
      const meDot = `<g class="poly me${hot === me.solution ? " hot" : ""}" data-m="${K.esc(me.solution)}"${meOp}><title>${K.esc(me.solution)} · ${K.L(fEn, fZh)}: ${fmt(val(me, fk))}</title>
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5.8" fill="#fff" stroke="#8c6b45" stroke-width="2.7"/></g>`;

      focusTop = `<line x1="${cx}" y1="${cy}" x2="${xf.toFixed(1)}" y2="${yf.toFixed(1)}" stroke="#8c6b45" stroke-width="3.2" stroke-linecap="round" pointer-events="none"/>
        <circle cx="${cx}" cy="${cy}" r="3.2" fill="#8c6b45" pointer-events="none"/>
        ${otherDots}${meDot}`;
    }

    // Four clickable axis labels, with a prominent warm pill framing the selected dimension
    const labels = AXES.map(([k, en, zh], i) => {
      const active = i === focusIdx;
      const dimmed = hasFocus && !active;
      const pw = K.lang === "zh"
        ? Math.max(82, zh.length * 15 + 34)
        : Math.max(88, Math.round(en.length * 7.8 + 26));
      let tx, ty, tv, anchor, px, py;
      if (i === 0) {
        tx = cx; ty = 33; tv = 50; anchor = "middle"; px = cx - pw / 2; py = 14;
      } else if (i === 1) {
        tx = 416; ty = 208; tv = 225; anchor = "start"; px = 404; py = 190;
      } else if (i === 2) {
        tx = cx; ty = 381; tv = 398; anchor = "middle"; px = cx - pw / 2; py = 362;
      } else {
        tx = 104; ty = 208; tv = 225; anchor = "end"; px = 116 - pw; py = 190;
      }
      const pill = active
        ? `<rect x="${px.toFixed(1)}" y="${py}" width="${pw}" height="44" rx="8" fill="#f8f2e8" stroke="#c79e6f" stroke-width="1.35"/>`
        : "";
      const txtStyle = active ? ` style="font-size:14.5px;font-weight:700;fill:#1c1c1a"` : "";
      const valStyle = active ? ` style="font-size:13px;font-weight:700;fill:#8c6b45"` : "";
      return `<g class="ax-hit" data-dim="${k}"${dimmed ? ` opacity="0.42"` : ""}>
        ${pill}
        <text class="ax${active ? " on" : ""}" x="${tx}" y="${ty}" text-anchor="${anchor}"${txtStyle}>${K.L(en, zh)}</text>
        <text class="axv" x="${tx}" y="${tv}" text-anchor="${anchor}"${valStyle}>${fmt(val(me, k))}</text>
      </g>`;
    }).join("");

    const head = $("u-radar-head");
    if (head) {
      if (!hasFocus) {
        head.innerHTML = `<strong>${K.L("Overall · Four-Dimension Capability Profile", "综合视图 · 四维能力分布画像")}</strong><span>${K.L(`KnowinAgent-Uni Lite: ${fmt(me.avg[I[state.metric]])}`, `KnowinAgent-Uni Lite：${fmt(me.avg[I[state.metric]])}`)}</span>`;
      } else {
        const [fk, fEn, fZh] = AXES[focusIdx];
        head.innerHTML = `<strong>${K.L(`${fEn} · Highlighted Axis`, `当前高亮：${fZh}维度轴线`)}</strong><span>${K.L(`KnowinAgent-Uni Lite: ${fmt(val(me, fk))}`, `KnowinAgent-Uni Lite：${fmt(val(me, fk))}`)}</span>`;
      }
    }

    const radarEl = $("u-radar");
    radarEl.classList.toggle("hl", !!hot);
    radarEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${K.L("Four-dimension radar chart", "四维雷达图")}">${grid}${focusHalo}${othersAll.filter((e) => shown.has(e.solution)).map((e, i) => poly(e, i)).join("")}${poly(me)}${ticks}${focusTop}${labels}</svg>`;
    if (!radarReady) {
      radarReady = true;
      setTimeout(() => radarEl.classList.add("ready"), 1100);
    }

    $("u-legend").innerHTML = [me, ...othersAll].map((e, i) => {
      const st = styleOf(e.solution, i - 1);
      const swatch = st.dash
        ? `<i class="dash" style="color:${st.c}"></i>`
        : `<i style="background:${st.c}"></i>`;
      return `<button class="${e.me ? "me" : shown.has(e.solution) ? "" : "off"}" data-kind="entry" data-m="${K.esc(e.solution)}">${swatch}${K.esc(e.solution)}</button>`;
    }).join("");

    const cap = $("u-radar-cap");
    if (cap) {
      cap.innerHTML = K.L(
        `<b>Four-dimension capability profile</b> of rule-conforming Agent entries (GPT-6 Astra baseline dashed). Switch dimension tabs or click an axis to highlight that dimension.`,
        `合规 Agent 系统的<b>四维能力分布画像</b>（GPT-6 Astra 官方基线以虚线表示）。切换上方维度标签或直接点击轴名即可高亮对应维度轴线。`
      );
    }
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
  $("u-radar").addEventListener("click", (e) => {
    const ax = e.target.closest(".ax-hit[data-dim]");
    if (ax) selectDim(ax.dataset.dim === state.dim ? "avg" : ax.dataset.dim);
  });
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

  function renderDimTable() {
    const tbl = $("dim-tbl");
    if (!tbl) return;
    tbl.innerHTML = `<thead><tr><th>${K.L("Dimension", "能力维度")}</th><th class="r">${K.L("Tasks", "任务数")}</th><th class="r">Score</th><th class="r">SR</th></tr></thead><tbody>`
      + D.dims.map((d) => {
        const on = state.dim === d.id;
        return `<tr class="${on ? "me click" : "click"}" data-dim="${d.id}"><td>${on ? `<span class="m">${K.L(d.en, d.zh)}</span>` : K.L(d.en, d.zh)}</td><td class="r">${d.tasks}</td><td class="r">${on ? `<span class="m">${K.f2(d.score)}</span>` : K.f2(d.score)}</td><td class="r">${on ? `<span class="m">${pct(d.sr)}</span>` : pct(d.sr)}</td></tr>`;
      }).join("")
      + `<tr class="${state.dim === "avg" ? "me click" : "click"}" data-dim="avg"><td>${state.dim === "avg" ? `<span class="m">${K.L("Average (without Open)", "四维等权平均（不含 Open）")}</span>` : K.L("Average (without Open)", "四维等权平均（不含 Open）")}</td><td class="r">${D.average.tasks}</td><td class="r">${state.dim === "avg" ? `<span class="m">${K.f2(D.average.score)}</span>` : K.f2(D.average.score)}</td><td class="r">${state.dim === "avg" ? `<span class="m">${pct(D.average.sr)}</span>` : pct(D.average.sr)}</td></tr></tbody>`;
  }

  $("dim-tbl")?.addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-dim]");
    if (tr) selectDim(tr.dataset.dim);
  });

  function render() {
    renderDimTable();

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
