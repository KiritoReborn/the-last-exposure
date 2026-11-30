export const templates = Object.freeze({
  ringing: { label: '___ was still ringing.', choices: { line7: 'Line 7', booth: 'The back booth', unmarked: 'The unmarked line' } },
  trust: { label: 'Don’t trust ___.', choices: { clock: 'the clock', reflection: 'the reflection', thirdRing: 'the third ring' } },
  light: { label: 'I left a light by ___.', choices: { pier: 'the pier', stair: 'the stairs', window: 'the rain window' } },
});

export const signatures = Object.freeze({
  '': 'No signature',
  'night-shift': 'Night shift',
  'last-caller': 'The last caller',
  'station-404': 'Station 404',
});

export function formatNote(value) {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 3) return null;
  const { template, detail, sign } = value;
  if (![template, detail, sign].every((part) => typeof part === 'string') || !Object.hasOwn(templates, template)) return null;
  const { label, choices } = templates[template];
  if (!Object.hasOwn(choices, detail) || !Object.hasOwn(signatures, sign)) return null;
  return { text: label.replace('___', choices[detail]), signature: sign ? signatures[sign] : '' };
}
