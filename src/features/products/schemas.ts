import * as yup from 'yup';
import { aedPrice, optionalText, slug } from '@/lib/validation';

// Shared by the product form (yupResolver) and the server actions (validate).

const key = yup.string().matches(/^[a-z_]+$/).required();

export const productMediaSchema = yup.object({
  media_id: yup.string().uuid().required(),
  is_primary: yup.boolean().required(),
});

export const productSchema = yup.object({
  name_en: yup.string().trim().required('Enter the English name').max(120, 'Keep it under 120 characters'),
  name_ar: optionalText(120).default('')
    .test('ar-name', 'Add the Arabic name too, or clear the other Arabic fields', function (value) {
      const { short_description_ar, description_ar } = this.parent as { short_description_ar?: string; description_ar?: string };
      return Boolean(value?.trim()) || !(short_description_ar?.trim() || description_ar?.trim());
    }),
  short_description_en: optionalText(200).default(''),
  short_description_ar: optionalText(200).default(''),
  description_en: optionalText(2000).default(''),
  description_ar: optionalText(2000).default(''),
  category_id: yup.string().uuid('Choose a category').required('Choose a category'),
  slug: slug.required('Enter a web address name'),
  sku: optionalText(40).default(''),
  base_price: aedPrice.required('Enter the default price'),
  status: yup.mixed<'draft' | 'active' | 'archived'>().oneOf(['draft', 'active', 'archived']).required(),
  is_featured: yup.boolean().default(false),
  tags: optionalText(300).default(''),
  dietary_labels: yup.array(key).max(20).default([]),
  allergens: yup.array(key).max(20).default([]),
  media: yup.array(productMediaSchema).max(12, 'Use up to 12 photos and videos').default([])
    .test('one-primary', 'Choose one main photo', (list) => !list || list.filter((m) => m.is_primary).length <= 1),
});

export type ProductFormValues = yup.InferType<typeof productSchema>;
export type ProductMediaInput = yup.InferType<typeof productMediaSchema>;

export const branchIdsSchema = yup.array(yup.string().uuid().required()).max(200).default([]);
