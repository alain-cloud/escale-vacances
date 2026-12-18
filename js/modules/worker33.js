import { audit, rank, wallet, voucherBalance } from './planner33.js';
import { today, add } from './dates.js';
self.onmessage = ({ data: { plan, config, background } }) => {
  const review = audit(plan);
  if (background) {
    const cutoff = add(today(), 90);
    const vouchers = background.vouchers.filter((x) => x.until <= cutoff && voucherBalance(x) > 0).length;
    const risks = wallet({ ...plan, kit: { journals: background.journals } }).filter(
      (x) => x.warning && x.remaining,
    ).length;
    self.postMessage({ review, warnings: vouchers + risks });
  } else self.postMessage({ review, choices: rank(plan, config) });
};
