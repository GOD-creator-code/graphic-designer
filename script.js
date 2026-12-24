// Poster viewer. Without JavaScript each poster link simply opens the large image.
const pieces = [...document.querySelectorAll('.piece')];
const viewer = document.querySelector('.viewer');
const picture = viewer.querySelector('img');
let current = 0;

function show(index) {
  current = (index + pieces.length) % pieces.length;
  const piece = pieces[current];
  picture.src = piece.href;
  picture.alt = piece.querySelector('img').alt;
  viewer.querySelector('h2').textContent = piece.dataset.title;
  viewer.querySelector('.kind').textContent = piece.dataset.kind;
  viewer.querySelector('.desc').textContent = piece.dataset.desc;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Morph a poster between the page and the viewer where the browser supports it
async function morph(from, to, update) {
  if (!document.startViewTransition || calm.matches) { update(); return; }
  from.style.viewTransitionName = 'poster';
  const transition = document.startViewTransition(async () => {
    update();
    from.style.viewTransitionName = '';
    to().style.viewTransitionName = 'poster';
    await Promise.race([picture.decode().catch(() => {}), new Promise((done) => setTimeout(done, 600))]);
  });
  await transition.finished.catch(() => {});
  from.style.viewTransitionName = '';
  to().style.viewTransitionName = '';
}

const thumb = () => pieces[current].querySelector('img');

function closeViewer() {
  if (!viewer.open) return;
  morph(picture, thumb, () => {
    viewer.close();
    pieces[current].classList.add('seen');
    pieces[current].scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
}

function step(direction) {
  show(current + direction);
  if (calm.matches) return;
  const index = current;
  picture.style.opacity = 0;
  picture.decode().catch(() => {}).then(() => {
    if (index !== current) return;
    picture.style.opacity = '';
    picture.animate(
      [{ opacity: 0, transform: `translateX(${direction * 4}rem)` }, { opacity: 1, transform: 'none' }],
      { duration: 450, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    );
  });
}

pieces.forEach((piece, index) => {
  piece.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    morph(piece.querySelector('img'), () => picture, () => {
      show(index);
      viewer.showModal();
      document.documentElement.style.overflow = 'hidden';
    });
  });
});

viewer.querySelector('.close').addEventListener('click', closeViewer);
viewer.querySelector('.prev').addEventListener('click', () => step(-1));
viewer.querySelector('.next').addEventListener('click', () => step(1));
viewer.addEventListener('cancel', (event) => { event.preventDefault(); closeViewer(); });
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
});
viewer.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  picture.style.opacity = '';
  pieces[current].focus({ preventScroll: true });
});

// Copy email
const copy = document.getElementById('copy');
if (navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('rijalshuvam9@gmail.com');
      copy.textContent = 'Email address copied';
      document.getElementById('copied').textContent = 'Email address copied';
      setTimeout(() => { copy.textContent = 'Copy email address'; }, 2500);
    } catch {
      copy.textContent = 'Couldn’t copy. Select the address above.';
    }
  });
}
