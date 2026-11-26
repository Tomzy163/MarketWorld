export function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export const appDefaults = {
  appName: 'MarketWorld',
  apiPrefix: '/api/v1',
};
