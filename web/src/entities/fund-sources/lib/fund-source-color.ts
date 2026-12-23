// Fund sources have no stored color, so a period's sources are colored by position.
const palette = ['bg-teal-700', 'bg-lime-700', 'bg-amber-700', 'bg-pink-700', 'bg-blue-700'];

export const getFundSourceColor = (index: number) => palette[index % palette.length];
