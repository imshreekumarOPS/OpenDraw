import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import { getRandomColor } from '@/lib/utils/colors';

interface UserState {
  userId: string;
  displayName: string;
  color: string;
  setDisplayName: (name: string) => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      userId: nanoid(10),
      displayName: '',
      color: getRandomColor(),
      setDisplayName: (name) => set({ displayName: name }),
    }),
    {
      name: 'lanboard-user-storage',
    }
  )
);
