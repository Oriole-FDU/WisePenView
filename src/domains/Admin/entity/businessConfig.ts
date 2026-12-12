export type ConfigValue =
  string | number | boolean | null | ConfigValue[] | { [key: string]: ConfigValue };

export interface BusinessConfig {
  code: string;
  name: string;
  description: string;
  restartRequired: boolean;
  schema: Record<string, ConfigValue>;
  exists: boolean;
  value: ConfigValue;
}

export interface ServiceConfigs {
  service: string;
  revision: string;
  configs: BusinessConfig[];
}

export interface ConfigChange {
  code: string;
  revision: string;
  value: NonNullable<ConfigValue>;
}

export const CONFIG_REVISION_CONFLICT = 2331;
