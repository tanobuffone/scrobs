const logger = require('../utils/logger');

const getPosts = (req, res) => {
  logger.info('Get all posts requested');
  
  res.status(200).json({
    message: 'Posts endpoint',
    data: [],
    timestamp: new Date().toISOString()
  });
};

const getPostById = (req, res) => {
  const { id } = req.params;
  logger.info(`Get post by ID requested: ${id}`);
  
  res.status(200).json({
    message: `Post with ID ${id}'s endpoint`,
    data: null,
    timestamp: new Date().toISOString()
  });
};

const createPost = (req, res) => {
  const { body } = req;
  logger.info('Create post requested', body);
  
  res.status(201).json({
    message: 'Post created successfully',
    data: body,
    timestamp: new Date().toISOString()
  });
};

const updatePost = (req, res) => {
  const { id } = req.params;
  const { body } = req;
  logger.info(`Update post requested: ${id}`, body);
  
  res.status(200).json({
    message: `Post with ID ${id} updated successfully`,
    data: body,
    timestamp: new Date().toISOString()
  });
};

const deletePost = (req, res) => {
  const { id } = req.params;
  logger.info(`Delete post requested: ${id}`);
  
  res.status(200).json({
    message: `Post with ID ${id} deleted successfully`,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost
};