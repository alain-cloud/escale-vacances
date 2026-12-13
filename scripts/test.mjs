import {tests} from '../js/tests.js';

const results = await tests();
for (const result of results) {
  console.log(result.ok ? '✓ '+result.name : '✗ '+result.name+' — '+result.error);
}
process.exitCode = results.some(result => !result.ok) ? 1 : 0;
