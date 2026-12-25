import "./style.css";
import {
  createIcons,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Play,
  Plus,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  BookOpen,
  Layers,
  FileText,
  Cloud,
  Upload,
  LoaderCircle,
  Presentation,
  RefreshCw,
} from "lucide";
import { demo, layouts, themes, instructions, parse } from "./deck.js";
import { preview, esc, exportDeck } from "./render.js";
const $ = (s) => document.querySelector(s),
  root = $("main"),
  modal = $("dialog");
const icons = () =>
  createIcons({
    icons: {
      Sparkles,
      ArrowRight,
      ArrowLeft,
      ChevronLeft,
      ChevronRight,
      Download,
      Play,
      Plus,
      Copy,
      Trash2,
      Undo2,
      Redo2,
      ArrowUp,
      ArrowDown,
      X,
      Check,
      BookOpen,
      Layers,
      FileText,
      Cloud,
      Upload,
      LoaderCircle,
      Presentation,
      RefreshCw,
    },
  });
const icon = (name) => (name ? '<i data-lucide="' + name + '"></i>' : "");
const btn = (act, ic, label = "", cl = "", tip = "", disabled = false) =>
  `<button data-act="${act}" class="${cl}" ${disabled ? "disabled" : ""} title="${tip || label}" aria-label="${tip || label}">${icon(ic)}${label ? "<span>" + label + "</span>" : ""}</button>`;
const opts = (obj, val) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${val == k ? "selected" : ""}>${v}</option>`,
    )
    .join("");
const brand = '<div class="brand"><b><i></i></b>Folio Brief</div>';
let anna,
  library = [],
  deck,
  idx = 0,
  theme = 0,
  history = [],
  future = [],
  timer,
  status = "",
  noticeTimer,
  dirty = false,
  serial = Promise.resolve(),
  busy = false;
let form = { topic: "", lang: "中文", audience: "项目团队", count: 5 };
const page = () => deck.slides[idx],
  key = "folio.v1",
  embedded = window.parent !== window;
function tell(s) {
  $("#toast").textContent = s;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#toast").textContent = ""), 4500);
}
function showStatus(s) {
  status = s;
  if ($("#status")) $("#status").textContent = s;
}
function save() {
  clearTimeout(timer);
  if (!dirty) return;
  dirty = false;
  let data = structuredClone(library);
  serial = serial
    .then(async () => {
      if (anna) await anna.storage.set({ key, value: data });
      else if (!embedded) localStorage.setItem(key, JSON.stringify(data));
      else throw Error();
      if (!dirty) showStatus(anna ? "已保存至 Anna" : "已保存到本机");
    })
    .catch(() => {
      dirty = true;
      showStatus("未保存，请导出备份");
    });
}
function changed() {
  library = [deck, ...library.filter((d) => d.id !== deck.id)].slice(0, 5);
  deck.time = Date.now();
  dirty = true;
  showStatus("保存中…");
  clearTimeout(timer);
  timer = setTimeout(save, 450);
}
function swatches(full = false) {
  return themes
    .map(
      ([name, bg, a], i) =>
        `<button class="swatch ${theme === i ? "active" : ""}" data-act="theme:${i}" aria-pressed="${theme === i}" title="${name}" aria-label="${name}"><b style="background:linear-gradient(125deg,#${bg} 58%,#${a} 59%)"></b>${full ? name : ""}</button>`,
    )
    .join("");
}
function home() {
  save();
  deck = null;
  root.innerHTML = `<header>${brand}<small id="status">${status}</small>${btn("demo", "book-open", "体验示例", "outline")}</header>
<section class="home"><div class="eyebrow">ANNA AI　 /　 PRESENTATION STUDIO</div>
<h1>今天，想讲什么<span>？</span></h1>
<div class="columns">
<div class="composer">
<label for="topic">主题或原始材料 <small id="counter">${form.topic.length} / 6000</small></label>
<textarea id="topic" maxlength="6000" placeholder="例如：给产品团队做一份社区共享书架的试点提案，说明用户顾虑、执行计划与评估方式。也可以粘贴会议笔记…">${esc(form.topic)}</textarea>
<div class="examples">${["项目复盘", "产品提案", "知识分享"].map((x, i) => btn("example:" + i, "", x, "chip")).join("")}${btn("import", "upload", "导入文本", "link")}<input hidden type="file" id="file" accept=".txt,.md"></div>
<div class="fields">${[
    ["audience", "听众", ["项目团队", "管理层", "潜在客户", "学生", "公众"]],
    ["count", "页数", [3, 4, 5, 6, 7, 8]],
    ["lang", "语言", ["中文", "English"]],
  ]
    .map(
      ([k, n, arr]) =>
        `<label>${n}<select id="${k}">${opts(Object.fromEntries(arr.map((x) => [x, x + (k === "count" ? " 页" : "")])), form[k])}</select></label>`,
    )
    .join("")}</div>
${btn("make", "sparkles", "生成演示稿", "primary large")}
<small>整稿仅发起 1 次 AI 请求 · 编辑、换色与导出不消耗 AI 额度</small>
</div>
<div class="look"><div class="preview" id="sample"></div><div class="between"><strong>视觉主题</strong><small>16:9　/　PPTX</small></div><div class="palette">${swatches(true)}</div></div>
</div>
<div class="between recent"><h2>最近的演示稿</h2><small>自动保留最近 5 份，重要稿件请及时导出</small></div>
<div class="library">${library.map((d, i) => `<article><button data-act="open:${i}">${preview(d.slides[0], 0, d.slides.length, d.theme)}<strong>${esc(d.slides[0].title || "未命名")}</strong><small>${d.slides.length} 页 · ${new Date(d.time).toLocaleDateString()}</small></button>${btn("remove:" + i, "trash-2", "", "danger", "删除演示稿")}</article>`).join("") || `<div class="empty">${icon("presentation")} 还没有演示稿，${btn("demo", "", "打开免费示例 →", "link")}</div>`}</div></section>`;
  sample();
  icons();
}
function sample() {
  $("#sample").innerHTML = preview(
    {
      ...demo[0],
      title:
        form.topic
          .trim()
          .split(/[。！？，\n]/)[0]
          .slice(0, 24) || demo[0].title,
      sub: form.topic.trim() ? "演示预览　 /　 " + form.audience : demo[0].sub,
    },
    0,
    form.count,
    theme,
  );
  $("#counter").textContent = form.topic.length + " / 6000";
}
function openDeck(d, create = false) {
  deck = d;
  idx = 0;
  theme = d.theme;
  history = [];
  future = [];
  if (create) changed();
  editor();
}
function fresh(slides, meta = "") {
  openDeck(
    {
      id: crypto.randomUUID(),
      theme,
      slides: structuredClone(slides),
      meta,
      lang: form.lang,
      audience: form.audience,
    },
    true,
  );
}
function snapshot() {
  return structuredClone({ deck, idx });
}
function record() {
  history.push(snapshot());
  if (history.length > 45) history.shift();
  future = [];
}
function undo(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  ({ deck, idx } = from.pop());
  theme = deck.theme;
  changed();
  editor();
}
function thumbs() {
  return deck.slides
    .map(
      (p, i) =>
        `<button draggable="true" class="thumb ${i === idx ? "current" : ""}" data-act="slide:${i}" title="${esc(p.title)}">${i + 1}${preview(p, i, deck.slides.length, theme)}</button>`,
    )
    .join("");
}
function editor() {
  const p = page(),
    n = deck.slides.length;
  const field = (k, label, val, max, rows = 2) =>
    `<label>${label}<textarea rows="${rows}" data-field="${k}" maxlength="${max}">${esc(val)}</textarea></label>`;
  root.innerHTML = `<div class="editor"><header>${btn("back", "arrow-left", "", "", "返回首页")}${brand}<small id="status">${status}</small>${btn("undo", "undo-2", "", "", "撤销", !history.length)}${btn("redo", "redo-2", "", "", "重做", !future.length)}${btn("play", "play", "放映", "outline")}${btn("export", "download", "导出 PPTX", "primary")}</header>
<div class="studio"><aside><div class="between"><strong>页面 · ${n}</strong>${btn("add", "plus", "", "", "新增页", n >= 12)}</div><nav>${thumbs()}</nav></aside>
<div class="canvas"><div class="tools"><div class="palette">${swatches()}</div><div>${btn("up", "arrow-up", "", "", "前移", !idx)}${btn("down", "arrow-down", "", "", "后移", idx === n - 1)}${btn("copy", "copy", "", "", "复制页", n >= 12)}${btn("delete", "trash-2", "", "", "删除页", n === 1)}</div></div>
<div class="stage">${preview(p, idx, n, theme)}</div>
<div class="between"><small>${idx + 1} / ${n}　·　${layouts[p.layout]}</small><small>${esc(deck.meta || "手动编辑")}</small></div>
${field("notes", "演讲备注", p.notes, 900, 3)}</div>
<section class="panel"><div class="between"><strong>编辑本页</strong>${btn("rewrite", "refresh-cw", "AI 精简", "chip", "发送本页，调用一次 AI")}</div>
<label>版式<select id="layout">${opts(layouts, p.layout)}</select></label>
${field("title", "标题", p.title, 90)}${field("sub", "副标题", p.sub, 180, 3)}
${p.layout === "cover" ? "" : `<label>要点 <small>短标题｜说明</small></label>${[0, 1, 2].map((j) => `<textarea rows="3" aria-label="要点 ${j + 1}" data-field="${j}" maxlength="160" placeholder="要点 ${j + 1}（选填）">${esc(p.items[j] || "")}</textarea>`).join("")}`}
</section></div></div>`;
  icons();
  $(".current").scrollIntoView({ block: "nearest", inline: "nearest" });
}
function dialog(html) {
  modal.innerHTML = html;
  icons();
  if (!modal.open) modal.showModal();
}
function invalidate() {
  modal.close();
  modal.className = "";
  modal.innerHTML = "";
}
function play() {
  modal.className = "playing";
  dialog(
    `<div>${preview(page(), idx, deck.slides.length, theme)}</div><footer>${btn("prev", "chevron-left", "", "", "上一页", !idx)} ${idx + 1} / ${deck.slides.length} ${btn("next", "chevron-right", "", "", "下一页", idx === deck.slides.length - 1)}${btn("exit", "x", "退出")}</footer>`,
  );
}
function report(reply) {
  let q = reply._meta?.quotaConsumed;
  return q != null
    ? "本次 AI · " + Number(q).toFixed(5) + " 额度"
    : reply.usage?.totalTokens
      ? "本次 AI · " + reply.usage.totalTokens + " tokens"
      : "Anna AI";
}
async function generate(one) {
  if (!one && !form.topic.trim()) {
    tell("请先输入主题或材料");
    $("#topic").focus();
    return;
  }
  if (!anna) {
    tell("请在 Anna 中打开应用以使用 AI。可先体验免费示例。");
    return;
  }
  busy = true;
  dialog(
    '<div class="loading">' +
      icon("loader-circle") +
      "<h2>正在" +
      (one ? "精简本页" : "编排演示稿") +
      "…</h2>已发送一次请求，请保持窗口打开。</div>",
  );
  const n = one ? 1 : Number(form.count);
  let info = "";
  try {
    let reply = await anna.llm.complete(
      {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text:
                instructions(
                  n,
                  one ? deck.lang : form.lang,
                  one ? deck.audience : form.audience,
                  one,
                ) +
                "\n材料：" +
                JSON.stringify(one ? page() : form.topic.trim()),
            },
          },
        ],
        temperature: 0.3,
        thinking: false,
        maxTokens: one ? 850 : 600 * n + 220,
        modelPreferences: {
          costPriority: 1,
          speedPriority: 0.6,
          intelligencePriority: 0.5,
        },
      },
      { timeoutMs: 120000 },
    );
    info = report(reply);
    if (reply.stopReason === "maxTokens")
      throw Error("内容被截断，请减少页数。");
    const slides = parse(reply.content.text, n, one ? page().layout : null);
    if (one) {
      record();
      deck.slides[idx] = slides[0];
      deck.meta = info;
      changed();
      editor();
    } else fresh(slides, info);
    invalidate();
    tell(
      (slides.length === n
        ? "已生成"
        : "AI 返回 " + slides.length + " 页，已全部保留，可手动增删") +
        " · " +
        info,
    );
  } catch (e) {
    dialog(
      "<h2>生成未完成</h2><p>" +
        esc(String(e.message || e).slice(0, 220)) +
        "</p><p>" +
        esc(info) +
        " 未自动重试，原内容已保留。</p>" +
        btn("exit", "", "返回编辑", "primary"),
    );
  } finally {
    busy = false;
  }
}
async function download() {
  busy = true;
  try {
    const blob = await exportDeck(deck);
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download =
      (deck.slides[0].title || "Folio").replace(/[\\/:*?"<>|]/g, "_") + ".pptx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (anna) {
      dialog(
        "<h2>已生成 PowerPoint</h2><p>若浏览器拦截了下载，可将文件上传至 Anna 并获取临时下载链接。</p>" +
          btn("cloud", "cloud", "上传到 Anna 获取链接", "outline") +
          btn("exit", "", "完成", "primary"),
      );
    } else tell("已生成 PowerPoint");
  } catch (e) {
    tell("导出失败：" + e.message);
  } finally {
    busy = false;
  }
}
async function cloud() {
  busy = true;
  try {
    const blob = await exportDeck(deck);
    let b64 = await new Promise((res, rej) => {
      let r = new FileReader();
      r.onload = () => res(r.result.split(",")[1]);
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
    const result = await anna.upload.inline({
      filename: "Folio.pptx",
      mime_type:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      content_b64: b64,
    });
    if (new URL(result.download_url).protocol !== "https:")
      throw Error("下载地址异常");
    dialog(
      "<h2>临时下载地址</h2><p>复制到浏览器打开，请勿分享敏感内容。</p><textarea readonly>" +
        esc(result.download_url) +
        "</textarea>" +
        btn("exit", "", "完成", "primary"),
    );
    modal.querySelector("textarea").select();
  } catch (e) {
    tell("上传失败：" + e.message);
  } finally {
    busy = false;
  }
}
function move(to) {
  if (to < 0 || to >= deck.slides.length || to === idx) return;
  record();
  deck.slides.splice(to, 0, ...deck.slides.splice(idx, 1));
  idx = to;
  changed();
  editor();
}
function act(action) {
  if (busy) return;
  let [a, k] = action.split(":"),
    i = Number(k);
  switch (a) {
    case "demo":
      return fresh(demo, "免费示例");
    case "theme":
      if (!deck) {
        theme = i;
        home();
        return;
      }
      record();
      theme = deck.theme = i;
      break;
    case "example":
      form.topic = [
        "复盘社区读书会首次活动，分析报名、现场参与和后续改进。缺失的数据请标为待填。",
        "为社区共享书架设计四周试点，说明目标读者、借还流程、排班与成效评估。",
        "用生活中的例子解释机会成本，安排一个互动练习。",
      ][i];
      form.audience = ["项目团队", "管理层", "学生"][i];
      home();
      return;
    case "import":
      return $("#file").click();
    case "make":
      return generate(false);
    case "rewrite":
      return generate(true);
    case "back":
      return home();
    case "open":
      return openDeck(library[i]);
    case "remove":
      return dialog(
        "<h2>删除这份演示稿？</h2><p>" +
          esc(library[i].slides[0].title) +
          "</p>" +
          btn("exit", "", "取消") +
          btn("confirm:" + i, "", "确认删除", "primary"),
      );
    case "confirm":
      library.splice(i, 1);
      dirty = true;
      invalidate();
      home();
      return;
    case "export":
      return download();
    case "cloud":
      return cloud();
    case "play":
      return play();
    case "exit":
      return invalidate();
    case "next":
    case "prev":
      i = idx + (a === "next" ? 1 : -1);
      if (i >= 0 && i < deck.slides.length) {
        idx = i;
        editor();
        play();
      }
      return;
    case "slide":
      idx = i;
      return editor();
    case "undo":
      return undo(history, future);
    case "redo":
      return undo(future, history);
    case "up":
      return move(idx - 1);
    case "down":
      return move(idx + 1);
    case "copy":
    case "add":
      record();
      deck.slides.splice(
        idx + 1,
        0,
        a === "copy"
          ? structuredClone(page())
          : {
              layout: "cards",
              title: "新的一页",
              sub: "",
              items: [],
              notes: "",
            },
      );
      idx++;
      break;
    case "delete":
      record();
      deck.slides.splice(idx, 1);
      idx = Math.min(idx, deck.slides.length - 1);
      break;
    default:
      return;
  }
  changed();
  editor();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) act(b.dataset.act);
});
modal.oncancel = (e) => {
  e.preventDefault();
  if (!busy) invalidate();
};
document.onkeydown = (e) => {
  if (busy) return;
  if (modal.open) {
    if (
      modal.className === "playing" &&
      ["ArrowLeft", "ArrowRight", " "].includes(e.key)
    ) {
      e.preventDefault();
      act(e.key === "ArrowLeft" ? "prev" : "next");
    }
    return;
  }
  if (!deck || e.target.matches("input,textarea,select")) return;
  if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    e.preventDefault();
    act(e.shiftKey ? "redo" : "undo");
  }
  if (["ArrowRight", "ArrowLeft"].includes(e.key))
    act(
      "slide:" +
        Math.max(
          0,
          Math.min(
            deck.slides.length - 1,
            idx + (e.key === "ArrowRight" ? 1 : -1),
          ),
        ),
    );
};
root.oninput = ({ target: t }) => {
  if (t.id === "topic") {
    form.topic = t.value;
    sample();
    return;
  }
  const k = t.dataset.field;
  if (k === undefined) return;
  if (!t.dataset.editing) {
    record();
    t.dataset.editing = "yes";
  }
  if (isNaN(Number(k))) page()[k] = t.value;
  else {
    let items = [...page().items];
    while (items.length < 3) items.push("");
    items[+k] = t.value;
    page().items = items;
  }
  changed();
  $(".stage").innerHTML = preview(page(), idx, deck.slides.length, theme);
  $(".current .sheet").outerHTML = $(".stage").innerHTML;
  $("[data-act=undo]").disabled = false;
  $("[data-act=redo]").disabled = true;
};
root.onfocusout = (e) => delete e.target.dataset.editing;
root.onchange = async ({ target: t }) => {
  if (t.id === "file" && t.files[0]) {
    if (t.files[0].size > 24000) return tell("请使用 6000 字以内的文本。");
    let s = await t.files[0].text();
    if (s.length > 6000) return tell("材料超过 6000 字，请节选。");
    form.topic = s;
    home();
  } else if (t.id === "layout") {
    record();
    page().layout = t.value;
    changed();
    editor();
  } else if (Object.hasOwn(form, t.id)) {
    form[t.id] = t.value;
    sample();
  }
};
let dragging;
root.ondragstart = (e) => {
  dragging = e.target.closest(".thumb")?.dataset.act.split(":")[1];
};
root.ondragover = (e) => {
  if (e.target.closest(".thumb")) e.preventDefault();
};
root.ondrop = (e) => {
  let b = e.target.closest(".thumb");
  if (b && dragging != null) {
    e.preventDefault();
    idx = Number(dragging);
    move(Number(b.dataset.act.split(":")[1]));
  }
};
root.ondragend = () => (dragging = null);
window.addEventListener("pagehide", save);
async function start() {
  try {
    if (embedded) {
      const { AnnaAppRuntime } =
        await import("/static/anna-apps/_sdk/latest/index.js");
      anna = await AnnaAppRuntime.connect();
      status = "已连接 Anna";
      form.topic = String(anna.runtimeState?.topic || "").slice(0, 6000);
      library = (await anna.storage.get({ key }))?.value || [];
    } else {
      status = "本地预览 · AI 需连接 Anna";
      library = JSON.parse(localStorage.getItem(key) || "[]");
    }
  } catch {
    status = anna ? "Anna 已连接 · 草稿加载失败" : "离线预览 · 存储不可用";
  }
  home();
}
start();
