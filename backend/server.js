require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Invite = require('./models/Invite');

const app = express();
app.use(cors());
app.use(express.json());

// Cloudinary Config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer({ storage: multer.memoryStorage() });

// Helper: Upload Buffer to Cloudinary
const uploadToCloudinary = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
    stream.end(buffer);
  });

// Helper: Send Automatic WhatsApp via CallMeBot
async function sendWhatsAppAlert(text) {
  const phone = process.env.WHATSAPP_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) return;
  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apikey)}`;
    await fetch(url);
  } catch (err) {
    console.error('WhatsApp Alert Error:', err.message);
  }
}

// Helper: Get or Create Single Invite Document
async function getInviteDoc() {
  let doc = await Invite.findOne();
  if (!doc) doc = await Invite.create({});
  return doc;
}

// Admin Auth Middleware
function verifyAdmin(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ---------------- PUBLIC ROUTES ----------------

// 1. Get Full Invite Data
app.get('/api/invite', async (req, res) => {
  try {
    const doc = await getInviteDoc();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Post Wish + Auto WhatsApp Alert
app.post('/api/wishes', async (req, res) => {
  try {
    const { name, message } = req.body;
    if (!name || !message) return res.status(400).json({ error: 'Name & message required' });
    const doc = await getInviteDoc();
    doc.wishes.unshift({ name, message });
    await doc.save();

    await sendWhatsAppAlert(`💌 New Wedding Wish!\nFrom: ${name}\nMessage: "${message}"`);
    res.json({ success: true, wishes: doc.wishes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Post RSVP + Auto WhatsApp Alert
app.post('/api/rsvp', async (req, res) => {
  try {
    const { name, phone, attend } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'Name & phone required' });
    const doc = await getInviteDoc();
    doc.rsvps.unshift({ name, phone, attend });
    await doc.save();

    await sendWhatsAppAlert(`🎉 New Wedding RSVP!\nName: ${name}\nPhone: ${phone}\nStatus: ${attend}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Guest Photo Upload (Cloudinary)
app.post('/api/guest-photos', upload.array('photos', 10), async (req, res) => {
  try {
    const doc = await getInviteDoc();
    const uploaded = [];
    for (const file of req.files) {
      const result = await uploadToCloudinary(file.buffer, 'wedding-guest-photos');
      const photoObj = { url: result.secure_url, publicId: result.public_id };
      doc.guestPhotos.unshift(photoObj);
      uploaded.push(photoObj);
    }
    await doc.save();
    res.json({ success: true, uploaded, guestPhotos: doc.guestPhotos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- ADMIN ROUTES ----------------

// 5. Admin Login
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

// 6. Update Invite Details (Names, Theme, Dates, Venue, Location, Functions, Family)
app.put('/api/admin/invite', verifyAdmin, async (req, res) => {
  try {
    const doc = await getInviteDoc();
    const fields = ['groom', 'bride', 'date', 'line', 'venue', 'city', 'address', 'maps','photoDrive', 'whats', 'bless', 'family', 'contacts', 'theme', 'events'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) doc[f] = req.body[f];
    });
    await doc.save();
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Admin Upload Couple Pre-Wedding Photos (Cloudinary)
app.post('/api/admin/photos', verifyAdmin, upload.array('photos', 10), async (req, res) => {
  try {
    const doc = await getInviteDoc();
    for (const file of req.files) {
      const result = await uploadToCloudinary(file.buffer, 'wedding-couple-photos');
      doc.photos.push({ url: result.secure_url, publicId: result.public_id });
    }
    await doc.save();
    res.json({ success: true, photos: doc.photos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Admin Delete Photo
app.delete('/api/admin/photos/:publicId', verifyAdmin, async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params.publicId);
    await cloudinary.uploader.destroy(publicId);
    const doc = await getInviteDoc();
    doc.photos = doc.photos.filter((p) => p.publicId !== publicId);
    await doc.save();
    res.json({ success: true, photos: doc.photos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Admin Upload Custom Function Card Photo (Cloudinary)
app.post('/api/admin/event-photo/:index', verifyAdmin, upload.single('photo'), async (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const doc = await getInviteDoc();
    if (!doc.events[idx]) return res.status(404).json({ error: 'Function not found' });
    const result = await uploadToCloudinary(req.file.buffer, 'wedding-function-cards');
    doc.events[idx].image = result.secure_url;
    await doc.save();
    res.json({ success: true, events: doc.events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Connect DB & Start Server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected');
    app.listen(process.env.PORT || 5000, () => console.log('🚀 Server running on port', process.env.PORT || 5000));
  })
  .catch((err) => console.error('❌ DB Error:', err));