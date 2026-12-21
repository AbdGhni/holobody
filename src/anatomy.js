// Systèmes anatomiques : couleur néon et priorité de sélection (petit = prioritaire).
export const SYSTEMS = {
  nerveux:       { label: 'Système nerveux',       color: 0xd98bff, pick: 0 },
  respiratoire:  { label: 'Système respiratoire',  color: 0x3fd9ff, pick: 1 },
  cardio:        { label: 'Système cardiovasculaire', color: 0xff4d5e, pick: 0 },
  veineux:       { label: 'Système veineux',       color: 0x5a78ff, pick: 1 },
  digestif:      { label: 'Système digestif',      color: 0xffa23f, pick: 0 },
  urinaire:      { label: 'Système urinaire',      color: 0xb6f23f, pick: 0 },
  endocrinien:   { label: 'Système endocrinien',   color: 0x4dffb0, pick: 0 },
  os:            { label: 'Squelette',             color: 0xa9d8ff, pick: 3 },
  muscle:        { label: 'Muscles',               color: 0xff7a59, pick: 4 },
  peau:          { label: 'Silhouette',            color: 0x37c8ff, pick: 9 },
};
