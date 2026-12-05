'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { CheckIcon } from 'lucide-react';

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-slate-600 bg-slate-950 text-slate-950 transition-colors outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-emerald-400 focus-visible:ring-3 focus-visible:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50 data-checked:border-emerald-500 data-checked:bg-emerald-500 data-checked:text-slate-950',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
      >
        <CheckIcon className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
