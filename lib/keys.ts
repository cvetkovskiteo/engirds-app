/** True when a key event comes from a place where the user is typing (shortcuts stay off). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'color'].includes(type);
  }
  return false;
}

/** True when a modal dialog is open (Esc and the home-row keys leave the page alone). */
export function modalIsOpen(): boolean {
  return typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}
