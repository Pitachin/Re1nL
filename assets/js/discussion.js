// Waline is still the store, renderer and moderation engine. The reader UI
// uses its JSON API so a theme update cannot restore an anonymous editor.
let active;
function mountDiscussion() {
  active?.abort();
  const root = document.querySelector('#comments.discussion');
  if (!root) return;
  active = new AbortController();
  const { signal } = active;
  // Long notes may reflow as diagrams and formula fonts arrive. Yield as
  // soon as the reader interacts, even if images are still loading.
  if (location.hash === '#comments' || location.hash.startsWith('#discuss-')) {
    const initialHash = location.hash;
    const position = () => {
      if (location.hash !== initialHash || signal.aborted) return;
      root.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    const watcher = new ResizeObserver(position);
    watcher.observe(document.querySelector('.article-entry') || root);
    watcher.observe(root);
    const stop = () => watcher.disconnect();
    for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.addEventListener(event, stop, { once: true, passive: true, signal });
    }
    signal.addEventListener('abort', stop, { once: true });
    setTimeout(stop, 6000);
  }
  const { api, locale, sanitizer } = root.dataset;
  const t = (en, zh) => locale === 'zh' ? zh : en;
  const $ = selector => root.querySelector(selector);
  const create = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text != null) item.textContent = text;
    return item;
  };
  const button = (cls, label, click) => {
    const el = create('button', cls, label);
    el.type = 'button';
    el.onclick = click;
    return el;
  };
  const list = $('.dc-list');
  const more = $('.dc-more');
  const editor = $('.dc-editor');
  const verify = $('.dc-verify');
  const topic = $('.dc-topic');
  const input = editor.elements.comment;
  const status = $('.dc-status');
  const preview = $('.dc-preview strong');
  const sessionKey = 're1nl-reader:' + api;
  // Match the original Waline client, including its decoded, pre-domain paths.
  let path = location.pathname.replace(/^\/Re1nL\//, '/');
  try { path = decodeURI(path); } catch {}
  path = '/Re1nL' + path;
  let session, reply, edit, exercise, page = 0, requestId = 0, popup;
  let token = '';
  try { token = sessionStorage.getItem(sessionKey) || ''; } catch {}
  const purify = import(sanitizer).then(m => m.default);
  const messages = {
    code: t('Invalid or expired code. Try again or request a new one.', '验证码错误或已过期，请重试或重新获取。'),
    name: t('Use letters, numbers, spaces, periods, hyphens or underscores.', '昵称可用中英文字、数字、空格、点、横线或下划线。'),
    email: t('Check your email address.', '请检查邮箱地址。'),
    slow: t('Too many attempts. Please wait before requesting another code.', '请求过于频繁，请稍后再试。'),
    expired: t('Session expired. Sign in again.', '登录已过期，请重新登录。'),
    unavailable: t('Sign-in is unavailable. Please try again later.', '暂时无法登录，请稍后重试。'),
    github: t('GitHub sign-in did not finish. Retry or use email.', 'GitHub 登录未完成，请重试或使用邮箱。'),
    blocked: t('Allow pop-ups for GitHub sign-in or use email.', '请允许弹窗以登录 GitHub，或用邮箱登录。'),
    request: t('Could not connect. Please try again.', '连接失败，请重试。'),
    duplicate: t('You already posted this comment.', '你已发表过这条评论。'),
    fast: t('Wait a minute before posting again.', '请间隔一分钟再评论。'),
    review: t('This edit requires review. Submit it as a new comment.', '编辑内容需要审核，请作为新评论提交。'),
  };
  function notify(text = '', error = false) {
    status.textContent = text;
    status.classList.toggle('dc-error', error);
  }
  const showError = e => {
    if (!signal.aborted) notify(messages[e.message] || messages.request, true);
  };
  async function request(route, data, method = data ? 'POST' : 'GET') {
    const headers = {};
    if (data) headers['Content-Type'] = 'application/json';
    if (token && !['/auth/email', '/auth/verify'].includes(route)) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(api + route, {
      method, headers, signal, cache: 'no-store', credentials: 'omit', body: data && JSON.stringify(data),
    });
    const json = await response.json();
    if (response.status === 401 || json.errno === 401) {
      resetSession();
      throw new Error('expired');
    }
    if (json.error) throw new Error(json.error);
    if (!response.ok || json.errno) {
      const msg = json.errmsg || '';
      throw new Error(/fast/i.test(msg) ? 'fast' : /duplicate/i.test(msg) ? 'duplicate' :
        /review/i.test(msg) ? 'review' : 'request');
    }
    return route.startsWith('/auth/') ? json : json.data;
  }

  function topicPrefix(comment) {
    const ref = /^\[.+\]\(#([\w-]+)\)\r?\n\r?\n/.exec(comment);
    return ref && exercises.has('#discuss-' + ref[1]) ? ref[0] : '';
  }
  function target(parent, editing = false) {
    reply = editing ? null : parent;
    edit = editing ? parent : null;
    $('.dc-reply-to').hidden = !parent;
    $('.dc-reply-to span').textContent = parent ? (editing ? t('Editing', '编辑') : t('Replying to ', '回复 ') + parent.nick) : '';
    $('.dc-editor .dc-submit').textContent = edit ? t('Save edit', '保存修改') : reply ? t('Reply', '回复') : t('Post comment', '发表评论');
    if (edit) input.value = edit.orig.slice(topicPrefix(edit.orig).length);
    if (parent) focusEditor();
  }
  function focusEditor() {
    $('.dc-compose').scrollIntoView({ block: 'nearest' });
    (session ? input : $('.dc-github')).focus({ preventScroll: true });
  }
  $('.dc-reply-to button').onclick = () => {
    if (edit) input.value = '';
    target(null);
  };

  const exercises = new Map();
  function chooseExercise(block, initial = false) {
    if (!initial) {
      history.replaceState(history.state, '', block ? '#discuss-' + block.id : '#comments');
      root.scrollIntoView({ block: 'start' });
    }
    if (exercise === block) return;
    if (edit) input.value = '';
    target(null);
    exercise = block;
    topic.hidden = !block;
    if (block) {
      topic.querySelector('strong').textContent = block.querySelector('strong').textContent.trim();
      topic.querySelector('a').href = '#' + block.id;
    }
    if (!initial) loadComments();
  }
  topic.querySelector('button').onclick = () => chooseExercise(null);
  for (const block of document.querySelectorAll('.article-entry .re1nl-math-exercise[id]')) {
    const heading = block.querySelector('.re1nl-math-heading');
    if (!heading || !/^[\w-]+$/.test(block.id)) continue;
    exercises.set('#discuss-' + block.id, block);
    heading.querySelector('.dc-discuss')?.remove();
    heading.append(button('dc-discuss', t('Discuss', '讨论这题'), () => chooseExercise(block)));
  }
  chooseExercise(exercises.get(location.hash), true);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#comments' || exercises.has(location.hash)) {
      chooseExercise(exercises.get(location.hash));
    }
  }, { signal });

  function resetSession() {
    session = null;
    token = '';
    try { sessionStorage.removeItem(sessionKey); } catch {}
    editor.hidden = true;
    $('.dc-login').hidden = false;
    $('.dc-profile strong').textContent = '';
    if (edit) target(null);
  }
  async function signedIn(user) {
    if (signal.aborted) return;
    session = user;
    if (user.token) {
      token = user.token;
      try { sessionStorage.setItem(sessionKey, token); } catch {}
    }
    $('.dc-login').hidden = verify.hidden = true;
    $('.dc-email').setAttribute('aria-expanded', 'false');
    verify.reset();
    codeStep(false);
    const profile = $('.dc-profile strong');
    profile.replaceChildren();
    if (user.avatar && !preview) {
      const avatar = document.createElement('img');
      avatar.alt = '';
      avatar.onerror = () => avatar.remove();
      avatar.src = user.avatar;
      avatar.className = 'dc-profile-avatar';
      avatar.referrerPolicy = 'no-referrer';
      profile.append(avatar);
    }

    profile.append(document.createTextNode(user.name));
    editor.hidden = false;
    notify();
    if (user.token) focusEditor();
    await loadComments();
  }
  $('.dc-profile button').onclick = async () => {
    try {
      await request('/auth/logout', {});
      resetSession();
      target(null);
      input.value = '';
      list.replaceChildren();
      notify();
      await loadComments();
    } catch (e) { showError(e); }
  };
  $('.dc-github').onclick = () => {
    notify();
    popup?.close();
    popup = window.open(api + '/auth/github', '_blank', 'popup,width=545,height=670');
    if (!popup) return showError(new Error('blocked'));
    const opened = popup;
    const watch = setInterval(() => {
      if (opened !== popup || opened.closed || signal.aborted) {
        clearInterval(watch);
        if (opened === popup && !signal.aborted) {
          popup = null;
          showError(new Error('github'));
        }
      }
    }, 800);
  };
  window.addEventListener('message', event => {
    if (!popup || event.source !== popup || event.origin !== api || event.data?.type !== 're1nl-github') return;
    popup = null;
    const user = event.data.data;
    if (!user?.token) return showError(new Error('github'));
    signedIn(user).catch(showError);
  }, { signal });
  signal.addEventListener('abort', () => popup?.close());

  const { email, nickname, code } = verify.elements;
  function codeStep(sent) {
    email.readOnly = sent;
    $('.dc-send').hidden = sent;
    $('.dc-sent').hidden = $('.dc-fields + .dc-fields').hidden = !sent;
    code.disabled = nickname.disabled = !sent;
    if (!sent) {
      code.value = '';
      if (preview) preview.textContent = '';
    }
  }
  $('.dc-email').onclick = () => {
    popup?.close();
    popup = null;
    notify();
    verify.hidden = !verify.hidden;
    $('.dc-email').setAttribute('aria-expanded', String(!verify.hidden));
    if (!verify.hidden) (code.disabled ? email : code).focus();
  };
  $('.dc-sent button').onclick = () => { codeStep(false); notify(); email.focus(); };
  verify.onsubmit = async event => {
    event.preventDefault();
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    notify();
    const address = email.value.trim().toLowerCase();
    try {
      if (code.disabled) {
        await request('/auth/email', { email: address });
        codeStep(true);
        if (preview && new URL(api).hostname === '127.0.0.1') {
          const res = await fetch(api + '/preview/code', { method: 'POST', signal, body: new URLSearchParams({ email: address }) });
          const pin = await res.text();
          if (/^\d{6}$/.test(pin)) preview.textContent = ' 本地收件箱 · ' + pin;
        }
        (nickname.value ? code : nickname).focus();
      } else {
        await signedIn(await request('/auth/verify', { email: address, name: nickname.value, code: code.value }));
      }
    } catch (e) { showError(e); }
    finally { if (submit) submit.disabled = false; }
  };

  function commentNode(c, purifier) {
    const card = create('div', 'dc-message');
    card.id = 'comment-' + c.objectId;
    const name = c.nick || t('Reader', '读者');
    const avatar = create('span', 'dc-avatar', Array.from(name)[0].toUpperCase());
    if (c.avatar?.startsWith('https://avatars.githubusercontent.com/') && !preview) {
      const img = create('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.src = c.avatar;
      img.onload = () => avatar.replaceChildren(img);
    }
    const main = create('div', 'dc-body');
    const info = create('div', 'dc-info');
    const profile = create('strong', '', name);
    if (/^https?:\/\//i.test(c.link)) {
      const link = create('a');
      link.href = c.link;
      link.target = '_blank';
      link.rel = 'nofollow ugc noopener noreferrer';
      link.append(profile);
      info.append(link);
    } else info.append(profile);
    if (c.type === 'administrator') info.append(create('span', 'dc-author', t('Author', '博主')));
    if (c.reply_user?.nick) info.append(create('span', '', '↪ ' + c.reply_user.nick));
    if (c.sticky) info.append(create('span', 'dc-author', t('Pinned', '置顶')));
    if (c.status !== 'approved') info.append(create('span', 'dc-author', t('Pending review', '待审核')));
    const stamp = new Date(c.time);
    if (!isNaN(stamp)) {
      const date = create('time', '', stamp.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' }));
      date.dateTime = stamp.toISOString();
      info.append(date);
    }
    const contents = create('div', 'dc-content');
    // Waline returns server-rendered Markdown and MathML. Treat both as untrusted.
    contents.append(purifier.sanitize(c.comment, {
      RETURN_DOM_FRAGMENT: true, USE_PROFILES: { html: true, mathMl: true },
      FORBID_TAGS: ['style', 'form', 'button', 'input', 'textarea', 'select', 'iframe', 'video', 'audio'],
      FORBID_ATTR: ['style', 'id', 'name'], ALLOW_DATA_ATTR: false,
    }));
    const reference = contents.querySelector(':scope > p:first-child > a:only-child');
    if (exercise && reference?.getAttribute('href') === '#' + exercise.id &&
        reference.parentElement.textContent === reference.textContent && reference.parentElement.nextElementSibling) {
      reference.parentElement.remove();
    }
    for (const link of contents.querySelectorAll('a[href]')) {
      if (link.hash && link.origin === location.origin && link.pathname === location.pathname) continue;
      link.target = '_blank';
      link.rel = 'nofollow ugc noopener noreferrer';
    }
    const actions = create('div', 'dc-tools');
    if (c.status === 'approved') {
      actions.append(button('dc-reply', t('Reply', '回复'), () => target(c)));
      const likeKey = 're1nl-like:' + api + ':' + c.objectId;
      let liked = false;
      try { liked = localStorage.getItem(likeKey) === '1'; } catch {}
      const like = button('dc-like', '', async () => {
        if (!session) return focusEditor();
        like.disabled = true;
        try {
          const updated = await request('/api/comment/' + c.objectId, { like: !liked }, 'PUT');
          liked = !liked;
          try { localStorage.setItem(likeKey, liked ? '1' : '0'); } catch {}
          updateLike(updated.like);
        } catch (e) { showError(e); }
        finally { like.disabled = false; }
      });
      function updateLike(count) {
        like.textContent = (liked ? '♥ ' : '♡ ') + count;
        like.setAttribute('aria-label', t('Like', '点赞') + ' ' + count);
        like.setAttribute('aria-pressed', String(liked));
      }
      updateLike(c.like);
      actions.append(like);
    }
    if (session && String(session.id) === String(c.user_id) && c.orig) {
      actions.append(button('dc-edit', t('Edit', '编辑'), () => target(c, true)));
      actions.append(button('dc-delete', t('Delete', '删除'), async () => {
        if (!confirm(t('Delete this comment and its replies?', '删除这条留言及其回复？'))) return;
        try {
          await request('/api/comment/' + c.objectId, undefined, 'DELETE');
          target(null);
          await loadComments();
        } catch (e) { showError(e); }
      }));
    }
    main.append(info, contents, actions);
    for (const child of c.children || []) main.append(commentNode(child, purifier));
    card.append(avatar, main);
    return card;
  }

  // Waline stores the original Markdown reference as the first link.
  // Keep replies with their parent and older, individually tagged replies.
  function forExercise(comments, key) {
    const matches = c => /^<p>\s*<a\b[^>]*\bhref="#([\w-]+)"/i.exec(c.comment.trim())?.[1] === key;
    return comments.flatMap(c => {
      if (matches(c)) return [c];
      const children = (c.children || []).filter(matches);
      return children.length ? [{ ...c, children }] : [];
    });
  }

  async function loadComments(next = 1) {
    const id = ++requestId;
    const key = exercise?.id;
    const query = new URLSearchParams({ path, sortBy: $('.dc-sort select').value, page: next, pageSize: key ? 50 : 10 });
    more.disabled = true;
    if (next === 1) {
      more.hidden = true;
      $('.dc-count').textContent = '';
      list.replaceChildren(create('p', 'dc-empty', t('Loading comments…', '正在加载评论…')));
    }
    try {
      const [data, purifier] = await Promise.all([request('/api/comment?' + query), purify]);
      if (signal.aborted || id !== requestId) return;
      let rows = data.data;
      let count = data.count;
      if (key) {
        rows = forExercise(rows, key);
        // A topic may start beyond the first page of the article.
        for (let n = 2; n <= data.totalPages; n++) {
          query.set('page', n);
          const batch = await request('/api/comment?' + query);
          if (signal.aborted || id !== requestId) return;
          rows.push(...forExercise(batch.data, key));
        }
        count = rows.reduce((total, row) => total + 1 + (row.children?.length || 0), 0);
      }
      page = next;
      $('.dc-count').textContent = count;
      for (const count of document.querySelectorAll('.waline-comment-count')) count.textContent = data.count;
      if (page === 1) list.replaceChildren();
      if (!count) list.append(create('p', 'dc-empty', key
        ? t('No comments on this exercise yet. Where did you get stuck?', '这道题还没有讨论。你在哪一步遇到了困难？')
        : t('No comments yet. Ask a question or share another solution.', '还没有评论。可以来提问，或分享另一种解法。')));
      for (const c of rows) list.append(commentNode(c, purifier));
      more.hidden = Boolean(key) || page >= data.totalPages;
    } catch (e) {
      if (signal.aborted || id !== requestId) return;
      if (next === 1) list.replaceChildren(button('dc-retry', t('Unable to load comments. Retry', '评论加载失败，点击重试'), () => loadComments()));
      else showError(e);
    } finally { if (id === requestId) more.disabled = false; }
  }
  $('.dc-sort select').onchange = () => loadComments();
  more.onclick = () => loadComments(page + 1);
  editor.onsubmit = async event => {
    event.preventDefault();
    if (!session || !input.value.trim()) return;
    const submit = $('.dc-editor .dc-submit');
    if (submit.disabled) return;
    submit.disabled = true;
    notify();
    try {
      let comment = (edit ? topicPrefix(edit.orig) : '') + input.value.trim();
      if (exercise && !edit) {
        const title = topic.querySelector('strong').textContent.replace(/[\[\]\\]/g, '\\$&');
        comment = '[' + title + '](#' + exercise.id + ')\n\n' + comment;
      }
      const data = { url: path, comment };
      if (reply) { data.pid = reply.objectId; data.rid = reply.rid || reply.objectId; }
      const saved = edit ? await request('/api/comment/' + edit.objectId, { comment }, 'PUT')
        : await request('/api/comment', data);
      input.value = '';
      target(null);
      $('.dc-sort select').value = 'insertedAt_desc';
      notify(saved.status === 'approved' ? t('Posted.', '已发布。') : t('Submitted for review. Only you and the moderator can see it.', '已提交审核，仅你和管理员可见。'));
      await loadComments();
    } catch (e) { showError(e); }
    finally { submit.disabled = false; }
  };

  async function start() {
    if (root.hasAttribute('data-pageviews')) {
      request('/api/article', { path, type: 'time', action: 'inc' }).then(counts => {
        if (!signal.aborted) for (const item of document.querySelectorAll('.waline-pageview-count')) item.textContent = counts[0].time;
      }).catch(() => {});
    }
    if (token) {
      try { return await signedIn(await request('/auth/session', {})); }
      catch (e) { resetSession(); showError(e); }
    }
    await loadComments();
  }
  start().catch(showError);
}
mountDiscussion();
window.addEventListener('pjax:success', mountDiscussion);
