/* MARIO | Presentation for the original single-page shop.
   No database requests, order mutations or persistent preferences here. */
(() => {
  'use strict';
  const $ = (selector, owner = document) => owner.querySelector(selector);
  const $$ = (selector, owner = document) => Array.from(owner.querySelectorAll(selector));
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const small = matchMedia('(max-width: 991px)');
  const english = () => root.lang === 'en';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const listen = (m, fn) => m.addEventListener ? m.addEventListener('change', fn) : m.addListener(fn);
  const later = (fn, ms) => window.setTimeout(fn, ms);
  const route = () => reduced.matches ? 'instant' : 'smooth';
  const mast = $('#mast');
  const links = $$('.nav-links a');
  const toggle = $('.nav-toggle');
  const shop = $('#store-view');
  const owner = $('#admin-view');
  const grid = $('#products-grid');
  const search = $('#product-search-input');
  const sort = $('#product-sort-select');
  const hero = $('.campaign');
  const stage = $('.stage');
  const progress = $('#read-progress');
  const dialogs = $$('#product-detail-modal,#cart-drawer,#admin-auth-modal,#order-success-modal,#app-confirm-modal');
  let openDialog = null;
  let lastTrigger = null;
  let visibleHero = true;
  let paused = reduced.matches;
  let selected = 0;
  let timer = 0;
  let cartOrigin = null;

  // The splash has an independent CSS timeout even if a request never completes.
  const intro = $('#intro');
  if (reduced.matches || location.hash || document.hidden) intro.remove();
  else {
    const lead = $('.lead img');
    const loaded = lead.decode ? lead.decode().catch(() => {}) : Promise.resolve();
    const firstBeat = new Promise(resolve => later(resolve, 525));
    Promise.all([firstBeat, loaded]).then(() => intro.classList.add('ready'));
    intro.addEventListener('animationend', e => {
      if (e.target === intro) intro.remove();
    });
    later(() => intro.remove(), 1550);
    window.addEventListener('keydown', () => intro.remove(), {once:true});
  }

  // A missing owner image falls back visually without changing the saved URL.
  document.addEventListener('error', event => {
    const node = event.target;
    if (!node.matches?.('.owner-photo')) return;
    const holder = node.closest('[data-product]');
    if (!holder) return;
    const product = findProductById(holder.dataset.product);
    if (product) node.outerHTML = renderFragranceArt({...product, image:''}, '');
  }, true);

  const startup = () => {
    // Gallery: controls remain available with animation disabled.
    const scenes = $$('.scene', hero);
    const steps = $$('[data-scene]', hero);
    const pause = $('#pause');
    const pauseIcon = $('use', pause);
    const syncPause = () => {
      hero.classList.toggle('paused', paused);
      pause.setAttribute('aria-pressed', String(paused));
      pause.setAttribute('aria-label', paused
        ? (english() ? 'Resume gallery' : 'تشغيل العرض التلقائي')
        : (english() ? 'Pause gallery' : 'إيقاف العرض التلقائي'));
      pauseIcon.setAttribute('href', paused ? '#i-play' : '#i-pause');
    };
    const schedule = () => {
      clearTimeout(timer);
      const onScreen = visibleHero && !document.hidden && !shop.classList.contains('hidden') && !openDialog;
      hero.classList.toggle('offscreen', !onScreen);
      if (!onScreen || paused) return;
      timer = later(() => changeScene(selected + 1), 11500);
    };
    function changeScene(index, manual = false) {
      selected = (index + scenes.length) % scenes.length;
      scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === selected));
      steps.forEach((step, i) => step.setAttribute('aria-pressed', String(i === selected)));
      if (manual) paused = true;
      syncPause();
      schedule();
    }
    steps.forEach((step, i) => step.addEventListener('click', () => changeScene(i, true)));
    $('.previous').addEventListener('click', () => changeScene(selected - 1, true));
    $('.next').addEventListener('click', () => changeScene(selected + 1, true));
    pause.addEventListener('click', () => {paused = !paused;syncPause();schedule();});
    $('.gallery-controls').addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      changeScene(selected + (e.key === 'ArrowLeft' ? -1 : 1), true);
      if (e.target.hasAttribute('data-scene')) steps[selected].focus({preventScroll:true});
    });
    let finger;
    stage.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' && e.isPrimary) finger = [e.pointerId,e.clientX,e.clientY];
    });
    stage.addEventListener('pointercancel', () => {finger = null;});
    stage.addEventListener('pointerup', e => {
      if (!finger || finger[0] !== e.pointerId) return;
      const dx = e.clientX - finger[1], dy = e.clientY - finger[2];
      finger = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) changeScene(selected + (dx < 0 ? 1 : -1), true);
    });
    if ('IntersectionObserver' in window) {
      const watchHero = new IntersectionObserver(([entry]) => {
        visibleHero = entry.isIntersecting;
        schedule();
        requestScroll();
      });
      watchHero.observe(hero);
    }
    document.addEventListener('visibilitychange', schedule);
    const specks = $('.specks');
    for (let i = 0; i < 29; i++) {
      const dot = document.createElement('i');
      dot.style.cssText = '--x:' + ((13*i+7)%96) + '%;--y:' + ((37*i+9)%85) +
        '%;--delay:-' + (i*1.7) + 's;--speed:' + (4 + i%6) + 's;--r:' + (i%3+1) + 'px';
      specks.append(dot);
    }

    // Keep desktop and mobile navigation in sync with the owner's section order.
    const closeMenu = () => toggle.setAttribute('aria-expanded','false');
    toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true')));
    listen(small, closeMenu);
    document.addEventListener('pointerdown', e => {if (!mast.contains(e.target)) closeMenu();}, {passive:true});
    mast.addEventListener('focusout', e => {if (e.relatedTarget && !mast.contains(e.relatedTarget)) closeMenu();});
    const showStore = () => {
      closeMenu();
      if (shop.classList.contains('hidden')) switchView('store');
    };
    document.addEventListener('click', e => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.defaultPrevented) return;
      const target = document.getElementById(anchor.hash.slice(1));
      if (!target || !shop.contains(target)) return;
      showStore();
      // Native fragment navigation keeps back/forward and deep links functional.
      if (target === $('#signature')) {
        e.preventDefault();
        if (location.hash) history.replaceState(null,'',location.href.split('#')[0]);
        window.scrollTo({top:0,behavior:route()});
      }
    });
    const focusSearch = () => {
      showStore();
      search.focus({preventScroll:true});
      $('#products-section').scrollIntoView({block:'start',behavior:route()});
    };
    $('#find-scent').addEventListener('click', focusSearch);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        toggle.focus({preventScroll:true});
      }
      if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || openDialog || shop.classList.contains('hidden')) return;
      if (e.target.matches('input,select,textarea,[contenteditable]')) return;
      e.preventDefault();
      focusSearch();
    });

    // Batch scroll effects and avoid animating the campaign when it is off screen.
    let frame = 0;
    const sectionLinks = links.map(link => [link,document.getElementById(link.hash.slice(1))]);
    function requestScroll() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = Math.max(window.scrollY,0);
        const limit = Math.max(1,root.scrollHeight - innerHeight);
        const inStore = !shop.classList.contains('hidden');
        const rect = hero.getBoundingClientRect();
        let current = null, best = -Infinity;
        if (inStore) {
          const marker = y >= limit - 2 ? innerHeight : Math.min(225,innerHeight*.36);
          for (const [link, sec] of sectionLinks) {
            const top = sec.getBoundingClientRect().top;
            if (top <= marker && top > best) {current = link;best=top;}
          }
        }
        progress.style.transform = 'scaleX(' + clamp(y / limit,0,1) + ')';
        mast.classList.toggle('scrolled',y > 28);
        links.forEach(link => {
          if (link === current) link.setAttribute('aria-current','location');
          else link.removeAttribute('aria-current');
        });
        if (visibleHero || reduced.matches) {
          const t = (reduced.matches || !inStore) ? 0 : clamp(-rect.top / Math.max(1,rect.height),0,1);
          hero.style.setProperty('--hero-offset',Math.round(t * rect.height * .1)+'px');
          hero.style.setProperty('--haze-offset',Math.round(t * rect.height * .22)+'px');
        }
      });
    }
    window.addEventListener('scroll', requestScroll, {passive:true});
    window.addEventListener('resize', requestScroll, {passive:true});
    if ('ResizeObserver' in window) new ResizeObserver(requestScroll).observe(document.body);
    new MutationObserver(requestScroll).observe(shop,{childList:true});
    requestScroll();

    // Never hide an unobserved element. Reveals run just once per rendered card.
    function animateOnce(node, classname) {
      if (!node || reduced.matches) return;
      node.classList.remove(classname);
      void node.offsetWidth;
      node.classList.add(classname);
    }
    const effects = new Set(['rolling-in','view-arrival','locale-arrival','cart-jump','just-added']);
    document.addEventListener('animationend',e => {
      if (e.pseudoElement) return;
      for (const effect of effects) if (e.target.classList.contains(effect)) e.target.classList.remove(effect);
    });
    const reveal = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (!reduced.matches && !entry.target.matches(':focus-within')) entry.target.classList.add('rolling-in');
      }
    }, {rootMargin:'0px 0px 36px',threshold:0.03}) : null;
    const register = node => {if (reveal && !reduced.matches) reveal.observe(node);};
    for (const group of ['.pillars .luxury-card','.faq-item','.benefits .row>div']) {
      $$(group).forEach((node,i) => {
        node.dataset.reveal = '';
        node.style.setProperty('--order',i);
      });
    }
    $$('[data-reveal]').forEach(register);
    const syncSort = () => sort.parentNode.classList.toggle('sorted',sort.value !== 'featured');
    new MutationObserver(changes => {
      changes.forEach(change => {
        change.removedNodes.forEach(n => {if (n.nodeType === 1) reveal?.unobserve(n);});
        change.addedNodes.forEach(n => {
          if (n.nodeType !== 1 || !n.matches('.scent-card')) return;
          if (document.activeElement !== search) register(n);
        });
      });
      syncSort();
      requestScroll();
    }).observe(grid,{childList:true});
    syncSort();
    [shop,owner].forEach(view => {
      new MutationObserver(records => {
        const hidden = view.classList.contains('hidden');
        const changed = records.some(r => (r.oldValue || '').split(/\s+/).includes('hidden') !== hidden);
        if (!changed) return;
        if (!hidden) animateOnce(view,'view-arrival');
        schedule();
        requestScroll();
      }).observe(view, {attributes:true,attributeFilter:['class'],attributeOldValue:true});
    });

    // Fine pointer effects use a single animation frame and no pointer capture.
    let activeCard, magnet, pointerFrame = 0, pointerEvent = null;
    function clearCard() {
      if (!activeCard) return;
      activeCard.removeAttribute('data-tilt');
      for (const key of ['--rx','--ry','--sx','--sy']) activeCard.style.removeProperty(key);
      activeCard = null;
    }
    function resetMagnet() {
      if (!magnet) return;
      magnet.removeAttribute('data-pull');
      magnet.style.removeProperty('--mx');
      magnet.style.removeProperty('--my');
      magnet = null;
    }
    function release() {
      pointerEvent = null;
      clearCard();
      resetMagnet();
      hero.classList.remove('tracking');
    }
    const localPoint = (el,e) => {
      const b = el.getBoundingClientRect();
      return [clamp((e.clientX-b.left)/Math.max(b.width,1),0,1),clamp((e.clientY-b.top)/Math.max(b.height,1),0,1)];
    };
    function followPointer() {
      pointerFrame = 0;
      const e = pointerEvent;
      if (!e || !e.target.isConnected) return release();
      const card = e.target.closest('.scent-card');
      const button = e.target.closest('.magnetic:not(:disabled)');
      const overHero = hero.contains(e.target);
      if (activeCard !== card) clearCard();
      if (magnet !== button) resetMagnet();
      hero.classList.toggle('tracking',overHero);
      if (overHero) {
        const [x,y] = localPoint(hero,e);
        hero.style.setProperty('--x',x*100+'%');
        hero.style.setProperty('--y',y*100+'%');
      }
      if (card) {
        activeCard = card;
        const [x,y] = localPoint(card,e);
        card.dataset.tilt = '';
        card.style.setProperty('--rx',(.5-y)*7+'deg');
        card.style.setProperty('--ry',(x-.5)*8+'deg');
        card.style.setProperty('--sx',x*100+'%');
        card.style.setProperty('--sy',y*100+'%');
      }
      if (button) {
        magnet = button;
        const [x,y] = localPoint(button,e);
        button.dataset.pull = '';
        button.style.setProperty('--mx',(x-.5)*10+'px');
        button.style.setProperty('--my',(y-.5)*7+'px');
      }
    }
    shop.addEventListener('pointermove',e => {
      if (reduced.matches || !mouse.matches || e.pointerType === 'touch') return;
      pointerEvent = e;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(followPointer);
    },{passive:true});
    shop.addEventListener('pointerleave',release);
    window.addEventListener('blur',release);
    listen(mouse, release);
    listen(reduced, () => {
      paused = reduced.matches;
      if (reduced.matches) {
        release();
        $$('.bag-flight').forEach(n => n.remove());
        $$('.rolling-in').forEach(n => n.classList.remove('rolling-in'));
      }
      syncPause();
      schedule();
      requestScroll();
    });

    // The shop's existing handlers decide which dialog to show.
    const dialogNames = {
      'product-detail-modal':['تفاصيل العطر','Fragrance details'],
      'admin-auth-modal':['دخول المالك','Owner sign in'],
      'cart-drawer':['سلة التسوق','Shopping bag'],
      'order-success-modal':['تأكيد الطلب','Order confirmation'],
      'app-confirm-modal':['تأكيد الإجراء','Confirmation']
    };
    const translate = () => {
      const en = english();
      $$('[data-ar][data-en]').forEach(n => n.textContent = en ? n.dataset.en : n.dataset.ar);
      $$('[data-label]').forEach(n => {
        if (!n.dataset.labelAr) n.dataset.labelAr = n.getAttribute('aria-label');
        n.setAttribute('aria-label', en ? n.dataset.label : n.dataset.labelAr);
      });
      dialogs.forEach(el => {
        el.setAttribute('role','dialog');
        el.setAttribute('aria-modal','true');
        el.setAttribute('aria-label',dialogNames[el.id][en ? 1 : 0]);
        el.tabIndex = -1;
      });
      syncPause();
      requestScroll();
    };
    translate();
    new MutationObserver(() => {
      translate();
      animateOnce($('.intro-copy'),'locale-arrival');
    }).observe(root,{attributes:true,attributeFilter:['lang']});
    const tabStops = dialog => $$('a[href],button:not(:disabled),input:not([type=hidden]):not(:disabled),textarea,select,[tabindex="0"]',dialog)
      .filter(n => n.getClientRects().length > 0 && !n.closest('[inert]'));
    const syncDialogs = () => {
      const next = dialogs.filter(n => !n.classList.contains('hidden')).at(-1) || null;
      if (next === openDialog) return;
      if (!openDialog && next) lastTrigger = document.activeElement;
      openDialog = next;
      document.body.classList.toggle('dialog-open',Boolean(next));
      $('#bag').setAttribute('aria-expanded',String(next?.id === 'cart-drawer'));
      if (next) {
        closeMenu();
        release();
        if (next.id === 'cart-drawer') $('#cart-panel').scrollTop = 0;
        const target = next.id === 'admin-auth-modal' ? $('#admin-pass-input') : tabStops(next)[0];
        (target || next).focus({preventScroll:true});
      } else {
        if (lastTrigger?.isConnected && lastTrigger.getClientRects().length) lastTrigger.focus({preventScroll:true});
        lastTrigger = null;
      }
      schedule();
    };
    const watchDialogs = new MutationObserver(syncDialogs);
    dialogs.forEach(n => watchDialogs.observe(n,{attributes:true,attributeFilter:['class']}));
    syncDialogs();
    document.addEventListener('keydown', e => {
      if (!openDialog || e.key !== 'Tab') return;
      const stops = tabStops(openDialog);
      const first = stops[0] || openDialog;
      const last = stops.at(-1) || openDialog;
      if (!openDialog.contains(document.activeElement) || document.activeElement === openDialog ||
          (e.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({preventScroll:true});
      }
    });

    // Animate only confirmed changes to the original cart counter.
    const count = $('#cart-count');
    let total = Number(count.textContent);
    document.addEventListener('click', e => {
      const trigger = e.target.closest('.add-scent,#detail-buy');
      cartOrigin = null;
      if (!trigger || reduced.matches) return;
      const product = trigger.closest('[data-product]');
      const art = $('.scent-art,.detail-image',product);
      const pos = art.getBoundingClientRect();
      const start = pos.top > 0 && pos.bottom < innerHeight ? pos : trigger.getBoundingClientRect();
      cartOrigin = {id:product.dataset.product,art:art.cloneNode(true),start};
    },true);
    function fly(origin) {
      const dest = $('#bag').getBoundingClientRect();
      const from = origin.start;
      const x = from.left + from.width/2, y = from.top + from.height/2;
      const dx = dest.left + dest.width/2 - x, dy = dest.top + dest.height/2 - y;
      const shot = document.createElement('div');
      shot.className = 'bag-flight';
      shot.setAttribute('aria-hidden','true');
      shot.style.left = (x-27) + 'px';
      shot.style.top = (y-27) + 'px';
      origin.art.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      if (origin.art.querySelector('svg')) {
        shot.innerHTML = '<svg class="ic" style="margin:15px;color:var(--gold)" aria-hidden="true"><use href="#i-bag"/></svg>';
      } else {
        origin.art.className = 'scent-art';
        shot.appendChild(origin.art);
      }
      document.body.append(shot);
      const journey = shot.animate([
        {transform:'translate(0,0) scale(.65)',opacity:0},
        {transform:'translate('+dx*.28+'px,'+(dy*.42-35)+'px) scale(1)',opacity:1,offset:.36},
        {transform:'translate('+dx+'px,'+dy+'px) scale(.18)',opacity:0}
      ],{duration:525,easing:'cubic-bezier(.3,.2,.35,1)'});
      journey.onfinish = journey.oncancel = () => shot.remove();
      later(() => shot.remove(),670);
    }
    new MutationObserver(() => {
      const value = Number(count.textContent);
      if (value !== total && !reduced.matches) {
        const origin = cartOrigin;
        if (value > total && origin) {
          const row = $$('.cart-row').find(n => n.dataset.cartId === origin.id);
          animateOnce(row,'just-added');
          if (Element.prototype.animate) fly(origin);
        }
        animateOnce(count,'cart-jump');
      }
      cartOrigin = null;
      total = value;
    }).observe(count,{childList:true,characterData:true,subtree:true});
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',startup,{once:true});
  else startup();
})();
