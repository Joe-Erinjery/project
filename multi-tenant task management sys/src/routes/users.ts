import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../lib/prisma';
import { requireRole } from '../middleware/rbac';

const router = Router();

router.get('/', requireRole(['owner', 'admin']), async (req, res) => {
  const users = await prisma.user.findMany({
    where: { tenantId: req.tenantId },
    select: { id: true, email: true, name: true, role: true },
  });
  res.json(users);
});

router.post('/', requireRole(['owner', 'admin']), async (req, res) => {
  const { email, name, password, role } = req.body;
  if (!email || !name || !password || !role) {
    return res.status(400).json({ error: 'email, name, password, and role are required' });
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return res.status(409).json({ error: 'User already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role,
      tenantId: req.tenantId!,
    },
  });
  res.status(201).json({ id: user.id, email: user.email, name: user.name, role: user.role });
});

router.get('/me', async (req, res) => {
  res.json(req.user);
});

router.patch('/:id', requireRole(['owner', 'admin']), async (req, res) => {
  const { id } = req.params;
  const { name, role } = req.body;

  const update = await prisma.user.updateMany({
    where: { id, tenantId: req.tenantId },
    data: { name, role },
  });

  if (update.count === 0) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ message: 'User updated' });
});

router.delete('/:id', requireRole(['owner']), async (req, res) => {
  const { id } = req.params;
  const deleted = await prisma.user.deleteMany({ where: { id, tenantId: req.tenantId } });
  if (deleted.count === 0) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ message: 'User removed' });
});

export default router;
