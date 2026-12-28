const express = require('express');
const {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const {
  validateEmployeeId,
  validateEmployeePayload,
} = require('../middleware/validateEmployee');

const router = express.Router();

router.get('/', getAllEmployees);
router.get('/:id', validateEmployeeId, getEmployeeById);
router.post('/', validateEmployeePayload, createEmployee);
router.put('/:id', validateEmployeeId, validateEmployeePayload, updateEmployee);
router.delete('/:id', validateEmployeeId, deleteEmployee);

module.exports = router;
