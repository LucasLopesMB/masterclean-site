// Sends estimates, questions and feedback straight to the owners' Master Clean Flow app.
(() => {
  // The preview never sends. Any other address does, and the app only accepts the ones in SITE_ORIGINS (its links.php); a refused request shows the text-us link.
  const PREVIEW = self !== top || !location.hostname || /claude|^localhost$|^127\./.test(location.hostname), API = 'https://app.mastercleanflow.cloud/api.php?action=site_request';
  const one = s => s.replace(/\s+/g, ' ').trim();
  const note = (t, sms) => `${one(t).slice(0, 420)}${sms ? ' [Aceitou receber SMS: lembretes e ofertas]' : ''}`.trim();   // the owners read Portuguese; this line and the request's date are the record of the opt-in
  window.flowSend = async (form, body, text) => {
    const f = form.elements, err = form.querySelector('.err'), btn = form.querySelector('[type=submit]'), label = btn.textContent, name = one(f.who.value), n = f.phone.value.replace(/\D/g, '').length;
    const bad = body.kind !== 'estimate' && !body.preferences ? [f.note, 'Please write a few words.'] : !name ? [f.who, 'Please add your name.'] : n < 10 || n > 15 ? [f.phone, 'Please check the phone number, area code first.'] : f.area?.value.trim() && !/^\d{5}$/.test(f.area.value.trim()) ? [f.area, 'A ZIP code has five digits.'] : f.sms?.required && !f.sms.checked ? [f.sms, 'Please tick the box so we can text you.'] : null;
    for (const i of [f.who, f.phone, f.note, f.area, f.sms]) if (i) i.setAttribute('aria-invalid', bad?.[0] === i);
    const go = form.querySelector('.go'); bad ? bad[0].closest('.field').append(err) : go ? go.prepend(err) : btn.before(err);   // the message sits with the box it is about
    err.textContent = bad ? bad[1] : ''; if (bad) return bad[0].focus();
    form.inert = btn.disabled = true; btn.textContent = 'Sending';
    const live = !PREVIEW;
    try {
      if (live) {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Casa-Request': '1' }, signal: AbortSignal.timeout(15000), body: JSON.stringify({ ...body, name, phone: f.phone.value.replace(/[^\d+() .-]/g, ' ').trim(), preferences: note(body.preferences, f.sms?.checked), website: f.website.value, lang: 'en' }) });
        if (!r.ok) throw r.status;
      } else await new Promise(ok => setTimeout(ok, 600));
      const done = document.createElement('div'); done.className = 'sent'; done.tabIndex = -1;
      done.innerHTML = '<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="40"/><path d="M27 47l13 13 24-28"/></svg><h2></h2><p></p>';
      done.querySelector('h2').textContent = `Got it, ${name.split(' ')[0]}.`;
      done.querySelector('p').textContent = f.sms?.required ? "You're on the list. Reply STOP to any message to stop." : body.kind === 'feedback' ? 'Thank you. We read every one.' : `Your ${body.kind === 'estimate' ? 'request' : 'question'} is with the team. We'll call or text you at ${f.phone.value.trim()}${body.kind === 'estimate' ? ' to agree on the price and the day' : ''}.`;
      if (!live) done.insertAdjacentHTML('beforeend', '<p class="pv">This is the preview, so nothing was sent. On the real site this lands in the Master Clean Flow app.</p>');
      form.replaceWith(done); done.focus({ preventScroll: true }); const b = done.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight) scrollTo({ top: scrollY + b.top - 120, behavior: 'instant' });
    } catch (e) {
      form.inert = btn.disabled = false; btn.textContent = label; btn.focus({ preventScroll: true });
      err.textContent = e === 422 ? 'Something in the form looks off. Please check your name and phone number.' : e === 429 ? "You've sent a few already. If it's urgent, " : "That didn't go through. Try again, or ";
      if (e !== 422) { const a = document.createElement('a'); a.href = 'sms:+19045542941?&body=' + encodeURIComponent(text); a.textContent = 'text it to us.'; err.append(a); }
    }
  };
  document.addEventListener('input', e => { const x = e.target.form?.querySelector('.err'); if (x?.textContent) { x.textContent = ''; e.target.removeAttribute('aria-invalid'); } });
  document.querySelectorAll('form.ask').forEach(form => form.addEventListener('submit', e => { e.preventDefault(); const sms = form.dataset.kind === 'sms', t = sms ? 'Cadastro para mensagens de texto.' : form.elements.note.value; flowSend(form, { kind: sms ? 'question' : form.dataset.kind, preferences: one(t) }, sms ? 'Please add me to your text messages.' : t); }));
})();
