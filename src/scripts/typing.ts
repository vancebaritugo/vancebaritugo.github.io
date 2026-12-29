/**
 * True while the visitor is typing somewhere a key press means a character,
 * so global shortcuts should stay out of the way. Radios, checkboxes and
 * buttons don't count: the site's toggles are radio inputs.
 */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
    return true;
  return (
    target instanceof HTMLInputElement &&
    !/^(radio|checkbox|button|submit|reset|range|color|file)$/.test(target.type)
  );
}
