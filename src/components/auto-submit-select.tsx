"use client";

import type { SelectHTMLAttributes } from "react";

/** A select that sends its form as soon as another choice is made (no separate Show button). */
export function AutoSubmitSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
