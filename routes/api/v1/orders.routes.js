const express = require('express');
const mongoose = require('mongoose');
const Order = require('../../../models/order.model');
const Product = require('../../../models/product.model');
const tokenMiddleware = require('../../../middleware/token.middleware');
const { sendResponse } = require('../../../utils/response');

const router = express.Router();

router.use(tokenMiddleware);

// [GET] /api/v1/orders/summary 
// router.get('/summary', async (req, res, next) => {
//   try {
//     const myProductIds = await Product.find({ user: req.user._id }).distinct('_id');

//     const [summary] = await Order.aggregate([
//       {
//         $match: {
//           product: { $in: myProductIds }
//         } 
//       },
//       {
//         $group: {
//           _id: null,
//           totalOrders: { $sum: 1 },
//           totalQuantitySold: { $sum: '$quantity' },
//           totalRevenue: { $sum: '$totalPrice' }
//         }
//       },
//       {
//         $project: {
//           _id: 0,
//           totalOrders: 1,
//           totalQuantitySold: 1,
//           totalRevenue: 1
//         }
//       }
//     ]);

//     return sendResponse(
//       res,
//       200,
//       'success',
//       summary || {
//         totalOrders: 0,
//         totalQuantitySold: 0,
//         totalRevenue: 0
//       }
//     );
//   } catch (error) {
//     return next(error);
//   }
// });

// [GET] /api/v1/orders
//ตรวจสอบ ID เเละตรวจสอบสินค้า
router.get('/', async (req, res, next) => {
  try {
    const myProductIds = await Product.find({ user: req.user._id }).distinct('_id');
    const orders = await Order.find({ product: { $in: myProductIds } })
      .populate('product', 'name price stock')
      .populate('user', 'username name email')
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, 'success', orders);
  } catch (error) {
    return next(error);
  }
});

// [DELETE] /api/v1/orders/:id (ยกเลิก Order และคืนสต็อกแบบ Atomic)
// router.delete('/:id', async (req, res, next) => {
//   try {
//     const { id } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(id)) {
//       return sendResponse(res, 400, 'Order not found', null);
//     }

//     const myProductIds = await Product.find({ user: req.user._id }).distinct('_id');

//     const deletedOrder = await Order.findOneAndDelete({
//       _id: id,
//       product: { $in: myProductIds }
//     });

//     if (!deletedOrder) {
//       return sendResponse(res, 400, 'Order not found', null);
//     }

//     const restoredProduct = await Product.findOneAndUpdate(
//       { _id: deletedOrder.product },
//       { $inc: { stock: deletedOrder.quantity } },
//       { returnDocument: 'after' }
//     );

//     return sendResponse(res, 200, 'Order cancelled and stock restored', {
//       deletedOrder,
//       product: restoredProduct,
//       stockRestored: Boolean(restoredProduct)
//     });
//   } catch (error) {
//     return next(error);
//   }
// });

module.exports = router;