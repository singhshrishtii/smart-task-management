import { Response } from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task';
import { AuthRequest } from '../middleware/authMiddleware';

const validStatuses = ['pending', 'in-progress', 'completed'];
const validPriorities = ['low', 'medium', 'high'];

export const createTask = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        message: 'Title is required',
      });
    }

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid task status',
      });
    }

    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({
        message: 'Invalid task priority',
      });
    }

    let dueDateValue: Date | undefined;
    if (dueDate) {
      const parsedDate = new Date(dueDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: 'Invalid due date',
        });
      }
      dueDateValue = parsedDate;
    }

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || '',
      status: validStatuses.includes(status) ? status : 'pending',
      priority: validPriorities.includes(priority)
        ? priority
        : 'medium',
      dueDate: dueDateValue,
      user: req.user?.userId,
    });

    return res.status(201).json({
      message: 'Task created',
      task,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const getTasks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const tasks = await Task.find({
      user: req.user?.userId,
    }).sort({ dueDate: 1, createdAt: -1 });

    return res.status(200).json({
      tasks,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const getTaskById = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      });
    }

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user?.userId,
    });

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    return res.status(200).json({
      task,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const updateTask = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      });
    }

    const { title, description, status, priority, dueDate } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user?.userId,
    });

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    if (title !== undefined) {
      if (!title || typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          message: 'Title is required',
        });
      }
      task.title = title.trim();
    }

    if (description !== undefined) {
      task.description = description.trim();
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid task status',
        });
      }
      task.status = status;
    }

    if (priority !== undefined) {
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({
          message: 'Invalid task priority',
        });
      }
      task.priority = priority;
    }

    if (dueDate !== undefined) {
      if (dueDate) {
        const parsedDate = new Date(dueDate);
        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            message: 'Invalid due date',
          });
        }
        task.dueDate = parsedDate;
      } else {
        task.dueDate = undefined;
      }
    }

    await task.save();

    return res.status(200).json({
      message: 'Task updated',
      task,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const deleteTask = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user?.userId,
    });

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    return res.status(200).json({
      message: 'Task deleted',
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const updateTaskStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      });
    }

    const { status } = req.body;

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Invalid task status',
      });
    }

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user?.userId,
    });

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    task.status = status;
    await task.save();

    return res.status(200).json({
      message: 'Task status updated',
      task,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: 'Server error',
    });
  }
};
