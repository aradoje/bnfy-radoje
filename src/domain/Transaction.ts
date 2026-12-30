export const AccountType = {
  Checking: 'checking',
  Savings: 'savings',
} as const;

export type AccountType = (typeof AccountType)[keyof typeof AccountType];

export interface Transaction {
  id: string;
  accountId: string;
  accountType: AccountType;
  amountCents: number;
  date: Date;
  merchantCategoryCode: string;
}
