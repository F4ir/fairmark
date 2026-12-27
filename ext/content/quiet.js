// Only when the ad blocker is on: messages that ask you to turn it off go away. Nothing else on the page is touched, and nothing is read or kept.
(() => {
  const BOX = '[role=dialog],[role=alertdialog],[role=alert],dialog,[class*=otification],[class*=odal],[class*=opup],[class*=verlay],[class*=dblock],[id*=dblock],[class*=essage],[class*=anner],[class*=oast]';
  const WHAT = /ad[\s-]?block|advertentie[\s-]?blok|reclame[\s-]?blok|werbe[\s-]?block|bloqueur de pub/i, ASK = /\buit(?:zet|schakel|\b)|whitelist|uitzondering|toestaan|disable|turn (?:it )?off|switch off|pauze|allow ads|deaktivier|ausschalten|d[ée]sactiv|steun ons|support us|beleef/i;
  let timer = 0;
  const tidy = () => {
    timer = 0; for (const e of document.querySelectorAll(BOX)) {
      // An ad or an article about ad blockers is no message: those are long, or have the title of the page in them.
      const s = e.textContent; if (s.length > 900 || !WHAT.test(s) || !ASK.test(s) || e.querySelector('h1,main,article') || e.closest('article,[data-collapsable=description]') || e === document.body) continue;
      if (e.style.display === 'none') continue; if (e.open && e.close) e.close(); e.style.setProperty('display', 'none', 'important');
      for (const r of [document.documentElement, document.body]) if (r?.style.overflow === 'hidden') r.style.removeProperty('overflow');
    }
  };
  new MutationObserver(() => { timer ||= setTimeout(tidy, 150); }).observe(document, { childList: true, subtree: true });
})();
