import pptxgen from "pptxgenjs";
import { themes } from "./deck.js";
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (n) => String(n).padStart(2, "0");
const ctx = document.createElement("canvas").getContext("2d");
const font = "Microsoft YaHei";
function fit(s, w, h, size, bold) {
  let lines;
  for (; size > 6; size--) {
    ctx.font = (bold ? "bold " : "") + size + 'px "' + font + '", sans-serif';
    lines = [""];
    for (let part of s.match(/[A-Za-z0-9.,%'-]+|./gu) || []) {
      const measure = (x) => ctx.measureText(x).width;
      for (let word of measure(part) > w * 0.93 ? [...part] : [part]) {
        if (measure(lines.at(-1) + word) > w * 0.93) {
          const prev = lines.at(-1);
          if (/^[。，：；！？、]/.test(word) && prev.length > 1) {
            lines[lines.length - 1] = prev.slice(0, -1);
            lines.push(prev.slice(-1));
          } else lines.push("");
        }
        if (lines.at(-1) || word.trim()) lines[lines.length - 1] += word;
      }
    }
    if (lines.length * size * 1.38 <= h) {
      if (
        lines.length === 2 &&
        lines[1].length <= 2 &&
        size > 15 &&
        ctx.measureText(s).width < w * 1.08
      )
        continue;
      break;
    }
  }
  return { lines, size };
}
// Geometry in 96 dpi CSS pixels. Every line is fitted before either renderer runs.
export function compose(p, index, total, theme) {
  p = { ...p, items: p.items.filter((x) => x.trim()) };
  const [, ink, accent, paper, tint, deep] = themes[theme];
  const dark = ["cover", "focus"].includes(p.layout),
    bg = dark ? ink : paper,
    fg = dark ? paper : ink,
    key = dark ? accent : deep;
  let nodes = [];
  const shape = (x, y, w, h, color, type = "rect") =>
    nodes.push({ x, y, w, h, color, type });
  const text = (s, x, y, w, h, size, color = fg, bold = false) => {
    if (!s) return;
    let fitText = fit(s, w, h, size, bold);
    const lh = fitText.size * 1.38;
    fitText.lines.forEach((line, j) =>
      nodes.push({
        type: "text",
        s: line,
        x,
        y: y + (h - lh * fitText.lines.length) / 2 + lh * j,
        w,
        h: lh,
        size: fitText.size,
        color,
        bold,
      }),
    );
  };
  text("F O L I O     /     B R I E F", 54, 32, 300, 24, 13, key, true);
  text(
    num(index + 1) + "   /   " + num(total),
    825,
    484,
    105,
    24,
    14,
    key,
    true,
  );
  shape(54, 494, 735, 2, dark ? key : tint);
  shape(54, 493, (735 * (index + 1)) / total, 4, key);
  if (p.layout === "cover") {
    // Layered offset rings and a rising sun
    for (let j = 0; j < 9; j++) {
      let d = 306 - j * 29;
      shape(595 + j * 19, 108 + j * 24, d, d, accent, "ellipse");
      shape(597 + j * 19, 110 + j * 24, d - 4, d - 4, ink, "ellipse");
    }
    shape(789, 130, 82, 82, paper, "ellipse");
    text(p.title, 54, 98, 522, 196, 55, fg, true);
    shape(55, 312, 52, 5, key);
    text(p.sub, 54, 334, 515, 102, 23, key);
  } else if (p.layout === "focus") {
    shape(54, 99, 54, 7, key);
    text(p.title, 54, 125, 850, 114, 45, fg, true);
    text(p.sub, 54, 245, 845, 76, 24, key);
    p.items.forEach((s, i) => text("＋  " + s, 54, 334 + i * 44, 850, 42, 19));
  } else {
    text(p.title, 54, 70, 850, 86, 38, fg, true);
    text(p.sub, 54, 157, 850, 56, 20, deep);
    const count = Math.max(1, p.items.length);
    p.items.forEach((s, i) => {
      let [head, ...body] = s.split(/[｜|]/),
        desc = body.join(" ");
      if (p.layout === "list") {
        let y = 229 + i * 81;
        shape(54, y, 850, 2, tint);
        text(num(i + 1), 54, y + 6, 60, 66, 24, key, true);
        text(head, 124, y + 6, desc ? 202 : 770, 66, 21, fg, true);
        text(desc, 335, y + 6, 569, 66, 19);
      } else {
        let w = 868 / count - 16,
          x = 54 + i * (w + 16),
          step = p.layout === "steps";
        if (step) {
          shape(x, 253, w + 16, 3, key);
          shape(x, 232, 45, 45, key, "ellipse");
        } else shape(x, 234, w, 218, i === 0 ? ink : tint);
        const c = !step && !i ? paper : fg;
        text(
          num(i + 1),
          x + (step ? 11 : 20),
          step ? 233 : 247,
          60,
          42,
          step ? 16 : 23,
          step ? paper : i ? key : accent,
          true,
        );
        let left = x + (step ? 0 : 20),
          width = w - (step ? 12 : 40);
        text(head, left, 294, width, desc ? 55 : 138, 24, c, true);
        text(desc, left, 351, width, 86, 18, c);
      }
    });
  }
  return { bg, nodes };
}
export function preview(p, i, total, t) {
  const { bg, nodes } = compose(p, i, total, t);
  return (
    '<div class="sheet" style="background:#' +
    bg +
    '">' +
    nodes
      .map((o) => {
        let style =
          "left:" +
          o.x / 9.6 +
          "%;top:" +
          o.y / 5.4 +
          "%;width:" +
          o.w / 9.6 +
          "%;height:" +
          o.h / 5.4 +
          "%;";
        if (o.type === "text")
          style +=
            "color:#" +
            o.color +
            ";font-size:" +
            o.size / 9.6 +
            "cqw;font-weight:" +
            (o.bold ? 700 : 400);
        else
          style +=
            "background:#" +
            o.color +
            ";border-radius:" +
            (o.type === "ellipse" ? "50%" : "0");
        return '<span style="' + style + '">' + esc(o.s || "") + "</span>";
      })
      .join("") +
    "</div>"
  );
}
export async function exportDeck(deck) {
  let ppt = new pptxgen();
  ppt.layout = "LAYOUT_WIDE";
  ppt.author = "Folio Brief";
  ppt.title = deck.slides[0].title;
  deck.slides.forEach((p, i) => {
    let slide = ppt.addSlide(),
      { bg, nodes } = compose(p, i, deck.slides.length, deck.theme);
    slide.background = { color: bg };
    nodes.forEach((o) => {
      let pos = { x: o.x / 72, y: o.y / 72, w: o.w / 72, h: o.h / 72 };
      if (o.type === "text")
        slide.addText(o.s, {
          ...pos,
          fontFace: font,
          fontSize: o.size,
          bold: o.bold,
          color: o.color,
          margin: 0,
          align: "left",
          valign: "middle",
          wrap: false,
          paraSpaceAfter: 0,
          paraSpaceBefore: 0,
          lang: "zh-CN",
        });
      else
        slide.addShape(o.type, {
          ...pos,
          fill: { color: o.color },
          line: { transparency: 100 },
        });
    });
    slide.addNotes(p.notes);
  });
  return ppt.write({ outputType: "blob", compression: true });
}
