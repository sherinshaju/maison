import * as yup from 'yup';
import { iconKeys } from '@/components/ui/icons';
import { MENU_SETTINGS, type MenuSettingKey } from './keys';

export const menuSettingSchema = yup.object({
  key: yup.mixed<MenuSettingKey>().oneOf(MENU_SETTINGS.map((s) => s.key)).required(),
  value: yup.boolean().required(),
});

const name = (lang: string) => yup.string().trim().max(40, 'Keep it under 40 characters').required(`Enter the ${lang} name`);

/** Dietary label or allergen. Arabic is required here: guests on the Arabic menu see it (the column is NOT NULL). */
export const termSchema = yup.object({
  kind: yup.mixed<'label' | 'allergen'>().oneOf(['label', 'allergen']).required(),
  /** Set when editing; new keys come from the English name on the server. */
  key: yup.string().matches(/^[a-z_]+$/).optional(),
  name_en: name('English'),
  name_ar: name('Arabic'),
  icon: yup.string().when('kind', {
    is: 'label',
    then: (s) => s.oneOf(iconKeys, 'Choose an icon').required('Choose an icon'),
    otherwise: (s) => s.strip(),
  }),
});
export type TermForm = yup.InferType<typeof termSchema>;
