import axios from "axios";
import { useAuthStore } from "../../stores/authStore";
import { parseApiError } from "../../util/errorHandling";
import type {
    ContactsResponse,
    StartConversationRequest,
    StartConversationResponse,
    MessageListResponse,
} from "../../dto/chat/chatDto";
import API_BASE_URL from "../../config/api";


interface GetContactsProps {
    setError: (error: string) => void;
}

export const getContacts = async ({ setError }: GetContactsProps): Promise<ContactsResponse | null> => {
    try {
        const accessToken = useAuthStore.getState().accessToken;
        const response = await axios.get<ContactsResponse>(
            `${API_BASE_URL}/chat/contacts`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        console.log(parseApiError(err));
        setError(parseApiError(err));
        return null;
    }
};


interface StartConversationProps {
    req: StartConversationRequest;
    setError: (error: string) => void;
}

export const startConversation = async ({ req, setError }: StartConversationProps): Promise<StartConversationResponse | null> => {
    try {
        const accessToken = useAuthStore.getState().accessToken;
        const response = await axios.post<StartConversationResponse>(
            `${API_BASE_URL}/chat/conversations`,
            req,
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        console.log(parseApiError(err));
        setError(parseApiError(err));
        return null;
    }
};


interface GetMessagesProps {
    conversationId: number;
    before?: number;
    limit?: number;
    setError: (error: string) => void;
}

export const getMessages = async ({ conversationId, before = 0, limit = 20, setError }: GetMessagesProps): Promise<MessageListResponse | null> => {
    try {
        const accessToken = useAuthStore.getState().accessToken;
        const params: Record<string, unknown> = { conversation_id: conversationId, limit };
        if (before > 0) params.before = before;

        const response = await axios.get<MessageListResponse>(
            `${API_BASE_URL}/chat/messages`,
            {
                params,
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        console.log(parseApiError(err));
        setError(parseApiError(err));
        return null;
    }
};


interface MarkReadProps {
  conversationId: number;
  setError: (error: string) => void;
}

export const markRead = async ({ conversationId, setError }: MarkReadProps): Promise<boolean> => {
  try {
    const accessToken = useAuthStore.getState().accessToken;
    await axios.patch(
      `${API_BASE_URL}/chat/conversations/${conversationId}/read`,
      {},
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    return true;
  } catch (err) {
    console.log(parseApiError(err));
    setError(parseApiError(err));
    return false;
  }
};


export const getChatWsUrl = (): string => {
    const accessToken = useAuthStore.getState().accessToken;
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.host;
    return `${protocol}://${host}/ws/chat?token=${encodeURIComponent(accessToken ?? "")}`;
};
