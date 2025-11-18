'use client';

import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Label } from 'recharts';

interface Projection {
  coordinates: Record<string, number[]>;
  metadata?: {
    explainedVariance?: number[];
  };
}

interface ValueLandscapeMapProps {
  projection: Projection;
}

export function ValueLandscapeMap({ projection }: ValueLandscapeMapProps) {
  // Transform coordinates into recharts format
  const data = Object.entries(projection.coordinates).map(([memberId, coords]) => ({
    memberId,
    x: coords[0],
    y: coords[1],
  }));

  const explainedVariance = projection.metadata?.explainedVariance;

  return (
    <div className="w-full" style={{ height: '500px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 20, bottom: 40, left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name="PC1">
            <Label
              value={
                explainedVariance
                  ? `PC1 (${(explainedVariance[0] * 100).toFixed(1)}% variance)`
                  : 'Component 1'
              }
              position="bottom"
              offset={0}
            />
          </XAxis>
          <YAxis type="number" dataKey="y" name="PC2">
            <Label
              value={
                explainedVariance
                  ? `PC2 (${(explainedVariance[1] * 100).toFixed(1)}% variance)`
                  : 'Component 2'
              }
              angle={-90}
              position="left"
              offset={0}
            />
          </YAxis>
          <Tooltip
            content={({ payload }) => {
              if (!payload || payload.length === 0) return null;
              const point = payload[0].payload;
              return (
                <div className="bg-white p-3 border border-gray-300 rounded shadow-lg">
                  <p className="font-semibold text-gray-900">{point.memberId}</p>
                  <p className="text-sm text-gray-600">
                    x: {point.x.toFixed(2)}, y: {point.y.toFixed(2)}
                  </p>
                </div>
              );
            }}
          />
          <Scatter
            name="Members"
            data={data}
            fill="#3b82f6"
            shape={(props: any) => {
              const { cx, cy, payload } = props;
              return (
                <g>
                  <circle cx={cx} cy={cy} r={6} fill="#3b82f6" stroke="#1e40af" strokeWidth={2} />
                  <text
                    x={cx}
                    y={cy - 10}
                    textAnchor="middle"
                    fill="#374151"
                    fontSize={12}
                    fontWeight="500"
                  >
                    {payload.memberId}
                  </text>
                </g>
              );
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
