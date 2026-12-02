const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);
router.get('/', purchaseController.getPurchases);
router.post('/', purchaseController.createPurchase);

module.exports = router;