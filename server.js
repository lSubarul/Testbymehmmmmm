require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const MenuItem = require('./models/MenuItem');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tam_sang_jarn_ded';
console.log('Starting server.js...');
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const MenuItem = require('./models/MenuItem');

const app = express();
const PORT = 3000;
const MONGO_URI = 'mongodb://127.0.0.1:27017/tam_sang_jarn_ded';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB error:', err.message));

app.get('/api/menus', async (req, res) => {
  const items = await MenuItem.find();
  res.json(items);
});

app.post('/api/menus', async (req, res) => {
  const created = await MenuItem.create(req.body);
  res.status(201).json(created);
});

app.put('/api/menus/:id', async (req, res) => {
  const updated = await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(updated);
});

app.delete('/api/menus/:id', async (req, res) => {
  await MenuItem.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

