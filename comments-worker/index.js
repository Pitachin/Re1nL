import { createWalineWorker } from '@waline/worker';

function needsReview(comment) {
  const text = comment.normalize('NFKC');
  const links = text.match(/\b(?:https?:\/\/|www\.)[^\s<>()\]]+/giu) ?? [];
  const promotion = /刷[单單]返利|代[写寫][论論]文|博彩[开開][户戶]|\b(?:buy followers|buy backlinks|casino bonus)\b/iu;
  return links.length >= 3 || (links.length > 0 && promotion.test(text));
}

const app = createWalineWorker({
  oauthServices: [],
  hooks: {
    preSave(comment, _extra, context) {
      if (comment.status === 'approved' && context.state.userInfo?.type !== 'administrator' && needsReview(comment.comment)) {
        comment.status = 'waiting';
      }
    },
    preUpdate(update, _extra, context) {
      // Waline supplies a copy here. Keep the published text if an edit needs review.
      if (typeof update.comment === 'string' && context.state.userInfo?.type !== 'administrator' && needsReview(update.comment)) {
        return 'Submit this text as a new comment for review.';
      }
    },
  },
});

export default {
  fetch(request, env, ctx) {
    if (typeof env?.JWT_TOKEN !== 'string' || env.JWT_TOKEN.trim().length < 32) {
      return new Response('Configure JWT_TOKEN as a Worker secret (at least 32 characters).', {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    return app.fetch(request, env, ctx);
  },
};
