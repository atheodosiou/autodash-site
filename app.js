/* Landing page behaviour: the phone, the lamps, the entrances. Plain JavaScript, no libraries. */

/* ---------------------------------------------------------------------------------------------
   Settings to change before launch
   --------------------------------------------------------------------------------------------- */

/** The address that receives "Ενημέρωσέ με" messages. Leave empty until there is one. */
const CONTACT_EMAIL = 'anastasios.theodosiou@gmail.com';

/**
 * Real screenshots of the app: when a file is listed, it replaces the HTML mock-up of that screen.
 * Put the images in landing/img/ (a portrait phone screenshot each) and fill the paths, e.g.
 *   home: 'img/home.png'
 * The names are the data-shot attributes in index.html.
 */
const SHOTS = {
  // home: 'img/home.png',
  // fuel: 'img/fuel.png',
  // service: 'img/service.png',
  // docs: 'img/docs.png',
  // stats: 'img/stats.png',
  // vehicles: 'img/vehicles.png',
  // plus: 'img/plus.png',
  // notif: 'img/notif.png',
};

/* ---------------------------------------------------------------------------------------------
   Helpers
   --------------------------------------------------------------------------------------------- */

/** The page language: the English copy lives in en/, with the same script. */
const EN = document.documentElement.lang === 'en';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Contact: the action buttons open an email until there is a form ---- */
$$('[data-notify]').forEach((a) => {
  if (!CONTACT_EMAIL) return;
  const subject = encodeURIComponent(
    EN ? 'Keep me posted about the app' : 'Θέλω να ενημερωθώ για την εφαρμογή',
  );
  a.setAttribute('href', `mailto:${CONTACT_EMAIL}?subject=${subject}`);
});

/* ---- Real screenshots replace the mock-ups ---- */
$$('.screen[data-shot]').forEach((screen) => {
  const file = SHOTS[screen.dataset.shot];
  if (!file) return;
  const img = new Image();
  img.src = file;
  img.alt = '';
  img.decoding = 'async';
  screen.replaceChildren(img);
});

/* ---------------------------------------------------------------------------------------------
   The phone: fit it to its stage, and change its screen as the text scrolls past
   --------------------------------------------------------------------------------------------- */

function fitPhones() {
  $$('[data-phone]').forEach((phone) => {
    const stage = phone.parentElement;
    const css = getComputedStyle(stage);
    const innerH = stage.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
    const innerW = stage.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const pw = 320;
    const ph = 690;
    const narrow = window.innerWidth <= 1000;
    const byHeight =
      narrow && stage.matches('.split-feat .stage')
        ? ((stage.clientHeight - 12) / ph) * 1.7
        : (innerH - 24) / ph;
    const s = Math.max(0.4, Math.min(byHeight, (innerW * 0.78) / pw, 1.15));
    phone.style.setProperty('--s', s.toFixed(3));
  });
}
fitPhones();
window.addEventListener('resize', fitPhones);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPhones);

const switcher = $('[data-switch]');
function showScreen(name) {
  if (!switcher) return;
  $$('.screen', switcher).forEach((s) => s.classList.toggle('is-on', s.dataset.screen === name));
}

const targets = $$('[data-screen-target]');
if (targets.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        showScreen(e.target.dataset.screenTarget);
        $$('.step').forEach((st) => st.classList.toggle('is-active', st === e.target));
      });
    },
    { rootMargin: '-42% 0px -42% 0px' },
  );
  targets.forEach((t) => io.observe(t));
}

/* ---------------------------------------------------------------------------------------------
   The lamps: the app's own rule for a document that expires
   - amber from 30 days before, red once expired
   - one notice when the lead of 30 days is reached, one at 7 days, at 9:00
   - after the expiry, one notice every day until a new one is entered
   --------------------------------------------------------------------------------------------- */

const DAY = 86400000;
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_EL = [
  'Ιαν',
  'Φεβ',
  'Μαρ',
  'Απρ',
  'Μαΐ',
  'Ιουν',
  'Ιουλ',
  'Αυγ',
  'Σεπ',
  'Οκτ',
  'Νοε',
  'Δεκ',
];
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const today = startOfDay(new Date());
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const short = (d) =>
  EN ? `${d.getDate()} ${MONTHS_EN[d.getMonth()]}` : `${d.getDate()} ${MONTHS_EL[d.getMonth()]}`;

function describeEl(daysLeft, expiry) {
  if (daysLeft < 0) {
    const n = -daysLeft;
    return {
      state: 'red',
      title: n === 1 ? 'Έληξε χθες' : `Έληξε πριν ${n} ημέρες`,
      when: 'Ειδοποίηση κάθε μέρα, μέχρι να βάλεις νέο.',
    };
  }
  const title =
    daysLeft === 0
      ? 'Λήγει σήμερα'
      : daysLeft === 1
        ? 'Λήγει αύριο'
        : `Λήγει σε ${daysLeft} ημέρες`;
  if (daysLeft <= 7) {
    return { state: 'amber', title, when: 'Ειδοποίηση: σήμερα στις 9:00.' };
  }
  if (daysLeft <= 30) {
    return {
      state: 'amber',
      title,
      when: `Ειδοποίηση: σήμερα στις 9:00 και στις ${short(addDays(expiry, -7))} στις 9:00.`,
    };
  }
  return {
    state: 'ok',
    title: `Εντάξει, ${title.toLowerCase()}`,
    when: `Ειδοποίηση: ${short(addDays(expiry, -30))} και ${short(addDays(expiry, -7))}, στις 9:00.`,
  };
}

function describeEn(daysLeft, expiry) {
  if (daysLeft < 0) {
    const n = -daysLeft;
    return {
      state: 'red',
      title: n === 1 ? 'Expired yesterday' : `Expired ${n} days ago`,
      when: 'A notification every day until you enter a new one.',
    };
  }
  const title =
    daysLeft === 0
      ? 'Expires today'
      : daysLeft === 1
        ? 'Expires tomorrow'
        : `Expires in ${daysLeft} days`;
  if (daysLeft <= 7) {
    return { state: 'amber', title, when: 'Notification: today at 9:00.' };
  }
  if (daysLeft <= 30) {
    return {
      state: 'amber',
      title,
      when: `Notification: today at 9:00 and on ${short(addDays(expiry, -7))} at 9:00.`,
    };
  }
  return {
    state: 'ok',
    title: `All good, ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
    when: `Notifications: ${short(addDays(expiry, -30))} and ${short(addDays(expiry, -7))}, at 9:00.`,
  };
}

const describe = EN ? describeEn : describeEl;

function updateRow(row) {
  const input = $('input', row);
  const lamp = $('.lamp', row);
  const out = $('b', row);
  const when = $('[data-when]', row);
  if (!input.value) {
    lamp.className = 'lamp';
    lamp.style.background = '#5e6c7c';
    out.textContent = EN ? 'Not entered' : 'Δεν έχει καταχωριστεί';
    when.textContent = EN ? 'Enter the expiry date.' : 'Γράψε την ημερομηνία λήξης.';
    return;
  }
  lamp.style.background = '';
  const expiry = fromIso(input.value);
  const daysLeft = Math.round((expiry - today) / DAY);
  const d = describe(daysLeft, expiry);
  lamp.className = `lamp ${d.state === 'ok' ? '' : d.state}`.trim();
  out.textContent = d.title;
  when.textContent = d.when;
}

$$('.lamp-row').forEach((row) => {
  const input = $('input', row);
  input.value = iso(addDays(today, Number(row.dataset.days)));
  updateRow(row);
  input.addEventListener('input', () => {
    updateRow(row);
    row.classList.remove('pulse');
    void row.offsetWidth;
    row.classList.add('pulse');
    setTimeout(() => row.classList.remove('pulse'), 320);
  });
});

/* ---------------------------------------------------------------------------------------------
   Entrances: the heading, the text, the picture, one after another, once
   --------------------------------------------------------------------------------------------- */

const reveals = $$('.reveal');
reveals.forEach((el) => {
  const siblings = $$('.reveal', el.parentElement).filter(
    (s) => s.parentElement === el.parentElement,
  );
  el.style.setProperty('--d', `${siblings.indexOf(el) * 80}ms`);
});
if (reduceMotion || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('in'));
} else {
  const seen = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        seen.unobserve(e.target);
      });
    },
    { threshold: 0.15 },
  );
  reveals.forEach((el) => seen.observe(el));
  // Anything already on screen when the page loads should not wait for a scroll.
  requestAnimationFrame(() => {
    reveals.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
    });
  });
}
