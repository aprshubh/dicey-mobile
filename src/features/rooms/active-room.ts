import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';
import { create } from 'zustand';
interface Rooms {
  byUser: Record<string, string>;
}
export const useActiveRooms = create<Rooms>()(
  persist<Rooms>(() => ({ byUser: {} }), {
    name: 'dicey.room-history',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
export function rememberRoom(userId: string, id: string | null) {
  useActiveRooms.setState((s) => {
    if ((s.byUser[userId] ?? null) === id) return s;
    const byUser = { ...s.byUser };
    if (id) byUser[userId] = id;
    else delete byUser[userId];
    return { byUser };
  });
}
