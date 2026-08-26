import { Bookmark, Clock, Sparkles } from 'lucide-react';

interface ProfileCardProps {
  name: string;
  role: string;
  interests: string[];
  savedCount: number;
  searchCount: number;
  classificationCount: number;
}

export default function ProfileCard({
  name,
  role,
  interests,
  savedCount,
  searchCount,
  classificationCount,
}: ProfileCardProps) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="rounded-lg border border-hairline bg-white p-6">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-deep-blue text-base font-bold text-white">
          {initials}
        </span>
        <div>
          <h1 className="text-lg font-bold text-ink">{name}</h1>
          <p className="text-sm text-muted">{role}</p>
        </div>
      </div>

      {interests.length > 0 && (
        <div className="mt-5">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Research interests</h2>
          <div className="flex flex-wrap gap-1.5">
            {interests.map((i) => (
              <span key={i} className="rounded-full bg-light-blue px-2.5 py-1 text-xs font-medium text-deep-blue">
                {i}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-3 border-t border-hairline pt-5">
        <Stat icon={<Bookmark size={16} />} label="Saved" value={savedCount} />
        <Stat icon={<Clock size={16} />} label="Recent searches" value={searchCount} />
        <Stat icon={<Sparkles size={16} />} label="Classifications" value={classificationCount} />
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1.5 text-navy">
        {icon}
        <span className="text-xl font-bold">{value}</span>
      </div>
      <p className="mt-1 text-[11px] text-muted">{label}</p>
    </div>
  );
}
