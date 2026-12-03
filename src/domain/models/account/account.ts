export interface AccountModel {
  id: number;
  name: string;
  email: string;
  password: string;
}

export type PublicAccountModel = Omit<AccountModel, 'password'>;
