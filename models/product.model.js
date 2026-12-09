const mongoose = require('mongoose');
const { Schema } = mongoose;

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: false }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Product', productSchema);
