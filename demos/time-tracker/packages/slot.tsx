import { cloneElement, type MouseEvent, type ReactElement, type Ref } from "react";
type Props = Record<string, unknown> & { className?: string; onClick?: (event: MouseEvent) => void; ref?: Ref<unknown> };
/** Gives its props to its one child, as Radix's Slot does. */
export function Slot({ children, ref, ...rest }: Props & { children?: ReactElement<Props> }) {
  const own = children!.props;
  return cloneElement(children!, { ...rest, ...own, ref: ref ?? own.ref, className: [rest.className, own.className].filter(Boolean).join(" ") || undefined, onClick: rest.onClick || own.onClick ? (event: MouseEvent) => { own.onClick?.(event); rest.onClick?.(event); } : undefined });
}
