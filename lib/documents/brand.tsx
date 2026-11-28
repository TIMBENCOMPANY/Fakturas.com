import Image from "next/image";

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <Image
      src="/brand/fakturas-mark.png"
      width={size}
      height={size}
      alt=""
      unoptimized
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        borderRadius: Math.max(3, size / 6),
        backgroundColor: "#000",
        flexShrink: 0,
      }}
    />
  );
}
