/** Copy the email address, and confirm on any [data-copy] button for two seconds. */

let timer = 0;

export async function copyEmail(): Promise<boolean> {
  const button = document.querySelector<HTMLElement>('[data-copy]');
  const email = button?.dataset.copy ?? '';
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    return false;
  }
  for (const b of document.querySelectorAll<HTMLElement>('[data-copy]')) {
    b.dataset.copied = '';
    clearTimeout(timer);
    timer = window.setTimeout(() => delete b.dataset.copied, 2000);
  }
  return true;
}

export function initCopy() {
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-copy]')) void copyEmail();
  });
}
