import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Room,
  RoomEvent,
  Track,
  LocalVideoTrack,
} from 'livekit-client';
import { Video, VideoOff, Mic, MicOff, Monitor, ZapOff, LogOut } from 'react-feather';
import { startLivestream, endLivestream } from '../../api/livestream/livestreamApi';
import type { StartLivestreamRequest } from '../../dto/livestreamDto';
import { LivestreamForm } from './LivestreamForm';
import { LivestreamChat, type ChatMessage, type ChatMessageReply } from '../../components/livestream/LivestreamChat';
import { useAuthStore } from '../../stores/authStore';

type StudioState = 'form' | 'starting' | 'live' | 'ended';

export default function StartLivestreamPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isLecturer = user?.role?.toLowerCase() === 'lecturer';

  const [studioState, setStudioState] = useState<StudioState>('form');
  const [error, setError] = useState('');

  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [screenOn, setScreenOn] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [replyTarget, setReplyTarget] = useState<ChatMessageReply | null>(null);

  const roomRef = useRef<Room | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const streamIdRef = useRef<number | null>(null);

  const handleFormSubmit = async (formData: StartLivestreamRequest) => {
    setStudioState('starting');
    setError('');

    const resp = await startLivestream(formData, (msg) => {
      setError(msg);
      setStudioState('form');
    });
    if (!resp) return;

    streamIdRef.current = resp.id;

    const room = new Room();
    roomRef.current = room;

    room.on(RoomEvent.DataReceived, (payload, participant) => {
      try {
        const { body, sentAt, replyTo } = JSON.parse(new TextDecoder().decode(payload));
        const isLecturer = participant?.identity?.startsWith('lecturer:') ?? false;
        setChatMessages((prev) => [
          ...prev,
          {
            id: `${participant?.identity}-${sentAt}`,
            body,
            senderName: participant?.name ?? 'Viewer',
            isLecturer,
            sentAt,
            replyTo,
          },
        ]);
      } catch {
        // ignore
      }
    });

    room.on(RoomEvent.ParticipantConnected, () =>
      setViewerCount(room.remoteParticipants.size),
    );
    room.on(RoomEvent.ParticipantDisconnected, () =>
      setViewerCount(room.remoteParticipants.size),
    );

    room.on(RoomEvent.Disconnected, () => setStudioState('ended'));

    try {
      await room.connect(resp.livekit_url, resp.livekit_token);
      await room.localParticipant.setCameraEnabled(true);
      await room.localParticipant.setMicrophoneEnabled(true);

      const camPub = Array.from(room.localParticipant.videoTrackPublications.values()).find(
        (p) => p.source === Track.Source.Camera,
      );
      if (camPub?.track && previewVideoRef.current) {
        (camPub.track as LocalVideoTrack).attach(previewVideoRef.current);
      }

      setStudioState('live');
    } catch {
      setError('Could not connect to LiveKit. Check your network and try again.');
      setStudioState('form');
    }
  };

  const toggleCamera = async () => {
    if (!roomRef.current) return;
    const next = !cameraOn;
    await roomRef.current.localParticipant.setCameraEnabled(next);
    setCameraOn(next);

    if (next) {
      const camPub = Array.from(
        roomRef.current.localParticipant.videoTrackPublications.values(),
      ).find((p) => p.source === Track.Source.Camera);
      if (camPub?.track && previewVideoRef.current) {
        (camPub.track as LocalVideoTrack).attach(previewVideoRef.current);
      }
    }
  };

  const toggleMic = async () => {
    if (!roomRef.current) return;
    const next = !micOn;
    await roomRef.current.localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
  };

  const toggleScreenShare = async () => {
    if (!roomRef.current) return;
    const next = !screenOn;
    await roomRef.current.localParticipant.setScreenShareEnabled(next);
    setScreenOn(next);

    if (next) {
      const screenPub = Array.from(
        roomRef.current.localParticipant.videoTrackPublications.values(),
      ).find((p) => p.source === Track.Source.ScreenShare);
      if (screenPub?.track && screenVideoRef.current) {
        (screenPub.track as LocalVideoTrack).attach(screenVideoRef.current);
      }
    }
  };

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
        isLecturer: true,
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

  const handleEndStream = async () => {
    if (!streamIdRef.current) return;
    await endLivestream(streamIdRef.current, setError);
  };

  useEffect(() => {
    if (user && !isLecturer) {
      navigate('/livestream', { replace: true });
    }
  }, [user, isLecturer, navigate]);

  if (!user || !isLecturer) {
    return null;
  }

  if (studioState === 'form') {
    return (
      <div className="bg-[#141414] w-full py-10 flex flex-col items-center">
        <LivestreamForm
          onSubmit={handleFormSubmit}
          error={error}
          onCancel={() => navigate(-1)}
        />
      </div>
    );
  }

  if (studioState === 'starting') {
    return (
      <div className="bg-[#141414] h-full w-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#c67c5e] border-t-transparent rounded-full animate-spin" />
          <p className="font-serif text-zinc-400">Starting your stream…</p>
        </div>
      </div>
    );
  }

  if (studioState === 'ended') {
    return (
      <div className="bg-[#141414] h-full w-full flex flex-col items-center justify-center gap-4">
        <p className="font-serif text-2xl text-white tracking-wide">Stream ended</p>
        <p className="font-serif text-zinc-400 text-sm">Thanks for going live!</p>
        <button
          // onClick={() => navigate('/lecturer/livestream')}
          onClick={() => setStudioState('form')}
          className="mt-4 px-6 py-2 rounded-md bg-white text-black font-serif text-sm hover:bg-gray-300 transition-colors duration-200 active:scale-95"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#141414] h-full w-full flex overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          <span className="bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
            LIVE
          </span>
          <span className="text-zinc-400 text-xs flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            {viewerCount} watching
          </span>
          {error && <p className="text-red-500 text-xs ml-2">{error}</p>}

          <button
            onClick={handleEndStream}
            className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-md border border-red-700 text-red-400 hover:bg-red-900/30 transition-all duration-200 active:scale-95 text-xs font-serif"
          >
            <LogOut size={13} />
            End stream
          </button>
        </div>

        <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
          <video
            ref={screenVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-contain ${screenOn ? 'block' : 'hidden'}`}
          />
          <video
            ref={previewVideoRef}
            autoPlay
            playsInline
            muted
            className={`${
              screenOn
                ? 'absolute bottom-4 right-4 w-40 h-24 rounded-lg object-cover border border-zinc-700'
                : 'w-full h-full object-contain'
            } ${!cameraOn && !screenOn ? 'hidden' : ''}`}
          />
          {!cameraOn && !screenOn && (
            <div className="flex flex-col items-center gap-3 text-zinc-600">
              <VideoOff size={48} />
              <p className="font-serif text-sm">Camera is off</p>
            </div>
          )}
        </div>

        <div className="flex-shrink-0 flex items-center justify-center gap-4 px-4 py-3 border-t border-zinc-800">
          <ControlButton
            active={cameraOn}
            onClick={toggleCamera}
            icon={cameraOn ? <Video size={18} /> : <VideoOff size={18} />}
            label={cameraOn ? 'Camera on' : 'Camera off'}
          />
          <ControlButton
            active={micOn}
            onClick={toggleMic}
            icon={micOn ? <Mic size={18} /> : <MicOff size={18} />}
            label={micOn ? 'Mic on' : 'Mic off'}
          />
          <ControlButton
            active={screenOn}
            onClick={toggleScreenShare}
            icon={screenOn ? <ZapOff size={18} /> : <Monitor size={18} />}
            label={screenOn ? 'Stop sharing' : 'Share screen'}
          />
        </div>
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

function ControlButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex flex-col items-center gap-1 p-3 rounded-lg transition-all duration-200 active:scale-90 ${
        active
          ? 'bg-zinc-800 text-white hover:bg-zinc-700'
          : 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
      }`}
    >
      {icon}
      <span className="text-[10px] font-serif">{label}</span>
    </button>
  );
}