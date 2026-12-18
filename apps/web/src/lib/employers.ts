/**
 * Employer logos for the homepage band: employers with live jobs on the site, files from Wikimedia Commons (see public/images/employers/CREDITS.md).
 * Logos are the companies' trademarks; confirm each employer is happy to be shown before going live.
 */
export type EmployerLogo = { src: string; name: string; example?: boolean };
export const EMPLOYER_LOGOS: EmployerLogo[] = [
  ['qatar-airways.svg', 'Qatar Airways'], ['aramex.svg', 'Aramex'], ['adnoc.png', 'ADNOC'], ['majid-al-futtaim.svg', 'Majid Al Futtaim'],
  ['zain.svg', 'Zain'], ['mubadala.svg', 'Mubadala'], ['al-futtaim.svg', 'Al-Futtaim'], ['omantel.svg', 'Omantel'],
  ['neom.svg', 'NEOM'], ['mediclinic.png', 'Mediclinic'], ['investcorp.png', 'Investcorp'], ['dubai-holding.png', 'Dubai Holding'],
].map(([f, name]) => ({ src: `/images/employers/${f}`, name }));
