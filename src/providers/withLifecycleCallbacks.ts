/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DataProvider } from "./types/ra-compat";

interface LifecycleCallback {
  resource: string;
  beforeCreate?: (params: any, dataProvider: DataProvider) => Promise<any>;
  afterCreate?: (result: any, dataProvider: DataProvider) => Promise<any>;
  beforeUpdate?: (params: any, dataProvider: DataProvider) => Promise<any>;
  afterUpdate?: (result: any, dataProvider: DataProvider) => Promise<any>;
  beforeDelete?: (params: any, dataProvider: DataProvider) => Promise<any>;
  afterDelete?: (result: any, dataProvider: DataProvider) => Promise<any>;
  beforeDeleteMany?: (params: any, dataProvider: DataProvider) => Promise<any>;
  afterDeleteMany?: (result: any, dataProvider: DataProvider) => Promise<any>;
}

/**
 * Replacement for react-admin's withLifecycleCallbacks.
 * Wraps a DataProvider with before/after hooks for specified resources.
 */
export const withLifecycleCallbacks = <T extends DataProvider>(dataProvider: T, callbacks: LifecycleCallback[]): T => {
  const callbacksByResource = new Map<string, LifecycleCallback>();
  for (const cb of callbacks) {
    callbacksByResource.set(cb.resource, cb);
  }

  const wrapped = { ...dataProvider };

  const wrapMethod = (
    methodName: "create" | "update" | "delete" | "deleteMany",
    beforeKey: keyof LifecycleCallback,
    afterKey: keyof LifecycleCallback
  ) => {
    const original = dataProvider[methodName].bind(dataProvider);
    wrapped[methodName] = async (resource: string, params: any) => {
      const cb = callbacksByResource.get(resource);
      let processedParams = params;

      if (cb && cb[beforeKey]) {
        processedParams = await (cb[beforeKey] as (...args: any[]) => any)(params, wrapped);
      }

      const result = await original(resource, processedParams);

      if (cb && cb[afterKey]) {
        return await (cb[afterKey] as (...args: any[]) => any)(result, wrapped);
      }

      return result;
    };
  };

  wrapMethod("create", "beforeCreate", "afterCreate");
  wrapMethod("update", "beforeUpdate", "afterUpdate");
  wrapMethod("delete", "beforeDelete", "afterDelete");
  wrapMethod("deleteMany", "beforeDeleteMany", "afterDeleteMany");

  return wrapped as T;
};
