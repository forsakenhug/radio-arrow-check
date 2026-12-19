# Radio Arrow Check

A tiny Playwright helper for a common accessibility regression: a custom selector declares `role="radio"`, but arrow keys don't move **both** focus and selection. It traces all four arrows, wraparound, and disabled-option skipping. Preview buttons beside the choices are not counted as radios.

```js
import { checkRadioArrows } from "./radio-arrow-check.mjs";

// Start after tabbing to the selected radio in your app.
const result = await checkRadioArrows(page, page.getByRole("radiogroup", { name: "Sound packs" }));
expect(result.ok, JSON.stringify(result)).toBe(true);
```

Use this on stable groups outside toolbars following the [W3C radio-group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), with immediate updates and actual DOM focus on radio controls. It requires a selected starting option, does not set focus for the app, and does not test Tab entry, Space or `aria-activedescendant` groups.

Run `npm ci`, `npx playwright install chromium` and `npm test` to run the independent sample tests.
