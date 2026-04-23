import { Router } from 'express';
import prisma from '../lib/prisma';
import { requireRole } from '../middleware/rbac';

const router = Router();

router.get('/', async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { tenantId: req.tenantId },
    include: {
      assignee: { select: { id: true, email: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });
  res.json(tasks);
});

router.post('/', async (req, res) => {
  const { title, description, projectId, assigneeId, dueDate } = req.body;
  if (!title || !projectId) {
    return res.status(400).json({ error: 'title and projectId are required' });
  }

  const project = await prisma.project.findFirst({
    where: { id: projectId, tenantId: req.tenantId },
  });
  if (!project) {
    return res.status(404).json({ error: 'Project not found for this tenant' });
  }

  if (assigneeId) {
    const assignee = await prisma.user.findFirst({ where: { id: assigneeId, tenantId: req.tenantId } });
    if (!assignee) {
      return res.status(404).json({ error: 'Assignee not found for this tenant' });
    }
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      tenantId: req.tenantId!,
      projectId,
      assigneeId,
      dueDate: dueDate ? new Date(dueDate) : undefined,
    },
  });
  res.status(201).json(task);
});

router.get('/:id', async (req, res) => {
  const task = await prisma.task.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId },
    include: {
      assignee: { select: { id: true, email: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(task);
});

router.patch('/:id', async (req, res) => {
  const { title, description, status, assigneeId, dueDate } = req.body;
  const updateData: any = {};

  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (status !== undefined) updateData.status = status;
  if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
  if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;

  if (assigneeId) {
    const assignee = await prisma.user.findFirst({ where: { id: assigneeId, tenantId: req.tenantId } });
    if (!assignee) {
      return res.status(404).json({ error: 'Assignee not found for this tenant' });
    }
  }

  const updated = await prisma.task.updateMany({
    where: { id: req.params.id, tenantId: req.tenantId },
    data: updateData,
  });
  if (updated.count === 0) {
    return res.status(404).json({ error: 'Task not found or no permission' });
  }
  res.json({ message: 'Task updated' });
});

router.delete('/:id', requireRole(['owner', 'admin']), async (req, res) => {
  const deleted = await prisma.task.deleteMany({ where: { id: req.params.id, tenantId: req.tenantId } });
  if (deleted.count === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json({ message: 'Task deleted' });
});

export default router;
