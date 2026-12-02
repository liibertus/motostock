const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.use(authMiddleware);

router.get('/', supplierController.getSuppliers);
router.get('/:id', supplierController.getSupplierById);
router.post('/', roleMiddleware('admin', 'warehouse'), supplierController.createSupplier);
router.put('/:id', roleMiddleware('admin', 'warehouse'), supplierController.updateSupplier);
router.delete('/:id', roleMiddleware('admin', 'warehouse'), supplierController.deleteSupplier);

module.exports = router;