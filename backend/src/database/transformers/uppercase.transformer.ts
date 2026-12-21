import { ValueTransformer } from 'typeorm';

export const uppercaseTransformer: ValueTransformer = {
  to(value: string | null | undefined): string | null | undefined {
    if (value === null || value === undefined) return value;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed.toUpperCase();
    }
    return value;
  },
  from(value: string | null | undefined): string | null | undefined {
    return value;
  },
};

export const uppercaseRequiredTransformer: ValueTransformer = {
  to(value: string | null | undefined): string | null | undefined {
    if (value === null || value === undefined) return value;
    if (typeof value === 'string') {
      return value.trim().toUpperCase();
    }
    return value;
  },
  from(value: string | null | undefined): string | null | undefined {
    return value;
  },
};
