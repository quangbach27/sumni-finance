/** Dates are shown in Vietnam time, whatever the browser's timezone. */
export const APP_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: APP_TIME_ZONE,
});

const dayMonthFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: 'numeric',
  month: 'numeric',
  timeZone: APP_TIME_ZONE,
});

/** An instant as its day in Vietnam: "31/12/2026". */
export const formatDate = (date: Date) => dateFormatter.format(date);

/** An instant as its day in Vietnam: "1/11". */
export const formatDayMonth = (date: Date) => dayMonthFormatter.format(date);

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: APP_TIME_ZONE,
});

const getDateTimeParts = (date: Date) =>
  Object.fromEntries(dateTimeFormatter.formatToParts(date).map(({ type, value }) => [type, value]));

/** An instant in Vietnam time: "31/12/2026 17:12". */
export const formatDateTime = (date: Date) => {
  const parts = getDateTimeParts(date);

  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
};

/** An instant in Vietnam time, without the year: "31/12 · 17:12". */
export const formatDayMonthTime = (date: Date) => {
  const parts = getDateTimeParts(date);

  return `${parts.day}/${parts.month} · ${parts.hour}:${parts.minute}`;
};
