import { jobs } from './smart36.js';
self.onmessage = ({ data: { job, args } }) => {
  try {
    self.postMessage({ result: jobs[job](...args) });
  } catch {
    self.postMessage({ error: true });
  }
};
