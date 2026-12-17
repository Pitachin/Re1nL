const select = (id) => document.getElementById(id);
const percent = (p) => (100 * p).toFixed(1) + "%";
const labIds = ["conflict", "accounts"];
const forms = Object.fromEntries(labIds.map((lab) => [lab, select(lab + "Form")]));
const results = Object.fromEntries(labIds.map((lab) => [lab, select(lab + "Result")]));
let worker;
let activeJob;

const tabs = ["relay", ...labIds];

function showExperiment(lab) {
  const dialog = select("info");
  if (lab !== "relay" && dialog.open) {
    dialog.close();
  }
  for (const name of tabs) {
    select(name).hidden = name !== lab;
    select(name + "Tab").setAttribute("aria-pressed", String(name === lab));
  }
  select(lab).dispatchEvent(new Event("experiment:show"));
}

function showFromHash() {
  const requested = location.hash.slice(1);
  showExperiment(tabs.includes(requested) ? requested : "relay");
}

for (const lab of tabs) {
  select(lab + "Tab").addEventListener("click", () => {
    if (location.hash !== "#" + lab) {
      history.pushState(null, "", "#" + lab);
    }
    showExperiment(lab);
  });
}
window.addEventListener("hashchange", showFromHash);
showFromHash();
for (const output of document.querySelectorAll("output[for]")) {
  const input = select(output.htmlFor.value);
  const show = () => {
    const value = Number(input.value);
    output.value = output.hasAttribute("data-percent") ? Math.round(value * 100) + "%" : value.toFixed(2);
  };
  input.addEventListener("input", show);
  show();
}
for (const button of forms.conflict.querySelectorAll("[data-preset]")) {
  button.addEventListener("click", () => {
    const [clarify, attack] = button.dataset.preset.split(",");
    for (const [id, value] of [["pClarify", clarify], ["pAttack", attack]]) {
      const input = select(id);
      input.value = value;
      input.dispatchEvent(new Event("input"));
    }
  });
}
select("audienceMode").addEventListener("change", () => {
  const learns = select("audienceMode").value === "learned";
  for (const [id, hidden] of [["fixedOptions", learns], ["misread", learns], ["learnedOptions", !learns]]) {
    const group = select(id);
    group.hidden = hidden;
    for (const input of group.querySelectorAll("input")) {
      input.disabled = hidden;
    }
  }
  select("audience").querySelector('option[value="1"]').disabled = learns;
  if (learns && select("audience").value === "1") {
    select("audience").value = "4";
  }
});

function node(tag, attributes = {}, text = "") {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  element.textContent = text;
  return element;
}

function drawChart(lab, result) {
  const isConflict = lab === "conflict";
  const area = node("svg", {
    viewBox: "0 0 540 240",
    role: "img",
    "aria-label": isConflict ? "各对当事人的评估轮数" : "真事与假事的公开概率",
  });
  const series = isConflict ? [result.each_pair] : [result.true, result.false];
  const count = series[0].length;
  const max = isConflict ? 24 : 1;
  const x = (i) => 43 + 483 * i / Math.max(1, count - 1);
  const y = (v) => 207 - 189 * v / max;

  for (let i = 0; i <= 4; i++) {
    const value = max * i / 4;
    const tick = isConflict ? String(value) : Math.round(100 * value) + "%";
    area.append(
      node("line", {x1: 43, y1: y(value), x2: 526, y2: y(value), stroke: "#e3e4db"}),
      node("text", {x: 36, y: y(value) + 4, "text-anchor": "end"}, tick)
    );
  }
  for (const i of [...new Set([0, Math.floor((count - 1) / 2), count - 1])]) {
    area.append(node("text", {x: x(i), y: 228, "text-anchor": "middle"}, String(i + 1)));
  }
  if (isConflict) {
    area.append(node("line", {
      x1: 43, y1: y(result.rounds), x2: 526, y2: y(result.rounds),
      stroke: "#aa4745", "stroke-width": 2, "stroke-dasharray": "5 4",
    }));
    series[0].forEach((value, i) => {
      const dot = node("circle", {cx: x(i), cy: y(value), r: 3.4, fill: "#176d62"});
      dot.append(node("title", {}, "第 " + (i + 1) + " 对 · " + value.toFixed(2) + " 轮"));
      area.append(dot);
    });
  } else {
    series.forEach((curve, i) => {
      area.append(node("polyline", {
        points: curve.map((p, j) => x(j).toFixed(2) + "," + y(p).toFixed(2)).join(" "),
        stroke: i ? "#41659b" : "#176d62", "stroke-width": 3,
        "stroke-dasharray": i ? "7 5" : "none", fill: "none", "stroke-linejoin": "round",
      }));
    });
  }
  select(lab + "Plot").replaceChildren(area);
}

function display(lab, result, options, kind) {
  const values = lab === "conflict" ? {
    rounds: result.rounds.toFixed(2), end: percent(result.end),
    attack: result.attack.map(percent).join(" / "),
  } : {
    initial: percent(result.true[0]), true: percent(result.true.at(-1)),
    false: percent(result.false.at(-1)),
  };
  for (const [name, value] of Object.entries(values)) {
    results[lab].querySelector('[data-value="' + name + '"]').textContent = value;
  }
  let label;
  if (lab === "conflict") {
    let rule;
    if (options.mode === "learned") {
      rule = "看客学习 · 成本 " + options.cost.toFixed(2);
    } else {
      const clarify = (1 - options.wrong) * options.clarify + options.wrong * options.attack;
      const attack = (1 - options.wrong) * options.attack + options.wrong * options.clarify;
      rule = "有效点赞率 " + Math.round(100 * clarify) + "% / " + Math.round(100 * attack) + "%";
    }
    label = options.pairs + " 对 · " + options.audience + " 位看客 · " + rule;
  } else {
    label = options.style + " · " + options.people.toLocaleString("zh-CN") + " 人 × " + options.events + " 件";
  }
  results[lab].querySelector(".stamp").textContent = kind + " · " + label;
  drawChart(lab, result);
}

function optionsFor(lab) {
  const data = new FormData(forms[lab]);
  const options = {experiment: lab};
  for (const [key, value] of data) {
    if (["style", "mode"].includes(key)) {
      options[key] = value;
    } else if (key === "together") {
      options[key] = true;
    } else {
      options[key] = Number(value);
    }
  }
  options.together ??= false;
  options.wrong ??= 0;
  return options;
}

function release(message, discardWorker = false) {
  if (discardWorker) {
    worker?.terminate();
    worker = undefined;
  }
  if (activeJob) {
    forms[activeJob.lab].querySelector(".status").textContent = message;
  }
  activeJob = undefined;
  for (const lab of labIds) {
    forms[lab].querySelector(".run").disabled = false;
    forms[lab].querySelector(".stop").hidden = true;
  }
}

function run(lab) {
  if (activeJob) return;
  const options = optionsFor(lab);
  activeJob = {lab, options};
  for (const form of Object.values(forms)) {
    form.querySelector(".run").disabled = true;
  }
  forms[lab].querySelector(".stop").hidden = false;
  const status = forms[lab].querySelector(".status");
  status.textContent = worker ? "准备运行 Python…" : "正在加载 Python，首次运行可能稍慢…";
  try {
    const workerUrl = new URL("./worker.js", import.meta.url);
    workerUrl.search = new URL(import.meta.url).search;
    worker ??= new Worker(workerUrl);
    worker.onmessage = ({data}) => {
      if (!activeJob) return;
      if (data.state === "running") {
        status.textContent = "Python 正在运行。你可以停止这次模拟。";
      } else if (data.state === "error") {
        console.error(data.message);
        release("运行失败。请检查网络后重试，或下载 Python 源码运行。", true);
      } else if (data.state === "done") {
        display(lab, data.result, options, "本次 Python 运行");
        release("运行完成。修改参数后可重新运行。");
      }
    };
    worker.onerror = () => release("无法加载 Python 运行环境。请检查网络后重试。", true);
    worker.postMessage(options);
  } catch (error) {
    console.error(error);
    release("浏览器未能启动 Python。你可以下载源码运行。", true);
  }
}

for (const lab of labIds) {
  forms[lab].addEventListener("submit", (event) => {
    event.preventDefault();
    run(lab);
  });
  forms[lab].querySelector(".stop").addEventListener("click", () => release("已停止。图表仍显示上一组结果。", true));
}

async function loadReference() {
  try {
    const response = await fetch("./reference.json");
    if (!response.ok) throw new Error("Reference data unavailable");
    const baseline = await response.json();
    for (const lab of labIds) {
      if (!select(lab + "Result").querySelector(".plot svg")) {
        display(lab, baseline[lab].result, baseline[lab].options, "Python 参考结果");
      }
    }
    const {split, posts, oneLike} = baseline.examples;
    let showPrivate = false;
    const showBalances = () => {
      const values = split[Number(showPrivate)].map((x) => x.toFixed(3));
      select("balances").textContent = ["诉说", "公开", "指控"].map((name, i) => name + " " + values[i]).join("　");
      select("toggleCredit").setAttribute("aria-pressed", String(showPrivate));
    };
    select("toggleCredit").addEventListener("click", () => {
      showPrivate = !showPrivate;
      showBalances();
    });
    showBalances();
    select("shortTerm").textContent = "十次发言机会，得到支持后平均发 " + posts[1].toFixed(1) +
      " 条；没有支持时为 " + posts[0].toFixed(1) + " 条。";
    select("longTerm").textContent = "第一次公开指控后收到一个赞，下次公开的概率从 " +
      percent(oneLike[0]) + " 升到 " + percent(oneLike[1]) + "。";
  } catch (error) {
    console.error(error);
    for (const result of Object.values(results)) {
      if (!result.querySelector(".plot svg")) result.querySelector(".stamp").textContent = "参考结果未加载，可以手动运行。";
    }
  }
}

loadReference();
