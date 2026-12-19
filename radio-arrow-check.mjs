// For stable, preselected radio groups outside toolbars, with DOM focus on radios.
export async function checkRadioArrows(page, group) {
  const radios = group.getByRole("radio");
  const read = () => radios.evaluateAll(nodes => nodes.map(el => ({
    name: el.getAttribute("aria-label") || el.id || el.textContent.trim(),
    disabled: el.matches(":disabled") || Boolean(el.closest('[aria-disabled="true"]')),
    focused: el.getRootNode().activeElement === el,
    checked: el.matches('input[type="radio"]') ? el.checked : el.getAttribute("aria-checked") === "true",
  })));
  const initial = await read();
  const enabled = initial.map((r, i) => r.disabled ? -1 : i).filter(i => i !== -1);
  const selected = initial.flatMap((r, i) => r.checked ? [i] : []);
  let pos = enabled.indexOf(selected[0]);
  const steps = [];
  if (enabled.length < 2 || enabled.length > 50 || selected.length !== 1 || pos < 0 || !initial[selected[0]].focused) {
    return { ok: false, steps, error: "Start with 2–50 enabled radios and focus on the only selected radio." };
  }
  for (const [key, direction] of [["ArrowRight", 1], ["ArrowLeft", -1], ["ArrowDown", 1], ["ArrowUp", -1]]) {
    for (let i = 0; i < enabled.length; i++) {
      pos = (pos + direction + enabled.length) % enabled.length;
      await page.keyboard.press(key);
      const state = await read();
      const expected = enabled[pos];
      const step = { key, expected, focused: state.findIndex(r => r.focused),
        checked: state.flatMap((r, j) => r.checked ? [j] : []),
        expectedLabel: initial[expected].name };
      steps.push(step);
      if (state.length !== initial.length || step.focused !== expected ||
          step.checked.length !== 1 || step.checked[0] !== expected) {
        return { ok: false, steps, error: `${key}: expected focus and selection at radio ${expected} (${step.expectedLabel})` };
      }
    }
  }
  return { ok: true, steps };
}
