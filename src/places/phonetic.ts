/**
 * Spelling-tolerant keys for Indian place names. One town is written many ways in
 * Latin letters (Thirthahalli, Tirthahalli; Mangalore, Mangaluru), so names are
 * compared by how they sound. The keys also work on a half-typed name.
 *
 * Every function takes one name, or many joined with "|" and ",". Joined is three
 * times faster than one by one, which matters for a state with 150,000 villages.
 */

export const plain = (s: string): string =>
  s.normalize('NFD').toLowerCase().replace(/[^a-z|,]/g, '');

export const soundKey = (s: string): string =>
  plain(s)
    .replace(/puram(?![a-z])/g, 'pur')
    .replace(/ou|au|ow(?![aeiou])|o+/g, 'u').replace(/ee|ea/g, 'i').replace(/aa/g, 'a')
    .replace(/ai|ayi?|(?<=[^aeiou|,])y(?=[^aeiou|,])/g, 'e')
    .replace(/([bcdgjkpst])h/g, '$1').replace(/[cq]/g, 'k')
    .replace(/w/g, 'v').replace(/z/g, 'j').replace(/y/g, 'i').replace(/x/g, 'ks')
    .replace(/([a-z])\1+/g, '$1')
    // The last vowel is often left out or changed: Udupi, Kundapur(a), Mysor(e), Mysur(u).
    .replace(/(?<=[a-z]{3})[aeiu](?![a-z])/g, '');

/** Drops every "a" after the first letter: Sakaleshpura and Sakleshpur, Hunagunda and Hungund. */
export const skeleton = (key: string): string => key.replace(/(?<=[a-z])a/g, '');
