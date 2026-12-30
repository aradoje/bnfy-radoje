export const MerchantCategoryGroup = {
  Essential: 'essential',
  Discretionary: 'discretionary',
  HighRisk: 'high_risk',
  Savings: 'savings',
  Cash: 'cash',
  Income: 'income',
  Fees: 'fees',
} as const;

export type MerchantCategoryGroup =
  (typeof MerchantCategoryGroup)[keyof typeof MerchantCategoryGroup];

export interface MerchantCategory {
  code: string;
  group: MerchantCategoryGroup;
}

export function codesInGroup(
  categories: MerchantCategory[],
  group: MerchantCategoryGroup,
): Set<string> {
  return new Set(categories.filter((category) => category.group === group).map(({ code }) => code));
}
