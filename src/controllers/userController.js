const logger = require('../utils/logger');

const getUsers = (req, res) => {
  logger.info('Get all users requested');
  
  res.status(200).json({
    message: 'Users endpoint',
    data: [],
    timestamp: new Date().toISOString()
  });
};

const getUserById = (req, res) => {
  const { id } = req.params;
  logger.info(`Get user by ID requested: ${id}`);
  
  res.status(200).json({
    message: `User with ID ${id}'s endpoint`,
    data: null,
    timestamp: new Date().toISOString()
  });
};

const createUser = (req, res) => {
  const { body } = req;
  logger.info('Create user requested', body);
  
  res.status(201).json({
    message: 'User created successfully',
    data: body,
    timestamp: new Date().toISOString()
  });
};

const updateUser = (req, res) => {
  const { id } = req.params;
  const { body } = req;
  logger.info(`Update user requested: ${id}`, body);
  
  res.status(200).json({
    message: `User with ID ${id} updated successfully`,
    data: body,
    timestamp: new Date().toISOString()
  });
};

const deleteUser = (req, res) => {
  const { id } = req.params;
  logger.info(`Delete user requested: ${id}`);
  
  res.status(200).json({
    message: `User with ID ${id} deleted successfully`,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};