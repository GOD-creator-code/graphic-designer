// Motion. Everything here is decoration: the page reads the same without it.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Wrap each word so it can move. Screen readers get the plain sentence.
  function splitWords(heading, wrap) {
    const text = heading.textContent;
    const plain = document.createElement('span');
    plain.className = 'sr';
    plain.textContent = text;
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    text.split(' ').forEach((word, index) => {
      if (index) visual.append(' ');
      visual.append(wrap(word, index));
    });
    heading.replaceChildren(plain, visual);
  }

  $$('main h2:not(.about h2), .settext h3, .offers h3').forEach((heading) => {
    heading.classList.add('rise');
    splitWords(heading, (word, index) => {
      const outer = document.createElement('span');
      const inner = document.createElement('span');
      outer.className = 'word';
      inner.style.setProperty('--w', index);
      inner.textContent = word;
      outer.append(inner);
      return outer;
    });
  });

  // The about sentence lights up word by word as you scroll
  const speech = document.querySelector('.about h2');
  speech.classList.add('speak');
  splitWords(speech, (word) => {
    const bit = document.createElement('span');
    bit.className = 'bit';
    bit.textContent = word;
    return bit;
  });
  const bits = $$('.speak .bit');

  $$('.settext p, .prose p, dl > div, .offers p, .process li h3, .process li p, .lede, .contact .actions')
    .forEach((element) => element.classList.add('fade'));

  // Posters arrive as two halves that slide together
  function joinHalves(piece) {
    const frame = piece.querySelector('.frame');
    const left = frame.querySelector('img');
    const right = left.cloneNode();
    right.alt = '';
    right.loading = 'eager';
    right.className = 'half';
    frame.append(right);
    const siblings = [...piece.parentElement.children];
    const timing = { duration: 1100, delay: siblings.indexOf(piece) * 110, easing: 'cubic-bezier(.7, 0, .15, 1)', fill: 'backwards' };
    const slide = (clipPath, y) => [
      { clipPath, transform: `translateY(${y})`, opacity: 0 },
      { clipPath, opacity: 1, offset: 0.35 },
      { clipPath, transform: 'none', opacity: 1 },
    ];
    left.animate(slide('inset(0 49.9% 0 0)', '-14%'), timing);
    right.animate(slide('inset(0 0 0 49.9%)', '14%'), timing).finished
      .catch(() => {}).then(() => right.remove());
    piece.querySelector('.cap')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: timing.delay + 700, fill: 'backwards' });
  }

  const pieces = $$('.piece');
  pieces.forEach((piece) => {
    const frame = document.createElement('span');
    frame.className = 'frame';
    const image = piece.querySelector('img');
    image.before(frame);
    frame.append(image);
  });

  const reveal = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      reveal.unobserve(target);
      if (target.classList.contains('piece')) {
        const image = target.querySelector('img');
        image.loading = 'eager';
        image.decode().catch(() => {}).then(() => {
          target.classList.add('seen');
          joinHalves(target);
        });
      } else {
        target.classList.add('seen');
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  $$('.piece, .rise, .fade, .process ol').forEach((element) => reveal.observe(element));

  // The email starts fully clipped, so watch the space it sits in instead
  const email = document.querySelector('.email');
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    email.classList.add('seen');
    observer.disconnect();
  }, { threshold: 0.3 }).observe(document.querySelector('.lede'));
  email.addEventListener('focus', () => email.classList.add('seen'));

  // Keyboard users never land on something still hidden
  document.addEventListener('focusin', ({ target }) => {
    target.closest('.piece, .fade')?.classList.add('seen');
  });

  // Scroll-linked: the dot in the logo splits, the about sentence lights up
  const wordmark = document.querySelector('.wordmark');
  let queued = false;
  function onScroll() {
    queued = false;
    const height = innerHeight;
    wordmark.style.setProperty('--split', Math.min(1, Math.max(0, scrollY / (height * 0.45))).toFixed(3));
    const box = speech.getBoundingClientRect();
    const progress = (height * 0.85 - box.top) / (height * 0.5);
    bits.forEach((bit, index) => bit.classList.toggle('lit', progress > index / bits.length));
  }
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Mouse only: posters tilt towards the pointer, with a "View" label
  if (canHover) {
    const cursor = document.querySelector('.cursor');
    document.documentElement.classList.add('has-cursor');
    addEventListener('pointermove', (event) => {
      cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    }, { passive: true });
    addEventListener('scroll', () => {
      if (!document.querySelector('.piece:hover')) cursor.classList.remove('on');
    }, { passive: true });
    pieces.forEach((piece) => {
      const frame = piece.querySelector('.frame');
      piece.addEventListener('pointerenter', () => cursor.classList.add('on'));
      piece.addEventListener('pointermove', (event) => {
        const box = piece.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        frame.style.transform = `perspective(1000px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
      });
      const reset = () => { frame.style.transform = ''; cursor.classList.remove('on'); };
      piece.addEventListener('pointerleave', reset);
      piece.addEventListener('click', reset);
    });
  }
})();
