// Sends one event to Google Analytics when its tag is on the page. The text a visitor types is never sent.
export function track(name, details = {}) {
  window.gtag?.('event', name, details);
}
