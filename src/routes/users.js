const express = require('express');
const router = express.Router();

// Import services
const userService = require('../services/userService');

// User routes
router.get('/', userService.getUsers);
router.get('/:id', userService.getUserById);
router.post('/', userService.createUser);
router.put('/:id', userService.updateUser);
router.delete('/:id', userService.deleteUser);

module.exports = router;