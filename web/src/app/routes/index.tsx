import { createFileRoute } from '@tanstack/react-router';

import { HomePage } from '@/pages/homes';

export const Route = createFileRoute('/')({
  component: HomePage,
});
