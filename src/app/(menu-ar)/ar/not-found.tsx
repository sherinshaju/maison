import { MenuUnavailable } from '@/features/public-menu/components/MenuStates';
import { getDictionary } from '@/i18n/dictionaries';

export default function NotFound() {
  return <MenuUnavailable t={getDictionary('ar')} />;
}
