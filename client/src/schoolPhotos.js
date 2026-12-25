/** Schools we have a photo for, in public/photos. They are small copies of the ones on the university's website. */
const WITH_PHOTO = new Set(['advanced-computing', 'applied-engineering', 'ascent-college', 'business', 'design', 'law', 'liberal-arts', 'performing-arts'])
export const schoolPhoto = (slug) => (WITH_PHOTO.has(slug) ? `/photos/${slug}.webp` : null)
