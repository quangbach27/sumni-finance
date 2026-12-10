import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/ledgers')({
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  return <div>Hello "/_app/ledgers"!</div>;
}
