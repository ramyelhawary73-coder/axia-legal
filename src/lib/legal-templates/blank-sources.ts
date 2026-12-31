import catalog from "./blank-review.json";
import sources from "./downloads.json";

// A new download must be explicitly reviewed before either UI or API can offer it.
export const downloads = sources.filter(row => catalog.sources.includes(row.id));
