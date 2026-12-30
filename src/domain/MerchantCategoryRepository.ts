import type { MerchantCategory } from './MerchantCategory.js';

export interface MerchantCategoryRepository {
  /** Upserts by code; codes the bank removed stay, because stored transactions may still use them. */
  save(categories: MerchantCategory[]): Promise<void>;

  findAll(): Promise<MerchantCategory[]>;
}
