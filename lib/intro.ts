/**
 * The loading screen plays once per browser session, on the first cinematic page.
 * The server decides (no inline script): the cinematic layout reads the session cookie
 * below and renders the shell with data-intro="play" when it is missing, so the page never
 * flashes before the intro covers it. The loading screen sets the cookie when it starts.
 * `?intro=0` skips it (used by tests): proxy.ts sets the cookie for that request.
 */
export const INTRO_COOKIE = 'tm_intro';

/** Session cookie (no expiry): gone when the browser closes. */
export const introCookieValue = `${INTRO_COOKIE}=1; path=/; SameSite=Lax`;

export function introIsPlaying(): boolean {
  return typeof document !== 'undefined' && document.querySelector('[data-intro="play"]') !== null;
}

export const INTRO_TIPS = [
  'PESTEL: scan political, economic, social, technological, environmental and legal shifts before you pick a market.',
  'Five Forces: rivals, new entrants, substitutes, buyers and suppliers decide how much of the price you keep.',
  'SWOT to TOWS: match strengths to opportunities and you get strategies, not just a list.',
  'Rumelt: a good strategy names the problem, picks a guiding policy and acts on it. Goals are not strategy.',
  'Mintzberg: plans are deliberate, but what works often emerges. Change course when the evidence says so.',
  'Rogers: innovators and early adopters buy first. The early majority waits for proof.',
  'Likes are not evidence. Payments are.',
];
