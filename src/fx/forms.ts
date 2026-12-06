import { $, $$, env, gsap, announce, ScrollTrigger, queueRefresh } from './env';

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function setErr(input: HTMLInputElement | HTMLTextAreaElement, msg: string) {
  const err = document.getElementById(`${input.id}-err`);
  if (err) err.textContent = msg;
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (msg) { const f = input.closest('.field') as HTMLElement; f?.classList.remove('shake'); void f?.offsetWidth; f?.classList.add('shake'); }
}

function check(input: HTMLInputElement | HTMLTextAreaElement): boolean {
  const v = input.value.trim();
  let msg = '';
  if (input.required && !v) {
    const name = input.closest('.field')?.querySelector('label')?.textContent?.replace(/\(optional\)/, '').trim().toLowerCase() || 'this';
    msg = input.type === 'date' ? 'Choose your arrival date.' : input instanceof HTMLInputElement && input.type === 'number' ? `Enter a number from ${input.min} to ${input.max}.` : `Enter your ${name}.`;
  } else if (input.type === 'email' && v && !emailOk(v)) msg = 'Check the email address. It should look like name@example.com.';
  else if (input instanceof HTMLInputElement && input.type === 'number' && v) {
    const n = Number(v), min = Number(input.min), max = Number(input.max);
    if (Number.isNaN(n) || (input.min && n < min) || (input.max && n > max)) msg = `Enter a number from ${input.min} to ${input.max}.`;
  } else if (input.type === 'date' && v) {
    const d = new Date(v), today = new Date(); today.setHours(0, 0, 0, 0);
    if (d < today) msg = 'Choose a date from today onwards.';
    const m = d.getMonth(), day = d.getDate();
    if ((m === 5 && day >= 8) || (m === 6 && day <= 11)) msg = 'The island is closed 8 Jun-11 Jul. Choose another date.';
  } else if (input.id === 'pl-other' && v && !(Number(v.replace(/[€,\s]/g, '')) >= 10)) msg = 'Enter an amount of €10 or more.';
  setErr(input, msg);
  return !msg;
}

async function send(form: HTMLFormElement) {
  const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
  const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  if (!res.ok) throw new Error(String(res.status));
}

function wire(form: HTMLFormElement, fields: () => (HTMLInputElement | HTMLTextAreaElement)[], onDone?: () => void) {
  fields().forEach((f) => f.addEventListener('blur', () => { if (f.value) check(f); }));
  fields().forEach((f) => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = fields();
    const bad = list.filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); announce('Please fix the highlighted fields.'); return; }
    const btn = form.querySelector('button[type=submit]') as HTMLButtonElement;
    const fail = $('.form-fail', form)!; fail.hidden = true;
    btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true');
    try {
      await send(form);
      const done = $('.form-done', form)!;
      const name = (form.querySelector('[name=name]') as HTMLInputElement)?.value.trim().split(' ')[0];
      if (name) { const h = $('h3', done); if (h) h.textContent = h.textContent!.replace('Thank you.', `Thank you, ${name}.`); }
      Array.from(form.children).forEach((c) => { if (c !== done && !c.matches('input[type=hidden], .hp')) (c as HTMLElement).hidden = true; });
      done.hidden = false; done.focus();
      if (!env.reduced) gsap.from(done, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'settle' });
      onDone?.();
      queueRefresh();
    } catch {
      fail.hidden = false;
      announce(fail.textContent || 'That did not send.');
    } finally { btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); }
  });
}

export function initForms() {
  // newsletter
  const news = $<HTMLFormElement>('[data-form="news"]');
  if (news) wire(news, () => [$('#nl-email', news) as HTMLInputElement]);

  // pledge
  const pledge = $<HTMLFormElement>('[data-form="pledge"]');
  if (pledge) wire(pledge, () => {
    const l = [$('#pl-name', pledge), $('#pl-email', pledge)] as HTMLInputElement[];
    const other = $('#pl-other', pledge) as HTMLInputElement;
    if (!other.closest('.field')!.hasAttribute('hidden')) { other.required = true; l.unshift(other); } else other.required = false;
    return l;
  });

  // enquiry: three steps that slide
  const enq = $<HTMLFormElement>('[data-form="enquiry"]');
  if (!enq) return;
  const steps = $$<HTMLElement>('.step', enq);
  const label = $('[data-step-label]', enq)!, bar = $('.steps-bar i', enq)!;
  const back = $<HTMLButtonElement>('[data-step-back]', enq)!, next = $<HTMLButtonElement>('[data-step-next]', enq)!, sendBtn = $<HTMLButtonElement>('[data-step-send]', enq)!;
  const names = ['Dates and guests', 'Where to stay', 'Your details'];
  let cur = 0;
  const today = new Date(); today.setDate(today.getDate() + 7);
  const arrive = $<HTMLInputElement>('#en-arrive', enq)!;
  arrive.min = new Date().toISOString().slice(0, 10);
  if (!arrive.value) arrive.value = today.toISOString().slice(0, 10);
  const fieldsOf = (i: number) => $$<HTMLInputElement>('input[required], textarea[required]', steps[i]);
  const go = (n: number) => {
    const dir = n > cur ? 1 : -1, from = steps[cur], to = steps[n];
    cur = n;
    label.textContent = `Step ${n + 1} of 3: ${names[n]}`;
    bar.style.transform = `scaleX(${(n + 1) / 3})`;
    back.hidden = n === 0; next.hidden = n === 2; sendBtn.hidden = n !== 2;
    to.classList.add('is-active');
    const focusFirst = () => ($('input:not([type=hidden]), textarea', to) as HTMLElement)?.focus({ preventScroll: true });
    if (env.reduced) { from.classList.remove('is-active'); focusFirst(); return; }
    gsap.to(from, { xPercent: -30 * dir, autoAlpha: 0, duration: 0.45, ease: 'quiet', onComplete: () => { from.classList.remove('is-active'); gsap.set(from, { clearProps: 'all' }); } });
    gsap.fromTo(to, { xPercent: 40 * dir, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.8, ease: 'settle', delay: 0.15, onComplete: focusFirst });
  };
  next.addEventListener('click', () => {
    const bad = fieldsOf(cur).filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    go(cur + 1);
  });
  back.addEventListener('click', () => go(cur - 1));
  wire(enq, () => [0, 1, 2].flatMap(fieldsOf), () => { label.textContent = 'Sent'; bar.style.transform = 'scaleX(1)'; });
  // Enter on steps 1 and 2 moves forward instead of submitting
  enq.addEventListener('keydown', (e) => { if (e.key === 'Enter' && cur < 2 && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); next.click(); } });
}
