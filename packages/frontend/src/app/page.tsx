'use client';

import { useEffect, useState } from 'react';
import { ValueLandscapeMap } from '@/components/ValueLandscapeMap';
import { DimensionsList } from '@/components/DimensionsList';
import { MembersList } from '@/components/MembersList';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const COMMUNITY_ID = 'demo-community';

interface Projection {
  id: string;
  technique: string;
  coordinates: Record<string, number[]>;
  metadata: any;
  createdAt: string;
}

interface Profile {
  id: string;
  memberId: string;
  scores: Record<string, number>;
}

interface Dimension {
  id: string;
  key: string;
  name: string;
  descriptionMarkdown: string;
}

export default function Home() {
  const [projection, setProjection] = useState<Projection | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load dimensions
      const dimsRes = await fetch(`${API_URL}/api/dimensions?communityId=${COMMUNITY_ID}`);
      const dimsData = await dimsRes.json();
      setDimensions(dimsData);

      // Load profiles
      const profilesRes = await fetch(`${API_URL}/api/profiles?communityId=${COMMUNITY_ID}`);
      const profilesData = await profilesRes.json();
      setProfiles(profilesData);

      // Try to load latest projection
      try {
        const projRes = await fetch(
          `${API_URL}/api/projections/latest?communityId=${COMMUNITY_ID}&technique=pca`
        );
        if (projRes.ok) {
          const projData = await projRes.json();
          setProjection(projData);
        }
      } catch (e) {
        // No projection yet
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const generateProjection = async (technique: 'pca' | 'mock') => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/api/projections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communityId: COMMUNITY_ID,
          technique,
          dimensions: 2,
        }),
      });

      if (!res.ok) {
        throw new Error(`Failed to generate projection: ${res.statusText}`);
      }

      const data = await res.json();
      setProjection(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Value Landscape Mapping Lab
          </h1>
          <p className="text-gray-600">
            Visualize member values in 2D space using dimensionality reduction
          </p>
        </header>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main visualization */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold text-gray-900">
                  Value Landscape
                </h2>
                <div className="space-x-2">
                  <button
                    onClick={() => generateProjection('pca')}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                  >
                    {loading ? 'Generating...' : 'Generate PCA'}
                  </button>
                  <button
                    onClick={() => generateProjection('mock')}
                    disabled={loading}
                    className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:bg-gray-400"
                  >
                    Mock Projection
                  </button>
                </div>
              </div>

              {projection ? (
                <>
                  <ValueLandscapeMap projection={projection} />
                  <div className="mt-4 text-sm text-gray-600">
                    <p>
                      <strong>Technique:</strong> {projection.technique.toUpperCase()}
                    </p>
                    {projection.metadata?.totalExplainedVariance && (
                      <p>
                        <strong>Variance explained:</strong>{' '}
                        {(projection.metadata.totalExplainedVariance * 100).toFixed(1)}%
                      </p>
                    )}
                    <p>
                      <strong>Generated:</strong>{' '}
                      {new Date(projection.createdAt).toLocaleString()}
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  No projection generated yet. Click "Generate PCA" to create one.
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Members ({profiles.length})
              </h3>
              <MembersList profiles={profiles} />
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                Value Dimensions ({dimensions.length})
              </h3>
              <DimensionsList dimensions={dimensions} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
