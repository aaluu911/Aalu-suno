export interface GenreCategory {
  name: string;
  color: string;
  accent: string;
}

export const GENRE_CATEGORIES: GenreCategory[] = [
  { name: 'Lo-Fi', color: '#1E3264', accent: '#3B5BA5' },
  { name: 'Ambient', color: '#006450', accent: '#0D8A70' },
  { name: 'Electronic', color: '#8D67AB', accent: '#B08AD1' },
  { name: 'Acoustic', color: '#7D4B32', accent: '#A86948' },
  { name: 'Jazz', color: '#477D95', accent: '#62A0BC' },
  { name: 'Chillhop', color: '#BA5D07', accent: '#DC7A20' },
  { name: 'Indie', color: '#503750', accent: '#755275' },
  { name: 'Classical', color: '#8C1932', accent: '#B22A48' },
  { name: 'Pop', color: '#148A08', accent: '#1DB954' },
  { name: 'Hip-Hop', color: '#BC5900', accent: '#E07514' },
  { name: 'Rock', color: '#E1118C', accent: '#EE47A8' },
  { name: 'Focus', color: '#537AA1', accent: '#6E99C4' },
];

export const COMMON_GENRES = [
  'Lo-Fi',
  'Ambient',
  'Electronic',
  'Acoustic',
  'Jazz',
  'Chillhop',
  'Indie',
  'Classical',
  'Pop',
  'Hip-Hop',
  'Rock',
  'R&B',
  'Synthwave',
  'Focus',
  'Other',
];
