"use client";

import { useId } from "react";

import { roleInfo, staffRoles, type StaffRole } from "@/lib/roles";

/** Roles del equipo, con lo que permite cada uno. El nombre del campo es `roles`. */
export function RoleCheckboxes({ selected = [], disabled }: { selected?: readonly string[]; disabled?: boolean }) {
  const id = useId();
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-medium">Roles</legend>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        {staffRoles.map((role) => (
          <div key={role} className="flex gap-3">
            <input
              type="checkbox"
              id={`${id}-${role}`}
              name="roles"
              value={role}
              defaultChecked={selected.includes(role)}
              aria-describedby={`${id}-${role}-ayuda`}
              className="mt-1 size-4 shrink-0 accent-sun-500"
            />
            <div>
              <label htmlFor={`${id}-${role}`} className="font-medium">
                {roleInfo[role].label}
              </label>
              <p id={`${id}-${role}-ayuda`} className="text-sm text-muted-foreground">
                {roleInfo[role].description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function selectedRoles(form: FormData): StaffRole[] {
  const values = form.getAll("roles");
  return staffRoles.filter((role) => values.includes(role));
}
