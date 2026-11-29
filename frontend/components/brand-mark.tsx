import Image from "next/image";

export function BrandMark() {
  return (
    <Image
      src="/images/centroid_logo.png"
      alt=""
      aria-hidden="true"
      width={880}
      height={1000}
      className="centroid-brand-mark"
    />
  );
}
