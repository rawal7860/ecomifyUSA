import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { STATES_BY_NAME } from "@/lib/formationStates";
import type { Selections, Service } from "@/lib/catalog";

const control = "w-full rounded-md border border-input bg-white px-3 py-2 text-base md:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600";

export default function ServiceFields({ service, values, onChange }: { service: Service; values: Selections; onChange: (key: string, value: Selections[string]) => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {service.fields.map((field) => {
        const id = `field-${field.key}`;
        const value = values[field.key];
        const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
        const wide = field.type === "textarea" || field.type === "states" || field.type === "checkbox";
        const help = field.help && <p id={`${id}-help`} className="text-xs text-slate-500">{field.help}</p>;
        const shared = { id, required: field.required, "aria-describedby": field.help ? `${id}-help` : undefined };

        if (field.type === "checkbox") return (
          <label key={field.key} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-4 text-sm font-medium text-slate-900 sm:col-span-2">
            <input type="checkbox" className="h-5 w-5 accent-blue-600" checked={value === true} onChange={(e) => onChange(field.key, e.target.checked)} />
            {field.label}
          </label>
        );

        if (field.type === "states") {
          const picked = Array.isArray(value) ? value : [];
          const full = field.maxStates !== undefined && picked.length >= field.maxStates;
          return (
            <fieldset key={field.key} className="space-y-2 sm:col-span-2">
              <legend className="text-sm font-medium">{field.label}{field.required && " *"} <span className="font-normal text-slate-500">({picked.length} selected)</span></legend>
              {help}
              <div className="grid max-h-56 grid-cols-2 gap-1 overflow-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-3">
                {STATES_BY_NAME.map((state) => {
                  const checked = picked.includes(state.code);
                  return (
                    <label key={state.code} className={`flex items-center gap-2 rounded px-1 py-1.5 text-sm ${!checked && full ? "text-slate-400" : "text-slate-700"}`}>
                      <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={checked} disabled={!checked && full}
                        onChange={() => onChange(field.key, checked ? picked.filter((c) => c !== state.code) : [...picked, state.code])} />
                      {state.name}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        }

        return (
          <div key={field.key} className={`space-y-2 ${wide ? "sm:col-span-2" : ""}`}>
            <Label htmlFor={id}>{field.label}{field.required && " *"}</Label>
            {field.type === "state" || field.type === "select" ? (
              <select {...shared} className={`${control} h-10`} value={text} onChange={(e) => onChange(field.key, e.target.value)}>
                <option value="">Choose</option>
                {(field.type === "state" ? STATES_BY_NAME.map((s) => ({ value: s.code, label: s.name })) : field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : field.type === "textarea" ? (
              <textarea {...shared} className={`${control} min-h-24`} maxLength={2000} placeholder={field.placeholder} value={text} onChange={(e) => onChange(field.key, e.target.value)} />
            ) : (
              <Input {...shared} type={field.type} min={field.min} max={field.max} maxLength={300} placeholder={field.placeholder} value={text} onChange={(e) => onChange(field.key, e.target.value)} />
            )}
            {help}
          </div>
        );
      })}
    </div>
  );
}
