const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.use(authMiddleware);

router.get('/categories', productController.getCategories);
router.post('/categories', roleMiddleware('admin', 'warehouse'), productController.createCategory);
router.put('/categories/:id', roleMiddleware('admin', 'warehouse'), productController.updateCategory);
router.delete('/categories/:id', roleMiddleware('admin'), productController.deleteCategory);

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.post('/', roleMiddleware('admin', 'warehouse'), productController.createProduct);
router.put('/:id', roleMiddleware('admin', 'warehouse'), productController.updateProduct);
router.delete('/:id', roleMiddleware('admin'), productController.deleteProduct);

module.exports = router;