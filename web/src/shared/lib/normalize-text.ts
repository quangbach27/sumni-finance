/** "Á Châu" -> "a chau", so searching works with or without diacritics. */
export const normalizeText = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
