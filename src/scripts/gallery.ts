/** Arrow buttons of the gallery and the full-screen image viewer. */
import { createOverlay, isPlainClick } from './overlay';

const gallery = document.querySelector<HTMLElement>('[data-gallery]');

if (gallery) {
  const strip = gallery.querySelector<HTMLElement>('[data-strip]')!;
  const arrows = gallery.querySelector<HTMLElement>('[data-arrows]')!;
  const [back, forward] = arrows.querySelectorAll('button');
  const links = [...strip.querySelectorAll<HTMLAnchorElement>('a[data-shot]')];

  const updateArrows = () => {
    const end = strip.scrollWidth - strip.clientWidth;
    arrows.hidden = end <= 1;
    back.disabled = strip.scrollLeft <= 1;
    forward.disabled = strip.scrollLeft >= end - 1;
  };
  const step = (direction: number) =>
    strip.scrollBy({ left: direction * (links[0].closest('figure')!.offsetWidth + 14) });
  back.addEventListener('click', () => step(-1));
  forward.addEventListener('click', () => step(1));
  strip.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(strip);

  // Viewer
  const dialog = gallery.querySelector('dialog')!;
  const track = dialog.querySelector<HTMLElement>('[data-track]')!;
  const counter = dialog.querySelector<HTMLElement>('[data-counter]')!;
  const caption = dialog.querySelector<HTMLElement>('[data-caption]')!;
  const previous = dialog.querySelector<HTMLButtonElement>('[data-previous]')!;
  const next = dialog.querySelector<HTMLButtonElement>('[data-next]')!;
  const overlay = createOverlay(dialog, 'viewer');
  let index = 0;

  const show = (value: number) => {
    index = Math.min(Math.max(value, 0), links.length - 1);
    counter.textContent = `${index + 1} / ${links.length}`;
    caption.textContent = links[index].querySelector('img')!.alt;
    previous.disabled = index === 0;
    next.disabled = index === links.length - 1;
  };
  const scrollToImage = () => track.scrollTo({ left: index * track.clientWidth, behavior: 'instant' });
  const go = (value: number) => {
    show(value);
    scrollToImage();
  };

  const fill = () => {
    if (track.childElementCount > 0) return;
    for (const link of links) {
      const slide = document.createElement('div');
      const image = new Image();
      image.alt = link.querySelector('img')!.alt;
      image.width = Number(link.dataset.width);
      image.height = Number(link.dataset.height);
      image.src = link.href;
      slide.append(image);
      track.append(slide);
    }
  };

  links.forEach((link, position) =>
    link.addEventListener('click', (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      fill();
      show(position);
      overlay.open(link);
    }),
  );
  dialog.addEventListener('overlay:open', scrollToImage);
  dialog.querySelector('[data-close]')!.addEventListener('click', () => overlay.close());
  previous.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  // Swiping.
  track.addEventListener(
    'scroll',
    () => {
      if (dialog.open && track.clientWidth > 0) show(Math.round(track.scrollLeft / track.clientWidth));
    },
    { passive: true },
  );
  // Tapping beside the picture closes the viewer.
  track.addEventListener('click', (event) => {
    if (!(event.target instanceof HTMLImageElement)) overlay.close();
  });
  new ResizeObserver(() => dialog.open && scrollToImage()).observe(track);
}

export {};
