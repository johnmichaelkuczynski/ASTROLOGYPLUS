import { FC } from "react";

interface PlanetaryChartProps {
  zodiacSign: string;
  sunSign: string;
  moonSign: string;
  ascendant: string;
}

export const PlanetaryChart: FC<PlanetaryChartProps> = ({
  zodiacSign,
  sunSign,
  moonSign,
  ascendant,
}) => {
  // Calculate positions (angles) for each zodiac sign (30 degrees each)
  const zodiacPositions = {
    Aries: 0,
    Taurus: 30,
    Gemini: 60,
    Cancer: 90,
    Leo: 120,
    Virgo: 150,
    Libra: 180,
    Scorpio: 210,
    Sagittarius: 240,
    Capricorn: 270,
    Aquarius: 300,
    Pisces: 330,
  };

  // SVG dimensions
  const size = 400;
  const center = size / 2;
  const radius = size * 0.4;

  // Helper function to calculate point on circle
  const getPointOnCircle = (angle: number, r: number = radius) => {
    const radian = (angle - 90) * (Math.PI / 180);
    return {
      x: center + r * Math.cos(radian),
      y: center + r * Math.sin(radian),
    };
  };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      {/* Outer circle */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />

      {/* Zodiac divisions */}
      {Object.entries(zodiacPositions).map(([sign, angle]) => {
        const start = getPointOnCircle(angle);
        const end = getPointOnCircle(angle + 30);
        return (
          <g key={sign}>
            <line
              x1={center}
              y1={center}
              x2={start.x}
              y2={start.y}
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.3"
            />
            <text
              x={getPointOnCircle(angle + 15, radius + 25).x}
              y={getPointOnCircle(angle + 15, radius + 25).y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fill="currentColor"
            >
              {sign}
            </text>
          </g>
        );
      })}

      {/* Planetary symbols */}
      {[
        { sign: sunSign, symbol: "☉", label: "Sun" },
        { sign: moonSign, symbol: "☽", label: "Moon" },
        { sign: ascendant, symbol: "↑", label: "Asc" },
      ].map(({ sign, symbol, label }, index) => {
        if (!sign || !zodiacPositions[sign]) return null;
        const angle = zodiacPositions[sign] + 15; // Center in the sign
        const point = getPointOnCircle(angle, radius * 0.8);
        return (
          <g key={label}>
            <text
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="20"
              fill="currentColor"
              className="font-bold"
            >
              {symbol}
            </text>
            <text
              x={point.x}
              y={point.y + 20}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fill="currentColor"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
