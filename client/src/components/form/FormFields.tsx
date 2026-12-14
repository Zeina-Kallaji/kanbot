import { useId, useState } from 'react';
import {
  Autocomplete,
  Chip,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  type TextFieldProps,
} from '@mui/material';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';

interface FieldBase<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  disabled?: boolean;
}

/** MUI TextField bound to react-hook-form; shows the field's error under it. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  helperText,
  ...props
}: FieldBase<T> & Omit<TextFieldProps, 'name' | 'value' | 'onChange' | 'onBlur' | 'error'>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          {...field}
          inputRef={field.ref}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message ?? helperText}
        />
      )}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

/** MUI Select bound to react-hook-form, with a properly linked label. */
export function FormSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
  disabled,
}: FieldBase<T> & { options: SelectOption[] }) {
  const labelId = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormControl fullWidth error={Boolean(fieldState.error)} disabled={disabled}>
          <InputLabel id={labelId}>{label}</InputLabel>
          <Select
            labelId={labelId}
            label={label}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            inputRef={field.ref}
          >
            {options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          {fieldState.error && <FormHelperText>{fieldState.error.message}</FormHelperText>}
        </FormControl>
      )}
    />
  );
}

interface ChipsInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  onBlur: () => void;
  inputRef: (element: HTMLInputElement | null) => void;
  name: string;
  label: string;
  disabled?: boolean;
  suggestions: string[];
  error?: string;
  helperText?: string;
  maxLength?: number;
}

function ChipsInput({
  value,
  onChange,
  onBlur,
  inputRef,
  name,
  label,
  disabled,
  suggestions,
  error,
  helperText,
  maxLength,
}: ChipsInputProps) {
  const [input, setInput] = useState('');

  function commit(items: string[]) {
    const seen = new Set<string>();
    onChange(
      items
        .map((item) => item.trim())
        .filter((item) => {
          const key = item.toLowerCase();
          if (!item || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
    );
  }

  return (
    <Autocomplete
      multiple
      freeSolo
      disabled={disabled}
      options={suggestions.filter((option) => !value.some((item) => item.toLowerCase() === option.toLowerCase()))}
      value={value}
      inputValue={input}
      onChange={(_, next) => {
        commit(next);
        setInput('');
      }}
      onInputChange={(_, text, reason) => {
        if (reason !== 'input') return;
        if (text.includes(',')) {
          const parts = text.split(',');
          const rest = parts.pop() ?? '';
          commit([...value, ...parts]);
          setInput(rest);
        } else {
          setInput(text);
        }
      }}
      onBlur={() => {
        if (input.trim()) commit([...value, input]);
        setInput('');
        onBlur();
      }}
      renderValue={(items, getItemProps) =>
        items.map((item, index) => {
          const { key, ...itemProps } = getItemProps({ index });
          return <Chip key={key} size="small" label={item} {...itemProps} />;
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          name={name}
          inputRef={inputRef}
          error={Boolean(error)}
          helperText={error ?? helperText}
          slotProps={{
            ...params.slotProps,
            htmlInput: { ...params.slotProps.htmlInput, maxLength },
          }}
        />
      )}
    />
  );
}

/**
 * Chips input for a string[] field: type and press Enter or a comma, or pick
 * a suggestion. Text left in the box is added on blur.
 */
export function FormChipsField<T extends FieldValues>({
  control,
  name,
  label,
  disabled,
  suggestions = [],
  helperText,
  maxLength,
}: FieldBase<T> & { suggestions?: string[]; helperText?: string; maxLength?: number }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        // The array's own error, or the first item's error.
        const itemErrors = fieldState.error as unknown as ({ message?: string } | undefined)[] | undefined;
        const error =
          fieldState.error?.message ??
          (Array.isArray(itemErrors) ? itemErrors.find((item) => item?.message)?.message : undefined);
        return (
          <ChipsInput
            value={(field.value ?? []) as string[]}
            onChange={field.onChange}
            onBlur={field.onBlur}
            inputRef={field.ref}
            name={field.name}
            label={label}
            disabled={disabled}
            suggestions={suggestions}
            error={error}
            helperText={helperText}
            maxLength={maxLength}
          />
        );
      }}
    />
  );
}
