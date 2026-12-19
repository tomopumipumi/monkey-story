export type TranslationParams = Readonly<Record<string, string | number>>;

const PARAM_RE = /\{\{(\w+)\}\}/g;

export const interpolate = (template: string, params?: TranslationParams): string => {
  if (!params) return template;
  return template.replace(PARAM_RE, (match, key: string) => {
    const value = params[key];
    return value !== undefined ? String(value) : match;
  });
};
