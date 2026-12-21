// The walkthrough illustrates the handoff and findings from the recorded review.
// Every position renders independently so scrubbing and manual steps agree.
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const player = $('workflow');
const play = $('play');
const seek = $('seek');
const duration = 22;
const chapters = [
  [0, 'Share your code and proof', 'Include the promise you make to users. Here, “Done” should mean the entire update is permanent.'],
  [5, 'We check the assumptions', 'What if an update takes two attempts? What if accepting the update doesn’t make it permanent?'],
  [11, 'Get a report on the risk', 'The report shows why the final part of a retried update can be lost even after users see “Done”.'],
  [16, 'See what to fix', 'Track the retried work. Wait for confirmation that the whole update is permanent before reporting success.']
];
const stills = [0, 10, 15, duration];
let position = 0;
let current = -1;
let running = false;
let frame;
let startedAt;

function ramp(time, start, end) {
  const n = Math.max(0,Math.min(1,(time-start)/(end-start)));
  return n*n*(3-2*n);
}
function move(id, x, y, scale=1) {
  $(id).setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + scale + ')');
}
function fade(id, opacity) {
  $(id).setAttribute('opacity', opacity);
}
function sendDocument(id, progress, y) {
  // Merge the two submissions into the review mark.
  move(id,84 + 306*progress, y + (132-y)*ramp(progress,.24,.78),1-.68*progress);
  fade(id,1-ramp(progress,.78,1));
}
function paint(t) {
  const ease = (a,b) => ramp(t,a,b);
  const opening = ease(4,5.2);
  fade('handoff',1-ease(3.3,4.2));
  fade('file-names',1-ease(1.5,2.1));
  sendDocument('code-doc',ease(1.25,2.8),64);
  sendDocument('proof-doc',ease(1.95,3.5),201);
  $('progress-ring').setAttribute('stroke-dashoffset',1-ease(2.2,3.85));
  move('core',390-312*opening,132-84*opening,1-.77*opening);
  fade('page',opening);
  move('page',0,10*(1-opening));

  // A line travels down the proof, revealing the conditions behind the claim.
  const first = ease(6.6,7.2);
  const second = ease(7.8,8.4);
  fade('scanner',ease(5.65,6)*(1-ease(8.45,8.85)));
  move('scanner',0,114+144*ease(5.6,8.9));
  fade('source-one',1-first);
  fade('source-two',1-second);
  fade('assumption-one',first);
  fade('assumption-two',second);
  $('mark-one').setAttribute('width',296*first);
  $('mark-two').setAttribute('width',330*second);

  // The same document moves from analysis to the finding and the repair.
  const finding = ease(10.75,11.55);
  const fixes = ease(15.75,16.55);
  const heading = t<11 ? 'Proof review' : 'Review report';
  if ($('paper-title').textContent !== heading) $('paper-title').textContent = heading;
  move('assumptions',0,-200*finding);
  move('risk',0,200*(1-finding-fixes));
  fade('risk',finding*(1-fixes));
  fade('answer',ease(11.45,12.15));
  move('actions',0,200*(1-fixes));
  fade('actions',fixes);
  $('reveal-one').setAttribute('width',334*ease(16.65,17.7));
  $('reveal-two').setAttribute('width',334*ease(18.1,19.25));
  fade('action-one',ease(17.45,17.9));
  fade('action-two',ease(19.05,19.5));
  fade('sealed',ease(19.65,20.2));
}

function clock(seconds) {
  return '0:' + String(Math.floor(seconds)).padStart(2,'0');
}
function refreshControls() {
  const last = position >= duration;
  const mode = running ? 'pause' : last ? 'replay' : 'play';
  play.dataset.mode = mode;
  play.title = running ? 'Pause' : last ? 'Replay' :
    reduced.matches ? 'Next step' : position ? 'Resume' : 'Play workflow';
  play.setAttribute('aria-label',play.title);
  $('prev').disabled = current === 0;
  $('next').disabled = current === chapters.length - 1;
  $('start').querySelector('span').textContent = reduced.matches ? 'Explore demo' : 'Watch demo';
}

function render(seconds) {
  position = Math.min(duration,Math.max(0,seconds));
  const chapter = chapters.findLastIndex(c => position >= c[0]);
  if (current !== chapter) {
    current = chapter;
    const [,heading,caption] = chapters[current];
    const text = $('narration');
    text.querySelector('h3').textContent = heading;
    text.querySelector('p').textContent = caption;
    if (!reduced.matches && running) text.animate(
      [{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
      {duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
    $('chapter').textContent = '0' + (current+1) + ' / 04';
    refreshControls();
  }
  // In reduced motion mode every chapter has a stable, fully drawn keyframe.
  paint(reduced.matches ? stills[current] : position);
  $('progress').style.transform = 'scaleX('+(position/duration)+')';
  seek.value = position;
  const elapsed = clock(position);
  if ($('time').textContent !== elapsed + ' / 0:22') {
    $('time').textContent = elapsed + ' / 0:22';
    seek.setAttribute('aria-valuetext',elapsed+' of 0:22, '+chapters[current][1]);
  }
}
function pause() {
  running = false;
  cancelAnimationFrame(frame);
  refreshControls();
}
function tick(now) {
  render((now-startedAt)/1000);
  if (position >= duration) pause();
  else frame = requestAnimationFrame(tick);
}
function start() {
  if (position >= duration) render(0);
  running = true;
  startedAt = performance.now()-position*1000;
  refreshControls();
  frame = requestAnimationFrame(tick);
}
function stepTo(index) {
  pause();
  render(stills[index]);
  refreshControls();
}
$('prev').onclick = () => stepTo(current-1);
$('next').onclick = () => stepTo(current+1);
play.onclick = () => {
  if (reduced.matches) stepTo((current+1)%chapters.length);
  else if (running) pause();
  else start();
};
seek.addEventListener('input', () => {
  pause();
  render(Number(seek.value));
  refreshControls();
});
$('start').addEventListener('click', event => {
  event.preventDefault();
  pause();
  player.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  player.focus({preventScroll:true});
  render(0);
  if (!reduced.matches) start();
});
player.addEventListener('keydown',event => {
  if (event.target === player && event.key === ' ') {
    event.preventDefault();
    play.click();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
reduced.addEventListener('change', () => stepTo(current));
render(0);
player.querySelector('.controls').hidden = false;

// Let the browser manage disclosure semantics and keyboard activation.
// Animate only the content and the siblings displaced by a state change.
const questions = document.querySelector('.questions');
questions.addEventListener('click', event => {
  const summary = event.target.closest('summary');
  if (!summary || reduced.matches) return;
  event.preventDefault();
  const item = summary.parentElement;
  const siblings = [...questions.children];
  const before = siblings.map(node => node.getBoundingClientRect().top);
  item.open = !item.open;
  const timing = {duration: 240, easing: 'cubic-bezier(.22,1,.36,1)'};
  siblings.forEach((node, i) => {
    const offset = before[i] - node.getBoundingClientRect().top;
    if (offset) node.animate([{transform: 'translateY(' + offset + 'px)'}, {transform:'none'}], timing);
  });
  if (item.open) item.querySelector('p').animate([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'none'}], timing);
});



const report = $('sample');
for (const link of document.querySelectorAll('[data-report]')) {
  link.addEventListener('click', e => {
    e.preventDefault();
    pause();
    report.showModal();
    report.scrollTop = 0;
  });
}
report.addEventListener('click', e => {
  if (e.target === report) report.close();
});
