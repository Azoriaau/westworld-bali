// Submit to Panel Leads; the thank-you page and Google Ads event require a stored lead ID.
import { navigate } from 'astro:transitions/client';

const initializedForms = new WeakSet<HTMLFormElement>();
const adsEnquiryConversion = 'AW-18659114469/nmliCKyj2dUdEOX7rcFF';

function trackEnquiry() {
  const { gtag } = window as Window & {
    gtag?: (command: 'event', name: 'conversion', options: { send_to: string }) => void;
  };
  try {
    gtag?.('event', 'conversion', { send_to: adsEnquiryConversion });
  } catch {
    // An unavailable tracker must not interfere with a successfully sent enquiry.
  }
}

function initForms() {
  // Pre-select a villa from ?villa=<slug> (used by "Enquire" links on villa cards)
  const wanted = new URLSearchParams(location.search).get('villa');
  if (wanted) {
    document.querySelectorAll<HTMLSelectElement>('select[data-villa-select]').forEach((select) => {
      const option = [...select.options].find((o) => o.dataset.slug === wanted);
      if (option) select.value = option.value;
    });
  }

  document.querySelectorAll<HTMLFormElement>('form[data-enquiry-form]').forEach((form) => {
    if (initializedForms.has(form)) return;
    initializedForms.add(form);
    const status = form.querySelector<HTMLElement>('[data-form-status]')!;
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled || !form.reportValidity()) return;
      const endpoint = form.getAttribute('action') ?? '';
      if (!/^https:\/\/leads\.azoria\.com\.au\/api\/leads\/[\w-]+$/.test(endpoint)) return;
      const fields = new FormData(form);
      if (fields.get('_gotcha')) return;

      button.disabled = true;
      button.dataset.label ??= button.textContent ?? '';
      button.textContent = 'Sending…';
      status.textContent = '';

      try {
        if (!import.meta.env.DEV) {
          const body = new URLSearchParams(fields as unknown as Record<string, string>);
          body.set('page', location.pathname);
          const res = await fetch(endpoint, {
            method: 'POST',
            credentials: 'omit',
            redirect: 'error',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
          });
          if (!res.ok) throw new Error(String(res.status));
          const result = await res.json();
          if (result?.ok !== true || typeof result.id !== 'string' || !result.id.trim()) {
            throw new Error('Panel did not return a stored lead ID');
          }
          trackEnquiry();
        }
      } catch {
        status.textContent =
          'Sorry, your enquiry could not be sent. Please try again, or contact us by email or WhatsApp.';
        button.disabled = false;
        button.textContent = button.dataset.label;
        return;
      }
      await navigate('/thank-you/');
    });
  });
}

document.addEventListener('astro:page-load', initForms);
