import axios from 'axios';
import type {
  ContactsResponse,
  StartConversationRequest,
  StartConversationResponse,
  MessageListResponse,
} from '../../dto/chat/chatDto';
import { useAuthStore } from '../../stores/authStore';

const api = axios.create({
  baseURL: '/api/chat',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function getContacts(): Promise<ContactsResponse> {
  const { data } = await api.get<ContactsResponse>('/contacts');
  return data;
}

export async function startConversation(
  payload: StartConversationRequest
): Promise<StartConversationResponse> {
  const { data } = await api.post<StartConversationResponse>('/conversations', payload);
  return data;
}

export async function getMessages(
  conversationId: number,
  before = 0,
  limit = 20
): Promise<MessageListResponse> {
  const params: Record<string, unknown> = { conversation_id: conversationId, limit };
  if (before > 0) params.before = before;
  const { data } = await api.get<MessageListResponse>('/messages', { params });
  return data;
}

export function getChatWsUrl(accessToken: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const host = window.location.host;
  return `${protocol}://${host}/ws/chat?token=${encodeURIComponent(accessToken)}`;
}
