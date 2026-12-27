const whatsappClickConversion = 'AW-18659114469/LCD2CLiH49UdEOX7rcFF';

// Delegation keeps working for villa links added by Astro's client router.
document.addEventListener('click', ({ target }) => {
  if (!(target instanceof Element) || !target.closest('a[href^="https://wa.me/"]')) return;
  const { gtag } = window as Window & {
    gtag?: (command: 'event', name: 'conversion', options: { send_to: string }) => void;
  };
  try {
    gtag?.('event', 'conversion', { send_to: whatsappClickConversion });
  } catch {
    // Tracking must never prevent WhatsApp from opening.
  }
});
