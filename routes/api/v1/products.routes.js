const express = require('express');
const mongoose = require('mongoose');
const Product = require('../../../models/product.model');
const Order = require('../../../models/order.model');
const tokenMiddleware = require('../../../middleware/token.middleware');
const { sendResponse } = require('../../../utils/response');

const router = express.Router();


//เรียกใช้ token
router.use(tokenMiddleware);

// [GET] /api/v1/products

router.get('/', async (req, res, next) => {
  try {
    //เช็ค user
    const products = await Product.find({ user: req.user._id })
      .populate('user', 'username name email')
      .sort({ createdAt: -1 });
    return sendResponse(res, 200, 'success', products);
  } catch (error) {
    return next(error);
  }
});

// [POST] /api/v1/products
//บันทึกโดยเช็คสินค้าว่า ข้อมูลไม่ว่างไม่ติดลบ
router.post('/', async (req, res, next) => {
  try {
    const { name, description, price, stock } = req.body;
    const numericPrice = Number(price);
    const numericStock = stock === undefined ? 0 : Number(stock);

    if (
      !name ||
      !String(name).trim() ||
      price === undefined ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      return sendResponse(
        res,
        400,
        'Invalid product data: name, non-negative price, and non-negative integer stock are required',
        null
      );
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: description !== undefined ? String(description).trim() : '',
      price: numericPrice,
      stock: numericStock,
      user: req.user._id
    });

    return sendResponse(res, 201, 'Product created successfully', product);
  } catch (error) {
    return next(error);
  }
});

// [GET] /api/v1/products/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'Product not found', null);
    }
    //เช็คสิทธิ์
    const product = await Product.findOne({ _id: id, user: req.user._id });
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'success', product);
  } catch (error) {
    return next(error);
  }
});

// [PUT] /api/v1/products/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'Product not found', null);
    }
//ดึงฟิวที่ส่งมาเเก้
    const { name, description, price, stock } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return sendResponse(res, 400, 'Product name cannot be empty', null);
      }
      updates.name = String(name).trim();
    }

    if (description !== undefined) {
      updates.description = String(description).trim();
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return sendResponse(res, 400, 'Price must be a non-negative number', null);
      }
      updates.price = numericPrice;
    }

    if (stock !== undefined) {
      const numericStock = Number(stock);
      if (!Number.isInteger(numericStock) || numericStock < 0) {
        return sendResponse(res, 400, 'Stock must be a non-negative integer', null);
      }
      updates.stock = numericStock;
    }

   const product = await Product.findOneAndUpdate(
  { _id: id, user: req.user._id },
  updates,
  {
    returnDocument: 'after',
    runValidators: true
  }
);

    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'Product updated successfully', product);
  } catch (error) {
    return next(error);
  }
});

// [DELETE] /api/v1/products/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'Product not found', null);
    }
    //กำหนดหรือเช็ค id ที่จะทำการลบ
    const product = await Product.findOneAndDelete({
  _id: id,
  user: req.user._id
});
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'Product deleted successfully', product);
  } catch (error) {
    return next(error);
  }
});

// [GET] /api/v1/products/:id/orders
router.get('/:id/orders', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    const product = await Product.findOne({ _id: id, user: req.user._id });
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    //อ้างอิง
    const orders = await Order.find({ product: id })
      .populate('product', 'name price stock')
      .populate('user', 'username name email')
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, 'success', orders);
  } catch (error) {
    return next(error);
  }
});


// [POST] /api/v1/products/:id/orders
//เช็ค ID ตรวจ quanyity
router.post('/:id/orders', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    const rawQuantity = req.body.quantity ?? req.body.qty;
    const quantity = Number(rawQuantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return sendResponse(res, 400, 'ไม่สามารถเพิ่ม Order ได้', null);
    }

    //---
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { returnDocument: 'after' }
    );

    //เช็คว่ามีสินค้าในระบบมั้ย
    if (!updatedProduct) {
      const productExists = await Product.exists({ _id: id });
      if (!productExists) {
        return sendResponse(res, 400, 'Product not found', null);
      }
      return sendResponse(res, 400, 'ไม่สามารถเพิ่ม Order ได้', null);
    }

    let order;
    try {
      order = await Order.create({
        product: updatedProduct._id,
        user: req.user._id,
        quantity,
        totalPrice: updatedProduct.price * quantity
      });
    } catch (createError) {
      await Product.findByIdAndUpdate(id, { $inc: { stock: quantity } });
      throw createError;
    }

    const populatedOrder = await Order.findById(order._id)
      .populate('product', 'name price stock')
      .populate('user', 'username name email');

    return sendResponse(res, 201, 'บันทึก Order สำเร็จ', populatedOrder);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
