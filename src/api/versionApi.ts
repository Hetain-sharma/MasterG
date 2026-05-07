


import { VersionConfig } from "../types/version";
import { BASE_URL } from "./apiClient";
export const getVersionConfigApi = async (): Promise<{
  android: VersionConfig;
  ios: VersionConfig;
}> => {

  const res = await fetch(
   `${BASE_URL}/app/version`
  );

  if (!res.ok) {
    throw new Error("Failed to fetch version config");
  }

  return res.json();
};
