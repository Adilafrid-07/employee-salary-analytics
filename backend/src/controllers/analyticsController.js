const analyticsModel = require('../models/analyticsModel');

function getSalaryAnalytics(_req, res, next) {
  try {
    const analytics = analyticsModel.getAnalytics();
    return res.status(200).json({
      success: true,
      message: 'Analytics retrieved successfully.',
      data: analytics,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getSalaryAnalytics,
};
