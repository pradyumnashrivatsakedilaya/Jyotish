/** Charts printed by other software, used as independent checks. Degrees, minutes, seconds. */
type DMS = [number, number, number];
export const dms = ([d, m, s]: DMS): number => d + m / 60 + s / 3600;
/** Position printed as rashi number (0 = Mesha) plus degrees inside it. */
const inRashi = (rashi: number, ...x: DMS): number => rashi * 30 + dms(x);

export const PUBLISHED = [
  {
    name: 'Prokerala sample bride, 15 Jan 1970 08:00 IST',
    source: 'https://api.prokerala.com/reports/sample/guna-milan-en.pdf',
    utc: '1970-01-15T02:30:00Z', lat: 9.93988, lon: 76.2602, toleranceArcsec: 10,
    lagna: dms([288, 53, 54]),
    grahas: {
      ravi: dms([271, 5, 39]), chandra: dms([7, 43, 59]), budha: dms([267, 5, 5]),
      shukra: dms([268, 45, 36]), kuja: dms([329, 18, 10]), guru: dms([190, 35, 34]),
      shani: dms([8, 44, 3]), rahu: dms([321, 6, 5]),
    },
  },
  {
    name: 'AstroSage published chart, 24 Apr 1973 14:25 IST, Mumbai',
    source: 'https://celebrity.astrosage.com/sachin-tendulkar-birth-chart.asp',
    // Coordinates are printed to whole minutes only, so the Lagna is checked more loosely.
    utc: '1973-04-24T08:55:00Z', lat: 18 + 58 / 60, lon: 72 + 50 / 60, toleranceArcsec: 75,
    lagna: inRashi(4, 7, 11, 31),
    grahas: {
      ravi: inRashi(0, 10, 33, 26), chandra: inRashi(8, 25, 17, 42), kuja: inRashi(9, 26, 45, 42),
      budha: inRashi(11, 16, 49, 29), guru: inRashi(9, 16, 37, 6), shukra: inRashi(0, 14, 20, 39),
      shani: inRashi(1, 24, 16, 5), rahu: inRashi(8, 17, 45, 28),
    },
  },
] as const;
