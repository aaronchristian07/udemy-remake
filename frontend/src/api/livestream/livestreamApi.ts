import axios from 'axios';
import type {
  StartLivestreamRequest,
  StartLivestreamResponse,
  LivestreamBrowseResponse,
  LivestreamDetail,
  LivestreamListItem,
  LivestreamTokenResponse,
} from '../../dto/livestreamDto';
import API_BASE_URL from '../../config/api';
import authHeader from '../authHeader';
import { parseApiError } from '../../util/errorHandling';

export async function startLivestream(
  body: StartLivestreamRequest,
  setError?: (msg: string) => void,
): Promise<StartLivestreamResponse | null> {
  try {
    const formData = new FormData();
    formData.append('title', body.title);
    if (body.description) formData.append('description', body.description);
    if (body.thumbnail_file) {
      formData.append('thumbnail', body.thumbnail_file, body.thumbnail_file.name);
    }

    const { data } = await axios.post<StartLivestreamResponse>(
      `${API_BASE_URL}/livestreams/`,
      formData,
      { headers: authHeader() },
    );
    return data;
  } catch (err) {
    setError?.(parseApiError(err));
    return null;
  }
}

export async function resumeLivestream(
  setError?: (msg: string) => void,
): Promise<StartLivestreamResponse | null> {
  try {
    const { data } = await axios.post<StartLivestreamResponse>(
      `${API_BASE_URL}/livestreams/resume`,
      {},
      { headers: authHeader() },
    );
    return data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null;
    }
    setError?.(parseApiError(err));
    return null;
  }
}

export async function browseLivestreams(
  q?: string,
  setError?: (msg: string) => void,
): Promise<LivestreamListItem[]> {
  try {
    const params = q ? { q } : {};
    const { data } = await axios.get<LivestreamBrowseResponse>(
      `${API_BASE_URL}/livestreams/`,
      { headers: authHeader(), params },
    );
    return data.data;
  } catch (err) {
    setError?.(parseApiError(err));
    return [];
  }
}

export async function getLivestream(
  id: number,
  setError?: (msg: string) => void,
): Promise<LivestreamDetail | null> {
  try {
    const { data } = await axios.get<LivestreamDetail>(
      `${API_BASE_URL}/livestreams/${id}`,
      { headers: authHeader() },
    );
    return data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 410) {
      throw err;
    }
    setError?.(parseApiError(err));
    return null;
  }
}

export async function getLivestreamToken(
  id: number,
  setError?: (msg: string) => void,
): Promise<LivestreamTokenResponse | null> {
  try {
    const { data } = await axios.get<LivestreamTokenResponse>(
      `${API_BASE_URL}/livestreams/${id}/token`,
      { headers: authHeader() },
    );
    return data;
  } catch (err) {
    setError?.(parseApiError(err));
    return null;
  }
}

export async function endLivestream(
  id: number,
  setError?: (msg: string) => void,
): Promise<boolean> {
  try {
    await axios.patch(
      `${API_BASE_URL}/livestreams/${id}/end`,
      {},
      { headers: authHeader() },
    );
    return true;
  } catch (err) {
    setError?.(parseApiError(err));
    return false;
  }
}
