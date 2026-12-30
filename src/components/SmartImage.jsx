import { useEffect, useState } from "react";

function resolveAssetUrl(url) {
  if (!url) return url;
  if (url.startsWith("/") && !url.startsWith("//")) {
    return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  }
  return url;
}

export default function SmartImage({
  src,
  fallbackSrc,
  alt,
  className = "",
}) {
  const resolvedSrc = resolveAssetUrl(src);
  const resolvedFallback = resolveAssetUrl(fallbackSrc);
  const [currentSrc, setCurrentSrc] = useState(resolvedSrc || resolvedFallback);

  useEffect(() => {
    setCurrentSrc(resolvedSrc || resolvedFallback);
  }, [resolvedSrc, resolvedFallback]);

  const handleError = () => {
    if (resolvedFallback && currentSrc !== resolvedFallback) {
      setCurrentSrc(resolvedFallback);
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={handleError}
    />
  );
}
