export interface Transaction {
  id: string;
  accountId: string;
  amountCents: number;
  date: Date;
  merchantCategoryCode: string;
}
