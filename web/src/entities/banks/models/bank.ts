export type Bank = {
  bin: string;
  code: string;
  shortName: string;
  name: string;
  swiftCode: string | null;
  transferSupported: boolean;
  logos: {
    rectangle: { png: string | null; svg: string | null };
    circle: { png: string | null; svg: string | null };
  };
};
