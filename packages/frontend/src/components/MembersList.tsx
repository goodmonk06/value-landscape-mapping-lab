'use client';

interface Profile {
  memberId: string;
  scores: Record<string, number>;
}

interface MembersListProps {
  profiles: Profile[];
}

export function MembersList({ profiles }: MembersListProps) {
  if (profiles.length === 0) {
    return <p className="text-gray-500 text-sm">No members yet</p>;
  }

  return (
    <div className="space-y-2 max-h-96 overflow-y-auto">
      {profiles.map((profile) => (
        <div
          key={profile.memberId}
          className="p-3 bg-gray-50 rounded border border-gray-200"
        >
          <p className="font-medium text-gray-900">{profile.memberId}</p>
          <p className="text-xs text-gray-500 mt-1">
            {Object.keys(profile.scores).length} dimensions scored
          </p>
        </div>
      ))}
    </div>
  );
}
