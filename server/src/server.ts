import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/database';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/authRoutes';
import taskRoutes from './routes/taskRoutes';
import assistantRoutes from './routes/assistantRoutes';

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:5176',
      'http://localhost:5177',
      'https://smart-task-frontend-4kfe.onrender.com',
    ],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectDB();

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Server is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/assistant', assistantRoutes);

{
  const staticPath = path.join(__dirname, '../../client/dist');
  if (fs.existsSync(staticPath)) {
    app.use(express.static(staticPath));
    app.use((req, res) => {
      res.sendFile(path.join(staticPath, 'index.html'));
    });
  }
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});