const paths = {
  skip: '<path d="M5 5v14l10-7z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
  hall: '<path d="M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3Z"/>',
  shop: '<path d="M4 7h16l1 14H3L4 7Zm4 3V6a4 4 0 0 1 8 0v4"/>',
  guide:
    '<rect x="1" y="5" width="22" height="15" rx="2"/><path d="M5 10h.3M9.6 10h.3M14.2 10h.3M18.8 10h.3M8 15h8"/>',
  loud: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 4a11 11 0 0 1 0 16"/>',
  muted: '<path d="M3 9h4l5-5v16l-5-5H3zM16.5 9.5l5 5m0-5-5 5"/>',
  settings:
    '<path d="M9.5 2h5l.7 2.7 2.3 1.4 2.6-.6 2.1 4.1-1.9 2v1.8l1.9 2-2.3 3.8-2.8-.8-2.1 1.3-.7 2.4H9.7L9 19.7l-2.1-1.3-2.8.8-2.3-3.8 1.9-2v-2l-1.9-2 2.3-4 2.5.7 2.3-1.4z"/><circle cx="12" cy="12.25" r="3.55"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.25"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  enter: '<path d="M20 5v10H4m5 5-5-5 5-5"/>',
  time: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  hoop: '<path d="M6 12H2V3h20v9h-4M5 10h14M8 10V7h8v3M6 11l2 10h8l2-10M8 12l8 8m0-8-8 8"/>',
  flag: '<path d="M4 21V4c5-5 10 4 16-1v11c-6 5-11-4-16 1"/>',
  trophy: '<path d="M6 3h12v5c0 5-4 8-6 8s-6-3-6-8ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7m-4 4v5m-4 0h8"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3.7"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  add: '<path d="M4 12h16M12 4v16"/>',
  go: '<path fill="currentColor" stroke="none" d="M0 3h6l6 9-6 9H0l6-9ZM10 3h6l6 9-6 9h-6l6-9Z"/>',
  pause: '<path d="M6 4h3v16H6zm9 0h3v16h-3z" fill="currentColor"/>',
  profile: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
  coin: '<path d="m12 1 8 4 3 8-4 7-8 3-8-4-2-8 4-7Z" fill="#e99116" stroke="#ffd656" stroke-width="1.5"/><circle cx="12" cy="11.4" r="8.1" fill="#ffca22" stroke="#ffed83" stroke-width="1"/><path d="m13 4-6 9h4l-.9 5 6.9-9h-4z" fill="#a85a09" stroke="none"/>',
}
export type Icon = keyof typeof paths
export const icon = (name: Icon) =>
  `<svg viewBox="0 0 24 24" class="icon ${name}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
