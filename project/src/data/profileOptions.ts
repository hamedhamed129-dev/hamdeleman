export const EDUCATION_OPTIONS = [
  { value: 'diploma', label: 'دیپلم' },
  { value: 'associate', label: 'فوق دیپلم' },
  { value: 'bachelor', label: 'کارشناسی' },
  { value: 'master', label: 'کارشناسی ارشد' },
  { value: 'phd', label: 'دکتری' },
  { value: 'other', label: 'سایر' },
] as const;

export const LOOKING_FOR_OPTIONS = [
  { value: 'serious', label: 'رابطه جدی' },
  { value: 'marriage', label: 'ازدواج' },
  { value: 'friendship', label: 'دوستی' },
  { value: 'exploring', label: 'آشنایی و دیدن' },
] as const;

export const INTEREST_OPTIONS = [
  { value: 'travel', label: 'سفر' },
  { value: 'music', label: 'موسیقی' },
  { value: 'sports', label: 'ورزش' },
  { value: 'reading', label: 'مطالعه' },
  { value: 'cinema', label: 'فیلم و سینما' },
  { value: 'cooking', label: 'آشپزی' },
  { value: 'photography', label: 'عکاسی' },
  { value: 'nature', label: 'طبیعت‌گردی' },
  { value: 'art', label: 'هنر' },
  { value: 'technology', label: 'فناوری' },
  { value: 'gaming', label: 'بازی' },
  { value: 'fitness', label: 'تناسب اندام' },
  { value: 'yoga', label: 'یوگا' },
  { value: 'coffee', label: 'قهوه و کافه' },
  { value: 'pets', label: 'حیوانات خانگی' },
  { value: 'dancing', label: 'رقص' },
  { value: 'painting', label: 'نقاشی' },
  { value: 'poetry', label: 'شعر' },
  { value: 'fashion', label: 'مد و لباس' },
  { value: 'startups', label: 'کارآفرینی' },
  { value: 'history', label: 'تاریخ' },
  { value: 'science', label: 'علم' },
  { value: 'volunteering', label: 'داوطلبی' },
  { value: 'hiking', label: 'کوهنوردی' },
] as const;

export const MAX_INTERESTS = 8;

export function optionLabel(
  options: readonly { value: string; label: string }[],
  value: string | null,
): string {
  return options.find((option) => option.value === value)?.label ?? '';
}

export function interestLabel(value: string): string {
  return optionLabel(INTEREST_OPTIONS, value);
}
