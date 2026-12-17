import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@/shared/ui/shadcn/button';

import { Steps, StepsContent, StepsList, StepsTrigger } from '.';
import { useSteps } from './steps';

const meta: Meta<typeof Steps> = {
  title: 'shared/Steps',
  component: Steps,
  args: { initialCurrentStep: 2, initialProgressStep: 2 },
  argTypes: {
    initialCurrentStep: { control: { type: 'number', min: 1, max: 3, step: 1 } },
    initialProgressStep: { control: { type: 'number', min: 1, max: 3, step: 1 } },
    children: { control: false },
  },
  // `centered` shrinks the root to its content, which squashes the mobile bars.
  parameters: { layout: 'padded' },
  // Steps only reads the initial values on mount: `key` remounts it when a control changes.
  render: (args) => (
    <Steps {...args} key={`${args.initialCurrentStep}-${args.initialProgressStep}`}>
      <StepsList>
        <StepsTrigger step={1} title="Ghi bút toán" description="8 bút toán" />
        <StepsTrigger step={2} title="Đóng kỳ và đối soát" description="Sẵn sàng đóng" />
        <StepsTrigger step={3} title="Báo cáo" description="Chưa có" />
      </StepsList>
      <div className="mt-6 text-sm">
        <StepsContent step={1}>Nội dung ghi bút toán</StepsContent>
        <StepsContent step={2}>Nội dung đóng kỳ và đối soát</StepsContent>
        <StepsContent step={3}>Nội dung báo cáo</StepsContent>
      </div>
    </Steps>
  ),
};

export default meta;

type Story = StoryObj<typeof Steps>;

/** Step 2 active, step 1 done, step 3 not reached yet. */
export const Default: Story = {};

export const FirstStep: Story = {
  args: { initialCurrentStep: 1, initialProgressStep: 1 },
};

/** Every step is reached and clickable. */
export const AllReached: Story = {
  args: { initialCurrentStep: 3, initialProgressStep: 3 },
};

/** Back on an earlier step: later steps stay clickable up to the progress step. */
export const BackToEarlierStep: Story = {
  args: { initialCurrentStep: 1, initialProgressStep: 3 },
};

function CompleteStepButton({ nextStep }: { nextStep: number }) {
  const { progressStep, handleStepChange, handleProgressStepChange } = useSteps();

  return (
    <Button
      className="mt-4"
      onClick={() => {
        handleProgressStepChange(Math.max(progressStep, nextStep));
        handleStepChange(nextStep);
      }}
    >
      Hoàn tất bước
    </Button>
  );
}

/** Content completes its own step through `useSteps`, which unlocks and opens the next one. */
export const AdvanceFromContent: Story = {
  args: { initialCurrentStep: 1, initialProgressStep: 1 },
  render: (args) => (
    <Steps {...args} key={`${args.initialCurrentStep}-${args.initialProgressStep}`}>
      <StepsList>
        <StepsTrigger step={1} title="Ghi bút toán" />
        <StepsTrigger step={2} title="Đóng kỳ và đối soát" />
        <StepsTrigger step={3} title="Báo cáo" />
      </StepsList>
      <div className="mt-6 text-sm">
        <StepsContent step={1}>
          <CompleteStepButton nextStep={2} />
        </StepsContent>
        <StepsContent step={2}>
          <CompleteStepButton nextStep={3} />
        </StepsContent>
        <StepsContent step={3}>Nội dung báo cáo</StepsContent>
      </div>
    </Steps>
  ),
};

/** Segmented bars with the "Bước x/n" summary below the `md` breakpoint. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};
