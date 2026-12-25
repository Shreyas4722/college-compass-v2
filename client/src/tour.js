/**
 * The university's own 360° tour, which we embed. Scenes are opened by their name in the
 * tour, so the names here must match it exactly, including its spelling mistakes.
 * A pair is [name in the tour, what we show].
 */
const BASE = 'https://www.immersivetourz.com/allianceuniversity/index.html'
export const FIRST_SCENE = 'Main Entrance'

export const sceneUrl = (scene) => `${BASE}#media-name=${encodeURIComponent(scene)}`

/** Our own page for a place's tour link, or null if the link goes to some other site. */
export function tourPath(tourUrl) {
  if (!tourUrl?.startsWith(`${BASE}#media-name=`)) return null
  return `/tour?scene=${tourUrl.split('#media-name=')[1]}`
}

const group = (title, place, ...scenes) => ({
  title,
  place,
  scenes: scenes.map((s) => (Array.isArray(s) ? { name: s[0], label: s[1] } : { name: s, label: s })),
})

export const TOUR = [
  group('Arriving', 'main-gate', ['Main Entrance', 'Main gate'], ['Parking', 'Car park']),
  group('From the air', null,
    ['Aerial View Main Entrance', 'Above the main gate'], ['Aerial View Admin Block', 'Above the Admin Block'],
    ['Aerial View Central Library', 'Above the Central Library'], ['Aerial View Alfresco', 'Above Alfresco'],
    ['Aerial View Cricket Ground', 'Above the Cricket Ground'], ['Aerial View Football Ground', 'Above the Football Ground'],
    ['Aerial View Hall of Residence 1 & 2', 'Above Halls 1 and 2'], ['Aerial View Hall of Residence 3', 'Above Hall 3']),
  group('Admin Block', 'admin-block',
    ['Admin Block Main Entrance', 'Main entrance'], ['Admin Block Lobby', 'Lobby'], 'Accounts Office',
    ['Office of the Registrar', 'Registrar'], ['Office of the Vice-Chancellor', 'Vice-Chancellor’s office'],
    ['Office of the Chancellor', 'Chancellor’s office'], ['Office of International Affairs', 'International affairs'],
    ['Office of The Career Advancement & Networking', 'Career advancement and networking']),
  group('Admissions', null, ['Admissions Office', 'Admissions office'], ['Admissions Office Meeting Room', 'Meeting room']),
  group('Central Library', 'library',
    ['Central Library Main Entrance', 'Main entrance'], ['Central Library Lobby', 'Lobby'], ['Central Library Reception', 'Reception']),
  group('Learning Centre 1', 'learning-centre-1',
    ['Learning Centre 1 Entrance', 'Entrance'], ['Learning Centre 1 Reception', 'Reception'], ['Moot Court', 'Moot Court (Law)'],
    ['MBA Digital Transformation Classroom', 'MBA digital transformation classroom'],
    ['MBA Digital Transformation Lab', 'MBA digital transformation lab']),
  group('Learning Centre 2', 'learning-centre-2',
    ['Learning Centre 2 Entrance', 'Entrance'], 'Computer Lab 1', 'Computer Lab 2', ['AR/VR Lab', 'AR/VR lab'],
    ['Physics Lab', 'Physics lab'], ['Chemistry Lab', 'Chemistry lab'],
    ['Sophisticated Test and Instrumentation Centre', 'Test and instrumentation centre'],
    ['Design Classroom', 'Design classroom'], ['Garment Construction Lab', 'Garment construction lab'],
    ['Pattern Making and Draping Lab', 'Pattern making and draping lab'], ['Print Dyeing & Textile Lab', 'Print, dyeing and textile lab'],
    ['Human Computer Interaction Design Lab', 'Human-computer interaction lab'],
    ['Art Studio', 'Art studio'], ['Media Lab', 'Media lab'], ['Media Lab Green Screen', 'Green screen'],
    ['Audio Editing Suite', 'Audio editing suite'], ['Video Editing Suite', 'Video editing suite']),
  group('Performing Arts (Kalataranga)', 'school-of-performing-arts',
    ['Kalataranga Entrance', 'Entrance'], ['Amphi Theatre', 'Amphitheatre'], 'Paatashaala', 'Kalari',
    ['Musical Instruments Museum', 'Musical instruments museum']),
  // The tour doesn't say which building these are in, so they have no directions link.
  group('Engineering labs', null,
    ['Machine shop', 'Machine shop'], ['Maker Space', 'Maker space'], ['Fluid Mechanics Lab', 'Fluid mechanics'],
    ['Heat & Mass Transfer Lab', 'Heat and mass transfer'], ['Metrology & Measurements Lab', 'Metrology and measurements'],
    ['Flight Simulator', 'Flight simulator'], ['Propulsion Lab & Material Testing Lab', 'Propulsion and material testing'],
    ['Aerodynamics / Thermodynamics Lab', 'Aerodynamics and thermodynamics'], ['Aerospace Structures Lab', 'Aerospace structures'],
    ['Electric Machines Lab', 'Electric machines'], ['Highvoltage Lab', 'High voltage'],
    ['Basic Electrical & Electronics Lab', 'Basic electrical and electronics'],
    ['Power Electronic Control System Lab', 'Power electronics and control'], ['Environmental Engg Lab', 'Environmental engineering'],
    ['Concrete / Highway Engg & Geotechnical Engg Lab', 'Concrete, highway and geotechnical']),
  group('Centres of excellence', null,
    ['COE for Robotics & Automation Lab', 'Robotics and automation'], ['COE in Computer Vision', 'Computer vision'],
    ['COE in Cyber Security', 'Cyber security'], ['COE in Internet of Things', 'Internet of things'],
    ['COE in Additive Manufacturing', 'Additive manufacturing'], ['COE in Immersive Technology', 'Immersive technology'],
    ['COE in Indigenous Processor Development', 'Indigenous processor development'],
    ['COE in Advanced materials Synthesis', 'Advanced materials synthesis'], ['COE in Water Research', 'Water research'],
    ['COE on Digital Transformation', 'Digital transformation'], ['Apple Authorized Traning Center', 'Apple authorised training centre']),
  group('Student Activity Centre', 'student-activity-centre',
    ['Student Activity Centre Entrance', 'Entrance'], ['GYM 1', 'Gym'], ['Dance Studio / Yoga Room', 'Dance and yoga studio'],
    ['TT Playing Area', 'Table tennis'], ['Wellness Center', 'Wellness centre']),
  group('Sports grounds', null,
    'Football Ground', 'Cricket Ground', 'Cricket Nets', 'Basketball Court', 'Badminton Court', 'Tennis Court'),
  group('Hostels', null,
    ['Hall Of Residence 1', 'Hall of Residence 1'], ['Hall Of Residence 2', 'Hall of Residence 2'], ['Hall Of Residence 3', 'Hall of Residence 3'],
    ['Hall Of Residence 4', 'Hall of Residence 4'], ['Hall Of Residence 5', 'Hall of Residence 5'],
    ['Single Room', 'Single room'], ['Twin Sharing Room', 'Twin sharing room'], ['Reading Room', 'Reading room'],
    ['Guest House Entrance', 'Guest House']),
  group('Food and services', null, 'Food Court', 'Alfresco', 'ATM', 'Temple'),
]
