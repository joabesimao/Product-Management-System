export interface DeleteProductById {
  delete(id: number): Promise<void>;
}

export const DeleteProductToken = 'DeleteProductToken';
