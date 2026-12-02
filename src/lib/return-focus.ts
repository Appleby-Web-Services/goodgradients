/*
  Closing the modal puts keyboard focus back on the swatch it was opened
  from. Only when that swatch was reached by keyboard: after a mouse click the
  focus ring and label would look stuck on.

  One modal at a time, so one remembered element is enough.
*/
let opener: HTMLElement | null = null;

/** Call when a gradient is about to open. Keeps the first opener while the
    modal steps through other gradients. */
export function rememberOpener(): void {
  const focused = document.activeElement;
  if (
    opener === null &&
    focused instanceof HTMLElement &&
    focused.matches('[data-testid="gradient-card"]:focus-visible')
  ) {
    opener = focused;
  }
}

/** Call once the modal has closed. */
export function restoreOpenerFocus(): void {
  const el = opener;
  opener = null;
  if (el?.isConnected) el.focus();
}
