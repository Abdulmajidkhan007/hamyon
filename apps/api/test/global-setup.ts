import { execSync } from 'node:child_process';
import './setup-env.js';

/** e2e fayllaridan oldin bir marta: test bazasiga migratsiyalarni qo'llaydi. */
export default function setup(): void {
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
