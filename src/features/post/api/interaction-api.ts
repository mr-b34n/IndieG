import { useMutation, useQueryClient } from '@tanstack/react-query';
import { votesApi, bookmarksApi, type VoteType } from '@/shared/api';
import { QUERY_KEYS } from '@/shared/api/queries/queryKeys';

export const usePostVoteInteraction = (postId: string | number) => {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { suppressGlobalToast: true },
    mutationFn: async (voteType: VoteType | null | boolean) => {
      try {
        if (voteType === 1 || voteType === true) {
          return await votesApi.votePost(postId, 1);
        } else if (voteType === -1) {
          return await votesApi.votePost(postId, -1);
        } else {
          // voteType === null | false -> delete / unvote
          return await votesApi.deleteVotePost(postId);
        }
      } catch (err) {
        console.warn(`Vote API call failed for post ${postId}`, err);
        throw err;
      }
    },
    onSuccess: (_res, voteType) => {
      // Optimistically update vote status cache without refetching all posts
      queryClient.setQueryData(QUERY_KEYS.postVote(postId), () => {
        if (voteType === 1 || voteType === true) {
          return { voteType: 1, type: 'up' };
        }
        if (voteType === -1) {
          return { voteType: -1, type: 'down' };
        }
        return null;
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.postVote(postId) });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.postById(String(postId)) });
    },
  });
};

/** @deprecated Use usePostVoteInteraction for upvote (1), downvote (-1), or unvote (null) */
export const useLikeInteraction = usePostVoteInteraction;

export const useBookmarkInteraction = (postId: string | number) => {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { suppressGlobalToast: true },
    mutationFn: async (bookmarked: boolean) => {
      const targetId = String(postId);
      try {
        if (bookmarked) {
          await bookmarksApi.create({ targetType: 'post', targetId });
        } else {
          await bookmarksApi.delete('post', targetId);
        }
      } catch (err) {
        console.warn(`Bookmark API call failed for post ${postId}`, err);
        throw err;
      }
      return bookmarked;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      void queryClient.invalidateQueries({ queryKey: ['bookmarks', 'check', 'post', String(postId)] });
    },
  });
};
