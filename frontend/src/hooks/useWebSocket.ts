import { useEffect, useRef, useCallback } from "react";
import { useAuthStore } from "../stores/authStore";
import { getChatWsUrl } from "../api/chat/chatApi";
import type { WsServerFrame, WsInboundMessage } from "../dto/chat/chatDto";

interface UseWebSocketOptions {
  onMessage: (frame: WsServerFrame) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (e: Event) => void;
  reconnectDelay?: number;
}

interface UseWebSocketReturn {
  send: (msg: WsInboundMessage) => void;
  disconnect: () => void;
}

export function useWebSocket({
  onMessage,
  onOpen,
  onClose,
  onError,
  reconnectDelay = 3000,
}: UseWebSocketOptions): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const intentionalClose = useRef(false);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);
  useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);
  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const accessToken = useAuthStore((s) => s.accessToken);

  const clearReconnectTimer = () => {
    if (reconnectTimer.current !== null) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
  };

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.CONNECTING ||
        wsRef.current.readyState === WebSocket.OPEN)
    ) {
      return;
    }

    if (!accessToken) {
      return;
    }

    const url = getChatWsUrl();
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      intentionalClose.current = false;
      clearReconnectTimer();
      onOpenRef.current?.();
    };

    ws.onmessage = (e: MessageEvent) => {
      try {
        const frame: WsServerFrame = JSON.parse(e.data as string);
        onMessageRef.current(frame);
      } catch {
        console.error("useWebSocket: failed to parse frame", e.data);
      }
    };

    ws.onerror = (e: Event) => {
      console.error("[WS] error event", e);
      onErrorRef.current?.(e);
    };

    ws.onclose = () => {
      wsRef.current = null;
      onCloseRef.current?.();
      if (!intentionalClose.current) {
        reconnectTimer.current = setTimeout(connect, reconnectDelay);
      }
    };
  }, [accessToken, reconnectDelay]);
  useEffect(() => {
    intentionalClose.current = false;
    connect();

    return () => {
      intentionalClose.current = true;
      clearReconnectTimer();

      const ws = wsRef.current;
      if (!ws) return;

      if (ws.readyState === WebSocket.CONNECTING) {
        ws.onopen = () => {
          ws.close();
        };
      } else if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [connect]);

  const send = useCallback((msg: WsInboundMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const disconnect = useCallback(() => {
    intentionalClose.current = true;
    clearReconnectTimer();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }
  }, []);

  return { send, disconnect };
}
