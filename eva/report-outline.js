const panel = document.querySelector('.report-outline details');
const outline = panel.querySelector('nav');
const links = [...outline.querySelectorAll('a[href^="#"]')];
const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
const compact = matchMedia('(max-width: 850px)');

function adaptPanel() {
  panel.open = !compact.matches;
}
adaptPanel();
compact.addEventListener('change', adaptPanel);

let active = -1;
function markCurrent(index) {
  if (active === index) return;
  if (active >= 0) links[active].removeAttribute('aria-current');
  active = index;
  if (active < 0) return;
  const link = links[active];
  link.setAttribute('aria-current','location');
  if (!panel.open) return;
  const rect = link.getBoundingClientRect();
  const bounds = outline.getBoundingClientRect();
  if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
    outline.scrollTop += rect.top - bounds.top - outline.clientHeight / 3;
  }
}

let requested = null;
function selectHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  requested = headings.find(heading => heading.id === id) || null;
  updateActive();
}
function updateActive() {
  const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (requested) {
    const top = requested.getBoundingClientRect().top;
    const atEnd = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (Math.abs(top - offset) < 5 || (atEnd && top >= offset && top < innerHeight)) {
      markCurrent(headings.indexOf(requested));
      return;
    }
  }
  let index = -1;
  for (let i = 0; i < headings.length; i++) {
    if (headings[i].getBoundingClientRect().top > offset + 4) break;
    index = i;
  }
  markCurrent(index);
}
let queued = false;
function scheduleUpdate() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(() => { queued = false; updateActive(); });
  }
}
outline.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  if (compact.matches) panel.open = false;
  requested = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  requestAnimationFrame(updateActive);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && panel.open) {
    panel.open = false;
    panel.querySelector('summary').focus();
  }
});
addEventListener('scroll',scheduleUpdate,{passive:true});
addEventListener('resize',scheduleUpdate);
addEventListener('hashchange',selectHash);
addEventListener('pageshow',selectHash);
selectHash();
