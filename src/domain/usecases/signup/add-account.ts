import { PublicAccountModel } from '../../models/account/account';

export interface AddAccountModel {
  name: string;
  email: string;
  password: string;
}

export interface AddAccount {
  add(data: AddAccountModel): Promise<PublicAccountModel>;
}

export const AddAccountToken = 'AddAccountToken';
