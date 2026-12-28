const employeeModel = require('../models/employeeModel');

function getAllEmployees(_req, res, next) {
  try {
    const employees = employeeModel.findAll();
    return res.status(200).json({
      success: true,
      message: 'Employees retrieved successfully.',
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    return next(error);
  }
}

function getEmployeeById(req, res, next) {
  try {
    const employee = employeeModel.findById(req.employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Employee retrieved successfully.',
      data: employee,
    });
  } catch (error) {
    return next(error);
  }
}

function createEmployee(req, res, next) {
  try {
    const createdEmployee = employeeModel.create(req.validatedEmployee);
    return res.status(201).json({
      success: true,
      message: 'Employee created successfully.',
      data: createdEmployee,
    });
  } catch (error) {
    return next(error);
  }
}

function updateEmployee(req, res, next) {
  try {
    const updatedEmployee = employeeModel.updateById(req.employeeId, req.validatedEmployee);
    if (!updatedEmployee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Employee updated successfully.',
      data: updatedEmployee,
    });
  } catch (error) {
    return next(error);
  }
}

function deleteEmployee(req, res, next) {
  try {
    const deletedEmployee = employeeModel.deleteById(req.employeeId);
    if (!deletedEmployee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Employee deleted successfully.',
      data: deletedEmployee,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
