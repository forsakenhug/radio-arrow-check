import assert from "node:assert/strict";
import { chromium } from "playwright";
import { after, before, test } from "node:test";
import { checkRadioArrows } from "../radio-arrow-check.mjs";

let browser;
before(async () => { browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined }); });
after(async () => { await browser?.close(); });

async function fixture(type, run) {
  const page = await browser.newPage();
  const native = type === "native";
  const content = [0, 1, 2].map(i => native
    ? `<label><input type="radio" name="sound" id="p${i}" ${i === 0 ? "checked" : i === 1 ? "disabled" : ""}>Pack ${i}</label>`
    : `<button id="p${i}" role="radio" aria-checked="${i === 0}">Pack ${i}</button><button aria-label="Preview pack ${i}">Play</button>`).join("");
  try {
    await page.setContent(`<div role="radiogroup" aria-label="Sound packs">${content}</div>
    <button id="outside">Outside</button>
    <script>
      const radios = [...document.querySelectorAll('[role="radio"]')];
      radios.forEach(el => el.onclick = () => radios.forEach(r => r.setAttribute("aria-checked", String(r === el))));
      if ("${type}" === "roving") {
        radios.forEach((el, i) => el.tabIndex = i === 0 ? 0 : -1);
        document.addEventListener("keydown", e => {
          const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          const index = radios.indexOf(document.activeElement);
          if (!delta || index < 0) return;
          e.preventDefault();
          const next = (index + delta + radios.length) % radios.length;
          radios.forEach((el, i) => el.tabIndex = i === next ? 0 : -1);
          radios[next].click();
          radios[next].focus();
        });
      }
      if ("${type}" === "focus-only") document.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") { e.preventDefault(); radios[1].focus(); }
      });
      if ("${type}" === "select-only") document.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") { e.preventDefault(); radios[1].click(); }
      });
    </script>`);
    await page.locator(type === "outside" ? "#outside" : "#p0").focus();
    return await run(page, page.getByRole("radiogroup"));
  } finally {
    await page.close();
  }
}

test("native radio input wraps in both directions and skips a disabled option", () =>
  fixture("native", async (page, group) => {
    const result = await checkRadioArrows(page, group);
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(result.steps.length, 8);
    assert.deepEqual(result.steps.map(s => s.focused), [2, 0, 2, 0, 2, 0, 2, 0]);
  }));

for (const [mode, focused, checked] of [
  ["click-only", 0, [0]], ["focus-only", 1, [0]], ["select-only", 0, [1]],
]) test(`reports the distinct failure for ${mode}`, () =>
  fixture(mode, async (page, group) => {
    const result = await checkRadioArrows(page, group);
    assert.equal(result.ok, false);
    assert.equal(result.steps[0].focused, focused);
    assert.deepEqual(result.steps[0].checked, checked);
    assert.equal(result.steps[0].expected, 1);
  }));

test("rejects a false pass when focus starts outside the group", () =>
  fixture("outside", async (page, group) => {
    const result = await checkRadioArrows(page, group);
    assert.equal(result.ok, false);
    assert.equal(result.steps.length, 0);
  }));

test("custom roving focus moves and selects without targeting preview buttons", () =>
  fixture("roving", async (page, group) => {
    const result = await checkRadioArrows(page, group);
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(result.steps.length, 12);
  }));
