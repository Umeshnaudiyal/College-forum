export const getDateRange = () => {
  const today8AM = new Date();
  today8AM.setHours(8, 0, 0, 0);

  const yesterday8AM = new Date(today8AM);
  yesterday8AM.setDate(today8AM.getDate() - 1);

  return { start: yesterday8AM, end: today8AM };
};

export const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return { start, end };
};
