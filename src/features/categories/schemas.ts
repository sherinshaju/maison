import * as yup from 'yup';
import { iconKeys } from '@/components/ui/icons';
import { optionalText } from '@/lib/validation';

// Shared by the category dialog (yupResolver) and the server actions (validate).

export const categorySchema = yup.object({
  name_en: yup.string().trim().required('Enter the English name').max(80, 'Keep it under 80 characters'),
  name_ar: optionalText(80).default('')
    .test('ar-name', 'Add the Arabic name too, or clear the Arabic description', function (value) {
      const { description_ar } = this.parent as { description_ar?: string };
      return Boolean(value?.trim()) || !description_ar?.trim();
    }),
  description_en: optionalText(500).default(''),
  description_ar: optionalText(500).default(''),
  icon: yup.string().oneOf(['', ...iconKeys], 'Choose an icon from the list').default(''),
  image_media_id: yup.string().uuid().nullable().default(null),
  parent_id: yup.string().uuid().nullable().default(null),
  /** 'archived' is shown to staff as "Hidden" (record_status enum). */
  status: yup.mixed<'active' | 'archived'>().oneOf(['active', 'archived']).required(),
});

export type CategoryFormValues = yup.InferType<typeof categorySchema>;

export const reorderSchema = yup.object({
  ids: yup.array(yup.string().uuid().required()).min(1).max(500).required(),
});
