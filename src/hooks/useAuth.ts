import { useCallback } from "react";
import authProvider from "../providers/auth";

/**
 * Returns a login function that delegates to authProvider.login().
 */
export const useLogin = () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return useCallback(async (params: any) => {
    return authProvider.login(params);
  }, []);
};

/**
 * Returns a logout function that delegates to authProvider.logout().
 */
export const useLogout = () => {
  return useCallback(async () => {
    await authProvider.logout();
    window.location.hash = "#/login";
    window.location.reload();
  }, []);
};

/**
 * Returns the current user's identity (id, fullName, avatar).
 */
export const useGetIdentity = () => {
  return useCallback(async () => {
    return authProvider.getIdentity?.();
  }, []);
};
