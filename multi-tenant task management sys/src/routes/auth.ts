import { Router } from 'express';
import prisma from '../lib/prisma';
import { hashPassword, verifyPassword, signToken } from '../lib/security';

const router = Router();

router.post('/register', async (req, res) => {
  const { tenantName, email, name, password } = req.body;
  if (!tenantName || !email || !name || !password) {
    return res.status(400).json({ error: 'tenantName, email, name and password are required' });
  }

  const tenant = await prisma.tenant.create({ data: { name: tenantName } });
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role: 'owner',
      tenantId: tenant.id,
    },
  });

  const token = signToken({ id: user.id, email: user.email, tenantId: tenant.id, role: user.role });
  res.status(201).json({ tenantId: tenant.id, user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
});

router.post('/login', async (req, res) => {
  const tenantId = req.header('x-tenant-id');
  const { email, password } = req.body;
  if (!tenantId || !email || !password) {
    return res.status(400).json({ error: 'x-tenant-id header, email, and password are required' });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.tenantId !== tenantId) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = signToken({ id: user.id, email: user.email, tenantId: tenantId, role: user.role });
  res.json({ token });
});

export default router;
