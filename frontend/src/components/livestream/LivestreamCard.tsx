import { Users } from 'react-feather';
import type { LivestreamListItem } from '../../dto/livestreamDto';

interface Props {
  stream: LivestreamListItem;
  onClick: () => void;
}

export function LivestreamCard({ stream, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 hover:border-zinc-600 transition-all duration-200 overflow-hidden text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c67c5e]"
    >
      {/* Thumbnail */}
      <div className="relative w-full aspect-video bg-zinc-800 overflow-hidden">
        {stream.thumbnail_url ? (
          <img
            src={stream.thumbnail_url}
            alt={stream.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-zinc-900">
            <span className="text-zinc-600 font-serif text-xs tracking-widest uppercase">
              No preview
            </span>
          </div>
        )}

        {/* LIVE badge */}
        {stream.status === 'live' && (
          <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
            LIVE
          </span>
        )}

        {/* Viewer count overlay */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/70 rounded-full px-2 py-0.5">
          <Users size={10} className="text-zinc-300" />
          <span className="text-[10px] text-zinc-300">{stream.viewer_count}</span>
        </div>
      </div>

      {/* Info */}
      <div className="py-3 px-3 flex flex-col gap-2">
        <p className="text-white font-serif text-sm leading-snug line-clamp-2 group-hover:text-[#c67c5e] transition-colors duration-200">
          {stream.title}
        </p>
        <div className="flex items-center gap-2">
          {stream.lecturer_profile_picture ? (
            <img
              src={stream.lecturer_profile_picture}
              alt={stream.lecturer_username}
              className="w-5 h-5 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-5 h-5 rounded-full bg-zinc-700 flex-shrink-0" />
          )}
          <span className="text-zinc-400 text-xs truncate">{stream.lecturer_username}</span>
        </div>
      </div>
    </button>
  );
}
