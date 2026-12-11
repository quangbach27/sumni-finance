const formatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export const formatDate = (date: Date) => formatter.format(date); // "31/12/2026"

export const formatDayMonth = (date: Date) => `${date.getDate()}/${date.getMonth() + 1}`; // "1/11"
