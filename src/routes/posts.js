const express = require('express');
const router = express.Router();

// Import services
const postService = require('../services/postService');

// Post routes
router.get('/', postService.getPosts);
router.get('/:id', postService.getPostById);
router.post('/', postService.createPost);
router.put('/:id', postService.updatePost);
router.delete('/:id', postService.deletePost);

module.exports = router;