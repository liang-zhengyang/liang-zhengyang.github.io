const filters = document.querySelector('.filters');
const cards = Array.from(document.querySelectorAll('.case-card'));
filters.hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  for (const option of filters.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  for (const card of cards) {
    card.hidden = button.dataset.filter !== 'All' && button.dataset.filter !== card.dataset.group;
  }
  const count = cards.filter(card => !card.hidden).length;
  document.querySelector('#case-count').textContent = count + ' cases shown.';
});
const copy = document.querySelector('#copy');
copy.hidden = false;
copy.addEventListener('click', async () => {
  const bib = document.querySelector('#bib');
  const status = document.querySelector('#copy-status');
  try {
    await navigator.clipboard.writeText(bib.textContent);
    status.textContent = 'Copied to clipboard.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(bib);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = document.execCommand('copy') ? 'Copied to clipboard.' : 'Citation selected. Use your browser’s copy command.';
  }
});

// Without scripting the study links jump to four ordinary sections.
const studies = document.querySelector('.study-nav');
const studyTabs = Array.from(studies.querySelectorAll('a'));
const studyPanels = studyTabs.map(tab => document.querySelector(tab.hash));
studies.setAttribute('role', 'tablist');
studyTabs.forEach((tab, i) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', studyPanels[i].id);
  studyPanels[i].setAttribute('role', 'tabpanel');
  studyPanels[i].setAttribute('aria-labelledby', tab.id);
  studyPanels[i].setAttribute('tabindex', '0');
});
function selectStudy(index) {
  studyTabs.forEach((tab, i) => {
    const current = i === index;
    tab.setAttribute('aria-selected', String(current));
    tab.tabIndex = current ? 0 : -1;
    studyPanels[i].hidden = !current;
  });
}
function studyFromLocation() {
  const index = studyTabs.findIndex(tab => tab.hash === location.hash);
  if (index >= 0 || location.hash === '#results' || !location.hash) selectStudy(Math.max(0, index));
}
function openStudy(index) {
  selectStudy(index);
  const tab = studyTabs[index];
  if (tab.hash !== location.hash) history.pushState(null, '', tab.hash);
  tab.focus({preventScroll:true});
}
studies.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openStudy(studyTabs.indexOf(link));
});
studies.addEventListener('keydown', event => {
  const i = studyTabs.indexOf(event.target);
  if (i < 0) return;
  const keys = {ArrowRight:(i+1)%studyTabs.length, ArrowLeft:(i+studyTabs.length-1)%studyTabs.length, Home:0, End:studyTabs.length-1};
  if (!(event.key in keys)) return;
  event.preventDefault();
  openStudy(keys[event.key]);
});
selectStudy(0);
studyFromLocation();
window.addEventListener('hashchange', studyFromLocation);
window.addEventListener('popstate', studyFromLocation);
