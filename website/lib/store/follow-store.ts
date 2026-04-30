import { create } from 'zustand';

interface FollowState {
  /** The userId of the user we are following (from awareness state) */
  followingUserId: string | null;
  /** Are WE the presenter (broadcasting "everyone follow me")? */
  isPresenting: boolean;

  startFollowing: (userId: string) => void;
  stopFollowing: () => void;
  startPresenting: () => void;
  stopPresenting: () => void;
}

export const useFollowStore = create<FollowState>((set) => ({
  followingUserId: null,
  isPresenting: false,

  startFollowing: (userId) => set({ followingUserId: userId }),
  stopFollowing: () => set({ followingUserId: null }),
  startPresenting: () => set({ isPresenting: true }),
  stopPresenting: () => set({ isPresenting: false, followingUserId: null }),
}));
