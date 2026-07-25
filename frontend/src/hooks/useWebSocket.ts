import { useEffect, useRef, useCallback } from 'react';
import type { WsInboundMessage, WsServerFrame } from '../dto/chat/chatDto';

interface UseWebSocketOptions {
  url: string;
  onMessage: (frame: WsServerFrame) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (event: Event) => void;
}

interface UseWebSocketReturn {
  send: (msg: WsInboundMessage) => void;
  isConnected: () => boolean;
}

export function useWebSocket({
  url,
  onMessage,
  onOpen,
  onClose,
  onError,
}: UseWebSocketOptions): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);

  useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);
  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useEffect(() => {
    if (!url) return;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      onOpenRef.current?.();
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const frame: WsServerFrame = JSON.parse(event.data as string);
        onMessageRef.current(frame);
      } catch {
        console.error('[useWebSocket] Failed to parse server frame:', event.data);
      }
    };

    ws.onclose = () => {
      onCloseRef.current?.();
    };

    ws.onerror = (event: Event) => {
      onErrorRef.current?.(event);
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [url]);

  const send = useCallback((msg: WsInboundMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.warn('[useWebSocket] Cannot send — socket not open');
      return;
    }
    ws.send(JSON.stringify(msg));
  }, []);

  const isConnected = useCallback(() => {
    return wsRef.current?.readyState === WebSocket.OPEN;
  }, []);

  return { send, isConnected };
}
