import type { HTMLAttributes, LabelHTMLAttributes } from "react";
/** Radix's Label and Separator. */
export const Label = (props: LabelHTMLAttributes<HTMLLabelElement>) => <label {...props} />;
export const Separator = ({ decorative: _d, orientation, ...props }: HTMLAttributes<HTMLDivElement> & { decorative?: boolean; orientation?: string }) => <div role="none" data-orientation={orientation} {...props} />;
