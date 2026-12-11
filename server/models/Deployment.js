const mongoose = require('mongoose');

const deploymentSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Please specify a project'],
    },
    version: {
      type: String,
      required: [true, 'Please provide a deployment version'],
      trim: true,
    },
    environment: {
      type: String,
      enum: ['Development', 'Testing', 'Production'],
      required: [true, 'Please specify an environment'],
    },
    status: {
      type: String,
      enum: ['Success', 'Failed', 'In Progress'],
      default: 'In Progress',
    },
    issue: {
      type: String,
      trim: true,
      default: '',
    },
    resolution: {
      type: String,
      trim: true,
      default: '',
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Deployment', deploymentSchema);
