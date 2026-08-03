import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Radio, Search, Video, X } from 'react-feather';
import { browseLivestreams } from '../../api/livestream/livestreamApi';
import type { LivestreamListItem } from '../../dto/livestreamDto';
import { useDebounce } from '../../util/useDebounce';
import { LivestreamCard } from '../../components/livestream/LivestreamCard';
import { LivestreamSkeletonCard } from '../../components/livestream/LivestreamSkeletonCard';
import { BUTTON_THEMES } from '../../util/styles';
import { useAuthStore } from '../../stores/authStore';

export default function LivestreamBrowsePage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isLecturer = user?.role?.toLowerCase() === 'lecturer';

  const [query, setQuery] = useState('');
  const [streams, setStreams] = useState<LivestreamListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedQuery = useDebounce(query, 400);

  const fetchStreams = useCallback(async (q?: string) => {
    setLoading(true);
    setError('');
    const result = await browseLivestreams(q || undefined, setError);
    setStreams(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchStreams(debouncedQuery || undefined);
  }, [debouncedQuery, fetchStreams]);

  return (
    <div className="bg-[#141414] w-full py-10 flex flex-col items-center">
      <div className="w-4/5 mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Radio size={22} className="text-[#c67c5e]" />
            <h1 className="text-3xl font-serif tracking-wide text-white">Live Now</h1>
          </div>
          <p className="text-zinc-400 font-serif text-sm ml-9">
            Join a free live session from our lecturers
          </p>
        </div>

        {isLecturer && (
          <button
            onClick={() => navigate('/lecturer/livestream')}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-white text-black font-serif text-sm hover:bg-gray-300 transition-all duration-200 active:scale-95"
          >
            <Video size={16} />
            Start a livestream
          </button>
        )}
      </div>

      {/* <SearchBar
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onClear={() => setQuery('')}
        placeholder="Search livestreams..."
      /> */}

      <div className="my-5 w-3/5 border-2 border-[#666666] rounded-lg p-3 flex items-center gap-4">
        <Search size={20} className="text-zinc-400 flex-shrink-0" />
        <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent focus:outline-none font-serif text-lg tracking-wide text-white placeholder:font-serif placeholder:text-lg placeholder:tracking-wide placeholder:text-zinc-500"
            placeholder="Search for a livestream..."
        />
        {query && (
            <button onClick={() => setQuery("")} className={BUTTON_THEMES.icon}>
                <X size={16} />
            </button>
        )}
      </div>

      {error && (
        <p className="mt-4 font-serif text-red-500 text-sm w-4/5">{error}</p>
      )}

      <div className="grid grid-cols-5 gap-4 w-4/5 mt-6">
        {loading
          ? Array.from({ length: 10 }).map((_, i) => (
              <LivestreamSkeletonCard key={i} />
            ))
          : streams.length > 0
          ? streams.map((s) => (
              <LivestreamCard
                key={s.id}
                stream={s}
                onClick={() => navigate(`/livestream/${s.id}`)}
              />
            ))
          : (
            <div className="col-span-5 flex flex-col items-center py-20 gap-3">
              <Radio size={40} className="text-zinc-700" />
              <p className="font-serif text-zinc-500 text-lg">
                {query ? 'No livestreams match your search.' : 'No live sessions right now.'}
              </p>
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="text-zinc-400 hover:text-white text-sm transition-colors duration-200"
                >
                  Clear search
                </button>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
