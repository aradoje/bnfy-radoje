export type MerchantCategoryGroup =
  | 'essential'
  | 'discretionary'
  | 'high_risk'
  | 'savings'
  | 'cash'
  | 'income'
  | 'fees';

export interface MerchantCategory {
  code: string;
  group: MerchantCategoryGroup;
}
