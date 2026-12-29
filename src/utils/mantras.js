export const SCRIPT_OPTIONS = [
  { id: 'devanagari', label: 'Devanagari', sample: 'ॐ' },
  { id: 'english', label: 'English', sample: 'Om' },
  { id: 'telugu', label: 'Telugu', sample: 'ఓం' },
  { id: 'tamil', label: 'Tamil', sample: 'ஓம்' },
  { id: 'kannada', label: 'Kannada', sample: 'ಓಂ' },
];

export const PRESET_MANTRAS = [
  {
    text: 'Om Namah Shivaya',
    sanskrit: 'ॐ नमः शिवाय',
    scripts: {
      devanagari: 'ॐ नमः शिवाय',
      english: 'Om Namah Shivaya',
      telugu: 'ఓం నమః శివాయ',
      tamil: 'ஓம் நம சிவாய',
      kannada: 'ಓಂ ನಮಃ ಶಿವಾಯ',
    },
    meaning: 'I bow to the inner Self, the auspicious one.',
  },
  {
    text: 'Hare Krishna Maha Mantra',
    sanskrit: 'हरे कृष्ण हरे कृष्ण',
    scripts: {
      devanagari: 'हरे कृष्ण हरे कृष्ण',
      english: 'Hare Krishna Maha Mantra',
      telugu: 'హరే కృష్ణ హరే కృష్ణ',
      tamil: 'ஹரே கிருஷ்ண ஹரே கிருஷ்ண',
      kannada: 'ಹರೇ ಕೃಷ್ಣ ಹರೇ ಕೃಷ್ಣ',
    },
    meaning: 'Prayer of devotion, peace, and spiritual awakening.',
  },
  {
    text: 'Om Mani Padme Hum',
    sanskrit: 'ॐ मणि पद्मे हूँ',
    scripts: {
      devanagari: 'ॐ मणि पद्मे हूँ',
      english: 'Om Mani Padme Hum',
      telugu: 'ఓం మణి పద్మే హూం',
      tamil: 'ஓம் மணி பத்மே ஹூம்',
      kannada: 'ಓಂ ಮಣಿ ಪದ್ಮೇ ಹೂಂ',
    },
    meaning: 'The jewel is in the lotus — compassion and wisdom.',
  },
  {
    text: 'Gayatri Mantra',
    sanskrit: 'ॐ भूर्भुवः स्वः',
    scripts: {
      devanagari: 'ॐ भूर्भुवः स्वः',
      english: 'Om Bhur Bhuvah Svah',
      telugu: 'ఓం భూర్భువః స్వః',
      tamil: 'ஓம் பூர் புவஸ் ஸுவஃ',
      kannada: 'ಓಂ ಭೂರ್ಭುವಃ ಸ್ವಃ',
    },
    meaning: 'Invocation for radiant wisdom and clarity of mind.',
  },
  {
    text: 'Om Shanti Shanti Shanti',
    sanskrit: 'ॐ शान्तिः शान्तिः शान्तिः',
    scripts: {
      devanagari: 'ॐ शान्तिः शान्तिः शान्तिः',
      english: 'Om Shanti Shanti Shanti',
      telugu: 'ఓం శాంతిః శాంతిః శాంతిః',
      tamil: 'ஓம் சாந்தி சாந்தி சாந்தி',
      kannada: 'ಓಂ ಶಾಂತಿಃ ಶಾಂತಿಃ ಶಾಂತಿಃ',
    },
    meaning: 'Peace in body, mind, and spirit.',
  },
  {
    text: 'Om',
    sanskrit: 'ॐ',
    scripts: {
      devanagari: 'ॐ',
      english: 'Om',
      telugu: 'ఓం',
      tamil: 'ஓம்',
      kannada: 'ಓಂ',
    },
    meaning: 'The primordial sound of stillness and unity.',
  },
];

export function getPresetMantra(mantraText) {
  return PRESET_MANTRAS.find((p) => p.text === mantraText) || null;
}

export function getMantraDisplay(mantraText, script = 'devanagari') {
  const preset = getPresetMantra(mantraText);
  if (!preset) {
    return {
      primary: mantraText,
      subtitle: '',
      meaning: '',
    };
  }
  const primary = preset.scripts?.[script] || preset.sanskrit || preset.text;
  const subtitle = script === 'english' ? '' : preset.text;
  return {
    primary,
    subtitle,
    meaning: preset.meaning,
  };
}
