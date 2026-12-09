const formatter = new Intl.NumberFormat('vi-VN'); // 15000000 -> "15.000.000"

export const formatNumber = (value: number) => formatter.format(value);

export const formatVnd = (value: number) => `${formatter.format(value)} đ`;
