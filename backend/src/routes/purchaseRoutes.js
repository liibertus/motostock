const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const { getPurchases, createPurchase, payPurchaseDebt } = require('../controllers/purchaseController');

router.use(authMiddleware);

router.get('/', getPurchases);
router.post('/', createPurchase);
router.patch('/:id/pay', payPurchaseDebt);

module.exports = router;