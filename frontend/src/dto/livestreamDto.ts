export interface StartLivestreamRequest {
  title: string;
  description?: string;
  thumbnail_file?: File | null;
}


export interface StartLivestreamResponse {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string;
  status: LivestreamStatus;
  lecturer_username: string;
  lecturer_profile_picture: string;
  livekit_url: string;
  livekit_token: string;
  created_at: string;
}

export interface LivestreamListItem {
  id: number;
  title: string;
  thumbnail_url: string;
  lecturer_username: string;
  lecturer_profile_picture: string;
  status: LivestreamStatus;
  viewer_count: number;
}

export interface LivestreamDetail {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string;
  lecturer_id: number;
  lecturer_username: string;
  lecturer_profile_picture: string;
  status: LivestreamStatus;
  viewer_count: number;
  created_at: string;
  ended_at?: string;
}

export interface LivestreamTokenResponse {
  livekit_url: string;
  livekit_token: string;
}

export interface LivestreamBrowseResponse {
  data: LivestreamListItem[];
}


export type LivestreamStatus = 'live' | 'ended';
