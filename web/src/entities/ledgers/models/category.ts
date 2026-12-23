export type SubCategory = {
  uuid: string;
  name: string;
  description?: string;
};

export type Category = SubCategory & {
  subCategories: SubCategory[];
};
