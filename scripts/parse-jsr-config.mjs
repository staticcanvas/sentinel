import { parse, printParseErrorCode } from 'jsonc-parser';

export function parseJsrConfig(text, filename = 'jsr.jsonc') {
  const errors = [];
  const config = parse(text, errors, { allowTrailingComma: true });
  if (errors.length) {
    const { error, offset } = errors[0];
    throw new SyntaxError(`${filename}: ${printParseErrorCode(error)} at offset ${offset}.`);
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new TypeError(`${filename} must contain a configuration object.`);
  }
  return config;
}
