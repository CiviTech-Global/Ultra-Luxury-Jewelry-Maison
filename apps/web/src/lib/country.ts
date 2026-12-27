const region = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (c: string) => region.of(c) ?? c;
