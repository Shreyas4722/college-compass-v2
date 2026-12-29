/** Schools we have a photo for, in public/photos. They are small copies of ones from the university's website, except film-and-media, which is from its 360° tour. */
const WITH_PHOTO = new Set([
  'administration', 'advanced-computing', 'applied-engineering', 'ascent-college', 'aviation-studies',
  'biotechnology', 'business', 'computer-applications', 'design', 'distance-education',
  'doctoral-studies', 'economics', 'film-and-media', 'law', 'liberal-arts',
  'management-and-technology', 'performing-arts', 'quantum-ai', 'sciences',
])
export const schoolPhoto = (slug) => (WITH_PHOTO.has(slug) ? `/photos/${slug}.webp` : null)
