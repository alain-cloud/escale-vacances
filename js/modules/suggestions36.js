import { optimize } from './optimizer.js';
self.onmessage = ({ data }) => self.postMessage(optimize(data));
