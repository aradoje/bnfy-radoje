import type { MerchantCategory } from '../../domain/MerchantCategory.js';
import type { MerchantCategoryRepository } from '../../domain/MerchantCategoryRepository.js';

export class InMemoryMerchantCategoryRepository implements MerchantCategoryRepository {
  private readonly byCode = new Map<string, MerchantCategory>();

  async save(categories: MerchantCategory[]): Promise<void> {
    for (const category of categories) {
      this.byCode.set(category.code, category);
    }
  }

  async findAll(): Promise<MerchantCategory[]> {
    return [...this.byCode.values()];
  }
}
