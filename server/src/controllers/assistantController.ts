import { Response } from 'express';
import Task from '../models/Task';
import { AuthRequest } from '../middleware/authMiddleware';
import { callAI } from '../services/aiService';
import mongoose from 'mongoose';

const createTaskReply = (task: any) =>
  `Created task "${task.title}" with status ${task.status} and priority ${task.priority}.`;

const generateSystemPrompt = () =>
  `You are a task assistant for a task management application. The user can create, list, update, and delete tasks. Respond in plain text and do not expose internal IDs unless requested. When the user asks to perform an action, make the appropriate backend changes and then summarize the result. If the request is not task-related, provide a helpful, task-centered response.`;

const buildTaskListSummary = (tasks: any[]) => {
  if (tasks.length === 0) {
    return 'You have no tasks matching that request.';
  }

  return tasks
    .slice(0, 10)
    .map((task) => {
      const due = task.dueDate
        ? `due ${new Date(task.dueDate).toLocaleDateString()}`
        : 'no due date';
      return `- ${task.title} [${task.status}] [${task.priority}] (${due})`;
    })
    .join('\n');
};

const parseAssistantIntent = async (message: string, userId: string) => {
  const normalized = message.toLowerCase();

  if (normalized.includes('create') || normalized.includes('add')) {
    return 'create';
  }
  if (normalized.includes('complete') || normalized.includes('completed') || normalized.includes('done') || normalized.includes('finish')) {
    return 'updateStatus';
  }
  if (normalized.includes('delete') || normalized.includes('remove')) {
    return 'delete';
  }
  if (normalized.includes('overdue') || normalized.includes('due')) {
    return 'listOverdue';
  }
  if (normalized.includes('pending') || normalized.includes('in-progress') || normalized.includes('completed')) {
    return 'listByStatus';
  }
  if (normalized.includes('today') || normalized.includes("today's")) {
    return 'listToday';
  }
  if (normalized.includes('priorit') || normalized.includes('help me prioritize')) {
    return 'prioritize';
  }

  return 'chat';
};

const extractDates = (text: string) => {
  const isoDatePattern = /\b(\d{4}-\d{2}-\d{2})\b/;
  const match = text.match(isoDatePattern);
  if (match) {
    return match[1];
  }
  return undefined;
};

const parseTaskStatus = (text: string) => {
  if (text.includes('pending')) return 'pending';
  if (text.includes('in-progress') || text.includes('in progress')) return 'in-progress';
  if (text.includes('completed') || text.includes('complete') || text.includes('done') || text.includes('finished')) return 'completed';
  return undefined;
};

const parsePriority = (text: string) => {
  if (text.includes('high')) return 'high';
  if (text.includes('medium')) return 'medium';
  if (text.includes('low')) return 'low';
  return undefined;
};

export const handleAssistant = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }

    const userId = req.user?.userId;
    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const intent = await parseAssistantIntent(message, userId);
    let assistantText = '';
    let taskResponse: any = undefined;
    let deletedTaskId: string | undefined;

    if (intent === 'create') {
      const status = parseTaskStatus(message) || 'pending';
      const priority = parsePriority(message) || 'medium';
      const dueDate = extractDates(message);

      const title = message.replace(/create|add|task|to|for|tomorrow|today|this|by|due|with|high|medium|low|pending|in-progress|completed/gi, ' ').trim();
      const titleValue = title || 'New task from assistant';

      const task = await Task.create({
        title: titleValue,
        description: message,
        status,
        priority,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        user: userId,
      });

      assistantText = createTaskReply(task);
      taskResponse = task;
    } else if (intent === 'updateStatus') {
      const status = parseTaskStatus(message) || 'completed';
      const task = await Task.findOne({
        user: userId,
      }).sort({ createdAt: -1 });

      if (!task) {
        assistantText = 'I could not find a task to update.';
      } else {
        task.status = status;
        await task.save();
        assistantText = `Updated "${task.title}" to ${status}.`;
        taskResponse = task;
      }
    } else if (intent === 'delete') {
      const task = await Task.findOne({
        user: userId,
      }).sort({ createdAt: -1 });

      if (!task) {
        assistantText = 'I could not find a task to delete.';
      } else {
        deletedTaskId = task._id.toString();
        await task.deleteOne();
        assistantText = `Deleted "${task.title}".`;
      }
    } else if (intent === 'listOverdue') {
      const now = new Date();
      const tasks = await Task.find({
        user: userId,
        dueDate: { $lt: now },
        status: { $ne: 'completed' },
      }).sort({ dueDate: 1 });
      assistantText = `Here are your overdue tasks:\n${buildTaskListSummary(tasks)}`;
    } else if (intent === 'listToday') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      const tasks = await Task.find({
        user: userId,
        dueDate: { $gte: start, $lte: end },
      }).sort({ dueDate: 1 });
      assistantText = `Today's tasks:\n${buildTaskListSummary(tasks)}`;
    } else if (intent === 'listByStatus') {
      const status = parseTaskStatus(message) || 'pending';
      const tasks = await Task.find({
        user: userId,
        status,
      }).sort({ dueDate: 1, createdAt: -1 });
      assistantText = `Tasks with status ${status}:\n${buildTaskListSummary(tasks)}`;
    } else if (intent === 'prioritize') {
      const tasks = await Task.find({
        user: userId,
      }).sort({
        priority: -1,
        dueDate: 1,
      });
      assistantText = `Here are your tasks ordered by priority:\n${buildTaskListSummary(tasks)}`;
    } else {
      const messages: Array<{ role: 'system' | 'user'; content: string }> = [
        { role: 'system', content: generateSystemPrompt() },
        { role: 'user', content: message },
      ];
      assistantText = await callAI(messages);
    }

    return res.status(200).json({
      answer: assistantText,
      task: taskResponse,
      deletedTaskId,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({
      message: error.message || 'AI assistant error',
    });
  }
};
