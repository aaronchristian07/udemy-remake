import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Room, RoomEvent, Track } from 'livekit-client';
import { Users, AlertCircle, Radio } from 'react-feather';
import { getLivestream, getLivestreamToken } from '../../api/livestream/livestreamApi';
import type { LivestreamDetail } from '../../dto/livestreamDto';
import { BUTTON_THEMES } from '../../util/styles';
import { LivestreamChat, type ChatMessage, type ChatMessageReply } from '../../components/livestream/LivestreamChat';

type PageState = 'loading' | 'preview' | 'joining' | 'watching' | 'ended' | 'error';

export default function LivestreamViewerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const streamId = Number(id);

  const [pageState, setPageState] = useState<PageState>('loading');
  const [detail, setDetail] = useState<LivestreamDetail | null>(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [error, setError] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [replyTarget, setReplyTarget] = useState<ChatMessageReply | null>(null);

  const [screenShareActive, setScreenShareActive] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const roomRef = useRef<Room | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getLivestream(streamId, (msg) => {
          if (!cancelled) { setError(msg); setPageState('error'); }
        });
        if (cancelled) return;
        if (!data) return;
        setDetail(data);
        setViewerCount(data.viewer_count);
        setPageState(data.status === 'ended' ? 'ended' : 'preview');
      } catch (err: any) {
        if (cancelled) return;
        if (err?.response?.status === 410) {
          setPageState('ended');
        } else {
          setError('Failed to load livestream.');
          setPageState('error');
        }
      }
    })();
    return () => { cancelled = true; };
  }, [streamId]);

  const joinStream = async () => {
    setPageState('joining');
    const tokenData = await getLivestreamToken(streamId, (msg) => {
      setError(msg);
      setPageState('preview');
    });
    if (!tokenData) return;

    const room = new Room();
    roomRef.current = room;

    room.on(RoomEvent.TrackSubscribed, (track, _pub, _participant) => {
      if (track.source === Track.Source.ScreenShare && screenVideoRef.current) {
        track.attach(screenVideoRef.current);
        setScreenShareActive(true);
      } else if (track.source === Track.Source.Camera && cameraVideoRef.current) {
        track.attach(cameraVideoRef.current);
        setCameraActive(true);
      } else if (track.kind === Track.Kind.Audio && audioRef.current) {
        track.attach(audioRef.current);
      }
    });

    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      track.detach();
      if (track.source === Track.Source.ScreenShare) setScreenShareActive(false);
      if (track.source === Track.Source.Camera) setCameraActive(false);
    });

    room.on(RoomEvent.DataReceived, (payload, participant) => {
      try {
        const { body, sentAt, replyTo } = JSON.parse(new TextDecoder().decode(payload));
        const isLecturer = participant?.identity?.startsWith('lecturer:') ?? false;
        setChatMessages((prev) => [
          ...prev,
          {
            id: `${participant?.identity}-${sentAt}`,
            body,
            senderName: participant?.name ?? 'Unknown',
            isLecturer,
            sentAt,
            replyTo,
          },
        ]);
      } catch {
        // ignore
      }
    });

    room.on(RoomEvent.ParticipantConnected, () => {
      setViewerCount(room.remoteParticipants.size);
    });

    room.on(RoomEvent.ParticipantDisconnected, () => {
      setViewerCount(room.remoteParticipants.size);
    });

    room.on(RoomEvent.Disconnected, () => {
      setPageState('ended');
    });

    try {
      await room.connect(tokenData.livekit_url, tokenData.livekit_token);
      setViewerCount(room.remoteParticipants.size);
      setPageState('watching');
    } catch {
      setError('Could not connect to the livestream. Please try again.');
      setPageState('preview');
    }
  };

  useEffect(() => {
    return () => {
      roomRef.current?.disconnect();
    };
  }, []);
  
  useEffect(() => {
    if (pageState !== 'watching' || !roomRef.current) return;
    roomRef.current.remoteParticipants.forEach((participant) => {
      participant.videoTrackPublications.forEach((pub) => {
        if (!pub.track) return;
        if (pub.source === Track.Source.ScreenShare && screenVideoRef.current) {
          pub.track.attach(screenVideoRef.current);
          setScreenShareActive(true);
        } else if (pub.source === Track.Source.Camera && cameraVideoRef.current) {
          pub.track.attach(cameraVideoRef.current);
          setCameraActive(true);
        }
      });
      participant.audioTrackPublications.forEach((pub) => {
        if (pub.track && audioRef.current) pub.track.attach(audioRef.current);
      });
    });
  }, [pageState]);

  const sendChat = () => {
    const body = chatInput.trim();
    if (!body || !roomRef.current) return;
    const sentAt = Date.now();
    const payload = new TextEncoder().encode(
      JSON.stringify({ body, sentAt, replyTo: replyTarget ?? undefined }),
    );
    roomRef.current.localParticipant.publishData(payload, { reliable: true });
    setChatMessages((prev) => [
      ...prev,
      {
        id: `me-${sentAt}`,
        body,
        senderName: 'You',
        isLecturer: false,
        sentAt,
        replyTo: replyTarget ?? undefined,
      },
    ]);
    setChatInput('');
    setReplyTarget(null);
  };

  const handleReply = (message: ChatMessage) => {
    setReplyTarget({
      id: message.id,
      senderName: message.senderName,
      body: message.body,
      isLecturer: message.isLecturer,
    });
  };

  if (pageState === 'loading') return <LoadingShell />;

  if (pageState === 'error') {
    return (
      <div className="bg-[#141414] w-full py-20 flex flex-col items-center gap-4">
        <AlertCircle size={36} className="text-red-500" />
        <p className="font-serif text-zinc-300 text-lg">{error || 'Something went wrong.'}</p>
        <button onClick={() => navigate(-1)} className={BUTTON_THEMES.text}>← Go back</button>
      </div>
    );
  }

  if (pageState === 'ended') {
    return (
      <div className="bg-[#141414] w-full py-20 flex flex-col items-center gap-4">
        <Radio size={40} className="text-zinc-600" />
        <p className="font-serif text-2xl text-white tracking-wide">This stream has ended</p>
        {detail && <p className="font-serif text-zinc-400">{detail.title}</p>}
        <button
          onClick={() => navigate('/livestream')}
          className="mt-4 px-6 py-2 rounded-md bg-white text-black font-serif text-sm hover:bg-gray-300 transition-colors duration-200 active:scale-95"
        >
          Browse other livestreams
        </button>
      </div>
    );
  }

  if (pageState === 'preview' && detail) {
    return (
      <div className="bg-[#141414] w-full py-10 flex flex-col items-center">
        <div className="w-4/5 flex flex-col gap-6">
          <button onClick={() => navigate(-1)} className={`${BUTTON_THEMES.text} self-start`}>
            ← Back
          </button>

          <div className="flex gap-6">
            <div className="w-3/5 rounded-lg overflow-hidden bg-zinc-900 aspect-video flex-shrink-0">
              {detail.thumbnail_url ? (
                <img src={detail.thumbnail_url} alt={detail.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Radio size={48} className="text-zinc-700" />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 justify-center">
              <span className="self-start bg-red-600 text-white text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                LIVE
              </span>

              <h1 className="text-2xl font-serif tracking-wide text-white leading-snug">
                {detail.title}
              </h1>

              {detail.description && (
                <p className="text-zinc-400 font-serif text-sm leading-relaxed">
                  {detail.description}
                </p>
              )}

              <div className="flex items-center gap-3">
                {detail.lecturer_profile_picture ? (
                  <img
                    src={detail.lecturer_profile_picture}
                    alt={detail.lecturer_username}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-zinc-700" />
                )}
                <div>
                  <p className="text-white text-sm font-serif">{detail.lecturer_username}</p>
                  <p className="text-zinc-500 text-xs">Lecturer</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-zinc-400 text-sm">
                <Users size={14} />
                <span>{viewerCount} watching</span>
              </div>

              {error && <p className="text-red-500 text-sm font-serif">{error}</p>}

              <button
                onClick={joinStream}
                className="mt-2 px-8 py-2.5 rounded-md bg-[#c67c5e] text-white font-serif text-sm hover:bg-[#b36b4d] transition-colors duration-200 active:scale-95 self-start"
              >
                Join Stream
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageState === 'joining') {
    return (
      <div className="bg-[#141414] w-full h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#c67c5e] border-t-transparent rounded-full animate-spin" />
          <p className="font-serif text-zinc-400">Connecting to livestream…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#141414] h-full w-full flex overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <button onClick={() => navigate(-1)} className={`${BUTTON_THEMES.text} text-xs`}>←</button>
          <span className="bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
            LIVE
          </span>
          <h2 className="font-serif text-white text-sm truncate flex-1">{detail?.title}</h2>
          <div className="flex items-center gap-1.5 text-zinc-400 flex-shrink-0">
            <Users size={13} />
            <span className="text-xs">{viewerCount} watching</span>
          </div>
        </div>

        <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
          <video
            ref={screenVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-contain ${screenShareActive ? 'block' : 'hidden'}`}
          />
          <video
            ref={cameraVideoRef}
            autoPlay
            playsInline
            className={`${
              screenShareActive
                ? 'absolute bottom-4 right-4 w-40 h-24 rounded-lg object-cover border border-zinc-700'
                : 'w-full h-full object-contain'
            } ${!cameraActive && !screenShareActive ? 'hidden' : ''}`}
          />
          <audio ref={audioRef} autoPlay />
          {!cameraActive && !screenShareActive && (
            <div className="flex flex-col items-center gap-3 text-zinc-600">
              <Radio size={48} />
              <p className="font-serif text-sm">Waiting for the lecturer's stream…</p>
            </div>
          )}
        </div>

        {detail && (
          <div className="flex-shrink-0 flex items-center gap-3 px-4 py-2.5 border-t border-zinc-800">
            {detail.lecturer_profile_picture ? (
              <img
                src={detail.lecturer_profile_picture}
                alt={detail.lecturer_username}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-zinc-700" />
            )}
            <span className="text-zinc-300 text-sm font-serif">{detail.lecturer_username}</span>
          </div>
        )}
      </div>

      <LivestreamChat
        messages={chatMessages}
        input={chatInput}
        onInputChange={setChatInput}
        onSend={sendChat}
        replyTarget={replyTarget}
        onReply={handleReply}
        onCancelReply={() => setReplyTarget(null)}
      />
    </div>
  );
}

function LoadingShell() {
  return (
    <div className="bg-[#141414] w-full py-10 flex flex-col items-center animate-pulse">
      <div className="w-4/5 flex gap-6">
        <div className="w-3/5 aspect-video rounded-lg bg-zinc-800 flex-shrink-0" />
        <div className="flex flex-col gap-4 flex-1 pt-2">
          <div className="h-5 bg-zinc-800 rounded w-1/4" />
          <div className="h-7 bg-zinc-800 rounded w-3/4" />
          <div className="h-4 bg-zinc-800 rounded w-full" />
          <div className="h-4 bg-zinc-800 rounded w-2/3" />
          <div className="flex items-center gap-3 mt-2">
            <div className="w-9 h-9 rounded-full bg-zinc-800" />
            <div className="h-4 bg-zinc-800 rounded w-32" />
          </div>
        </div>
      </div>
    </div>
  );
}