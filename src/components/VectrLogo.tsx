import React from 'react';

interface VectrLogoProps {
  className?: string;
  size?: number;
  isDarkMode?: boolean;
}

export const VectrLogo: React.FC<VectrLogoProps> = ({ className = '', size = 32, isDarkMode = false }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 300 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={`vectr-grad-main-${isDarkMode ? 'dark' : 'light'}`} x1="50" y1="20" x2="250" y2="280" gradientUnits="userSpaceOnUse">
          {isDarkMode ? (
            <>
              <stop offset="0%" stopColor="#E2FF55" />
              <stop offset="50%" stopColor="#CCFF00" />
              <stop offset="100%" stopColor="#A3D900" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#3F3F46" />
              <stop offset="50%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#09090B" />
            </>
          )}
        </linearGradient>

        <linearGradient id={`vectr-grad-silver-${isDarkMode ? 'dark' : 'light'}`} x1="0" y1="0" x2="300" y2="300" gradientUnits="userSpaceOnUse">
          {isDarkMode ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#EEFF88" />
              <stop offset="100%" stopColor="#CCFF00" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#52525B" />
            </>
          )}
        </linearGradient>

        <linearGradient id={`vectr-grad-wing-${isDarkMode ? 'dark' : 'light'}`} x1="20" y1="50" x2="280" y2="250" gradientUnits="userSpaceOnUse">
          {isDarkMode ? (
            <>
              <stop offset="0%" stopColor="#CCFF00" />
              <stop offset="100%" stopColor="#88B300" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#71717A" />
              <stop offset="100%" stopColor="#27272A" />
            </>
          )}
        </linearGradient>

        <filter id={`vectr-glow-${isDarkMode ? 'dark' : 'light'}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodColor={isDarkMode ? "#CCFF00" : "#18181B"} floodOpacity={isDarkMode ? "0.4" : "0.3"} />
        </filter>
      </defs>

      <g filter={`url(#vectr-glow-${isDarkMode ? 'dark' : 'light'})`}>
        {/* Background Arch/Ring */}
        <path
          d="M 100 120 A 55 55 0 0 1 200 120"
          stroke={`url(#vectr-grad-main-${isDarkMode ? 'dark' : 'light'})`}
          strokeWidth="22"
          strokeLinecap="round"
          fill="none"
        />

        {/* Left Wing Accent */}
        <path
          d="M 60 132 L 105 138 L 125 200 L 110 160 L 60 132 Z"
          fill={`url(#vectr-grad-wing-${isDarkMode ? 'dark' : 'light'})`}
          opacity="0.9"
        />

        {/* Right Wing Accent */}
        <path
          d="M 240 132 L 195 138 L 175 200 L 190 160 L 240 132 Z"
          fill={`url(#vectr-grad-wing-${isDarkMode ? 'dark' : 'light'})`}
          opacity="0.9"
        />

        {/* Main Central V Shape */}
        <path
          d="M 85 75 L 150 240 L 215 75 L 180 102 L 150 185 L 120 102 Z"
          fill={`url(#vectr-grad-main-${isDarkMode ? 'dark' : 'light'})`}
        />

        {/* Top Metallic Horn Highlights */}
        <path
          d="M 85 75 L 120 102 L 110 130 Z"
          fill={`url(#vectr-grad-silver-${isDarkMode ? 'dark' : 'light'})`}
          opacity="0.7"
        />
        <path
          d="M 215 75 L 180 102 L 190 130 Z"
          fill={`url(#vectr-grad-silver-${isDarkMode ? 'dark' : 'light'})`}
          opacity="0.7"
        />
      </g>
    </svg>
  );
};
