import React from 'react';

interface PdrmWatermarkProps {
  customWatermarkUrl?: string | null;
  className?: string;
  opacity?: number;
}

export const PdrmWatermark: React.FC<PdrmWatermarkProps> = ({
  customWatermarkUrl,
  className = '',
  opacity = 0.15,
}) => {
  if (customWatermarkUrl) {
    return (
      <div
        className={`pointer-events-none select-none flex items-center justify-center ${className}`}
        style={{ opacity }}
      >
        <img
          src={customWatermarkUrl}
          alt="Watermark PDRM"
          className="max-h-[300px] max-w-[300px] object-contain filter grayscale"
        />
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none select-none flex items-center justify-center ${className}`}
      style={{ opacity }}
    >
      {/* Official PDRM Crest Vector */}
      <svg
        width="340"
        height="320"
        viewBox="0 0 340 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[280px] h-[260px] md:w-[320px] md:h-[300px]"
      >
        {/* Crown / Top Arch */}
        <g stroke="#000000" strokeWidth="2.5" fill="none">
          <path d="M120 40 Q170 10 220 40 Q170 50 120 40 Z" />
          <path d="M140 38 Q170 20 200 38" />
          <circle cx="170" cy="18" r="6" />
          <path d="M165 24 L175 24" />
        </g>
        
        {/* Arabic Inscription Placeholder Arc */}
        <text
          x="170"
          y="42"
          textAnchor="middle"
          fill="#000000"
          fontSize="14"
          fontWeight="bold"
          fontFamily="Arial, sans-serif"
        >
          الله محمد
        </text>

        {/* Kris Cross behind Tiger */}
        <g stroke="#000000" strokeWidth="3">
          <line x1="85" y1="95" x2="255" y2="195" />
          <line x1="255" y1="95" x2="85" y2="195" />
        </g>

        {/* Wreath / Rice Sheaf (Padi) surrounding */}
        <g stroke="#000000" strokeWidth="2" fill="none">
          <path d="M100 70 C70 110, 70 180, 105 220 C125 245, 155 255, 170 255 C185 255, 215 245, 235 220 C270 180, 270 110, 240 70" />
          <path d="M110 80 C85 115, 85 175, 115 210" />
          <path d="M230 80 C255 115, 255 175, 225 210" />
          {/* Leaves detailing */}
          <circle cx="95" cy="110" r="7" />
          <circle cx="85" cy="140" r="7" />
          <circle cx="85" cy="170" r="7" />
          <circle cx="98" cy="200" r="7" />
          <circle cx="245" cy="110" r="7" />
          <circle cx="255" cy="140" r="7" />
          <circle cx="255" cy="170" r="7" />
          <circle cx="242" cy="200" r="7" />
        </g>

        {/* Tiger Head Center Silhouette */}
        <g stroke="#000000" strokeWidth="2.5" fill="none">
          {/* Tiger contour */}
          <path d="M135 115 Q170 95 205 115 Q220 145 170 180 Q120 145 135 115 Z" />
          {/* Ears */}
          <path d="M135 115 L125 100 L145 105" />
          <path d="M205 115 L215 100 L195 105" />
          {/* Eyes & Whiskers */}
          <circle cx="155" cy="130" r="3" fill="#000000" />
          <circle cx="185" cy="130" r="3" fill="#000000" />
          <path d="M165 145 L170 152 L175 145 Z" fill="#000000" />
          <line x1="145" y1="145" x2="125" y2="148" />
          <line x1="145" y1="152" x2="125" y2="160" />
          <line x1="195" y1="145" x2="215" y2="148" />
          <line x1="195" y1="152" x2="215" y2="160" />
        </g>

        {/* Banner / Scroll at bottom */}
        <g stroke="#000000" strokeWidth="2.5" fill="#FFFFFF">
          <path d="M70 250 C120 235, 220 235, 270 250 L260 275 C210 260, 130 260, 80 275 Z" />
          <path d="M70 250 L55 260 L80 275" />
          <path d="M270 250 L285 260 L260 275" />
        </g>

        {/* Scroll Text */}
        <text
          x="170"
          y="266"
          textAnchor="middle"
          fill="#000000"
          fontSize="14"
          fontWeight="900"
          fontFamily="Arial, sans-serif"
          letterSpacing="1"
        >
          POLIS DIRAJA MALAYSIA
        </text>
      </svg>
    </div>
  );
};
