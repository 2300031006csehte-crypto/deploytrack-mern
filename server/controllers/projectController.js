const Project = require('../models/Project');
const Deployment = require('../models/Deployment');

// @desc    Get all projects for logged-in user
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json(projects);
  } catch (error) {
    return next(error);
  }
};

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res, next) => {
  try {
    const { name, description, repoUrl } = req.body;

    if (!name || !name.trim()) {
      res.status(400);
      return next(new Error('Project name is required'));
    }

    const project = await Project.create({
      name,
      description,
      repoUrl,
      owner: req.user._id,
    });

    return res.status(201).json(project);
  } catch (error) {
    return next(error);
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private
const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404);
      return next(new Error('Project not found'));
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to update this project'));
    }

    const { name, description, repoUrl } = req.body;

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (repoUrl !== undefined) project.repoUrl = repoUrl;

    const updatedProject = await project.save();

    return res.status(200).json(updatedProject);
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a project and its deployments
// @route   DELETE /api/projects/:id
// @access  Private
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      res.status(404);
      return next(new Error('Project not found'));
    }

    if (project.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to delete this project'));
    }

    await Deployment.deleteMany({ project: project._id });
    await project.deleteOne();

    return res.status(200).json({
      message: 'Project deleted successfully',
      id: project._id,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
};
