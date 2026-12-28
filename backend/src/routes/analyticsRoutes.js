const express = require('express');
const { getSalaryAnalytics } = require('../controllers/analyticsController');

const router = express.Router();

router.get('/', getSalaryAnalytics);

module.exports = router;
