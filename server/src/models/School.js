import mongoose from 'mongoose'

const department = {
  _id: false,
  slug: String,
  name: String,
  about: [String],
  highlights: [{ _id: false, title: String, text: String }],
  vision: String,
  mission: [String],
  programs: [{ _id: false, name: String, url: String }],
  url: String,
}

const schoolSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    order: Number,
    about: [String],
    photoUrl: String,
    head: { name: String, title: String, photoUrl: String, message: [String] },
    vision: String,
    mission: [String],
    departments: [department],
    placeSlug: String, // where it is on the map
    url: String,
  },
  { collection: 'schools' },
)

export default mongoose.model('School', schoolSchema)
