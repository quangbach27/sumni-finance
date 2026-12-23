import { BookTextIcon } from 'lucide-react';

export function HomeHeader() {
  return (
    <header className="bg-background border-b">
      <div className="flex h-16 items-center gap-3 px-4 md:h-20 md:px-10">
        <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg">
          <BookTextIcon className="size-4" aria-hidden="true" />
        </span>
        <span className="text-lg font-bold">Sổ cái</span>
      </div>
    </header>
  );
}
