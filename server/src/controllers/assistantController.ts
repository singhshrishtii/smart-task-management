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

  // NOTE: order matters here. "summariseDay" and "listByStatus" (completed)
  // must be checked BEFORE the generic "complete/done/finish" check below,
  // otherwise "show me completed tasks" gets misread as "mark task done".
  if (
    normalized.includes('summarise my day') ||
    normalized.includes('summarize my day') ||
    normalized.includes('summary of my day') ||
    normalized.includes('show me summary') ||
    normalized.includes('show my summary')
  ) {
    return 'summariseDay';
  }

  if (
    normalized.includes('show') &&
    (normalized.includes('pending') ||
      normalized.includes('in-progress') ||
      normalized.includes('in progress') ||
      normalized.includes('completed'))
  ) {
    return 'listByStatus';
  }

  if (normalized.includes('create') || normalized.includes('add')) {
    return 'create';
  }
  if (
    normalized.includes('complete') ||
    normalized.includes('completed') ||
    normalized.includes('done') ||
    normalized.includes('finish')
  ) {
    return 'updateStatus';
  }
  if (normalized.includes('delete') || normalized.includes('remove')) {
    return 'delete';
  }
  if (normalized.includes('overdue') || normalized.includes('due')) {
    return 'listOverdue';
  }
  if (
    normalized.includes('pending') ||
    normalized.includes('in-progress') ||
    normalized.includes('completed')
  ) {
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
  const normalized = text.toLowerCase();
  const now = new Date();

  // Explicit ISO date: YYYY-MM-DD
  const isoDatePattern = /\b(\d{4}-\d{2}-\d{2})\b/;
  const isoMatch = text.match(isoDatePattern);

  if (isoMatch) {
    return isoMatch[1];
  }

  // Today
  if (normalized.includes('today')) {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // Tomorrow
  if (normalized.includes('tomorrow')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  return undefined;
};

const parseTaskStatus = (text: string) => {
  const normalized = text.toLowerCase();

  if (normalized.includes('pending')) return 'pending';
  if (
    normalized.includes('in-progress') ||
    normalized.includes('in progress')
  ) {
    return 'in-progress';
  }

  if (
    normalized.includes('completed') ||
    normalized.includes('complete') ||
    normalized.includes('done') ||
    normalized.includes('finished')
  ) {
    return 'completed';
  }

  return undefined;
};

const parsePriority = (text: string) => {
  const normalized = text.toLowerCase();

  if (normalized.includes('high priority') || normalized.includes('high')) {
    return 'high';
  }

  if (
    normalized.includes('medium priority') ||
    normalized.includes('medium')
  ) {
    return 'medium';
  }

  if (normalized.includes('low priority') || normalized.includes('low')) {
    return 'low';
  }

  return undefined;
};

const extractTaskTitle = (message: string) => {
  let title = message.trim();

  // Remove command words
  title = title.replace(
    /\b(create|add|make|new)\b/gi,
    ' '
  );

  title = title.replace(
    /\b(a|an|the|task|to|please)\b/gi,
    ' '
  );

  // Remove date-related words
  title = title.replace(
    /\b(today|tomorrow|this day|due|by)\b/gi,
    ' '
  );

  // Remove priority/status words
  title = title.replace(
    /\b(high|medium|low|priority|pending|in-progress|in progress|completed|complete|done|finished)\b/gi,
    ' '
  );

  // Clean common conversational phrases
  title = title.replace(
    /\b(so that i have|so i have|i have|i need|that i have)\b/gi,
    ' '
  );

  // Remove filler words
  title = title.replace(
    /\b(for|with)\b/gi,
    ' '
  );

  // Clean extra spaces and punctuation
  title = title
    .replace(/[.,!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title) {
    return 'New task from assistant';
  }

  // Capitalize first letter
  return title.charAt(0).toUpperCase() + title.slice(1);
};

const extractTaskDescription = (message: string) => {
  let description = message.trim();

  description = description.replace(
    /\b(create|add|make|new)\b/gi,
    ' '
  );

  description = description.replace(
    /\s+/g,
    ' '
  ).trim();

  return description;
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

      const titleValue = extractTaskTitle(message);
      const description = extractTaskDescription(message);

      const task = await Task.create({
        title: titleValue,
        description,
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
    } else if (intent === 'summariseDay') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      const tasks = await Task.find({
        user: userId,
        createdAt: { $gte: start, $lte: end },
      }).sort({ createdAt: 1 });

      if (tasks.length === 0) {
        assistantText = "You don't have any tasks created today.";
      } else {
        const taskData = tasks.map((task) => ({
          title: task.title,
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate
            ? new Date(task.dueDate).toLocaleDateString()
            : 'No due date',
        }));

        const summaryMessages: Array<{
          role: 'system' | 'user';
          content: string;
        }> = [
          {
            role: 'system',
            content:
              'You are a helpful task management assistant. Summarise the user’s day based only on the tasks provided. Mention completed, pending, and in-progress tasks, and highlight high-priority tasks. Keep the response concise and useful.',
          },
          {
            role: 'user',
            content: `Here are my tasks for today:\n${JSON.stringify(taskData, null, 2)}`,
          },
        ];

        assistantText = await callAI(summaryMessages);
      }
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