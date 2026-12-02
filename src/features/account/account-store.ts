import { create } from 'zustand';
import type { IUser } from '../../shared/domain/types';
import type { FriendsOverview } from '../friends/api';

export const useAccount = create<{
  user: IUser | null;
  ready: boolean;
  friends: FriendsOverview | null;
}>(() => ({ user: null, ready: false, friends: null }));
