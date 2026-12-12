import type { BusinessConfig, ConfigValue } from '@/domains/Admin';

type JsonObject = Record<string, ConfigValue>;

const isObject = (value: ConfigValue | undefined): value is JsonObject =>
  value != null && typeof value === 'object' && !Array.isArray(value);

export interface ConfigField {
  key: string;
  label: string;
  schema: JsonObject;
  required: boolean;
  initial: string;
  original: ConfigValue | undefined;
}

function makeField(
  key: string,
  label: string,
  schema: JsonObject,
  required: boolean,
  value: ConfigValue | undefined
): ConfigField {
  const initial =
    value === undefined
      ? ''
      : typeof value === 'string' && schema.type === 'string'
        ? value
        : JSON.stringify(value, null, 2);
  return { key, label, schema, required, initial, original: value };
}

export function describeConfig(config: BusinessConfig) {
  const value = config.exists ? config.value : undefined;
  const properties = config.schema.properties;
  // 固定结构按字段编辑；开放键集合或已有额外字段时保留整个节点。
  if (
    config.schema.type === 'object' &&
    isObject(properties) &&
    Object.keys(properties).length &&
    config.schema.additionalProperties === false &&
    (value === undefined ||
      (isObject(value) && Object.keys(value).every((key) => Object.hasOwn(properties, key))))
  ) {
    const fields = Object.entries(properties).map(([key, definition]) => {
      const schema = isObject(definition) ? definition : {};
      return makeField(
        key,
        typeof schema.title === 'string' ? schema.title : key,
        schema,
        Array.isArray(config.schema.required) && config.schema.required.includes(key),
        value?.[key]
      );
    });
    return { fields, wholeNode: false };
  }
  return { fields: [makeField('value', config.name, config.schema, true, value)], wholeNode: true };
}

export function parseField(field: ConfigField, text: string): ConfigValue | undefined {
  if (text === field.initial && field.original !== undefined) return field.original;
  if (text === '' && !field.required) return undefined;
  if (field.schema.type === 'string') return text;
  const value: ConfigValue = JSON.parse(text);
  return value;
}

export function fieldError(field: ConfigField, text: string): 'invalid' | 'required' | undefined {
  if (!text && field.required && field.schema.type !== 'string') return 'required';
  try {
    const value = parseField(field, text);
    if (value === undefined) return field.required ? 'required' : undefined;
    const { type, minimum, maximum, minLength } = field.schema;
    if (type === 'integer' && !Number.isSafeInteger(value)) return 'invalid';
    if (type === 'number' && typeof value !== 'number') return 'invalid';
    if (type === 'boolean' && typeof value !== 'boolean') return 'invalid';
    if (type === 'object' && !isObject(value)) return 'invalid';
    if (type === 'array' && !Array.isArray(value)) return 'invalid';
    if (type === 'string' && typeof value !== 'string') return 'invalid';
    if (
      typeof value === 'number' &&
      (!Number.isFinite(value) ||
        (typeof minimum === 'number' && value < minimum) ||
        (typeof maximum === 'number' && value > maximum))
    )
      return 'invalid';
    if (typeof value === 'string' && typeof minLength === 'number' && [...value].length < minLength)
      return 'invalid';
    if (Array.isArray(field.schema.enum) && !field.schema.enum.includes(value)) return 'invalid';
  } catch {
    return 'invalid';
  }
}

export function collectValue(
  model: ReturnType<typeof describeConfig>,
  values: Record<string, string>
): ConfigValue {
  if (model.wholeNode) return parseField(model.fields[0], values.value) ?? null;
  return Object.fromEntries(
    model.fields.flatMap((field) => {
      const value = parseField(field, values[field.key]);
      return value === undefined ? [] : [[field.key, value]];
    })
  );
}
