import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import JSZip from "jszip";
import { readFile, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parse, demo } from "./src/deck.js";
assert.throws(() => parse("truncated", 5));
assert.throws(() => parse("[]", 3));
assert.equal(parse(JSON.stringify(demo), 5)[2].layout, "steps");
const browser = await chromium.launch(
  process.env.CHROME ? { channel: "chrome" } : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 1160, height: 760 },
  });
  page.setDefaultTimeout(6000);
  let errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const click = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  await mkdir("test-results", { recursive: true });
  await page.goto(pathToFileURL("bundle/index.html").href);
  const shot = (name) =>
    page.screenshot({ path: "test-results/" + name + ".png" });
  await shot("home");
  await click("demo");
  await click("slide:1");
  await shot("editor");
  await click("copy");
  assert.equal(await page.locator(".thumb").count(), 6);
  await click("undo");
  await click("down");
  await click("up");
  await click("theme:1");
  await page.locator("[data-field=title]").fill("验证 < & > 可编辑");
  await click("play");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  const next = page.waitForEvent("download");
  await click("export");
  const file = await next;
  await file.saveAs("test-results/demo.pptx");
  const zip = await JSZip.loadAsync(await readFile("test-results/demo.pptx"));
  assert.equal(zip.file(/^ppt\/slides\/slide\d+.xml$/).length, 5);
  assert.match(
    await zip.file("ppt/slides/slide2.xml").async("string"),
    /验证 &lt; &amp; &gt; 可编辑/,
  );
  assert.match(
    await zip.file("ppt/notesSlides/notesSlide2.xml").async("string"),
    /老人/,
  );
  await click("back");
  await page.waitForTimeout(600);
  await page.reload();
  await click("open:0");
  await click("slide:1");
  assert.equal(
    await page.locator("[data-field=title]").inputValue(),
    "验证 < & > 可编辑",
  );
  for (let width of [981, 820, 801, 720, 375, 360]) {
    await page.setViewportSize({ width, height: 760 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
    if (width === 375) await shot("mobile");
  }
  await click("back");
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK: editor, history, persistence, slideshow, breakpoints, PPTX text and notes",
  );
  // Stub only the host boundary. Run the same delivered JS in a child window.
  await page.route("https://fixture.test/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<iframe width="1160" height="760" src="/index.html"></iframe>',
      });
    if (path.startsWith("/static/"))
      return route.fulfill({
        contentType: "text/javascript",
        body: `
window.calls=[]
export const AnnaAppRuntime={connect:async()=>({
storage:{get:async()=>({}),set:async()=>{}},
llm:{complete:async req=>{
window.calls.push(req)
let slides=${JSON.stringify(demo)}
if(window.calls.length===2)slides=[{...slides[1],title:'改写后的标题'}]
return {content:{text:window.calls.length===3?'malformed':JSON.stringify(slides)},_meta:{quotaConsumed:0.1}}
}}
})}`,
      });
    return route.fulfill({ path: "bundle" + path });
  });
  await page.setViewportSize({ width: 1350, height: 900 });
  await page.goto("https://fixture.test/");
  const f = page.frames()[1];
  const button = (a) => f.locator('[data-act="' + a + '"]').first();
  await f.fill("#topic", "读书会");
  await button("make").click();
  await button("slide:1").click();
  await button("rewrite").click();
  await f.waitForSelector(".stage");
  assert.equal(
    await f.locator("[data-field=title]").inputValue(),
    "改写后的标题",
  );
  await button("rewrite").click();
  await f.waitForSelector("dialog[open]");
  assert.match(await f.locator("dialog").innerText(), /原内容已保留/);
  await button("exit").click();
  await button("theme:2").click();
  const calls = await f.evaluate(() => window.calls);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].messages[0].content.text, "读书会");
  assert(!calls[1].messages[0].content.text.includes(demo[2].title));
  assert.deepEqual(errors, []);
  console.log(
    "OK: simulated host, single-call generation, per-slide payload, invalid response recovery",
  );
} finally {
  await browser.close();
}
