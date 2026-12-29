export const MALA_THEMES = [
  {
    id: 'classic',
    label: 'Saffron',
    desc: 'Warm temple saffron & gold',
    beadActive: 'var(--accent)',
    beadGuru: 'var(--gold)',
    beadInactive: 'var(--border)',
    ringProgress: 'var(--gold)',
    swatch: ['#d96b27', '#c79438'],
  },
  {
    id: 'rudraksha',
    label: 'Rudraksha',
    desc: 'Deep sacred earth brown',
    beadActive: '#8b4513',
    beadGuru: '#b87333',
    beadInactive: '#5c403366',
    ringProgress: '#a0522d',
    swatch: ['#8b4513', '#b87333'],
  },
  {
    id: 'tulsi',
    label: 'Tulsi',
    desc: 'Soft sage & holy basil wood',
    beadActive: '#5b8266',
    beadGuru: '#c7a454',
    beadInactive: '#8b9d8e66',
    ringProgress: '#5b8266',
    swatch: ['#5b8266', '#c7a454'],
  },
  {
    id: 'sandalwood',
    label: 'Sandalwood',
    desc: 'Golden chandan cream & amber',
    beadActive: '#c68b3c',
    beadGuru: '#e2b56b',
    beadInactive: '#c9a97c55',
    ringProgress: '#d49a45',
    swatch: ['#c68b3c', '#e2b56b'],
  },
  {
    id: 'crystal',
    label: 'Crystal',
    desc: 'Clear sphatik quartz & silver',
    beadActive: '#6b9ac4',
    beadGuru: '#a8c7e0',
    beadInactive: '#9db4c855',
    ringProgress: '#7da9d1',
    swatch: ['#6b9ac4', '#a8c7e0'],
  },
];

export function getMalaTheme(id) {
  return MALA_THEMES.find((t) => t.id === id) || MALA_THEMES[0];
}
