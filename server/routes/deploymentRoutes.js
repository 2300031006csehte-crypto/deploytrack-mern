const express = require('express');
const {
  getDeployments,
  getDeploymentStats,
  createDeployment,
  updateDeployment,
  deleteDeployment,
} = require('../controllers/deploymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/stats', getDeploymentStats);
router.route('/').get(getDeployments).post(createDeployment);
router.route('/:id').put(updateDeployment).delete(deleteDeployment);

module.exports = router;
