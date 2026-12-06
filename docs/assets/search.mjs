const palette = document.querySelector('#docs-search');
const input = palette.querySelector('#search-query');
const results = palette.querySelector('#search-results');
const status = palette.querySelector('#search-status');
const retry = palette.querySelector('.search-retry');
const trigger = document.querySelector('[data-search-trigger]');
let engine;
let loading = false;
let opener;

function paintMatches(element, text, ranges) {
  let cursor = 0;
  for (const [start, end] of ranges) {
    const mark = document.createElement('mark');
    mark.textContent = text.slice(start, end);
    element.append(text.slice(cursor, start), mark);
    cursor = end;
  }
  element.append(text.slice(cursor));
}

async function loadIndex() {
  if (loading || engine?.isInitialized) return;
  loading = true;
  retry.hidden = true;
  status.textContent = 'Loading search…';

  try {
    if (!engine) {
      const [{ FoxinSearch }, { default: lunr }] = await Promise.all([
        import('@staticcanvas/foxinsearch'),
        import('lunr'),
      ]);

      // The palette owns input, focus, and the markup of Foxin Search's ranked results.
      class PaletteSearch extends FoxinSearch {
        _setupEventListeners() {}

        _showPlaceholder() {
          status.textContent = 'Enter at least two characters.';
        }

        _showNoResults() {
          status.textContent = 'No results found.';
        }

        _showError(message) {
          status.textContent = message;
        }

        _displayResults(matches) {
          if (!matches.length) {
            this._showNoResults();
            return;
          }

          const list = document.createElement('ul');
          for (const match of matches) {
            const { title, titleRanges, excerpt, excerptRanges } = this.getResultPreview(match);
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = match.url;
            const heading = document.createElement('span');
            heading.className = 'search-result-title';
            paintMatches(heading, title, titleRanges);
            link.append(heading);
            if (match.heading) {
              const section = document.createElement('span');
              section.className = 'search-result-context';
              section.textContent = match.title;
              link.append(section);
            }
            if (excerpt) {
              const summary = document.createElement('span');
              summary.className = 'search-result-excerpt';
              paintMatches(summary, excerpt, excerptRanges);
              link.append(summary);
            }
            item.append(link);
            list.append(item);
          }
          results.append(list);
          status.textContent = matches[0].pinned
            ? 'Suggested pages'
            : String(matches.length) + (matches.length === 1 ? ' result' : ' results');
        }
      }

      engine = new PaletteSearch({
        lunr,
        searchElement: input,
        outputElement: results,
        searchDataUrl: palette.dataset.index,
        pins: JSON.parse(palette.dataset.pins),
        poweredbyBadge: false,
        maxResults: 8,
      });
    }
    await engine.init();
  } catch {
    status.textContent = 'Search could not load.';
  } finally {
    loading = false;
    retry.hidden = Boolean(engine?.isInitialized);
  }
}

function openSearch(source) {
  if (palette.open) return;
  opener = source;
  palette.showModal();
  input.focus();
  void loadIndex();
}

const apple = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform ?? navigator.platform);
trigger.querySelector('kbd').textContent = apple ? '⌘ K' : 'Ctrl K';
trigger.hidden = false;
trigger.addEventListener('click', () => openSearch(trigger));
retry.addEventListener('click', () => {
  input.focus();
  void loadIndex();
});

input.addEventListener('input', (event) => {
  if (!event.isComposing) engine?.search(input.value.trim());
});

document.addEventListener('keydown', (event) => {
  if (
    !event.isComposing && (event.ctrlKey || event.metaKey) &&
    !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k'
  ) {
    event.preventDefault();
    openSearch(document.activeElement);
  }
});

palette.addEventListener('keydown', (event) => {
  if (event.isComposing) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    palette.close();
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
  const links = [...results.querySelectorAll('a')];
  const focused = links.indexOf(event.target);
  if (event.key === 'Enter' && event.target === input && links.length) {
    event.preventDefault();
    links[0].click();
  } else if (event.key === 'ArrowDown' && (event.target === input || focused >= 0) && links[focused + 1]) {
    event.preventDefault();
    links[focused + 1].focus();
  } else if (event.key === 'ArrowUp' && focused >= 0) {
    event.preventDefault();
    (links[focused - 1] ?? input).focus();
  }
});

palette.addEventListener('click', (event) => {
  if (event.target === palette) palette.close();
});
results.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    opener = null;
    palette.close();
  }
});
palette.addEventListener('close', () => opener?.focus({ preventScroll: true }));
