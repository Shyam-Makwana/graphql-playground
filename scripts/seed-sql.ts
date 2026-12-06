import { seedSql } from '../worker/seed-data.ts';

console.log(seedSql().join('\n'));
