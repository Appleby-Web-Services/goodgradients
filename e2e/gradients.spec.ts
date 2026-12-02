import { test, expect } from "@playwright/test";

test.describe("GoodGradients - Gallery", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for the app to fully load
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
  });

  test("should display the header with branding", async ({ page }) => {
    // The "GG" lockup was replaced by a wordmark heading in the redesign.
    await expect(
      page.getByRole("heading", { level: 1, name: "GoodGradients" }),
    ).toBeVisible();
  });

  test("should display gradient cards in the gallery", async ({ page }) => {
    const cards = page.locator('[data-testid="gradient-card"]');
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should filter gradients by color", async ({ page }) => {
    // Skip on mobile viewport (filters are in sheet)
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    /* The colour filter is a row of always-visible hue dots now, not a
       dropdown, so there is nothing to open first. */
    const purple = page.getByRole("button", { name: "Purple", exact: true });
    await purple.click();
    await expect(purple).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/[?&]colors=purple(&|$)/);

    const cards = page.locator('[data-testid="gradient-card"]');
    await expect(cards.first()).toBeVisible();
    /* The wall is filtered: it no longer opens on the first of the
       hand-picked set, which has no purple in it. */
    await expect(cards.first().locator("h2")).not.toHaveText(
      "Sunset Boulevard",
    );
  });

  test("should search gradients", async ({ page }) => {
    const searchInput = page.getByRole("searchbox", {
      name: "Search gradients",
    });
    const cards = page.locator('[data-testid="gradient-card"]');

    // Search for a unique term that matches a few gradients
    await searchInput.fill("coral");

    // Wait for the filter to be applied and stabilize
    await page.waitForTimeout(500);

    // Expect cards matching "coral" (search by name, description, and tags)
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(20); // Should filter results down
  });

  test("should focus search with / key", async ({ page }) => {
    await page.keyboard.press("/");

    const searchInput = page.getByRole("searchbox", {
      name: "Search gradients",
    });
    await expect(searchInput).toBeFocused();
  });
});

test.describe("GoodGradients - Gradient Detail", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
  });

  test("should open gradient detail modal when clicking a card", async ({
    page,
  }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();

    // Modal should be visible
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("should have favorite button in modal", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Find heart button in the modal (look for button with heart SVG path)
    const heartButton = page
      .getByRole("dialog")
      .locator("button")
      .filter({ has: page.locator('svg path[d*="14c1.49"]') })
      .first();
    await expect(heartButton).toBeVisible();

    // Click it - should not throw error
    await heartButton.click();
  });

  test("should show use case previews", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    const dialog = page.getByRole("dialog");

    // Should show text color recommendations
    await expect(dialog.getByText("Text colors & accessibility")).toBeVisible();

    /* The four use cases are one "Use it as" choice beside a single large
       preview, instead of four small preview tiles. */
    const useAs = dialog.getByRole("group", { name: "Use it as" });
    for (const name of ["Background", "Button", "Badge", "Text"]) {
      await expect(useAs.getByRole("button", { name })).toBeVisible();
    }
    await expect(
      useAs.getByRole("button", { name: "Background" }),
    ).toHaveAttribute("aria-pressed", "true");

    /* Choosing one changes the preview: as a button, the sample is a button
       wearing the gradient's own name. */
    const name = await dialog.getByRole("heading", { level: 2 }).innerText();
    await useAs.getByRole("button", { name: "Button" }).click();
    await expect(
      dialog.getByTestId("detail-preview").getByText(name),
    ).toBeVisible();
  });

  test("should show gradient settings without opening anything", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Should show gradient type buttons
    await expect(
      page.getByRole("dialog").getByRole("button", { name: /Linear/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByRole("button", { name: /Radial/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").getByRole("button", { name: /Conic/i }),
    ).toBeVisible();
  });

  test("should change gradient type in settings", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Click radial button
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Radial/i })
      .click();

    // Radial button should now be active
    const radialButton = page
      .getByRole("dialog")
      .getByRole("button", { name: /Radial/i });
    await expect(radialButton).toHaveAttribute("aria-pressed", "true");
  });

  test("should show code export tabs", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Code section is always visible now - should show Copy Code header and format tabs
    await expect(page.getByRole("dialog").getByText("Copy Code")).toBeVisible();

    // Should show export format tabs (CSS, SwiftUI, Kotlin, AI Agent)
    await expect(
      page.getByRole("dialog").locator("button").filter({ hasText: "CSS" }),
    ).toBeVisible();
  });

  test("should copy CSS code", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // CSS tab is selected by default, click the copy button
    await page
      .getByRole("dialog")
      .locator('button[aria-label="Copy code"]')
      .click();

    // Toast should appear
    await expect(page.getByText("Copied to clipboard")).toBeVisible({
      timeout: 3000,
    });
  });

  test("should show accessibility info", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Should show accessibility label
    await expect(
      page.getByRole("dialog").getByText("Text colors & accessibility"),
    ).toBeVisible();
  });

  test("should close modal with Escape key", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });

  test("should open fullscreen preview", async ({ page }) => {
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Fullscreen is entered from a labelled icon button on each preview tile.
    await page.getByRole("button", { name: "View background in fullscreen" }).click();

    /* The fullscreen preview shows the gradient's own name and its CSS,
       not placeholder marketing copy. */
    const name = await page
      .getByRole("dialog")
      .getByRole("heading", { level: 2 })
      .innerText();
    await expect(page.getByTestId("fullscreen-name")).toHaveText(name);
    await expect(page.getByTestId("fullscreen-css")).toContainText(
      "background: linear-gradient(",
    );
    await expect(page.getByText("Click anywhere else to close")).toBeVisible();
  });

  test("should close fullscreen preview and not persist across modals", async ({
    page,
  }) => {
    // Open first gradient modal
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Enter fullscreen preview
    await page.getByRole("button", { name: "View background in fullscreen" }).click();
    await expect(page.getByTestId("fullscreen-name")).toBeVisible();
    await expect(page.getByText("Click anywhere else to close")).toBeVisible();

    // Click the explicit close button to close fullscreen
    await page.locator('[data-testid="fullscreen-close"]').click();

    // Fullscreen should close, modal should still be visible
    await expect(page.getByTestId("fullscreen-name")).not.toBeVisible();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Close the modal
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // Open a DIFFERENT gradient (second card)
    await page.locator('[data-testid="gradient-card"]').nth(1).click();

    // Should show the modal dialog, NOT fullscreen immediately
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("fullscreen-name")).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "View background in fullscreen" }),
    ).toBeVisible();
  });
});

test.describe("GoodGradients - URL State", () => {
  test("should open modal when gradient is encoded in URL (new format)", async ({
    page,
  }) => {
    // Navigate with new clean URL format: ?g=color1-color2
    // This represents a purple gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%)
    await page.goto("/?g=667eea-764ba2");

    // Wait for page to load
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Wait a bit for the modal to open (URL state processing)
    await page.waitForTimeout(500);

    // Modal should open with the gradient
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("should open modal with legacy URL format (backwards compatibility)", async ({
    page,
  }) => {
    // Navigate with legacy format: type,angle,color:stop,color:stop
    await page.goto("/?g=linear,135,667eea:0,764ba2:100");

    // Wait for page to load
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Wait a bit for the modal to open (URL state processing)
    await page.waitForTimeout(500);

    // Modal should open with the gradient
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("should handle radial gradient URL", async ({ page }) => {
    // Navigate with radial type specified
    await page.goto("/?g=667eea-764ba2&type=radial");

    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
    await page.waitForTimeout(500);

    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("should handle custom angle in URL", async ({ page }) => {
    // Navigate with custom angle
    await page.goto("/?g=667eea-764ba2&angle=90");

    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
    await page.waitForTimeout(500);

    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("should handle 5-color gradient URL", async ({ page }) => {
    // Navigate with a 5-color rainbow gradient
    await page.goto("/?g=fde047-22c55e-22d3ee-d946ef-ef4444&angle=90");

    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
    await page.waitForTimeout(500);

    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("should update gradient type when clicking buttons", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Open a gradient
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Change to conic type
    const conicButton = page
      .getByRole("dialog")
      .getByRole("button", { name: /Conic/i });
    await conicButton.click();

    // Conic button should be active
    await expect(conicButton).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("GoodGradients - Favorites", () => {
  test("should favorite gradient on first click with fresh localStorage", async ({
    page,
  }) => {
    // Clear localStorage to simulate fresh state
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());

    // Reload page with cleared storage
    await page.reload();
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Hover on first card to reveal action buttons
    const firstCard = page.locator('[data-testid="gradient-card"]').first();
    await firstCard.hover();

    // Find the "Add to favorites" button (not yet favorited)
    const addButton = firstCard.locator(
      'button[aria-label*="Add"][aria-label*="favorites"]',
    );
    await expect(addButton).toBeVisible();

    // Click to add favorite
    await addButton.click();

    // Wait a moment for state to update
    await page.waitForTimeout(300);

    // Re-hover to ensure buttons are visible
    await firstCard.hover();

    // Verify heart changes to filled state (aria-label should now contain "Remove")
    const removeButton = firstCard.locator(
      'button[aria-label*="Remove"][aria-label*="favorites"]',
    );
    await expect(removeButton).toBeVisible();
  });

  test("should have heart button on cards", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Hover on first card to reveal action buttons
    const firstCard = page.locator('[data-testid="gradient-card"]').first();
    await firstCard.hover();

    const heartButton = firstCard
      .locator("button")
      .filter({ has: page.locator('svg path[d*="14c1.49"]') });
    await expect(heartButton).toBeVisible();

    // Click should not throw
    await heartButton.click();
  });

  test("should toggle favorite on card", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });

    // Hover on first card and click heart button to favorite
    const firstCard = page.locator('[data-testid="gradient-card"]').first();
    await firstCard.hover();

    // Heart button has aria-label like "Add {name} to favorites"
    const heartButton = firstCard.locator('button[aria-label*="to favorites"]');
    await expect(heartButton).toBeVisible();

    // Click to toggle favorite - should not throw error
    await heartButton.click();

    // Verify the button is still present (hover may have triggered a re-render)
    await firstCard.hover();
    const anyHeartButton = firstCard.locator('button[aria-label*="favorites"]');
    await expect(anyHeartButton).toBeVisible();
  });
});

test.describe("GoodGradients - Keyboard Shortcuts", () => {
  test("should close modal with escape key", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
    await page.locator('[data-testid="gradient-card"]').first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Press escape to close
    await page.keyboard.press("Escape");

    // Modal should be closed
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });

  /* Escape used to be handled twice, by Radix and by a page-wide listener,
     so one press closed a menu or the fullscreen preview and the modal
     behind it. */
  test("Escape closes one layer at a time", async ({ page }) => {
    await page.goto("/");
    await page.locator('[data-testid="gradient-card"]').first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Share gradient" }).click();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Copy link" })).toHaveCount(0);
    await expect(dialog).toBeVisible();

    await dialog
      .getByRole("button", { name: "View background in fullscreen" })
      .click();
    await expect(page.getByTestId("fullscreen-overlay")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("fullscreen-overlay")).toHaveCount(0);
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });

  /* Space is the animation shortcut, but a focused button has first claim on
     it, and with no modal open it has to scroll the page. */
  test("Space presses the focused button and scrolls the page", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]');
    await page.keyboard.press("Space");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.locator('[data-testid="gradient-card"]').first().click();
    const dialog = page.getByRole("dialog");
    const title = dialog.getByRole("heading", { level: 2 });
    const first = await title.innerText();
    await dialog.getByRole("button", { name: "Next gradient" }).focus();
    await page.keyboard.press("Space");
    await expect(title).not.toHaveText(first);
  });

  test("closing the modal returns keyboard focus to its swatch", async ({
    page,
  }) => {
    await page.goto("/");
    const card = page.locator('[data-testid="gradient-card"]').first();
    await card.waitFor();
    // Reach the swatch by keyboard: the wordmark link is the first tab stop.
    await page.keyboard.press("Tab");
    while (!(await card.evaluate((el) => el === document.activeElement))) {
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(card).toBeFocused();
  });
});

test.describe("GoodGradients - Export code", () => {
  test("SwiftUI and Kotlin follow the type, and never the colour format", async ({
    page,
  }) => {
    await page.goto("/?g=667eea-764ba2&type=radial&cf=rgb");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const code = dialog.locator("pre");

    await dialog.getByRole("button", { name: "SwiftUI", exact: true }).click();
    await expect(code).toContainText("RadialGradient(");
    await expect(code).not.toContainText("rgb(");

    await dialog.getByRole("button", { name: "Kotlin", exact: true }).click();
    await expect(code).toContainText("Brush.radialGradient(");
    await expect(code).toContainText("Color(0xFF667EEA)");
    await expect(code).not.toContainText("RGB(");
  });

  test("copied animation code runs at the speed the preview does", async ({
    page,
  }) => {
    // Breathe's preset duration is 6s; the preview plays at the 3s default.
    await page.goto("/?g=667eea-764ba2&a=breathe-move");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const code = dialog.locator("pre");
    await expect(code).toContainText("animation: gradient-breathe-move 3s");
    await dialog.getByRole("button", { name: "Tailwind", exact: true }).click();
    await expect(code).toContainText("animate-[gradient-breathe-move_3s_");
  });
});

// Filter Bar Tests
test.describe("GoodGradients - Filter Bar", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
  });

  test("should show filter dropdowns on desktop", async ({ page }) => {
    // Skip on mobile viewport
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    // The hue dots are on show, all eight of them, without opening anything
    await expect(
      page.getByRole("group", { name: /Filter by colou?r/ }).getByRole("button"),
    ).toHaveCount(8);

    // Tags/vibes dropdown should be visible
    await expect(
      page.locator('button[aria-label="Filter by tags"]'),
    ).toBeVisible();

    // Preview mode, gradient type and color format share one Display menu
    await expect(
      page.locator('button[aria-label="Display options"]'),
    ).toBeVisible();
  });

  test("should filter by tag", async ({ page }) => {
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    const cards = page.locator('[data-testid="gradient-card"]');

    // Open tags dropdown and select "Bold"
    await page.locator('button[aria-label="Filter by tags"]').click();
    await page.locator("button").filter({ hasText: "Bold" }).first().click();

    // Wait for filter to apply
    await page.waitForTimeout(500);

    // Should have some results with "Bold" tag
    const filteredCount = await cards.count();
    expect(filteredCount).toBeGreaterThan(0);
    // "Bold" should return a subset, not the whole library
    expect(filteredCount).toBeLessThan(400);
  });

  test("should change gradient type preview mode", async ({ page }) => {
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    /* Gradient type moved into the Display menu, beside preview mode and
       color format, and is a pressed/unpressed choice there. */
    await page.locator('button[aria-label="Display options"]').click();
    const radial = page
      .getByRole("group", { name: "Gradient type" })
      .getByRole("button", { name: "Radial" });
    await radial.click();
    await expect(radial).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/[?&]t=radial(&|$)/);
    await expect(
      page.locator('[data-testid="gradient-card"] > div').first(),
    ).toHaveCSS("background-image", /radial-gradient/);

    // Cards should still be visible (gradient type changes preview, doesn't filter)
    const cards = page.locator('[data-testid="gradient-card"]');
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test("should multi-select colors", async ({ page }) => {
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    // Two hue dots at once
    await page.getByRole("button", { name: "Purple", exact: true }).click();
    await page.getByRole("button", { name: "Blue", exact: true }).click();
    await expect(page).toHaveURL(/[?&]colors=purple(%2C|,)blue(&|$)/);

    // Cards should still be visible (filtered)
    const cards = page.locator('[data-testid="gradient-card"]');
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test("should clear all filters", async ({ page }) => {
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 640) {
      test.skip();
      return;
    }

    // Apply a color filter first
    const purple = page.getByRole("button", { name: "Purple", exact: true });
    await purple.click();
    await page.waitForTimeout(300);

    // Clear button should appear when filters are active
    const clearButton = page.locator("button").filter({ hasText: /Clear/i });
    await expect(clearButton).toBeVisible();

    // Click clear
    await clearButton.click();
    await page.waitForTimeout(300);

    // Clear button should disappear, and the dot should be released
    await expect(clearButton).not.toBeVisible();
    await expect(purple).toHaveAttribute("aria-pressed", "false");
  });
});

/*
  The gallery virtualizes above 100 results and ships 381, so this is the
  default path, not an edge case. It had no coverage at all, which is why the
  refs-during-render warning in its config sat untouched: there was no way to
  change scroll behaviour and know whether anything broke.
*/
test.describe("GoodGradients - Virtualized gallery", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="gradient-card"]', {
      timeout: 15000,
    });
  });

  test("renders cards without a gap above the first one", async ({ page }) => {
    await page.waitForTimeout(600);
    const gap = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('[data-testid="gradient-card"]')];
      if (!cards.length) return null;
      const tops = cards.map((c) => c.getBoundingClientRect().top);
      return Math.min(...tops);
    });
    expect(gap).not.toBeNull();
    /* A wrong scrollMargin offsets every virtual row, which shows up as the
       first card sitting far below where the list starts. */
    const viewport = page.viewportSize()?.height ?? 720;
    expect(gap!).toBeLessThan(viewport);
  });

  test("keeps rendering cards while scrolling deep into the list", async ({
    page,
  }) => {
    const seen = new Set<string>();
    for (const y of [0, 2000, 6000, 12000]) {
      await page.evaluate((to) => window.scrollTo(0, to), y);
      await page.waitForTimeout(700);
      const names = await page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="gradient-card"] h2')].map(
          (h) => (h.textContent || "").trim(),
        ),
      );
      expect(names.length).toBeGreaterThan(0);
      names.forEach((n) => seen.add(n));
    }
    /* Virtualization should have recycled through far more than one screenful
       by 12000px; if scroll offsets are wrong it tends to show the same rows. */
    expect(seen.size).toBeGreaterThan(30);
  });

  test("recovers the full list after clearing a filter", async ({ page }) => {
    const all = await page.locator('[data-testid="gradient-card"]').count();
    await page.getByRole("searchbox", { name: "Search gradients" }).fill("coral");
    await page.waitForTimeout(600);
    const filtered = await page.locator('[data-testid="gradient-card"]').count();
    expect(filtered).toBeLessThan(all);
    await page.getByRole("searchbox", { name: "Search gradients" }).fill("");
    await page.waitForTimeout(700);
    expect(await page.locator('[data-testid="gradient-card"]').count()).toBe(all);
  });
});

/*
  One test per defect found in the pre-launch audit. Each of these was broken
  in production with a green suite, so each gets a check that fails if it
  comes back.
*/
test.describe("GoodGradients - Launch regressions", () => {
  const cards = '[data-testid="gradient-card"]';

  async function openFirstCard(page: import("@playwright/test").Page) {
    await page.goto("/");
    await page.waitForSelector(cards, { timeout: 15000 });
    const names = await page
      .locator(`${cards} h2`)
      .evaluateAll((els) => els.map((el) => (el.textContent ?? "").trim()));
    await page.locator(cards).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    return { dialog, names };
  }

  test("search query round-trips through the URL", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector(cards, { timeout: 15000 });
    const search = page.getByRole("searchbox", { name: "Search gradients" });
    await search.fill("coral");
    await expect(page).toHaveURL(/[?&]q=coral(&|$)/);

    // A link carrying q restores the search and keeps it in the address bar
    await page.goto("/?q=sunset");
    await page.waitForSelector(cards, { timeout: 15000 });
    await expect(search).toHaveValue("sunset");
    await page.waitForTimeout(500); // past the URL sync debounce
    await expect(page).toHaveURL(/[?&]q=sunset(&|$)/);
  });

  test("utm parameters survive the URL rewrite", async ({ page }) => {
    await page.goto("/?utm_source=e2e&utm_campaign=launch");
    await page.waitForSelector(cards, { timeout: 15000 });
    await page.locator(cards).first().click();
    await expect(page).toHaveURL(/[?&]g=/);
    await expect(page).toHaveURL(/utm_source=e2e/);
    await expect(page).toHaveURL(/utm_campaign=launch/);
  });

  test("arrow keys step through gradients while the modal is open", async ({
    page,
  }) => {
    const { dialog, names } = await openFirstCard(page);
    const title = dialog.getByRole("heading", { level: 2 });
    await expect(title).toHaveText(names[0]!);

    await page.keyboard.press("ArrowRight");
    await expect(title).toHaveText(names[1]!);
    await page.keyboard.press("ArrowRight");
    await expect(title).toHaveText(names[2]!);
    await page.keyboard.press("ArrowLeft");
    await expect(title).toHaveText(names[1]!);
  });

  test("modal keeps the gradient's name when type and angle change", async ({
    page,
  }) => {
    const { dialog, names } = await openFirstCard(page);
    const title = dialog.getByRole("heading", { level: 2 });
    await dialog.getByRole("button", { name: /Radial/i }).click();
    await expect(page).toHaveURL(/type=radial/);
    await expect(title).toHaveText(names[0]!);

    await dialog.getByRole("button", { name: /Conic/i }).click();
    await dialog.getByLabel("Gradient angle").fill("90");
    await expect(page).toHaveURL(/angle=90/);
    await expect(title).toHaveText(names[0]!);
  });

  test("Tailwind tab emits classes Tailwind can compile", async ({ page }) => {
    const { dialog } = await openFirstCard(page);
    await dialog.getByRole("button", { name: /Radial/i }).click();
    await dialog.getByRole("button", { name: "Tailwind" }).click();

    const code = dialog.locator("pre");
    await expect(code).toContainText("bg-[radial-gradient(circle,#");
    await expect(code).not.toContainText("%23");
  });

  test("opening the modal logs no missing-description warning", async ({
    page,
  }) => {
    const messages: string[] = [];
    page.on("console", (m) => messages.push(m.text()));
    await openFirstCard(page);
    await page.waitForTimeout(300);
    expect(messages.filter((m) => m.includes("Description"))).toEqual([]);
  });

  test("mobile has a working search field", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForSelector(cards, { timeout: 15000 });
    const search = page.getByRole("searchbox", { name: "Search gradients" });
    await expect(search).toBeVisible();
    await search.fill("zzzz-no-such-gradient");
    await expect(page.getByText("No gradients found")).toBeVisible();
    await search.fill("coral");
    await expect(page.locator(cards).first()).toBeVisible();
    await expect(page).toHaveURL(/[?&]q=coral(&|$)/);
  });

  test("floating buttons do not overlap", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForSelector(cards, { timeout: 15000 });
    await page.evaluate(() => window.scrollTo(0, 2000));
    const scrollTop = page.getByRole("button", { name: "Scroll to top" });
    await expect(scrollTop).toHaveCSS("opacity", "1");
    const a = (await scrollTop.boundingBox())!;
    const b = (await page
      .getByRole("button", { name: /Switch to (light|dark) mode/ })
      .boundingBox())!;
    const overlaps =
      a.x < b.x + b.width &&
      b.x < a.x + a.width &&
      a.y < b.y + b.height &&
      b.y < a.y + a.height;
    expect(overlaps).toBe(false);
  });
});

/*
  Polish pass before launch. Each test is named after what a visitor does.
*/
test.describe("GoodGradients - Polish", () => {
  const cards = '[data-testid="gradient-card"]';
  const historyLength = (page: import("@playwright/test").Page) =>
    page.evaluate(() => window.history.length);

  test("one Back closes a gradient, however much was changed inside it", async ({
    page,
  }) => {
    await page.goto("/?colors=purple");
    await page.waitForSelector(cards, { timeout: 15000 });
    const before = await historyLength(page);
    const dialog = page.getByRole("dialog");

    await page.locator(cards).first().click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/[?&]g=/);
    expect(await historyLength(page)).toBe(before + 1);
    const opened = page.url();

    // Step, change type, change angle: the entry is replaced, never added to.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(page).not.toHaveURL(opened);
    await dialog.getByRole("button", { name: /Radial/i }).click();
    await expect(page).toHaveURL(/type=radial/);
    await dialog.getByRole("button", { name: /Conic/i }).click();
    await dialog.getByLabel("Gradient angle").fill("90");
    await expect(page).toHaveURL(/angle=90/);
    expect(await historyLength(page)).toBe(before + 1);

    await page.goBack();
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/\?colors=purple$/);

    // Forward is the gradient as it was left, not a trap of stale steps.
    await page.goForward();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/angle=90/);
    await page.goBack();
    await expect(dialog).not.toBeVisible();
  });

  test("closing with Escape returns to the gallery entry and adds none", async ({
    page,
  }) => {
    await page.goto("/?colors=purple");
    await page.waitForSelector(cards, { timeout: 15000 });
    const before = await historyLength(page);
    const dialog = page.getByRole("dialog");

    await page.locator(cards).first().click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/[?&]g=/);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/\?colors=purple$/);

    // A second gradient takes the place of the first: still one entry deep.
    await page.locator(cards).nth(1).click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/[?&]g=/);
    expect(await historyLength(page)).toBe(before + 1);
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/\?colors=purple$/);
    expect(await historyLength(page)).toBe(before + 1);
  });

  test("a shared link opens the gradient; closing it leaves the gallery", async ({
    page,
  }) => {
    await page.goto("/?g=667eea-764ba2");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const before = await historyLength(page);

    await page.keyboard.press("ArrowRight");
    await expect(page).not.toHaveURL(/g=667eea-764ba2/);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(await historyLength(page)).toBe(before);

    // From here it behaves like any visit: open pushes, Back closes.
    await page.locator(cards).first().click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/[?&]g=/);
    await page.goBack();
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`Copy Code never sits on the code at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      // Animated, so the CSS is long enough to scroll.
      await page.goto("/?g=667eea-764ba2&a=breathe-move&pm=button");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const code = dialog.getByTestId("code-output");
      const copy = dialog.getByRole("button", { name: "Copy code" });
      await copy.scrollIntoViewIfNeeded();

      const scrolls = await code.evaluate(
        (el) => el.scrollHeight > el.clientHeight,
      );
      expect(scrolls).toBe(true);
      for (const top of [0, 99999]) {
        await code.evaluate((el, y) => el.scrollTo(0, y), top);
        const codeBox = (await code.boundingBox())!;
        const copyBox = (await copy.boundingBox())!;
        expect(copyBox.y).toBeGreaterThanOrEqual(codeBox.y + codeBox.height);
      }
    });
  }

  test("exports print hex in lower case, like the colour chips", async ({
    page,
  }) => {
    await page.goto("/?g=667eea-764ba2");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const code = dialog.getByTestId("code-output");
    await expect(code).toContainText("#667eea 0%, #764ba2 100%");
    await dialog.getByRole("button", { name: "Tailwind", exact: true }).click();
    await expect(code).toContainText("from-[#667eea] to-[#764ba2]");
    await dialog.getByRole("button", { name: "AI Agent", exact: true }).click();
    await expect(code).toContainText("#667eea at 0%");
  });

  test("unknown filter values in a link are dropped, not applied", async ({
    page,
  }) => {
    await page.goto("/?c=Nonsense&tags=nonsense");
    await expect(page.locator(cards).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("No gradients found")).not.toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("GoodGradients - Polish, on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the fullscreen hint says Tap", async ({ page }) => {
    await page.goto("/?g=667eea-764ba2");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page
      .getByRole("button", { name: "View background in fullscreen" })
      .tap();
    await expect(
      page.getByText("Tap the code to copy it. Tap anywhere else to close."),
    ).toBeVisible();
  });
});
