export interface DeleteProductRepository {
  delete(id: number): Promise<boolean>;
}

export const DeleteProductRepositoryToken = 'DeleteProductRepositoryToken';
