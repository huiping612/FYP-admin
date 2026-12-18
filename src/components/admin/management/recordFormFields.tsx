"use client";

import type { EditableSection } from "@/config/collections";
import { FIELD_CONFIGS } from "@/config/managementConfig";

type Props = {
  section: EditableSection;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  prefix: string;
};

export default function RecordFormFields({
  section,
  values,
  onChange,
  prefix,
}: Props) {
  return (
    <>
      {FIELD_CONFIGS[section].map((field) => {
        const id = `${prefix}-${field.key}`;
        const value =
          values[field.key] ??
          (field.key === "isRecyclable" ? "true" : "");

        return (
          <div className="th-form-group" key={field.key}>
            <label htmlFor={id}>
              {field.label}
              {field.required && (
                <span className="th-required"> *</span>
              )}
            </label>

            {field.type === "textarea" ? (
              <textarea
                id={id}
                value={value}
                onChange={(e) =>
                  onChange(field.key, e.target.value)
                }
                placeholder={field.placeholder}
                required={field.required}
                rows={3}
                maxLength={2000}
              />
            ) : field.type === "select" ? (
              <select
                id={id}
                value={value}
                onChange={(e) =>
                  onChange(field.key, e.target.value)
                }
                required={field.required}
              >
                {field.options?.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                type={field.type}
                value={value}
                onChange={(e) =>
                  onChange(field.key, e.target.value)
                }
                placeholder={field.placeholder}
                required={field.required}
                min={field.type === "number" ? 0 : undefined}
                step={field.type === "number" ? 1 : undefined}
                maxLength={
                  field.type === "text" ? 2000 : undefined
                }
              />
            )}
          </div>
        );
      })}
    </>
  );
}
