import {
  Children,
  createContext,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import { cn } from 'cn';
import { CheckIcon, ChevronDown } from 'lucide-react';

import { Badge } from '../shadcn/badge';

type Ctx = {
  currentStep: number;
  progressStep: number;
  handleStepChange: (next: number) => void;
  handleProgressStepChange: (next: number) => void;
};
const StepsContext = createContext<Ctx | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useSteps() {
  const ctx = useContext(StepsContext);
  if (!ctx) throw new Error('Must be used inside <Steps>');
  return ctx;
}

type TriggerProps = { step: number; title: string; description?: string };

type StepsProps = {
  initialCurrentStep?: number;
  initialProgressStep?: number;
  children: ReactNode;
};
export function Steps({ initialCurrentStep, initialProgressStep, children }: StepsProps) {
  const [currentStep, setCurrentStep] = useState<number>(initialCurrentStep ?? 1);
  const [progressStep, setProgressStep] = useState<number>(initialProgressStep ?? 1);

  const handleStepChange = useCallback((nextStep: number) => {
    setCurrentStep(nextStep);
  }, []);

  const handleProgressStepChange = useCallback((next: number) => {
    setProgressStep(next);
  }, []);

  const ctx = useMemo<Ctx>(
    () => ({
      currentStep,
      progressStep,
      handleStepChange,
      handleProgressStepChange,
    }),
    [currentStep, handleProgressStepChange, handleStepChange, progressStep],
  );

  return <StepsContext.Provider value={ctx}>{children}</StepsContext.Provider>;
}

/** Desktop: indicators with connectors. Mobile: segmented bars plus a "Bước x/n" summary. */
export function StepsList({ children }: { children: ReactNode }) {
  const { currentStep } = useSteps();
  const items = Children.toArray(children).flatMap((child) =>
    isValidElement<TriggerProps>(child) ? [child.props] : [],
  );
  const current = items.find((item) => item.step === currentStep);
  // const next = items.find((item) => item.step === currentStep + 1);

  return (
    <nav aria-label="Các bước">
      <ol className="flex items-center gap-1.5 md:gap-6">{children}</ol>
      {current && (
        <p className="text-muted-foreground mt-3 text-sm md:hidden">
          <span className="text-foreground font-semibold">
            Bước {currentStep}/{items.length} · {current.title}
          </span>
          {/* {next && ` · tiếp theo: ${next.title.toLowerCase()}`} */}
        </p>
      )}
    </nav>
  );
}

export function StepsTrigger({ step, title, description }: TriggerProps) {
  const { currentStep, progressStep, handleStepChange } = useSteps();
  const active = step === currentStep;
  const completed = step < currentStep;
  const disabled = step > progressStep;

  return (
    <li className="group/step flex flex-1 items-center gap-6 md:flex-none">
      {/* Mobile: one progress bar per step */}
      <button
        type="button"
        disabled={disabled}
        aria-label={title}
        aria-current={active ? 'step' : undefined}
        onClick={() => handleStepChange(step)}
        className="flex h-7 flex-1 flex-col items-center justify-end md:hidden"
      >
        {progressStep === step && <ChevronDown aria-hidden className="text-primary shrink-0" />}
        <span
          className={cn(
            'h-1 w-full shrink-0 rounded-full',
            step <= currentStep ? 'bg-primary' : 'bg-muted',
          )}
        />
      </button>

      {/* Desktop: indicator + title/description */}
      <button
        type="button"
        disabled={disabled}
        aria-current={active ? 'step' : undefined}
        onClick={() => handleStepChange(step)}
        className="hidden items-center gap-3 text-left disabled:cursor-not-allowed md:flex"
      >
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-medium',
            active && 'bg-primary text-primary-foreground ring-primary/20 ring-4',
            completed && 'border-primary/30 bg-primary/10 text-primary border',
            !active && !completed && 'border-border bg-muted text-muted-foreground border',
          )}
        >
          {completed ? <CheckIcon className="size-4" /> : step}
        </span>
        <span className="flex flex-col">
          <span
            className={cn(
              'space-x-2 text-sm font-semibold',
              !active && !completed && 'text-muted-foreground',
            )}
          >
            <span>{title}</span>
            {progressStep === step && <Badge>Hiện tại</Badge>}
          </span>
          {description && <span className="text-muted-foreground text-xs">{description}</span>}
        </span>
      </button>

      <span
        aria-hidden
        className={cn(
          'hidden h-px w-16 group-last/step:hidden md:block',
          completed ? 'bg-primary' : 'bg-border',
        )}
      />
    </li>
  );
}

export function StepsContent({ step, children }: { step: number; children: ReactNode }) {
  return useSteps().currentStep === step ? <>{children}</> : null;
}
