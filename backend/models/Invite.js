const mongoose = require('mongoose');

const InviteSchema = new mongoose.Schema({
  groom: { type: String, default: 'Vipul' },
  bride: { type: String, default: 'Ragini' },
  date: { type: String, default: '2027-01-29' },
  line: { type: String, default: 'Together with our families, we invite you to celebrate our wedding.' },
  venue: { type: String, default: 'Wedding Venue' },
  city: { type: String, default: 'Barwaha, Madhya Pradesh' },
  address: { type: String, default: 'Shri Hari Marriage Garden, Sirlaay Road' },
  maps: { type: String, default: '' },
  photoDrive: { type: String, default: '' },
  whats: { type: String, default: '' },
  bless: { type: String, default: 'Our beloved grandparents' },
  family: {
    type: String,
    default: 'Together with our parents and families\nrequest the pleasure of your company\nat the wedding celebration of'
  },
  contacts: {
    type: [{ name: String, phone: String }],
    default: [
      { name: 'Shri Contact Person 1', phone: '+91 98XXX XXX01' },
      { name: 'Shri Contact Person 2', phone: '+91 98XXX XXX02' }
    ]
  },
  theme: {
    paper: { type: String, default: '#fbf5e8' },
    olive: { type: String, default: '#596344' },
    gold: { type: String, default: '#b08b4b' },
    cornerPng: { type: String, default: '' }
  },
  events: {
    type: [
      {
        name: String,
        date: String,
        time: String,
        venue: String,
        dress: String,
        colors: [String],
        image: { type: String, default: '' }
      }
    ],
    default: [
      { name: 'Mehndi', date: '27 January 2027', time: '7:00 PM onwards', venue: 'Home,Sanawad', dress: 'Shades of green', colors: ['#526b43', '#91a77a', '#d4dfb9'] },
      { name: 'Sangeet', date: '28 January 2027', time: '7:00 PM onwards', venue: 'Venue TBA', dress: 'Jewel tones', colors: ['#6b315d', '#174b64', '#b28b39'] },
      { name: 'Haldi', date: '29 January 2027', time: '11:00 AM onwards', venue: 'Venue TBA', dress: 'Yellow and white', colors: ['#f0ca43', '#fff5d9', '#d99c26'] },
      { name: 'Shubh Vivah', date: '29 January 2027', time: '7:00 PM onwards', venue: 'Venue TBA', dress: 'Royal pastels', colors: ['#c9a7a0', '#b7bd9a', '#e8d5b5'] }
    ]
  },
  photos: [{ url: String, publicId: String }],
  guestPhotos: [{ url: String, publicId: String, uploadedAt: { type: Date, default: Date.now } }],
  wishes: [{ name: String, message: String, createdAt: { type: Date, default: Date.now } }],
  rsvps: [{ name: String, phone: String, attend: String, createdAt: { type: Date, default: Date.now } }]
});

module.exports = mongoose.model('Invite', InviteSchema);