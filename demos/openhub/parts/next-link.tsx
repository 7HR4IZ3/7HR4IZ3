import type { AnchorHTMLAttributes, ReactNode, Ref } from "react";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; replace?: boolean; scroll?: boolean; prefetch?: boolean; children?: ReactNode; ref?: Ref<HTMLAnchorElement> };
/** A plain link; clicks on every link are followed in one place, ../main.tsx. */
export default function Link({ href, replace, scroll, prefetch: _prefetch, ...rest }: Props) { return <a href={href} data-replace={replace || undefined} data-keep={scroll === false || undefined} {...rest} />; }
export const useLinkStatus = () => ({ pending: false });
