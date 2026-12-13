// Listening Goal: a daily listening target with a ring, a streak and a home card.
Axdio.plugin('listening-goal', lg => {
  const day = (d = new Date()) => d.toLocaleDateString('en-CA');
  let data = { days: {}, goal: Number(lg.config.listening_goal_default) || 30 };
  let pending = 0;             // seconds listened here that the server hasn't heard about yet
  let last = 0;
  let celebrated = '';
  const redraw = new Set();

  const today = () => (data.days[day()] || 0) + pending;
  const goalSec = () => data.goal * 60;

  function streak() {
    // Days in a row the goal was reached, counting today only once it's reached.
    let n = 0;
    const d = new Date();
    if (today() < goalSec()) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = day(d);
      const s = (data.days[k] || 0) + (k === day() ? pending : 0);
      if (s < goalSec()) return n;
      n++;
      d.setDate(d.getDate() - 1);
    }
  }

  function changed() {
    if (today() >= goalSec() && celebrated !== day()) {
      celebrated = day();
      if (last) lg.toast(`🎉 You reached today's listening goal: ${data.goal} minutes!`);
    }
    redraw.forEach(fn => fn());
  }

  async function refresh() {
    if (!lg.user()) return;
    try { data = await lg.api('me'); celebrated = today() >= goalSec() ? day() : ''; changed(); } catch (e) { /* offline */ }
  }

  async function flush() {
    if (!lg.user() || pending < 1) return;
    const seconds = Math.min(600, pending);
    pending -= seconds;
    try { data = await lg.api('listened', { method: 'POST', body: { day: day(), seconds } }); }
    catch (e) { pending += seconds; }
    changed();
  }

  lg.on('progress', () => {
    const now = Date.now();
    if (last && lg.playing()) pending += Math.min(5, (now - last) / 1000);   // a long gap means it was paused or asleep
    last = now;
    changed();
  });
  lg.on('pause', () => { last = 0; flush(); });
  lg.on('signin', refresh);
  lg.on('signout', () => { data = { days: {}, goal: data.goal }; pending = 0; changed(); });
  setInterval(flush, 60000);
  window.addEventListener('pagehide', flush);
  refresh();

  const fmtMin = s => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

  lg.page('main', {
    title: 'Listening Goal',
    icon: 'trophy',
    render(el) {
      if (!lg.user()) { el.innerHTML = '<div class="lg"><h1>Listening Goal</h1><p class="lg-sub">Sign in to set a daily goal.</p></div>'; return; }
      const R = 96, C = 2 * Math.PI * R;
      el.innerHTML = `
        <div class="lg">
          <div class="lg-ring">
            <svg viewBox="0 0 220 220" aria-hidden="true">
              <circle class="lg-track" cx="110" cy="110" r="${R}"/>
              <circle class="lg-bar" cx="110" cy="110" r="${R}" stroke-dasharray="${C}" transform="rotate(-90 110 110)"/>
            </svg>
            <div class="lg-mid"><b class="lg-now"></b><span class="lg-of"></span></div>
          </div>
          <div class="lg-streak"></div>
          <div class="lg-cal" aria-label="The last 4 weeks"></div>
          <div class="lg-goal">
            <span>Daily goal</span>
            ${[15, 30, 45, 60, 90, 120].map(m => `<button data-m="${m}">${m} min</button>`).join('')}
          </div>
        </div>`;
      const $ = s => el.querySelector(s);
      el.querySelectorAll('.lg-goal button').forEach(b => {
        b.onclick = async () => {
          try { data = await lg.api('goal', { method: 'POST', body: { minutes: +b.dataset.m } }); celebrated = today() >= goalSec() ? day() : ''; changed(); }
          catch (e) { lg.toast(e.message); }
        };
      });
      const draw = () => {
        const t = today(), frac = Math.min(1, t / goalSec());
        $('.lg').classList.toggle('lg-done', frac >= 1);
        $('.lg-bar').style.strokeDashoffset = String(C * (1 - frac));
        $('.lg-now').textContent = fmtMin(t);
        $('.lg-of').textContent = frac >= 1 ? 'Goal reached!' : `of ${data.goal} min today`;
        const s = streak();
        $('.lg-streak').innerHTML = `${lg.icon('flame')} <b>${s}</b> day${s === 1 ? '' : 's'} in a row`;
        const cells = [];
        for (let i = 27; i >= 0; i--) {
          const d = new Date(); d.setDate(d.getDate() - i);
          const k = day(d), v = (data.days[k] || 0) + (i === 0 ? pending : 0), p = Math.min(1, v / goalSec());
          cells.push(`<i title="${lg.esc(d.toLocaleDateString())}: ${fmtMin(v)}" style="--p:${p.toFixed(2)}" class="${p >= 1 ? 'lg-hit' : ''}"></i>`);
        }
        $('.lg-cal').innerHTML = cells.join('');
        el.querySelectorAll('.lg-goal button').forEach(b => b.classList.toggle('lg-on', +b.dataset.m === data.goal));
      };
      draw();
      redraw.add(draw);
      refresh();
      return () => redraw.delete(draw);
    },
  });

  lg.menu({ label: 'Listening Goal', icon: 'trophy', run: () => lg.go('main'), when: () => !!lg.user() });
  lg.homeCard({
    label: 'Listening Goal',
    get title() { return today() >= goalSec() ? 'Goal reached today 🎉' : `${fmtMin(today())} of ${data.goal} min`; },
    get sub() { const s = streak(); return s ? `${s}-day streak — keep it going` : 'Listen to fill today\'s ring'; },
    icon: 'trophy',
    color: 'linear-gradient(135deg, #047857, #0d9488 55%, #0369a1)',
    run: () => lg.go('main'),
    when: () => !!lg.user(),
  });
});
