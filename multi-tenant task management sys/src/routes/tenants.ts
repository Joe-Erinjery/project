import { Router } from 'express';
import prisma from '../lib/prisma';
import { requireRole } from '../middleware/rbac';

const router = Router();

router.get('/me', async (req, res) => {
  const tenant = await prisma.tenant.findUnique({ where: { id: req.tenantId } });
  if (!tenant) {
    return res.status(404).json({ error: 'Tenant not found' });
  }
  res.json(tenant);
});

router.get('/projects', async (req, res) => {
  const projects = await prisma.project.findMany({ where: { tenantId: req.tenantId } });
  res.json(projects);
});

router.post('/projects', requireRole(['owner', 'admin']), async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  const project = await prisma.project.create({
    data: { name, description, tenantId: req.tenantId! },
  });
  res.status(201).json(project);
});

export default router;
