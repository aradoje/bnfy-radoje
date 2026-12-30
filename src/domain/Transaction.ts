export interface Transaction {
  id: string;
  accountId: string;
  amountCents: number;
  currency: string;
  date: Date;
  description: string;
  merchantCategoryCode: string;
  merchantName: string;
  type: 'debit' | 'credit';
}
