import { cloneElement, type ReactElement } from "react";
/** Gives its props to its one child, as Radix's Slot does. */
export function Slot({ children, className, ...rest }: { children: ReactElement<{ className?: string }>; className?: string }) { return cloneElement(children, { ...rest, ...children.props, className: [className, children.props.className].filter(Boolean).join(" ") }); }
