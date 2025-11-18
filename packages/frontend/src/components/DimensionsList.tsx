'use client';

import { useState } from 'react';

interface Dimension {
  id: string;
  key: string;
  name: string;
  descriptionMarkdown: string;
}

interface DimensionsListProps {
  dimensions: Dimension[];
}

export function DimensionsList({ dimensions }: DimensionsListProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (dimensions.length === 0) {
    return <p className="text-gray-500 text-sm">No dimensions defined yet</p>;
  }

  return (
    <div className="space-y-2 max-h-96 overflow-y-auto">
      {dimensions.map((dim) => (
        <div key={dim.id} className="border border-gray-200 rounded">
          <button
            onClick={() => setExpanded(expanded === dim.id ? null : dim.id)}
            className="w-full p-3 text-left bg-gray-50 hover:bg-gray-100 transition-colors"
          >
            <p className="font-medium text-gray-900">{dim.name}</p>
            <p className="text-xs text-gray-500 mt-1">
              Key: <code className="bg-gray-200 px-1 rounded">{dim.key}</code>
            </p>
          </button>
          {expanded === dim.id && (
            <div className="p-3 bg-white border-t border-gray-200">
              <div className="prose prose-sm max-w-none">
                <div className="text-sm text-gray-700 whitespace-pre-wrap">
                  {dim.descriptionMarkdown}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
