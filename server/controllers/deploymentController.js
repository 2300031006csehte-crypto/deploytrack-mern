const mongoose = require('mongoose');
const Deployment = require('../models/Deployment');
const Project = require('../models/Project');

// @desc    Get deployments with optional filters (project, environment, status)
// @route   GET /api/deployments
// @access  Private
const getDeployments = async (req, res, next) => {
  try {
    const { project, environment, status } = req.query;

    const userProjects = await Project.find({ owner: req.user._id }).select('_id');
    const userProjectIds = userProjects.map((p) => p._id);

    const filter = {};

    if (project) {
      if (!mongoose.Types.ObjectId.isValid(project)) {
        res.status(400);
        return next(new Error('Invalid project ID filter'));
      }

      const ownsProject = userProjectIds.some(
        (id) => id.toString() === project.toString()
      );

      if (!ownsProject) {
        return res.status(200).json([]);
      }

      filter.project = project;
    } else {
      filter.project = { $in: userProjectIds };
    }

    if (environment) {
      filter.environment = environment;
    }

    if (status) {
      filter.status = status;
    }

    const deployments = await Deployment.find(filter)
      .populate('project', 'name')
      .populate('deployedBy', 'name')
      .sort({ createdAt: -1 });

    return res.status(200).json(deployments);
  } catch (error) {
    return next(error);
  }
};

// @desc    Get deployment & project summary stats for logged-in user
// @route   GET /api/deployments/stats
// @access  Private
const getDeploymentStats = async (req, res, next) => {
  try {
    const userProjects = await Project.find({ owner: req.user._id }).select('_id');
    const userProjectIds = userProjects.map((p) => p._id);

    const statusCounts = await Deployment.aggregate([
      {
        $match: {
          project: { $in: userProjectIds },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    let success = 0;
    let failed = 0;
    let inProgress = 0;

    for (const item of statusCounts) {
      if (item._id === 'Success') success = item.count;
      else if (item._id === 'Failed') failed = item.count;
      else if (item._id === 'In Progress') inProgress = item.count;
    }

    const totalDeployments = success + failed + inProgress;

    return res.status(200).json({
      totalProjects: userProjectIds.length,
      totalDeployments,
      success,
      failed,
      inProgress,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Create a new deployment
// @route   POST /api/deployments
// @access  Private
const createDeployment = async (req, res, next) => {
  try {
    const { project, version, environment, status, issue, resolution } = req.body;

    if (!project || !version || !environment) {
      res.status(400);
      return next(new Error('Project, version, and environment are required'));
    }

    const existingProject = await Project.findById(project);

    if (!existingProject) {
      res.status(404);
      return next(new Error('Project not found'));
    }

    if (existingProject.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(
        new Error('Not authorized to create deployments for this project')
      );
    }

    const deployment = await Deployment.create({
      project,
      version,
      environment,
      ...(status !== undefined && { status }),
      issue,
      resolution,
      deployedBy: req.user._id,
    });

    await deployment.populate('project', 'name');
    await deployment.populate('deployedBy', 'name');

    return res.status(201).json(deployment);
  } catch (error) {
    return next(error);
  }
};

// @desc    Update a deployment
// @route   PUT /api/deployments/:id
// @access  Private
const updateDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findById(req.params.id);

    if (!deployment) {
      res.status(404);
      return next(new Error('Deployment not found'));
    }

    const currentProject = await Project.findById(deployment.project);
    if (
      !currentProject ||
      currentProject.owner.toString() !== req.user._id.toString()
    ) {
      res.status(403);
      return next(new Error('Not authorized to update this deployment'));
    }

    const { project, version, environment, status, issue, resolution } = req.body;

    if (project !== undefined && project.toString() !== deployment.project.toString()) {
      const targetProject = await Project.findById(project);
      if (!targetProject) {
        res.status(404);
        return next(new Error('Target project not found'));
      }
      if (targetProject.owner.toString() !== req.user._id.toString()) {
        res.status(403);
        return next(new Error('Not authorized to move deployment to this project'));
      }
      deployment.project = project;
    }

    if (version !== undefined) deployment.version = version;
    if (environment !== undefined) deployment.environment = environment;
    if (status !== undefined) deployment.status = status;
    if (issue !== undefined) deployment.issue = issue;
    if (resolution !== undefined) deployment.resolution = resolution;

    const updatedDeployment = await deployment.save();
    await updatedDeployment.populate('project', 'name');
    await updatedDeployment.populate('deployedBy', 'name');

    return res.status(200).json(updatedDeployment);
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a deployment
// @route   DELETE /api/deployments/:id
// @access  Private
const deleteDeployment = async (req, res, next) => {
  try {
    const deployment = await Deployment.findById(req.params.id);

    if (!deployment) {
      res.status(404);
      return next(new Error('Deployment not found'));
    }

    const project = await Project.findById(deployment.project);
    if (!project || project.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to delete this deployment'));
    }

    await deployment.deleteOne();

    return res.status(200).json({
      message: 'Deployment deleted successfully',
      id: deployment._id,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDeployments,
  getDeploymentStats,
  createDeployment,
  updateDeployment,
  deleteDeployment,
};
