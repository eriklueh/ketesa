import dataProvider from "../providers/data";
import type { SynapseDataProvider } from "../providers/types";

/**
 * Returns the data provider typed as SynapseDataProvider.
 * Replacement for react-admin's useDataProvider() with proper typing.
 */
export const useDataProvider = (): SynapseDataProvider => {
  return dataProvider as unknown as SynapseDataProvider;
};
