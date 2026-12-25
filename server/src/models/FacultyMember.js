import mongoose from 'mongoose'

const facultySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    role: String,
    group: String, // the university's own grouping, such as "Core Faculty"
    schools: { type: [String], index: true }, // School slugs
    degree: String,
    university: String,
    photoUrl: String,
    bio: [String], // paragraphs
    sections: [{ _id: false, title: String, items: [String] }], // publications, awards and so on
    profileUrl: String,
    // 'website' records are replaced whenever the imported data changes. 'manual' ones are left alone.
    source: { type: String, enum: ['website', 'manual'] },
    email: String,
    officeHours: String,
    placeSlug: String, // the building this person's office is in, once known
    room: String,
  },
  // A new collection name, so records from v1's "faculties" are left alone.
  { timestamps: true, collection: 'faculty_members' },
)

export default mongoose.model('FacultyMember', facultySchema)
