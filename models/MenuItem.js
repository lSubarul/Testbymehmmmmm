const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: 'อาหารคาว' },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    isPopular: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);