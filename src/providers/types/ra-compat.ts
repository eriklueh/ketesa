/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Local type definitions that replace react-admin's types.
 * These are API-compatible replacements used across the data layer.
 */

export type Identifier = string | number;

export interface RaRecord {
  id: Identifier;
  [key: string]: any;
}

export interface PaginationPayload {
  page: number;
  perPage: number;
}

export interface SortPayload {
  field: string;
  order: "ASC" | "DESC";
}

export interface DeleteParams<RecordType extends RaRecord = RaRecord> {
  id: Identifier;
  previousData?: RecordType;
  meta?: Record<string, any>;
}

export interface DeleteManyParams<_RecordType extends RaRecord = RaRecord> {
  ids: Identifier[];
  meta?: Record<string, any>;
}

export interface UpdateParams<RecordType extends RaRecord = RaRecord> {
  id: Identifier;
  data: Partial<RecordType>;
  previousData?: RecordType;
  meta?: Record<string, any>;
}

export interface GetListResult<RecordType extends RaRecord = RaRecord> {
  data: RecordType[];
  total?: number;
  pageInfo?: {
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
}

export interface DataProvider {
  getList: (resource: string, params: any) => Promise<any>;
  getOne: (resource: string, params: any) => Promise<any>;
  getMany: (resource: string, params: any) => Promise<any>;
  getManyReference: (resource: string, params: any) => Promise<any>;
  create: (resource: string, params: any) => Promise<any>;
  update: (resource: string, params: any) => Promise<any>;
  updateMany: (resource: string, params: any) => Promise<any>;
  delete: (resource: string, params: any) => Promise<any>;
  deleteMany: (resource: string, params: any) => Promise<any>;
  [key: string]: any;
}

export interface AuthProvider {
  login: (params: any) => Promise<any>;
  logout: (params?: any) => Promise<void | string>;
  checkAuth: (params?: any) => Promise<void>;
  checkError: (error: any) => Promise<void>;
  getIdentity?: () => Promise<{ id: Identifier; fullName?: string; avatar?: string }>;
  getPermissions?: (params?: any) => Promise<any>;
  handleCallback?: () => Promise<any>;
}
