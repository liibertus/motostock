const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const { getTransactions, createTransaction, payTransactionReceivable } = require('../controllers/transactionController');

router.use(authMiddleware);

router.get('/', getTransactions);
router.post('/', createTransaction);
router.patch('/:id/pay', payTransactionReceivable);

module.exports = router;