import { routes } from './routes.js';
self.onmessage = ({ data: { years, config } }) => self.postMessage(years.map((year) => routes(year, config)));
