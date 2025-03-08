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
  // Define zodiac signs and their symbols
  const zodiacSigns = {
    Aries: "♈",
    Taurus: "♉",
    Gemini: "♊",
    Cancer: "♋",
    Leo: "♌",
    Virgo: "♍",
    Libra: "♎",
    Scorpio: "♏",
    Sagittarius: "♐",
    Capricorn: "♑",
    Aquarius: "♒",
    Pisces: "♓",
  } as const;

  type ZodiacSign = keyof typeof zodiacSigns;

  // Calculate positions (angles) for each zodiac sign (30 degrees each)
  const zodiacPositions = Object.fromEntries(
    Object.keys(zodiacSigns).map((sign, index) => [sign, index * 30])
  ) as Record<ZodiacSign, number>;

  // SVG dimensions
  const size = 400;
  const center = size / 2;
  const radius = size * 0.4; // Outer circle radius
  const innerRadius = radius * 0.8; // Inner circle for planetary positions

  // Helper function to calculate point on circle
  const getPointOnCircle = (angle: number, r: number = radius) => {
    const radian = (angle - 90) * (Math.PI / 180);
    return {
      x: center + r * Math.cos(radian),
      y: center + r * Math.sin(radian),
    };
  };

  return (
    <svg 
      width={size} 
      height={size} 
      viewBox={`0 0 ${size} ${size}`} 
      className="mx-auto"
    >
      {/* Background circle */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="opacity-20"
      />

      {/* Inner circle */}
      <circle
        cx={center}
        cy={center}
        r={innerRadius}
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="opacity-10"
      />

      {/* Zodiac wheel divisions and symbols */}
      {(Object.keys(zodiacPositions) as ZodiacSign[]).map((sign) => {
        const angle = zodiacPositions[sign];
        const start = getPointOnCircle(angle);
        const end = getPointOnCircle(angle + 30);
        const labelPoint = getPointOnCircle(angle + 15, radius + 25);
        const symbolPoint = getPointOnCircle(angle + 15, radius - 15);

        return (
          <g key={sign}>
            {/* Division line */}
            <line
              x1={center}
              y1={center}
              x2={start.x}
              y2={start.y}
              stroke="currentColor"
              strokeWidth="1"
              className="opacity-20"
            />
            {/* Zodiac symbol */}
            <text
              x={symbolPoint.x}
              y={symbolPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="16"
              fill="currentColor"
              className="font-astrological"
            >
              {zodiacSigns[sign]}
            </text>
            {/* Sign name */}
            <text
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fill="currentColor"
              className="opacity-70"
            >
              {sign}
            </text>
          </g>
        );
      })}

      {/* Planetary positions */}
      {[
        { sign: sunSign, symbol: "☉", label: "Sun", color: "text-yellow-500" },
        { sign: moonSign, symbol: "☽", label: "Moon", color: "text-blue-300" },
        { sign: ascendant, symbol: "Asc", label: "Rising", color: "text-purple-400" },
      ].map((planet, index) => {
        if (!planet.sign || !(planet.sign in zodiacPositions)) return null;

        const angle = zodiacPositions[planet.sign as ZodiacSign] + 15;
        const point = getPointOnCircle(angle, innerRadius * 0.8);

        return (
          <g key={planet.label} className={planet.color}>
            {/* Planet symbol */}
            <text
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="20"
              fill="currentColor"
              className="font-bold"
            >
              {planet.symbol}
            </text>
            {/* Planet label */}
            <text
              x={point.x}
              y={point.y + 20}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fill="currentColor"
            >
              {planet.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};