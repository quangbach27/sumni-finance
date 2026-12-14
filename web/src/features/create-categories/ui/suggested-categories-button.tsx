import { Sparkles } from 'lucide-react';

import { suggestedCategoriesValues } from '../model/suggested-categories';

import { CreateCategoriesButton } from './create-categories-button';

/** Opens the create dialog pre-filled with the suggested categories. */
export function SuggestedCategoriesButton() {
  return (
    <CreateCategoriesButton
      defaultValues={suggestedCategoriesValues}
      icon={<Sparkles data-icon="inline-start" />}
      label="Gợi ý danh mục"
    />
  );
}
