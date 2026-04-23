import prisma from '../src/lib/prisma';
import { hashPassword } from '../src/lib/security';

async function main() {
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Acme Corporation',
      users: {
        create: [
          {
            email: 'owner@acme.local',
            name: 'Tenant Owner',
            passwordHash: await hashPassword('OwnerPass123!'),
            role: 'owner',
          },
          {
            email: 'admin@acme.local',
            name: 'Tenant Admin',
            passwordHash: await hashPassword('AdminPass123!'),
            role: 'admin',
          },
          {
            email: 'member@acme.local',
            name: 'Tenant Member',
            passwordHash: await hashPassword('MemberPass123!'),
            role: 'member',
          },
        ],
      },
      projects: {
        create: [
          {
            name: 'Platform Launch',
            description: 'Tasks for the launch sprint',
            tasks: {
              create: [
                {
                  title: 'Design task board',
                  description: 'Create a working task board with statuses and assignee',
                  status: 'todo',
                },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('Seed completed for tenant:', tenant.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
