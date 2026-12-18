import { windows } from './compass.js';
self.onmessage = ({ data }) => self.postMessage(windows(...data));
