const PALETTE = [
  'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
  'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
];

/** From the uuid's random tail, so a member or group keeps its color on every page and filter. */
export const getUuidColor = (uuid: string) =>
  PALETTE[parseInt(uuid.slice(-4), 16) % PALETTE.length];
