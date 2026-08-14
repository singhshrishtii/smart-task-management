import { useEffect, useState } from 'react';
import './App.css';
import { api } from './services/api';

type TaskStatus = 'pending' | 'in-progress' | 'completed';
type TaskPriority = 'low' | 'medium' | 'high';

interface User {
  id: string;
  name: string;
  email: string;
}

interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

interface TaskForm {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
}

type AssistantRole = 'user' | 'assistant';

interface AssistantMessage {
  role: AssistantRole;
  text: string;
}

const apiBase = import.meta.env.VITE_API_URL || '/api';

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [token, setToken] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [taskForm, setTaskForm] = useState<TaskForm>({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    status: 'pending',
  });
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [activeView, setActiveView] = useState<'tasks' | 'assistant'>('tasks');
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState('');
  const statusOptions: TaskStatus[] = ['pending', 'in-progress', 'completed'];

  const getNextStatus = (status: TaskStatus) => {
    const currentIndex = statusOptions.indexOf(status);
    return statusOptions[(currentIndex + 1) % statusOptions.length];
  };

  const getStatusLabel = (status: TaskStatus) => {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'in-progress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      fetchTasks(savedToken);
    }
  }, []);

  const authHeaders = (overrideToken?: string) => {
    const authToken = overrideToken ?? token;
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    };
  };

  const resetTaskForm = () => {
    setTaskForm({
      title: '',
      description: '',
      priority: 'medium',
      dueDate: '',
      status: 'pending',
    });
    setEditingTaskId(null);
  };

  const setAuthState = (authToken: string, authUser: User) => {
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(authUser));
    setToken(authToken);
    setUser(authUser);
  };

  const clearAuthState = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setTasks([]);
    resetTaskForm();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const payload = isLogin
      ? { email, password }
      : { name, email, password };

    try {
      const response = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to authenticate');
        return;
      }

      setAuthState(data.token, data.user);
      setName('');
      setPassword('');
      setEmail('');
      fetchTasks(data.token);
    } catch (fetchError) {
      console.error(fetchError);
      setError('Cannot connect to server');
    }
  };

  const fetchTasks = async (authToken?: string) => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${apiBase}/tasks`, {
        headers: authHeaders(authToken),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          clearAuthState();
        }
        setError(data.message || 'Unable to load tasks');
        setTasks([]);
        setLoading(false);
        return;
      }

      setTasks(data.tasks || []);
    } catch (fetchError) {
      console.error(fetchError);
      setError('Cannot reach backend');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!taskForm.title.trim()) {
      setError('Task title is required');
      return;
    }

    try {
      const method = editingTaskId ? 'PUT' : 'POST';
      const url = editingTaskId
        ? `${apiBase}/tasks/${editingTaskId}`
        : `${apiBase}/tasks`;

      const response = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(taskForm),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to save task');
        return;
      }

      if (editingTaskId) {
        setTasks((prev) =>
          prev.map((task) =>
            task._id === editingTaskId ? data.task : task
          )
        );
      } else {
        setTasks((prev) => [data.task, ...prev]);
      }

      resetTaskForm();
    } catch (fetchError) {
      console.error(fetchError);
      setError('Unable to save task');
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      status: task.status,
    });
  };

  const handleDeleteTask = async (id: string) => {
    setError('');

    try {
      const response = await fetch(`${apiBase}/tasks/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to delete task');
        return;
      }

      setTasks((prev) => prev.filter((task) => task._id !== id));
    } catch (fetchError) {
      console.error(fetchError);
      setError('Unable to delete task');
    }
  };

  const handleAssistantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!assistantInput.trim()) {
      return;
    }

    const message = assistantInput.trim();
    const userMessage: AssistantMessage = {
      role: 'user',
      text: message,
    };

    setAssistantMessages((prev) => [...prev, userMessage]);
    setAssistantInput('');
    setAssistantLoading(true);
    setAssistantError('');

    try {
      const response = await fetch(`${apiBase}/assistant`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          clearAuthState();
        }
        setAssistantError(data.message || 'Unable to contact AI assistant');
        return;
      }

      const assistantMessage: AssistantMessage = {
        role: 'assistant',
        text: data.answer || 'I could not generate a response.',
      };

      setAssistantMessages((prev) => [...prev, assistantMessage]);

      if (data.task) {
        setTasks((prev) => {
          const existing = prev.find((task) => task._id === data.task._id);
          if (existing) {
            return prev.map((task) =>
              task._id === data.task._id ? data.task : task
            );
          }
          return [data.task, ...prev];
        });
      }

      if (data.deletedTaskId) {
        setTasks((prev) => prev.filter((task) => task._id !== data.deletedTaskId));
      }
    } catch (fetchError) {
      console.error(fetchError);
      setAssistantError('Unable to contact AI assistant');
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const nextStatus = getNextStatus(task.status);
    setError('');

    try {
      const response = await fetch(`${apiBase}/tasks/${task._id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to update task status');
        return;
      }

      setTasks((prev) =>
        prev.map((item) =>
          item._id === task._id ? data.task : item
        )
      );
    } catch (fetchError) {
      console.error(fetchError);
      setError('Unable to update status');
    }
  };

  const stats = {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    inProgress: tasks.filter((task) => task.status === 'in-progress').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesQuery =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || task.status === statusFilter;
    const matchesPriority =
      priorityFilter === 'all' || task.priority === priorityFilter;

    return matchesQuery && matchesStatus && matchesPriority;
  });

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (!token || !user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Smart Task Management</h1>

          <p className="subtitle">
            Manage your tasks smarter and faster.
          </p>

          <div className="auth-tabs">
            <button
              className={isLogin ? 'active' : ''}
              onClick={() => setIsLogin(true)}
            >
              Login
            </button>

            <button
              className={!isLogin ? 'active' : ''}
              onClick={() => setIsLogin(false)}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit}>
            {!isLogin && (
              <div className="input-group">
                <label>Name</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="input-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="form-error">{error}</p>}

            <button type="submit" className="submit-btn">
              {isLogin ? 'Login' : 'Create Account'}
            </button>
          </form>

          <p className="switch-text">
            {isLogin
              ? "Don't have an account?"
              : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? 'Register' : 'Login'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-card">
        <div className="top-bar">
          <div>
            <h1>Welcome, {user.name}</h1>
            <p className="subtitle small">
              Manage your tasks and stay focused.
            </p>
          </div>

          <button className="logout-btn" onClick={clearAuthState}>
            Logout
          </button>
        </div>

        <div className="page-nav">
          <button
            className={activeView === 'tasks' ? 'active-tab' : ''}
            onClick={() => setActiveView('tasks')}
          >
            Task Dashboard
          </button>
          <button
            className={activeView === 'assistant' ? 'active-tab' : ''}
            onClick={() => setActiveView('assistant')}
          >
            AI Assistant
          </button>
        </div>

        <div className="dashboard-grid">
          {activeView === 'tasks' ? (
            <>
              <div className="task-panel">
                <div className="task-panel-header">
                  <h2>{editingTaskId ? 'Edit Task' : 'Add Task'}</h2>
                  <p>
                    Keep your list organized with due dates,
                    priorities and quick updates.
                  </p>
                </div>

                <form className="task-form" onSubmit={handleTaskSubmit}>
                  <div className="input-group">
                    <label>Task title</label>
                    <input
                      type="text"
                      placeholder="Enter a title"
                      value={taskForm.title}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          title: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label>Description</label>
                    <textarea
                      rows={4}
                      placeholder="Describe the task"
                      value={taskForm.description}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-row">
                    <div className="input-group">
                      <label>Priority</label>
                      <select
                        value={taskForm.priority}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
                            priority: e.target.value as TaskPriority,
                          })
                        }
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>

                    <div className="input-group">
                      <label>Status</label>
                      <select
                        value={taskForm.status}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
                            status: e.target.value as TaskStatus,
                          })
                        }
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>

                    <div className="input-group">
                      <label>Due date</label>
                      <input
                        type="date"
                        value={taskForm.dueDate}
                        onChange={(e) =>
                          setTaskForm({
                            ...taskForm,
                            dueDate: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-row spaced">
                    <button type="submit" className="submit-btn">
                      {editingTaskId ? 'Update Task' : 'Add Task'}
                    </button>

                    {editingTaskId && (
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={resetTaskForm}
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {error && <p className="form-error">{error}</p>}
                </form>
              </div>

              <div className="task-panel task-list-panel">
                <div className="task-panel-header space-between">
                  <div>
                    <h2>My Tasks</h2>
                    <p>{stats.total} tasks total</p>
                  </div>

                  <button
                    className="refresh-btn"
                    onClick={() => fetchTasks()}
                  >
                    Refresh
                  </button>
                </div>

                <div className="task-stats-row">
                  <div className="stat-card">
                    <span>Total</span>
                    <strong>{stats.total}</strong>
                  </div>
                  <div className="stat-card">
                    <span>Pending</span>
                    <strong>{stats.pending}</strong>
                  </div>
                  <div className="stat-card">
                    <span>In Progress</span>
                    <strong>{stats.inProgress}</strong>
                  </div>
                  <div className="stat-card">
                    <span>Completed</span>
                    <strong>{stats.completed}</strong>
                  </div>
                </div>

                <div className="task-filters">
                  <input
                    type="text"
                    placeholder="Search tasks"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />

                  <div className="filter-row">
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as 'all' | TaskStatus
                        )
                      }
                    >
                      <option value="all">All statuses</option>
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    <select
                      value={priorityFilter}
                      onChange={(e) =>
                        setPriorityFilter(
                          e.target.value as 'all' | TaskPriority
                        )
                      }
                    >
                      <option value="all">All priorities</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <div className="empty-state">Loading tasks...</div>
                ) : filteredTasks.length === 0 ? (
                  <div className="empty-state">
                    {tasks.length === 0
                      ? 'No tasks yet. Add one to get started.'
                      : 'No tasks match your filters.'}
                  </div>
                ) : (
                  <ul className="task-list">
                    {filteredTasks.map((task) => (
                      <li
                        key={task._id}
                        className={`task-item ${task.status.replace(' ', '-')}`}
                      >
                        <div className="task-main">
                          <div className="task-top">
                            <h3>{task.title}</h3>
                            <div className="tag-row">
                              <span className={`tag ${task.priority}`}>
                                {task.priority}
                              </span>
                              <span className={`status-pill ${task.status.replace(' ', '-')}`}>
                                {getStatusLabel(task.status)}
                              </span>
                            </div>
                          </div>

                          <p className="task-desc">
                            {task.description || 'No description'}
                          </p>

                          <div className="task-meta">
                            <span>
                              Due {formatDate(task.dueDate)}
                            </span>
                            <span>
                              Created{' '}
                              {new Date(task.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="task-actions">
                          <button
                            className="small-btn"
                            onClick={() => handleToggleStatus(task)}
                          >
                            Mark {getStatusLabel(getNextStatus(task.status))}
                          </button>

                          <button
                            className="small-btn"
                            onClick={() => handleEditTask(task)}
                          >
                            Edit
                          </button>

                          <button
                            className="small-btn danger"
                            onClick={() => handleDeleteTask(task._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="assistant-panel">
              <div className="task-panel-header">
                <h2>AI Assistant</h2>
                <p>
                  Ask the assistant for task help, like creating tasks,
                  finding overdue items, or updating task status.
                </p>
              </div>

              <div className="assistant-card">
                <div className="chat-messages">
                  {assistantMessages.length === 0 ? (
                    <div className="empty-state">
                      Start by asking something like:
                      <br />
                      <strong>
                        "Show my pending tasks" or "Create a task for
                        tomorrow"
                      </strong>
                    </div>
                  ) : (
                    assistantMessages.map((message, index) => (
                      <div
                        key={index}
                        className={`chat-message ${message.role}`}
                      >
                        <div className="message-label">
                          {message.role === 'user'
                            ? 'You'
                            : 'AI Assistant'}
                        </div>
                        <div className="message-text">
                          {message.text}
                        </div>
                      </div>
                    ))
                  )}

                  {assistantLoading && (
                    <div className="assistant-loading">
                      AI assistant is thinking...
                    </div>
                  )}
                </div>

                {assistantError && (
                  <p className="form-error">{assistantError}</p>
                )}

                <form
                  className="assistant-form"
                  onSubmit={handleAssistantSubmit}
                >
                  <input
                    type="text"
                    value={assistantInput}
                    onChange={(e) => setAssistantInput(e.target.value)}
                    placeholder="Ask the assistant about your tasks"
                    disabled={assistantLoading}
                  />
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={assistantLoading}
                  >
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
