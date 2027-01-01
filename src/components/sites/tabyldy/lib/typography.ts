/** Keeps short prepositions on the same line as the word they belong to. */
export const keepPrepositions = (text: string) =>
  text.replace(/(^|[\s«(])(в|и|к|с|о|у|а|на|по|из|от|до|за|не|для)\s/gi, "$1$2\u00a0");

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Ends with a full stop, whether or not the text had one. */
export const withFullStop = (text: string) => text.replace(/\.?$/, ".");

/** Trims the text and ends it with a full stop, whatever it ended with. */
export const asSentence = (text: string) => text.trim().replace(/[.!?]?$/, ".");
