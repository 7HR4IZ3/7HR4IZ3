/** next/image, as a plain picture from this folder. */
export default function Image({ src, unoptimized, loading, ...rest }: { src: string; alt: string; width: number; height: number; unoptimized?: boolean; loading?: "eager" | "lazy"; className?: string; style?: React.CSSProperties }) {
  void unoptimized; void loading;
  return <img {...rest} src={src.replace("/cards/classic/", "cards/")} draggable={false} decoding="sync" />;
}
