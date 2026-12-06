import { createWalineWorker } from '@waline/worker';

const abusePatterns = [
  /傻[逼屄批]|蠢[货貨]|[脑腦][残殘]|白[痴癡]|[贱賤]人|王八蛋|狗[杂雜][种種]|[你他][妈媽]的|[操艹草]你[妈媽]|去死吧|死全家/u,
  /(?:你|[楼樓]主|博主|作者)[，,\s]*(?:[就真也]?是\s*(?:一?[个個])?|[这這][个個]|[个個])?\s*(?:[废廢]物|垃圾|傻子|傻瓜|蠢蛋|弱智|智障|sb)(?=$|[\p{P}\s]|[了吧啊呀呢])/iu,
  /(?:你|[楼樓]主|博主|作者)[，,\s]*(?:(?:也|可)?真|也?太|很)?[蠢傻](?=$|[\p{P}\s]|[了吧啊呀呢])/u,
  /(?:你|[楼樓]主|博主|作者)(?:的)?[脑腦]子(?:有病|[进進]水)/u,
  /(?:^|你)\s*(?:去死|[滚滾](?:出去)?)(?=$|[\p{P}\s]|[吧啊呀])|(?:打死|弄死|[杀殺]了)你/u,
  /^(?:[废廢]物|垃圾|傻子|蠢蛋|弱智|智障)[\p{P}\s]*$/u,
  /\b(?:assholes?|dumbasses?|shitheads?|motherfuckers?|fuckwits?|idiots?|morons?|imbeciles?|bitch(?:es)?|cunts?)\b/iu,
  /\b(?:fuck (?:you|off|yourself)|(?:i['’]ll|i will) kill you|kill yourself|drop dead|shut the fuck up|you suck|stfu)\b/iu,
  /^shut up[.!?]*$/iu,
  /\b(?:you(?: are|['’]re)|(?:the )?(?:author|blogger|writer) is) (?:(?:so|really|very|just|such|totally|fucking|a|an) )*(?:stupid|dumb|worthless|pathetic|trash|garbage|waste of space|piece of shit)\b/iu,
];

function needsReview(comment) {
  const text = comment.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/gu, ' ').trim();
  const links = text.match(/\b(?:https?:\/\/|www\.)[^\s<>()\]]+/giu) ?? [];
  const promotion = /刷[单單]返利|代[写寫][论論]文|博彩[开開][户戶]|\b(?:buy followers|buy backlinks|casino bonus)\b/iu;
  return abusePatterns.some((pattern) => pattern.test(text)) || links.length >= 3 || (links.length > 0 && promotion.test(text));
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
