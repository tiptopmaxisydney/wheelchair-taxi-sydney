// Small inline icons for the app promotion, so the same components work on every website
// (not all of them load Font Awesome or react-icons).
type P = { className?: string };
const cls = (c?: string) => `tt-app-icon${c ? ` ${c}` : ""}`;
const base = { width: "1em", height: "1em", fill: "currentColor", "aria-hidden": true, focusable: false } as const;

export const PhoneIcon = ({ className }: P) => (
  <svg {...base} viewBox="0 0 384 512" className={cls(className)}>
    <path d="M80 0C44.7 0 16 28.7 16 64v384c0 35.3 28.7 64 64 64h224c35.3 0 64-28.7 64-64V64c0-35.3-28.7-64-64-64H80zm80 432h64a16 16 0 0 1 0 32h-64a16 16 0 0 1 0-32zM80 64h224v320H80V64z" />
  </svg>
);
export const CheckIcon = ({ className }: P) => (
  <svg {...base} viewBox="0 0 512 512" className={cls(className)}>
    <path d="M256 512a256 256 0 1 0 0-512 256 256 0 1 0 0 512zm113-303L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z" />
  </svg>
);
export const ArrowDownIcon = ({ className }: P) => (
  <svg {...base} viewBox="0 0 384 512" className={cls(className)}>
    <path d="M169.4 470.6c12.5 12.5 32.8 12.5 45.3 0l160-160c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 370.8V64c0-17.7-14.3-32-32-32s-32 14.3-32 32v306.7L54.6 265.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160z" />
  </svg>
);
export const CloseIcon = ({ className }: P) => (
  <svg {...base} viewBox="0 0 384 512" className={cls(className)}>
    <path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3l105.4 105.3c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256l105.3-105.4z" />
  </svg>
);
