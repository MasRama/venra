import type { ActivityListResponse } from '../contract';
import { createSend, queryString } from '../../../shared/http/request';

export interface ActivityClient {
  list(input?: {
    page?: number;
    limit?: number;
    action?: string;
    actorId?: string;
    from?: number;
    to?: number;
  }): Promise<ActivityListResponse>;
}

export function createActivityClient(baseUrl = '/api/activity'): ActivityClient {
  const send = createSend(baseUrl, fetch);

  return {
    list: ({ page = 1, limit = 20, action = '', actorId = '', from, to } = {}) =>
      send('GET', queryString({ page, limit, action: action.trim() || undefined, actorId: actorId.trim() || undefined, from, to })),
  };
}
