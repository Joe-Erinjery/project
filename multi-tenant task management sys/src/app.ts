import express from 'express';
import helmet from 'helmet';
import { tenantMiddleware } from './middleware/tenant';
import { authMiddleware } from './middleware/auth';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import taskRoutes from './routes/tasks';
import tenantRoutes from './routes/tenants';

const app = express();

app.use(helmet());
app.use(express.json());

app.use('/auth', authRoutes);
app.use(tenantMiddleware);
app.use('/users', authMiddleware, userRoutes);
app.use('/tasks', authMiddleware, taskRoutes);
app.use('/tenants', authMiddleware, tenantRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

export default app;
