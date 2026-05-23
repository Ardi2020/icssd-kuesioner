'use client';

import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { cn } from '@/lib/utils';

type LikertItemProps<T extends FieldValues> = {
  name: Path<T>;
  control: Control<T>;
  label: string;
  scaleLabels: Record<string, string>;
  required?: boolean;
  error?: string;
};

export function LikertItem<T extends FieldValues>({
  name,
  control,
  label,
  scaleLabels,
  required = true,
  error,
}: LikertItemProps<T>) {
  return (
    <fieldset className={cn('rounded-md border p-4 sm:p-5', error && 'border-destructive')}>
      <legend className="px-1 text-base font-medium leading-snug">
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </legend>

      <Controller
        name={name}
        control={control}
        rules={{ required }}
        render={({ field }) => (
          <div role="radiogroup" aria-label={label} className="mt-3">
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                const selected = Number(field.value) === n;
                return (
                  <label
                    key={n}
                    className={cn(
                      'flex min-h-touch cursor-pointer flex-col items-center justify-center rounded-md border-2 p-2 text-center text-sm transition-colors',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-background hover:bg-secondary'
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      value={n}
                      checked={selected}
                      onChange={() => field.onChange(n)}
                      aria-label={`${n}: ${scaleLabels[String(n)]}`}
                    />
                    <span className="text-lg font-semibold leading-none">{n}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-2 flex justify-between gap-2 text-xs text-muted-foreground sm:text-sm">
              <span>{scaleLabels['1']}</span>
              <span className="hidden sm:inline">{scaleLabels['4']}</span>
              <span className="text-right">{scaleLabels['7']}</span>
            </div>
          </div>
        )}
      />

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
