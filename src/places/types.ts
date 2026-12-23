/**
 * Shape of the generated place files. Columns instead of objects: the same keys are not
 * repeated thousands of times, so the files are smaller and parse faster.
 * Text columns are joined with "|". Coordinates are thousandths of a degree.
 */

export interface TownFile {
  /** [GeoNames code, English, Kannada] */
  states: [string, string, string][];
  /** [index into states, English, Kannada]. English is empty when the district is unknown. */
  districts: [number, string, string][];
  /** Largest first. */
  names: string;
  /** Kannada name of each town, empty when none is known. */
  kannada: string;
  /** Other spellings of each town, comma separated. */
  aliases: string;
  district: number[];
  lat: number[];
  lon: number[];
}

export interface VillageFile {
  /** Index into TownFile.districts for each block, and how many villages it has. */
  blocks: [number, number][];
  names: string;
  /** Position to Kannada name, for the few that have one. */
  kannada: Record<string, string>;
  lat: number[];
  lon: number[];
}

export interface WorldFile {
  /** IANA time zones. */
  zones: string[];
  /** Two-letter ISO codes; browsers know the names in Kannada and English. */
  countries: string[];
  /** Largest first. */
  names: string;
  country: number[];
  zone: number[];
  lat: number[];
  lon: number[];
}
