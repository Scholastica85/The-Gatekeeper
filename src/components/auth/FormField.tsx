import type { FieldErrors } from "./types";

export default function FormField({
  label,
  name,
  type,
  placeholder,
  errors,
  minLength,
  maxLength,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  errors?: FieldErrors;
  minLength?: number;
  maxLength?: number;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <label htmlFor={name} className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1.5 block">
        {label}
      </label>
      <input
        type={type ?? "text"}
        id={name}
        name={name}
        required
        minLength={minLength}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-cyber-pink/50 focus:ring-1 focus:ring-cyber-pink/20 transition-all duration-300"
      />
      {errors?.[name] && (
        <p className="text-xs text-red-500 mt-1">{errors[name][0]}</p>
      )}
    </div>
  );
}
