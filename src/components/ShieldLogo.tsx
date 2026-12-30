import React, { useState } from 'react';

interface ShieldLogoProps {
  customLogoUrl?: string | null;
  agencyName?: string;
  agencyFullName?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const DEFAULT_OFFICIAL_LOGO = '/assets/aistudio/Crest_of_the_UTeM_Auxiliary_Police_233baca3.png';

export const ShieldLogo: React.FC<ShieldLogoProps> = ({
  customLogoUrl,
  agencyName,
  agencyFullName,
  className = '',
  size = 'md',
}) => {
  const [imageError, setImageError] = useState(false);
  const activeLogoSrc = customLogoUrl || DEFAULT_OFFICIAL_LOGO;

  const sizeClasses = {
    sm: 'max-h-[36px] max-w-[40px]',
    md: 'max-h-[72px] max-w-[80px]',
    lg: 'max-h-[135px] max-w-[150px]',
    xl: 'max-h-[180px] max-w-[200px]',
  }[size];

  if (!imageError) {
    return (
      <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
        <img
          src={activeLogoSrc}
          alt="Lencana Rasmi Polis Bantuan"
          className={`object-contain transition-all duration-200 drop-shadow-xs ${sizeClasses}`}
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  // Fallback crisp SVG representation if image file is unreachable
  const dimensions = {
    sm: { width: 40, height: 50 },
    md: { width: 70, height: 88 },
    lg: { width: 120, height: 150 },
    xl: { width: 160, height: 200 },
  }[size];

  return (
    <div className={`relative inline-block select-none ${className}`}>
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox="0 0 160 208"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-sm"
      >
        <defs>
          <clipPath id="shieldInnerFallback">
            <path d="M12 18 C12 18, 50 12, 80 12 C110 12, 148 18, 148 18 C148 18, 150 95, 140 135 C130 170, 80 198, 80 198 C80 198, 30 170, 20 135 C10 95, 12 18, 12 18 Z" />
          </clipPath>
        </defs>

        <path
          d="M10 16 C10 16, 50 10, 80 10 C110 10, 150 16, 150 16 C150 16, 152 96, 142 138 C131 174, 80 202, 80 202 C80 202, 29 174, 18 138 C8 96, 10 16, 10 16 Z"
          fill="#000000"
        />
        <path
          d="M14 20 C14 20, 50 14, 80 14 C110 14, 146 20, 146 20 C146 20, 148 94, 138 134 C128 168, 80 194, 80 194 C80 194, 32 168, 22 134 C12 94, 14 20, 14 20 Z"
          fill="#FFFFFF"
        />

        <g clipPath="url(#shieldInnerFallback)">
          <rect x="0" y="128" width="160" height="20" fill="#FFD700" />
          <rect x="0" y="148" width="160" height="60" fill="#0D47A1" />
        </g>

        <text
          x="80"
          y="46"
          textAnchor="middle"
          fill="#000000"
          fontFamily="Arial, sans-serif"
          fontWeight="900"
          fontSize="17"
          letterSpacing="0.5"
        >
          POLIS
        </text>
        <text
          x="80"
          y="66"
          textAnchor="middle"
          fill="#000000"
          fontFamily="Arial, sans-serif"
          fontWeight="900"
          fontSize="17"
          letterSpacing="0.5"
        >
          BANTUAN
        </text>

        <g transform="translate(25, 74)">
          <circle cx="16" cy="18" r="14" fill="#0D47A1" />
          <path d="M4 14 H28 M4 18 H28 M4 22 H28 M4 10 H28 M4 26 H28" stroke="#FFFFFF" strokeWidth="1.2" />
          <text
            x="34"
            y="24"
            fill="#0D47A1"
            fontFamily="Arial, sans-serif"
            fontWeight="900"
            fontSize="18"
            letterSpacing="-0.5"
          >
            {agencyName || 'PB'}
          </text>
          <text
            x="55"
            y="35"
            textAnchor="middle"
            fill="#001B3A"
            fontFamily="Arial, sans-serif"
            fontWeight="bold"
            fontSize="4.2"
            letterSpacing="-0.1"
          >
            {(agencyFullName || 'POLIS BANTUAN').toUpperCase()}
          </text>
        </g>
      </svg>
    </div>
  );
};
