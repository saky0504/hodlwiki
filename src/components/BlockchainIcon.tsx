import { useState } from 'react';

interface BlockchainIconProps {
  blockchain: 'ethereum' | 'kaia' | 'terra' | 'zora';
  className?: string;
  size?: number;
}

export function BlockchainIcon({ blockchain, className = '', size = 16 }: BlockchainIconProps) {
  const baseClasses = `inline-block flex-shrink-0 ${className}`;
  const [imageError, setImageError] = useState(false);

  const iconPath = `/imports/blockchain-${blockchain}.png`;
  
  const altText = blockchain.charAt(0).toUpperCase() + blockchain.slice(1);

  if (imageError) {
    // Fallback: show text badge if image fails to load
    return (
      <span className={`${baseClasses} text-[10px] px-1.5 py-0.5 rounded bg-gray-500/20 text-gray-400 border border-gray-500/30`}>
        {altText}
      </span>
    );
  }

  return (
    <img
      src={iconPath}
      alt={altText}
      width={size}
      height={size}
      className={baseClasses}
      style={{ width: size, height: size, objectFit: 'contain' }}
      onError={() => setImageError(true)}
    />
  );
}

