/** Plays a project's clip on its card while a mouse is over it or the keyboard is on it. */
const wantsClips = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');

for (const card of document.querySelectorAll<HTMLElement>('[data-clip]')) {
  const picture = card.querySelector('[data-picture]')!;

  const play = () => {
    if (!wantsClips.matches || picture.querySelector('video')) return;
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    video.src = card.dataset.clip!;
    picture.append(video);
    // The still picture stays when a clip cannot play.
    video.play().catch(() => video.remove());
  };
  const stop = () => picture.querySelector('video')?.remove();

  card.addEventListener('mouseenter', play);
  card.addEventListener('mouseleave', stop);
  card.addEventListener('focusin', play);
  card.addEventListener('focusout', stop);
}
