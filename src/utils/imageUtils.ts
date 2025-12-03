import logoImage from '../../imports/logo.png';

export const PLACEHOLDER_IMAGE = logoImage;

export function handleImageError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const img = e.currentTarget;
  if (img.src !== logoImage) {
    img.src = logoImage;
  }
}

export function getImagePropsWithFallback(
  src: string,
  alt?: string,
  className?: string,
  additionalProps?: React.ImgHTMLAttributes<HTMLImageElement>
): React.ImgHTMLAttributes<HTMLImageElement> {
  return {
    src,
    alt,
    className,
    onError: handleImageError,
    ...additionalProps,
  };
}

