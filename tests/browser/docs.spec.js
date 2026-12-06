import { expect, test } from '@playwright/test';

async function scrollTo(page, name) {
  await page.locator('#observer-root').evaluate((root, id) => {
    const target = document.getElementById(id);
    root.scrollTop += target.getBoundingClientRect().top - root.getBoundingClientRect().top;
  }, name);
}

test('real scrolling updates reveal, one-shot and lazy states in the playground', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/sentinel/playground/');
  const visibility = page.locator('#visibility');
  const count = page.locator('#once-count');
  const image = page.getByAltText('Lazy-loaded Sentinel sample');
  await expect(visibility).toHaveText('Outside');
  await expect(image).not.toHaveAttribute('src', /./);
  await scrollTo(page, 'reveal');
  await expect(visibility).toHaveText('Inside');
  await expect(page.locator('#reveal')).toHaveClass(/visible/);
  await scrollTo(page, 'once');
  await expect(count).toHaveText('1');
  await expect(page.locator('#counter-value')).toHaveText('120');
  await expect(visibility).toHaveText('Outside');
  await scrollTo(page, 'lazy');
  await expect(image).toHaveAttribute('src', '/sentinel/assets/lazy-sample.png');
  await expect(page.locator('#lazy-state')).toHaveText('Loaded');
  await scrollTo(page, 'once');
  await expect(page.locator('#events').getByText('One-shot fired')).toHaveCount(1);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(count).toHaveText('0');
  await expect(page.locator('#counter-value')).toHaveText('0');
  await expect(image).not.toHaveAttribute('src', /./);
  expect(errors).toEqual([]);
});

test('changing the real observer threshold re-evaluates a partially visible target', async ({
  page,
}) => {
  await page.goto('/sentinel/playground/');
  const slider = page.getByRole('slider', { name: /threshold/i });
  await expect(slider).toBeEnabled();
  await slider.press('End');
  await expect(page.locator('#threshold-value')).toHaveText('90%');
  await page.locator('#observer-root').evaluate((root) => {
    const reveal = document.getElementById('reveal');
    root.scrollTop += reveal.getBoundingClientRect().top - root.getBoundingClientRect().bottom + 70;
  });
  await expect(page.locator('#visibility')).toHaveText('Outside');
  await slider.press('Home');
  await expect(page.locator('#visibility')).toHaveText('Inside');
});

test('Foxin Search opens from the keyboard and navigates to a heading under the project path', async ({ page }) => {
  await page.goto('/sentinel/');
  const request = page.waitForResponse('/sentinel/search.json');
  await page.getByRole('button', { name: 'Search docs' }).focus();
  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog', { name: 'Search docs' });
  const input = palette.getByRole('searchbox', { name: 'Search docs' });
  await expect(palette).toBeVisible();
  await expect(input).toBeFocused();
  expect((await request).ok()).toBe(true);
  await expect(palette.getByRole('link', { name: /Get started/ })).toBeVisible();
  await input.fill('independent watches');
  const result = palette.locator('a[href="/sentinel/api/#independent-watches"]');
  await expect(result).toBeVisible();
  await input.press('ArrowDown');
  await expect(palette.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(input).toBeFocused();
  await result.click();
  await expect(page).toHaveURL(/\/sentinel\/api\/#independent-watches$/);
  await expect(page.getByRole('heading', { name: 'Independent watches' })).toBeVisible();
});

test('the search palette can retry a failed index and restores focus when dismissed', async ({ page }) => {
  await page.route('**/sentinel/search.json', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/sentinel/plugins/');
  const trigger = page.getByRole('button', { name: 'Search docs' });
  await trigger.click();
  const palette = page.getByRole('dialog', { name: 'Search docs' });
  await expect(palette.getByRole('status')).toHaveText('Failed to initialize search');
  await palette.getByRole('button', { name: 'Retry' }).click();
  const input = palette.getByRole('searchbox', { name: 'Search docs' });
  await input.fill('rootMargin');
  const result = palette.locator('a[href="/sentinel/api/#constructor"]');
  await expect(result).toBeVisible();
  await input.press('Escape');
  await expect(palette).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('mobile pages expose navigation and usable controls without horizontal scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/sentinel/');
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  await nav.getByRole('link', { name: 'Playground' }).click();
  await expect(page.getByRole('heading', { name: 'Live playground' })).toBeVisible();
  await expect(page.getByRole('slider', { name: /threshold/i })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await nav.getByRole('link', { name: 'Downloads' }).click();
  await expect(page.getByRole('heading', { name: 'Downloads' })).toBeVisible();
  await nav.getByRole('link', { name: 'Changelog' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Changelog' })).toBeVisible();
  const changelog = page.locator('.doc-content');
  const firstChange = changelog.getByRole('listitem').first();
  await expect(firstChange).toBeVisible();
  await expect(firstChange).toContainText(/\S/);
  const contents = page.getByRole('complementary', { name: 'On this page' });
  const latestEntry = changelog.getByRole('heading', { level: 2 }).first();
  await expect(latestEntry).toHaveAttribute('id', /\S/);
  const entryLink = contents.getByRole('link', { name: await latestEntry.innerText(), exact: true });
  const fragment = `#${await latestEntry.getAttribute('id')}`;
  await expect(entryLink).toHaveAttribute('href', fragment);
  await entryLink.click();
  await expect(page).toHaveURL((url) => url.hash === fragment);
});

test('docs follow the system theme and keep an explicit choice across guides', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sentinel/');
  const theme = page.getByRole('button', { name: 'Use light theme' });
  await expect(theme).toBeVisible();
  await expect(theme.locator('[data-theme-icon="light"] svg')).toBeVisible();
  await expect(theme.locator('[data-theme-icon="dark"]')).toBeHidden();
  const github = page.getByRole('banner').getByRole('link', { name: 'Sentinel on GitHub' });
  await expect(github).toHaveAttribute('href', 'https://github.com/staticcanvas/sentinel');
  await expect(github.locator('svg')).toBeVisible();
  const splash = page.getByRole('heading', { name: 'Sentinel.js', exact: true });
  await expect(splash).toBeVisible();
  await expect(splash.locator('.heading-suffix')).toHaveCSS('color', 'rgb(237, 170, 133)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(page.locator('.home-example pre.chroma')).toHaveCSS('background-color', 'rgb(10, 10, 10)');
  await theme.click();
  await expect(page.getByRole('button', { name: 'Use dark theme' }).locator('[data-theme-icon="dark"] svg')).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(251, 249, 246)');
  await expect(splash.locator('.heading-suffix')).toHaveCSS('color', 'rgb(140, 64, 38)');
  await expect(page.locator('.home-example pre.chroma')).toHaveCSS('background-color', 'rgb(247, 247, 247)');
  await page.locator('.hero-actions').getByRole('link', { name: 'Get started' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const adjacent = page.getByRole('navigation', { name: 'Adjacent guides' });
  await adjacent.getByRole('link', { name: /Next.*Live playground/ }).click();
  await expect(page.getByRole('heading', { name: 'Live playground' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use dark theme' })).toBeVisible();
});

test('the splash title fits on one line across screen sizes', async ({ page }) => {
  await page.goto('/sentinel/');
  const title = page.getByRole('heading', { name: 'Sentinel.js', exact: true });
  await expect(title).toHaveAttribute('id', 'page-title');
  await expect(page.locator('.hero-copy .heading-anchor')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Link to Watch an element' })).toHaveAttribute('href', '#watch-an-element');
  const mark = '/sentinel/assets/sentinel-mark.svg';
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', mark);
  await expect(page.locator('.wordmark .brand-mark')).toHaveAttribute('src', mark);
  await expect(page.locator('.hero-copy .brand-mark')).toHaveJSProperty('naturalWidth', 64);
  for (const width of [320, 375, 672, 673, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const fits = await title.evaluate((heading) => {
      const text = document.createRange();
      text.selectNodeContents(heading);
      const box = heading.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(heading).lineHeight);
      return box.height <= lineHeight + 1 && text.getBoundingClientRect().right <= box.right + 1;
    });
    expect(fits, `Splash title at ${width}px`).toBe(true);
  }
});

test('the plugin catalog groups signatures and callouts and shows back to top after scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/sentinel/plugins/');
  const nav = page.getByRole('navigation', { name: 'Documentation' });
  const plugins = nav.getByRole('link', { name: 'Plugins', exact: true });
  await expect(plugins).toHaveAttribute('aria-current', 'page');
  await expect(plugins.locator('svg')).toBeVisible();

  const dwell = page.locator('.plugin-section').filter({ has: page.getByRole('heading', { name: 'Dwell', exact: true }) });
  await expect(dwell.locator('.api-signature')).toContainText('observer.plugin(dwell)');
  await expect(dwell.getByRole('complementary', { name: 'Note' })).toContainText('foreground tab');
  await expect(page.locator('.plugin-section').filter({ has: page.locator('.api-signature') })).toHaveCount(11);
  const table = page.locator('.reference-table');
  await expect(table.getByRole('columnheader', { name: 'Installer' })).toBeVisible();
  await expect(table.getByRole('rowheader', { name: 'hysteresis' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  const back = page.getByRole('link', { name: 'Back to top' });
  await expect(back).toBeHidden();
  await dwell.scrollIntoViewIfNeeded();
  await expect(back).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/#page-title$/);
  await expect(back).toBeHidden();

  await nav.getByRole('link', { name: 'API', exact: true }).click();
  const options = page.getByRole('region', { name: 'API table' }).first();
  await expect(options.getByRole('rowheader', { name: 'scrollMargin' })).toBeVisible();
  await expect(page.getByText('Scroll to see all columns.').first()).toBeVisible();
  await options.focus();
  await options.press('ArrowRight');
  await expect.poll(() => options.evaluate((table) => table.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('the playground counter respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sentinel/playground/');
  await scrollTo(page, 'once');
  await expect(page.locator('#counter-value')).toHaveText('120');
});

test('the playground marks a dwell target as seen and clears it on reset', async ({ page }) => {
  await page.goto('/sentinel/playground/');
  const state = page.locator('#dwell-state');
  const target = page.locator('#dwell');
  await expect(state).toHaveText('Waiting');
  await scrollTo(page, 'dwell');
  await expect(target).toHaveClass(/visible/);
  await expect(state).toHaveText('Waiting');
  await expect(state).toHaveText('Seen');
  await expect(page.locator('#events').getByText('Dwell completed')).toHaveCount(1);
  await scrollTo(page, 'lazy');
  await expect(target).not.toHaveClass(/visible/);
  await scrollTo(page, 'dwell');
  await expect(target).toHaveClass(/visible/);
  await expect(page.locator('#events').getByText('Dwell completed')).toHaveCount(1);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(state).toHaveText('Waiting');
});

test('an independent watch added to a stationary visible target receives a fresh sample', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const { Sentinel } = await import('/sentinel/assets/library/sentinel.esm.js');
    const target = document.createElement('div');
    target.style.cssText = 'position: fixed; top: 0; left: 0; width: 30px; height: 30px';
    document.body.append(target);
    const observer = new Sentinel();
    observer.watch(target, { inView: 'first-watch' });
    await new Promise((resolve) => {
      const waitForPrimary = () => {
        if (target.classList.contains('first-watch')) resolve();
        else requestAnimationFrame(waitForPrimary);
      };
      requestAnimationFrame(waitForPrimary);
    });
    observer.watch(target, { independent: true, inView: 'second-watch' });
  });
  await expect(page.locator('.first-watch')).toHaveClass(/second-watch/);
});

test('recipes link to their examples and copy runnable code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/sentinel/');
  await page.locator('.guide-card').filter({ hasText: 'Recipes' }).click();
  const contents = page.getByRole('complementary', { name: 'On this page' });
  await contents.getByRole('link', { name: 'Reveal a group once' }).click();
  await expect(page).toHaveURL(/\/recipes\/#reveal-a-group-once$/);

  const example = page.locator('.code-example').filter({ hasText: 'sentinel.scene' });
  await example.getByRole('button', { name: 'Copy code' }).click();
  await expect(example.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "const stop = sentinel.scene('#features', {"
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('heading links and the contents track fragment navigation and scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto('/sentinel/recipes/#observe-a-dynamic-note-list');
  const contents = page.getByRole('complementary', { name: 'On this page' });
  const notes = page.getByRole('heading', { name: 'Observe a dynamic note list' });
  const noteLink = contents.getByRole('link', { name: 'Observe a dynamic note list' });
  const permalink = page.getByRole('link', { name: 'Link to Observe a dynamic note list' });
  await expect(noteLink).toHaveAttribute('aria-current', 'location');
  await expect(permalink).toHaveCSS('opacity', '1');
  expect(await notes.evaluate((heading) =>
    heading.getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom
  )).toBe(true);

  const meter = page.getByRole('heading', { name: 'Use the visible ratio to update a meter' });
  await meter.evaluate((heading) => heading.scrollIntoView());
  const meterLink = contents.getByRole('link', { name: 'Use the visible ratio to update a meter' });
  await expect(meterLink).toHaveAttribute('aria-current', 'location');
  await expect(page).toHaveURL(/#observe-a-dynamic-note-list$/);
  await expect(noteLink).not.toHaveAttribute('aria-current', 'location');

  const meterPermalink = page.getByRole('link', { name: 'Link to Use the visible ratio to update a meter' });
  await page.mouse.move(0, 0);
  await expect(meterPermalink).toHaveCSS('opacity', '0');
  await meter.hover();
  await expect(meterPermalink).toHaveCSS('opacity', '1');
  await meterPermalink.focus();
  await meterPermalink.press('Enter');
  await expect(page).toHaveURL(/#use-the-visible-ratio-to-update-a-meter$/);
  await noteLink.click();
  await expect(noteLink).toHaveAttribute('aria-current', 'location');
  await page.goBack();
  await expect(page).toHaveURL(/#use-the-visible-ratio-to-update-a-meter$/);
  await expect(meterLink).toHaveAttribute('aria-current', 'location');

  await page.setViewportSize({ width: 1440, height: 320 });
  await page.getByRole('heading', { name: 'API reference' }).evaluate((heading) => heading.scrollIntoView());
  const referenceLink = contents.getByRole('link', { name: 'API reference' });
  await expect(referenceLink).toHaveAttribute('aria-current', 'location');
  await expect.poll(() => contents.evaluate((panel) => panel.scrollTop)).toBeGreaterThan(0);
  await expect(referenceLink).toBeInViewport();
});

test('cross-page motion follows the reduced-motion preference', async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener('pageswap', (event) => {
      sessionStorage.setItem('docs-test-page-transition', String(Boolean(event.viewTransition)));
    });
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/sentinel/');
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
  await page.locator('.hero-actions').getByRole('link', { name: 'Get started' }).click();
  await expect(page.getByRole('heading', { name: 'Get started' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('docs-test-page-transition'))).toBe('true');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Recipes' }).click();
  await expect(page.getByRole('heading', { name: 'Recipes' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('docs-test-page-transition'))).toBe('false');
});

test('code tokens follow the system theme and the saved theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/sentinel/recipes/');
  const example = page.locator('.code-example').filter({ hasText: 'sentinel.scene' });
  const string = example.locator('.chroma .s1').first();
  await expect(string).toHaveCSS('color', 'rgb(165, 214, 255)');
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await expect(string).toHaveCSS('color', 'rgb(10, 48, 105)');
  await page.reload();
  await expect(string).toHaveCSS('color', 'rgb(10, 48, 105)');
  await expect(page.locator('.chroma .nt').first()).toHaveCSS('color', 'rgb(5, 80, 174)');
});

test('waypoints track the first visible section in a docs panel in both scroll directions', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { waypoints }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/plugins.js'),
    ]);
    document.body.innerHTML = [
      '<nav aria-label="Guide sections">',
      '<a href="#setup">Setup</a> <a href="#options">Options</a> <a href="#example">Example</a>',
      '</nav><div id="guide" style="height:180px;overflow:auto">',
      '<section id="setup" style="height:60px">Setup</section>',
      '<section id="options" style="height:60px">Options</section>',
      '<section id="example" style="height:60px">Example</section>',
      '<div style="height:180px"></div></div>',
    ].join('');
    const root = document.querySelector('#guide');
    const observer = new Sentinel({ root, threshold: 0.5 });
    observer.plugin(waypoints)(root.querySelectorAll('section'), {
      selection: 'first-visible',
      ariaCurrent: true,
    });
  });
  const nav = page.getByRole('navigation', { name: 'Guide sections' });
  const setup = nav.getByRole('link', { name: 'Setup' });
  const options = nav.getByRole('link', { name: 'Options' });
  const guide = page.locator('#guide');
  await expect(setup).toHaveAttribute('aria-current', 'location');
  await guide.evaluate((panel) => { panel.scrollTop = 60; });
  await expect(options).toHaveAttribute('aria-current', 'location');
  await guide.evaluate((panel) => { panel.scrollTop = 0; });
  await expect(setup).toHaveAttribute('aria-current', 'location');
  await guide.evaluate((panel) => { panel.scrollTop = panel.scrollHeight; });
  await expect(nav.locator('[aria-current]')).toHaveCount(0);
});

test('liveTargets ignores unrelated attributes and observes a new record in a recycled row', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { liveTargets }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/extra.js'),
    ]);
    document.body.innerHTML = [
      '<button type="button">Publish draft</button>',
      '<div id="feed" style="height:100px;overflow:auto"><article data-row="draft">Draft</article></div>',
      '<output aria-label="Observed records"></output>',
      '<output aria-label="Record key reads">0</output>',
    ].join('');
    const root = document.querySelector('#feed');
    const row = root.firstElementChild;
    const [records, keyReads] = document.querySelectorAll('output');
    const observer = new Sentinel({ root });
    observer.plugin(liveTargets)(root, '[data-row]', {
      attributeFilter: ['data-row'],
      getKey(element) {
        keyReads.textContent = String(Number(keyReads.textContent) + 1);
        return element.getAttribute('data-row');
      },
      once: true,
      enter(element) {
        if (records.textContent) records.textContent += ', ';
        records.textContent += element.getAttribute('data-row');
      },
    });
    document.querySelector('button').addEventListener('click', () => {
      row.dataset.row = 'published';
      row.textContent = 'Published';
    });
  });
  const records = page.getByRole('status', { name: 'Observed records' });
  const keyReads = page.getByRole('status', { name: 'Record key reads' });
  await expect(records).toHaveText('draft');
  await page.locator('article').evaluate(async (row) => {
    row.setAttribute('data-highlight', 'yes');
    await Promise.resolve();
  });
  await expect(keyReads).toHaveText('1');
  await page.getByRole('button', { name: 'Publish draft' }).click();
  await expect(records).toHaveText('draft, published');
  await expect(page.locator('article')).toHaveText('Published');
});

test('a sticky scale uses the unscaled trigger at the intersection boundary', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { stickyManager }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/plugins.js'),
    ]);
    document.body.innerHTML = [
      '<div id="root" style="position:absolute;top:0;left:0;width:250px;height:200px;overflow:auto">',
      '<div id="trigger" style="position:absolute;top:166px;left:0;width:100px;height:100px">',
      '<div id="banner" style="height:100%;transform:translateX(2px) !important"></div>',
      '</div></div>',
    ].join('');
    const root = document.querySelector('#root');
    const banner = document.querySelector('#banner');
    const observer = new Sentinel({ root, threshold: 0.25 });
    observer.plugin(stickyManager)('#banner', { trigger: '#trigger', shrink: true, scale: 0.5, shadow: false });
    banner.dataset.changes = '0';
    new MutationObserver((records) => {
      banner.dataset.changes = String(Number(banner.dataset.changes) + records.length);
    }).observe(banner, { attributes: true, attributeFilter: ['style'] });
  });
  const banner = page.locator('#banner');
  await expect(banner).toHaveCSS('transform', 'matrix(0.5, 0, 0, 0.5, 0, 0)');
  await banner.evaluate(async () => {
    for (let frame = 0; frame < 8; frame++) await new Promise(requestAnimationFrame);
  });
  await expect(banner).toHaveAttribute('data-changes', '1');
  await page.locator('#trigger').evaluate((trigger) => { trigger.style.top = '270px'; });
  await expect(banner).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 2, 0)');
  expect(await banner.evaluate((element) => element.style.getPropertyPriority('transform'))).toBe('important');
});

test('the note-list recipe handles mounted, recycled, and removed rows', async ({ page }) => {
  await page.goto('/sentinel/recipes/#observe-a-dynamic-note-list');
  const recipe = await page.locator('pre').filter({ hasText: 'export function createNoteList' }).innerText();
  await page.route('**/note-list-under-test.mjs', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: recipe
      .replace("'@staticcanvas/sentinel'", "'/sentinel/assets/library/sentinel.esm.js'")
      .replace("'@staticcanvas/sentinel/plugins/dwell'", "'/sentinel/assets/plugins/plugin_dwell.js'"),
  }));
  await page.evaluate(async () => {
    const { createNoteList } = await import('/sentinel/note-list-under-test.mjs');
    const panel = document.createElement('ul');
    panel.style.cssText = 'height: 120px; overflow: auto';
    document.body.replaceChildren(panel);
    const seen = new Set();
    const notes = createNoteList(panel, seen);

    function mount(id, note) {
      const row = document.createElement('li');
      row.id = id;
      row.style.height = '60px';
      panel.append(row);
      notes.bindRow(row, note);
      return row;
    }

    mount('original-note', { id: 'meeting', title: 'Meeting notes' });
    window.noteListFixture = { panel, notes, seen, mount };
  });
  const original = page.locator('#original-note');
  await expect(original).toHaveClass('in-view');
  await expect(original).toHaveText('Meeting notes (seen)');

  await page.evaluate(async () => {
    const { panel, notes, mount } = window.noteListFixture;
    const spacer = document.createElement('li');
    spacer.style.height = '240px';
    panel.append(spacer);
    const row = mount('recycled-note', { id: 'draft', title: 'Draft' });
    panel.scrollTop = panel.scrollHeight;
    while (!row.classList.contains('in-view')) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    notes.bindRow(row, { id: 'ideas', title: 'Ideas' });
  });
  const recycled = page.locator('#recycled-note');
  await expect(recycled).toHaveClass('in-view');
  await expect(recycled).toHaveText('Ideas (seen)');
  await expect(original).not.toHaveClass('in-view');

  const seen = await page.evaluate(() => {
    const { panel, notes, seen, mount } = window.noteListFixture;
    const row = document.querySelector('#recycled-note');
    notes.unbindRow(row);
    row.remove();
    const remounted = mount('remounted-note', { id: 'meeting', title: 'Meeting notes' });
    panel.scrollTop = panel.scrollHeight;
    return { ids: [...seen], label: remounted.textContent };
  });
  expect(seen).toEqual({ ids: ['meeting', 'ideas'], label: 'Meeting notes (seen)' });
  await expect(recycled).toHaveCount(0);
  const remounted = page.locator('#remounted-note');
  await expect(remounted).toHaveClass('in-view');
  await page.evaluate(() => window.noteListFixture.notes.dispose());
  await expect(remounted).not.toHaveClass('in-view');
});

test('a real scroll marker and a manual button share one feed request', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { loadMore }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/plugin_load-more.js'),
    ]);
    document.body.innerHTML = [
      '<button type="button">Load more</button><p id="requests">0</p>',
      '<div id="feed" style="height: 100px; overflow: auto">',
      '<div style="height: 200px"></div><div id="marker" style="height: 10px"></div></div>',
    ].join('');
    const root = document.querySelector('#feed');
    const marker = document.querySelector('#marker');
    const count = document.querySelector('#requests');
    const observer = new Sentinel({ root, threshold: 0.5 });
    const pager = observer.plugin(loadMore)(marker, {
      async loadPage() {
        count.textContent = String(Number(count.textContent) + 1);
        await new Promise((resolve) => document.addEventListener('resolve-page', resolve, { once: true }));
        return true;
      },
      onError(error) { throw error; },
    });
    document.querySelector('button').addEventListener('click', pager.load);
    root.scrollTop = root.scrollHeight;
  });
  await expect(page.locator('#requests')).toHaveText('1');
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(page.locator('#requests')).toHaveText('1');
  await page.evaluate(() => document.dispatchEvent(new Event('resolve-page')));
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(page.locator('#requests')).toHaveText('2');
  await page.evaluate(() => document.dispatchEvent(new Event('resolve-page')));
});

test('inline video pauses after scrolling out of its observer root', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { pauseMedia }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/plugin_pause-media.js'),
    ]);
    document.body.innerHTML = [
      '<div id="feed" style="height: 140px; overflow: auto">',
      '<video muted playsinline width="120" height="80"></video>',
      '<div style="height: 300px"></div></div>',
    ].join('');
    const root = document.querySelector('#feed');
    const video = document.querySelector('video');
    const canvas = document.createElement('canvas');
    video.srcObject = canvas.captureStream();
    canvas.getContext('2d').fillRect(0, 0, 10, 10);
    const observer = new Sentinel({ root, threshold: 0.5 });
    observer.plugin(pauseMedia)(video);
    await video.play();
  });
  const video = page.locator('video');
  await expect(video).toHaveJSProperty('paused', false);
  await page.locator('#feed').evaluate((root) => { root.scrollTop = root.scrollHeight; });
  await expect(video).toHaveJSProperty('paused', true);
  await video.evaluate(async (element) => {
    await element.play();
  });
  await expect(video).toHaveJSProperty('paused', true);
  await page.locator('#feed').evaluate((root) => { root.scrollTop = 0; });
  await expect(video).toHaveJSProperty('paused', true);
});

test('scrollMargin reaches items clipped by a nested scroller according to native geometry', async ({ page }) => {
  await page.goto('/sentinel/');
  test.skip(!(await page.evaluate(() => 'scrollMargin' in IntersectionObserver.prototype)),
    'The engine does not support native scrollMargin.');
  const explicitRatio = await page.evaluate(async () => {
    const { Sentinel } = await import('/sentinel/assets/library/sentinel.esm.js');
    const root = document.createElement('div');
    root.style.cssText = 'width: 300px; height: 100px; overflow: auto';
    root.innerHTML = '<div style="width:100px;height:50px;overflow:auto">' +
      '<div style="display:flex;width:200px;padding-left:115px"><span style="width:10px;height:10px"></span></div></div>';
    document.body.replaceChildren(root);
    const target = root.querySelector('span');
    new Sentinel({ root, threshold: 0.5 }).watch(target, { outView: 'outside' });
    const scrollMargin = '0px 30px';
    new Sentinel({ threshold: 0.5, scrollMargin }).watch(target, { inView: 'nearby' });
    new Sentinel({ root, threshold: 0.5, scrollMargin }).watch(target, {
      progress(element, ratio) { element.setAttribute('data-explicit-root-ratio', String(ratio)); },
    });
    return await new Promise((resolve) => {
      const native = new IntersectionObserver(([entry]) => {
        native.disconnect();
        resolve(entry.intersectionRatio);
      }, { root, threshold: 0.5, scrollMargin });
      native.observe(target);
    });
  });
  await expect(page.locator('span')).toHaveClass(/outside/);
  await expect(page.locator('span')).toHaveClass(/nearby/);
  await expect(page.locator('span')).toHaveAttribute('data-explicit-root-ratio', String(explicitRatio));
});

test('lazySources loads a responsive picture and liveTargets reconciles inserted and updated nodes', async ({ page }) => {
  await page.goto('/sentinel/');
  await page.evaluate(async () => {
    const [{ Sentinel }, { lazySources }, { liveTargets }] = await Promise.all([
      import('/sentinel/assets/library/sentinel.esm.js'),
      import('/sentinel/assets/plugins/plugins.js'),
      import('/sentinel/assets/plugins/extra.js'),
    ]);
    const panel = document.createElement('div');
    panel.style.cssText = 'height:90px;overflow:auto';
    panel.innerHTML = '<div style="height:240px"></div><picture><source><img width="16" height="16" alt="Sample"></picture>';
    document.body.replaceChildren(panel);
    const picture = panel.querySelector('picture');
    const source = picture.querySelector('source');
    const img = picture.querySelector('img');
    const svg = (color) => 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="' + color + '"/></svg>'
    );
    source.dataset.srcset = svg('purple');
    img.dataset.src = svg('orange');
    const observer = new Sentinel({ root: panel, threshold: 0.5 });
    observer.plugin(lazySources)(picture);
    observer.plugin(liveTargets)(panel, '[data-result]', { inView: 'in-view' });
    window.addObservedRow = (id) => {
      const row = document.createElement('div');
      row.id = id;
      row.dataset.result = '';
      row.style.height = '18px';
      panel.append(row);
      panel.scrollTop = panel.scrollHeight;
    };
  });
  await expect(page.locator('source')).not.toHaveAttribute('srcset', /./);
  await page.evaluate(() => window.addObservedRow('first'));
  await expect(page.locator('#first')).toHaveClass('in-view');
  await expect(page.getByAltText('Sample')).toHaveJSProperty('complete', true);
  await expect.poll(() => page.getByAltText('Sample').evaluate((image) => image.currentSrc)).toContain('purple');
  await page.evaluate(() => {
    const row = document.querySelector('#first');
    row.removeAttribute('data-result');
    row.classList.remove('in-view');
    window.addObservedRow('second');
  });
  await expect(page.locator('#second')).toHaveClass('in-view');
  await expect(page.locator('#first')).not.toHaveClass('in-view');
});
