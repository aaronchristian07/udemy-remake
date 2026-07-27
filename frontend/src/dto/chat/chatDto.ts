export interface StartConversationRequest {
  lecturer_id: number;
  course_id: number;
}


export interface ContactDTO {
  conversation_id: number;
  counterpart_user_id: number;
  counterpart_username: string;
  counterpart_profile_picture: string;
  course_id: number;
  course_title: string;
  last_message_preview: string;
  last_message_at: string | null;
  unread_count: number;
}

export interface ContactsResponse {
  contacts: ContactDTO[];
}

export interface MessageItemDTO {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
}

export interface MessageListResponse {
  messages: MessageItemDTO[];
  has_more: boolean;
  next_cursor: number;
}

export interface ConversationDTO {
  id: number;
  user_id: number;
  lecturer_id: number;
  course_id: number;
  course_title: string;
  lecturer_username: string;
  lecturer_profile_picture: string;
  last_message_preview: string;
  last_message_at: string;
  created_at: string;
}

export interface StartConversationResponse {
  conversation: ConversationDTO;
}

export interface MarkReadResponse {
  ok: boolean;
}


export interface WsInboundMessage {
  conversation_id: number;
  body: string;
}

export interface WsOutboundMessage {
  type: 'message';
  conversation_id: number;
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
}

export interface WsErrorFrame {
  type: 'error';
  error: string;
}

export type WsServerFrame = WsOutboundMessage | WsErrorFrame;
