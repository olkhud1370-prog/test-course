/* ==========================================================================
   Find Their Next Great Read · The Linden Bookshop
   Vanilla JavaScript. No build step, no dependencies.

   1. Content data (screens, profile, conversation, listening task, books)
   2. Icons and images
   3. Learner state (sessionStorage)
   4. Navigation, progress, and the course nav bar
   5. Screen 2: framework tabs
   6. Screen 3: branching conversation
   7. Active listening task (inside Decision 2)
   8. Alex's reader profile
   9. Screen 4: the book display, book details, and feedback
   10. Event wiring and start-up
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. Content data ---------- */

  // nav: label and gate for the Continue button in the course nav bar.
  const SCREENS = [
    { id: 'welcome', title: 'Welcome', nav: null },
    { id: 'framework', title: 'The art of recommending', nav: { label: 'Continue', gate: 'framework', hint: 'Explore all three steps to continue.' } },
    { id: 'conversation', title: 'Behind the counter', nav: { label: 'Find a book for Alex', gate: 'conversation', hint: 'Complete all four categories of Alex’s reader profile to continue.' } },
    { id: 'recommendation', title: 'Your recommendation', nav: { label: 'Continue', gate: 'recommendation', hint: 'Recommend the strongest match for Alex to continue.' } },
    { id: 'summary', title: 'Take it to the floor', nav: { label: 'Start again', action: 'restart', icon: 'restart' } },
  ];

  const TABS = ['ask', 'listen', 'match'];

  // The four reader profile categories.
  // need: how many notes complete the category. want: the row label in book feedback.
  const PROFILE_FIELDS = [
    { key: 'genre', label: 'Genre', need: 1, want: 'A mystery' },
    { key: 'experience', label: 'Reading experience', need: 2, want: 'Atmospheric and character-driven' },
    { key: 'avoid', label: 'Deal-breakers', need: 1, want: 'No graphic violence' },
    { key: 'series', label: 'Series preference', need: 1, want: 'A standalone novel' },
  ];

  // Notes recorded straight from a conversation choice.
  const CHOICE_NOTES = {
    genre: 'Enjoys mysteries',
    avoid: 'Avoids graphic violence',
    series: 'Wants a standalone novel',
  };

  const OPENING_LINE = '“I’m looking for something to read this weekend, but I have no idea what I want.”';

  // Each decision has exactly one option that moves the conversation on
  // (advances: true). Other options stay low stakes: Alex replies, the learner
  // gets coaching, and the option is removed so they can try again.
  // records: profile categories captured immediately by this choice.
  // listen: Alex's reply opens the active listening task.
  // quality: 'strong' | 'reasonable' | 'early' (recommending before listening)
  const DECISIONS = [
    {
      options: [
        {
          id: 'recent',
          text: '“What’s a book you’ve really enjoyed recently?”',
          quality: 'strong',
          advances: true,
          verdict: 'Strong opening question',
          reply: '“Oh, good question. I read a mystery last month that I couldn’t put down. I was up way too late finishing it.”',
          records: ['genre'],
          feedback: 'A strong opening. Asking about a book Alex enjoyed invites a conversation about past reading experiences and gives you a starting point for exploring preferences.',
        },
        {
          id: 'bestseller',
          text: '“Have you seen the new thriller on our bestseller table? It’s been really popular.”',
          quality: 'early',
          verdict: 'Too soon to recommend',
          reply: '“Maybe? I think I saw it in the window. Isn’t it a big thriller? I’m not sure that’s really me.”',
          records: [],
          feedback: 'Knowing what’s popular is useful, but popularity alone doesn’t tell you whether a book is right for Alex. Find out a little more about Alex’s reading preferences before suggesting a title.',
        },
        {
          id: 'fiction',
          text: '“Are you in the mood for fiction or nonfiction?”',
          quality: 'reasonable',
          verdict: 'Reasonable starting point',
          reply: '“Fiction, I think. Something I can get lost in.”',
          records: [],
          feedback: 'A perfectly reasonable starting point. You’ve narrowed down the selection to fiction, but there are still many possibilities. A more open-ended question could help you discover several preferences at once.',
        },
      ],
    },
    {
      options: [
        {
          id: 'what-enjoyed',
          text: '“A mystery! What did you enjoy most about it?”',
          quality: 'strong',
          advances: true,
          listen: true,
          verdict: 'Strong follow-up',
          reply: null, // built from LISTEN_REPLY, see section 7
          records: [],
          feedback: 'Asking what Alex enjoyed helps you understand more than just the preferred genre. You’ve discovered the kind of reading experience Alex is looking for and something to avoid.',
        },
        {
          id: 'thrillers',
          text: '“Do you usually read mysteries, or do you enjoy other genres too?”',
          quality: 'reasonable',
          verdict: 'Useful, but keep exploring',
          reply: '“Oh, I read a bit of everything. But I’ve been enjoying mysteries lately.”',
          records: [],
          feedback: 'Exploring other genres can be useful, but you’ve already established a promising starting point. Before broadening your search, find out what made Alex’s previous reading experience enjoyable.',
        },
        {
          id: 'front-table',
          text: '“We have a new crime thriller on our front table. Would you be interested in something like that?”',
          quality: 'early',
          verdict: 'Too soon to recommend',
          reply: '“Is that the one with the bloodstained cover? I’d rather skip anything graphic, honestly.”',
          records: ['avoid'],
          feedback: 'You’ve learned something useful about what Alex wants to avoid. However, enjoying mysteries doesn’t necessarily mean Alex enjoys crime thrillers. Explore what Alex liked about the previous book before suggesting another title.',
        },
      ],
    },
    {
      options: [
        {
          id: 'standalone',
          text: '“Are you hoping for a standalone, or would you like to start a series?”',
          quality: 'strong',
          advances: true,
          verdict: 'Strong follow-up',
          reply: '“A standalone, please. I want a complete story I can finish this weekend.”',
          records: ['series'],
          feedback: 'You’ve identified one more preference that could make or break your recommendation. A book might match Alex’s taste perfectly but still be a poor choice if it leaves the story unfinished.',
        },
        {
          id: 'avoid',
          text: '“Is there anything else you particularly enjoy in a mystery?”',
          quality: 'reasonable',
          verdict: 'Useful, but keep exploring',
          reply: '“I do like a good twist, but I think the characters and atmosphere are what really draw me in.”',
          records: [],
          feedback: 'You’ve reinforced what you already know about Alex’s taste. Rather than exploring the same preferences further, consider what you haven’t learned yet that could influence your recommendation.',
        },
        {
          id: 'paperback',
          text: '“Would you prefer a hardcover or a paperback?”',
          quality: 'reasonable',
          verdict: 'Useful later',
          reply: '“Paperback is perfect. Easier to carry around.”',
          records: [],
          feedback: 'A practical question, and worth asking eventually. But it won’t help you choose the right story. Before you match, check for any remaining preferences.',
        },
      ],
    },
  ];

  const COACH_ICON = { strong: 'check-circle', reasonable: 'info', early: 'alert' };

  // Active listening: candidate phrases in Alex's answer to "What did you enjoy most?"
  // category: where the phrase belongs (null = incidental detail, no valid destination).
  const PHRASES = {
    atmosphere: {
      text: 'the atmosphere',
      category: 'experience',
      note: 'Atmospheric stories',
      correct: 'Yes. Alex enjoys atmospheric stories.',
    },
    vacation: {
      text: 'on vacation last summer',
      category: null,
      coaching: 'When Alex picked up the book doesn’t tell us what kind of story Alex prefers.',
    },
    'two-days': {
      text: 'finishing it in two days',
      category: null,
      coaching: 'Finishing a book quickly suggests engagement, but doesn’t necessarily mean Alex prefers fast-paced stories.',
    },
    characters: {
      text: 'how much you got to know the characters',
      category: 'experience',
      note: 'Character-driven stories',
      correct: 'Yes. Alex enjoys getting to know the characters.',
    },
    violence: {
      text: 'I’m not a big fan of graphic violence',
      category: 'avoid',
      note: 'Avoids graphic violence',
      correct: 'Yes. This is something Alex wants to avoid.',
    },
  };

  // Feedback when a relevant phrase goes to the wrong category: [phrase category][chosen category]
  const WRONG_CATEGORY = {
    experience: { avoid: 'This describes what Alex enjoys about a story, rather than what Alex wants to avoid.' },
    avoid: { experience: 'This describes something Alex wants to avoid, rather than what Alex enjoys about a story.' },
  };

  // Alex's reply as one natural paragraph. Objects mark the selectable phrases.
  const REPLY_START = [
    '“Oh, definitely ', { id: 'atmosphere' }, '. It was set in this little harbor town where everyone seemed to know everyone else’s business. I actually picked it up ',
    { id: 'vacation' }, ' and ended up ', { id: 'two-days' }, '. I really liked ', { id: 'characters' },
    '. They felt like real people, you know? And there was enough mystery to keep me interested without getting too gruesome',
  ];
  const LISTEN_REPLY = {
    standard: [...REPLY_START, '. ', { id: 'violence' }, '.”'],
    // Used when Decision 2C already uncovered the deal-breaker
    alternate: [...REPLY_START, ', which, like I said, is important to me.”'],
  };

  const LISTEN_TEXT = {
    instruction: 'Select a highlighted phrase, then select the corresponding category in Alex’s reader profile. Leave unrelated details unselected.',
    notYet: 'There’s still useful information in Alex’s response. Take another look before continuing.',
    done: {
      standard: 'You’ve captured what matters.',
      alternate: 'You’ve captured what matters. You identified the reading experience Alex enjoys, and Alex confirmed the deal-breaker you’d already noted.',
    },
  };

  // fit: strong | close | poor. match: [status, what this book offers]
  // details: the optional Book details layer (factual, never evaluative).
  const BOOKS = [
    {
      id: 'lantern',
      title: 'The Lantern House',
      author: 'Maren Ellery',
      cover: 'assets/lantern-house.jpg',
      size: [222, 301],
      description: 'When a resident of a quiet coastal town disappears, a retired librarian finds herself drawn into a mystery that reaches deep into the community’s past. Against a backdrop of sea mist and shuttered cottages, the story unfolds through old friendships, complicated loyalties and long-kept secrets. With little on-page violence, this intimate mystery builds toward a satisfying conclusion in a single volume.',
      details: { genre: 'Mystery', experience: 'Atmospheric, character-driven', content: 'Minimal violence', series: 'Standalone' },
      fit: 'strong',
      verdict: 'The strongest match',
      feedback: 'The Lantern House fits everything Alex told you. It’s a mystery, it’s atmospheric and character-driven, it keeps violence to a minimum, and it’s a complete story in one book.',
      match: {
        genre: ['yes', 'A mystery'],
        experience: ['yes', 'Atmospheric and character-driven'],
        avoid: ['yes', 'Minimal violence'],
        series: ['yes', 'A standalone novel'],
      },
    },
    {
      id: 'witness',
      title: 'The Last Witness',
      author: 'J. R. Kessler',
      cover: 'assets/last-witness.jpg',
      size: [210, 301],
      description: 'A detective has forty-eight hours to find the only surviving witness before a ruthless killer strikes again. As the body count rises, each new discovery sends the investigation hurtling in an unexpected direction. Packed with relentless action, shocking twists and graphic depictions of violent crime, this thriller barely gives its readers time to catch their breath.',
      details: { genre: 'Crime thriller', experience: 'Fast-paced, action-focused', content: 'Graphic violence', series: 'Not specified' },
      fit: 'poor',
      verdict: 'Not a good fit',
      feedback: 'It’s crime fiction, but it’s a fast-paced thriller rather than an atmospheric, character-driven story. It also features graphic violence, the one thing Alex asked to avoid.',
      match: {
        genre: ['partial', 'Crime, but a thriller'],
        experience: ['no', 'Fast-paced and action-focused'],
        avoid: ['no', 'Graphic violence'],
        series: ['unknown', 'Not specified'],
      },
    },
    {
      id: 'crown',
      title: 'The Hollow Crown',
      author: 'Isolde Varga',
      cover: 'assets/hollow-crown.jpg',
      size: [213, 301],
      description: 'When an ancient crown resurfaces in a kingdom divided by rival houses, an unlikely heir must journey across enchanted forests and forgotten cities to uncover its power. Rich in mythology, magic and political intrigue, this sweeping adventure opens a five-volume fantasy saga.',
      details: { genre: 'Fantasy adventure', experience: 'Richly detailed world-building', content: 'Not specified', series: 'Book one of five' },
      fit: 'poor',
      verdict: 'Not a good fit',
      feedback: 'Alex is looking for a mystery, and this is a fantasy adventure. It’s also the first of five books, while Alex wants a story that’s complete in one.',
      match: {
        genre: ['no', 'Fantasy adventure'],
        experience: ['unknown', 'Richly detailed world-building, but not described as atmospheric'],
        avoid: ['unknown', 'Not specified'],
        series: ['no', 'Book one of five'],
      },
    },
    {
      id: 'ashwood',
      title: 'Secrets of Ashwood',
      author: 'Clara Penhallow',
      cover: 'assets/secrets-ashwood.jpg',
      size: [212, 301],
      description: 'Returning to her childhood village, a woman becomes entangled in the disappearance of a former friend. Beneath Ashwood’s quiet streets and familiar faces lies a web of strained relationships and buried secrets. The tension comes from the people and their past rather than violent encounters. This opening novel in an ongoing series leaves its central mystery unresolved, with answers still to come.',
      details: { genre: 'Mystery', experience: 'Atmospheric, character-driven', content: 'Minimal violence', series: 'Ongoing series; central mystery unresolved' },
      fit: 'close',
      verdict: 'Close, but not quite',
      feedback: 'This one matches Alex’s taste: an atmospheric, character-driven mystery with minimal violence. But it’s the first book in an ongoing series with an unresolved central mystery, and Alex wants a complete story to finish this weekend.',
      match: {
        genre: ['yes', 'A mystery'],
        experience: ['yes', 'Atmospheric and character-driven'],
        avoid: ['yes', 'Minimal violence'],
        series: ['no', 'Ongoing series, central mystery unresolved'],
      },
    },
  ];

  const DETAIL_FIELDS = [
    { key: 'genre', label: 'Genre' },
    { key: 'experience', label: 'Reading experience' },
    { key: 'content', label: 'Content notes' },
    { key: 'series', label: 'Series status' },
  ];

  const FIT_ICON = { strong: 'check-circle', close: 'info', poor: 'alert' };
  const MATCH_ICON = { yes: 'check', no: 'x', partial: 'half', unknown: 'minus' };
  const MATCH_LABEL = { yes: 'Matches', no: 'Does not match', partial: 'Partial match', unknown: 'Unknown' };

  /* ---------- 2. Icons and images ---------- */

  // One outline icon family: 24px grid, 1.8 stroke, rounded caps and joins.
  const ICON_PATHS = {
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chat: '<path d="M20.5 11.5a8 8 0 0 1-11.8 7l-4.2 1.3 1.3-3.9a8 8 0 1 1 14.7-4.4z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01" stroke-width="2.4"/>',
    // Listen: a speech bubble holding lines of what was said
    listen: '<path d="M6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5v-8A2.5 2.5 0 0 1 6.5 4z"/><path d="M8 8.75h8M8 12.25h5"/>',
    book: '<path d="M3 5.5c3-1 6-1 9 1.5v13c-3-2.5-6-2.5-9-1.5z"/><path d="M21 5.5c-3-1-6-1-9 1.5v13c3-2.5 6-2.5 9-1.5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.5-4.5"/>',
    quote: '<path d="M10 7H6.5A1.5 1.5 0 0 0 5 8.5V12h5V7zM10 12c0 3-1.5 4.5-4 5.5M19 7h-3.5A1.5 1.5 0 0 0 14 8.5V12h5V7zM19 12c0 3-1.5 4.5-4 5.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16.2 9.6"/>',
    circle: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3.3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01" stroke-width="2.2"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.2M12 16.2h.01" stroke-width="2.2"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    minus: '<path d="M6 12h12"/>',
    half: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    restart: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
    list: '<path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ''}</svg>`;
  }
  const iconSpan = (name) => `<span class="icon">${icon(name)}</span>`;

  function fillIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
  }

  const AVATAR = '<img class="avatar" src="assets/alex-portrait.jpg" alt="" width="119" height="120">';

  function coverImg(book) {
    return `<img src="${book.cover}" alt="" width="${book.size[0]}" height="${book.size[1]}">`;
  }

  /* ---------- 3. Learner state ---------- */

  // v2: adds listening notes and book exploration. Sessions saved by the
  // earlier version (v1) are ignored rather than migrated, so no listening
  // work is ever invented from an old choice.
  const STORAGE_KEY = 'linden-next-great-read:v2';

  function freshState() {
    return {
      screen: 0,
      activeTab: 'ask',
      tabsViewed: ['ask'],
      picks: [],          // conversation option ids chosen, in order
      notes: [],          // listening phrases the learner placed correctly
      listenDone: false,  // learner selected "Done taking notes" with the required notes captured
      explored: [],       // distinct book ids whose description has been opened
      inspected: null,    // book id currently open on the display
      recommended: null,  // book id the learner recommended
    };
  }

  const uniq = (list, allowed) => Array.from(new Set(list.filter((x) => allowed.includes(x))));

  function loadState() {
    try {
      try { sessionStorage.removeItem('linden-next-great-read:v1'); } catch (e) { /* ignore */ }
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (!saved || typeof saved !== 'object') return freshState();
      const s = Object.assign(freshState(), saved);
      const bookIds = BOOKS.map((b) => b.id);
      s.screen = Math.min(Math.max(Number(s.screen) || 0, 0), SCREENS.length - 1);
      if (!TABS.includes(s.activeTab)) s.activeTab = 'ask';
      s.tabsViewed = Array.isArray(s.tabsViewed) ? uniq(s.tabsViewed, TABS) : ['ask'];
      s.picks = Array.isArray(s.picks) ? s.picks.filter((x) => typeof x === 'string') : [];
      s.notes = Array.isArray(s.notes) ? uniq(s.notes, Object.keys(PHRASES)) : [];
      s.listenDone = s.listenDone === true;
      s.explored = Array.isArray(s.explored) ? uniq(s.explored, bookIds) : [];
      if (!bookIds.includes(s.inspected)) s.inspected = null;
      if (!bookIds.includes(s.recommended)) s.recommended = null;
      return s;
    } catch (e) {
      return freshState();
    }
  }

  function saveState() {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: state stays in memory */ }
  }

  let state = loadState();

  // Moment-to-moment interface state that does not need to survive a reload.
  const freshUI = () => ({ selectedPhrase: null, listenFeedback: null, newNotes: [], detailsOpen: false });
  let ui = freshUI();

  /* ---------- Helpers ---------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToEl(el, block = 'start') {
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block });
  }

  // One polite live region for short announcements (notes added, feedback).
  function announce(text) {
    const region = $('[data-announcer]');
    region.textContent = '';
    window.setTimeout(() => { region.textContent = text; }, 60);
  }

  /* ---------- 4. Navigation, progress, and the course nav bar ---------- */

  const screenEls = $$('[data-screen]');
  const nav = $('[data-course-nav]');
  const navNext = $('[data-nav-next]');
  const navHint = $('[data-nav-hint]');

  function buildProgressTrack() {
    $('[data-progress-total]').textContent = SCREENS.length;
    $('[data-progress-track]').innerHTML = SCREENS.map(() => '<li></li>').join('');
  }

  function renderProgress() {
    $('[data-progress-current]').textContent = state.screen + 1;
    $('[data-progress-title]').textContent = SCREENS[state.screen].title;
    $$('[data-progress-track] li').forEach((li, i) => {
      li.classList.toggle('is-complete', i < state.screen);
      li.classList.toggle('is-current', i === state.screen);
    });
  }

  function isGateOpen(name) {
    if (name === 'framework') return TABS.every((t) => state.tabsViewed.includes(t));
    if (name === 'conversation') {
      const convo = deriveConversation();
      return convo.complete && profileFrom(convo).every((c) => c.complete);
    }
    if (name === 'recommendation') return state.recommended === 'lantern';
    return true;
  }

  // Configures the shared Back / Continue bar for the current screen.
  function renderNav() {
    const config = SCREENS[state.screen].nav;
    nav.hidden = !config;
    if (!config) return;

    $('[data-nav-next-label]').textContent = config.label;
    const iconEl = $('[data-nav-next-icon]');
    iconEl.dataset.icon = config.icon || 'arrow-right';
    iconEl.innerHTML = icon(iconEl.dataset.icon);
    navNext.dataset.action = config.action || 'next';

    if (config.gate) navNext.dataset.gate = config.gate;
    else delete navNext.dataset.gate;
    updateGate();
  }

  function updateGate() {
    const config = SCREENS[state.screen].nav;
    const open = !config || !config.gate || isGateOpen(config.gate);
    navHint.classList.remove('is-nudged');
    if (open) {
      navNext.removeAttribute('aria-disabled');
      navNext.removeAttribute('aria-describedby');
      navHint.textContent = '';
    } else {
      navNext.setAttribute('aria-disabled', 'true');
      navNext.setAttribute('aria-describedby', navHint.id);
      navHint.textContent = config.hint;
    }
  }

  function showScreen(index, { moveFocus = true } = {}) {
    state.screen = Math.min(Math.max(index, 0), SCREENS.length - 1);
    ui.detailsOpen = false;
    ui.selectedPhrase = null;
    ui.listenFeedback = null;
    saveState();

    const id = SCREENS[state.screen].id;
    screenEls.forEach((el, i) => { el.hidden = i !== state.screen; });
    document.body.dataset.screenId = id;
    document.title = `${SCREENS[state.screen].title} · Find Their Next Great Read`;
    renderProgress();

    if (id === 'framework') renderFramework();
    if (id === 'conversation') renderConversation();
    if (id === 'recommendation') renderRecommendation();
    renderNav();

    if (moveFocus) {
      window.scrollTo(0, 0);
      const target = $('[data-focus-target]', screenEls[state.screen]);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function goNext(btn) {
    const gate = btn && btn.dataset.gate;
    if (gate && !isGateOpen(gate)) {
      navHint.classList.remove('is-nudged');
      void navHint.offsetWidth; // restart the nudge styling
      navHint.classList.add('is-nudged');
      return;
    }
    showScreen(state.screen + 1);
  }

  function restartCourse() {
    state = freshState();
    ui = freshUI();
    saveState();
    showScreen(0);
  }

  /* ---------- 5. Screen 2: framework tabs ---------- */

  function renderFramework() {
    TABS.forEach((name) => {
      const tab = $(`#tab-${name}`);
      const panel = $(`#panel-${name}`);
      const selected = state.activeTab === name;
      const viewed = state.tabsViewed.includes(name);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      $('[data-tab-status]', tab).innerHTML = viewed && !selected
        ? `${iconSpan('check')}<span class="visually-hidden">(viewed)</span>`
        : '';
    });
    updateGate();
  }

  function selectTab(name, { focusTab = false } = {}) {
    state.activeTab = name;
    if (!state.tabsViewed.includes(name)) state.tabsViewed.push(name);
    saveState();
    renderFramework();
    if (focusTab) $(`#tab-${name}`).focus();
  }

  function onTabKeydown(event) {
    const current = TABS.indexOf(event.currentTarget.dataset.tab);
    let next = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown': next = (current + 1) % TABS.length; break;
      case 'ArrowLeft':
      case 'ArrowUp': next = (current - 1 + TABS.length) % TABS.length; break;
      case 'Home': next = 0; break;
      case 'End': next = TABS.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(TABS[next], { focusTab: true });
  }

  /* ---------- 6. Screen 3: branching conversation ---------- */

  // Replays the learner's picks and notes to work out where the conversation
  // stands. Choosing a dialogue option and capturing information are kept
  // separate: Decision 2A opens the listening task, and only the learner's own
  // placements (state.notes) fill those profile categories. The path for the
  // task depends on whether the deal-breaker was already known when 2A was chosen.
  function deriveConversation() {
    const recorded = new Set();      // categories recorded straight from choices
    const used = DECISIONS.map(() => new Set());
    const entries = [];
    let step = 0;
    let listening = null;

    for (const id of state.picks) {
      if (listening && !listening.done) break; // nothing can follow an unfinished task
      const decision = DECISIONS[step];
      if (!decision) break;
      const option = decision.options.find((o) => o.id === id);
      if (!option || used[step].has(id)) break;
      used[step].add(id);

      const entry = { option, step, newly: option.records.filter((k) => !recorded.has(k)) };
      entry.newly.forEach((k) => recorded.add(k));

      if (option.listen) {
        const path = recorded.has('avoid') ? 'alternate' : 'standard';
        const phraseIds = LISTEN_REPLY[path].filter((s) => typeof s === 'object').map((s) => s.id);
        const required = phraseIds.filter((p) => PHRASES[p].category);
        const captured = state.notes.filter((p) => required.includes(p));
        listening = {
          path,
          phraseIds,
          required,
          captured,
          complete: required.every((p) => captured.includes(p)),
        };
        listening.done = listening.complete && state.listenDone;
        entry.listening = listening;
      }
      entries.push(entry);
      if (option.advances && (!option.listen || listening.done)) step += 1;
    }

    return {
      recorded,
      used,
      entries,
      step,
      listening,
      listeningActive: !!listening && !listening.done,
      complete: step >= DECISIONS.length,
    };
  }

  // Builds the four profile categories from recorded choices and listening notes.
  function profileFrom(convo) {
    const captured = convo.listening ? convo.listening.captured : [];
    const notesFor = {
      genre: convo.recorded.has('genre') ? [{ id: 'genre', text: CHOICE_NOTES.genre }] : [],
      experience: ['atmosphere', 'characters'].filter((p) => captured.includes(p)).map((p) => ({ id: p, text: PHRASES[p].note })),
      avoid: convo.recorded.has('avoid')
        ? [{ id: 'avoid', text: CHOICE_NOTES.avoid }]
        : captured.includes('violence') ? [{ id: 'violence', text: PHRASES.violence.note }] : [],
      series: convo.recorded.has('series') ? [{ id: 'series', text: CHOICE_NOTES.series }] : [],
    };
    return PROFILE_FIELDS.map((f) => ({
      ...f,
      notes: notesFor[f.key],
      complete: notesFor[f.key].length >= f.need,
    }));
  }

  function msgHTML(speaker, text) {
    const isAlex = speaker === 'alex';
    return `<div class="msg msg--${speaker}">
        ${isAlex ? AVATAR : ''}
        <div class="msg__body">
          <p class="msg__name">${isAlex ? 'Alex' : 'You'}</p>
          <p class="msg__bubble">${text}</p>
        </div>
      </div>`;
  }

  function coachHTML(entry) {
    const { option, newly } = entry;
    const added = newly.length
      ? `<p class="coach__added">Added to Alex’s reader profile: ${newly
          .map((k) => `<span class="tag">${CHOICE_NOTES[k]}</span>`)
          .join(' ')}</p>`
      : '';
    return `<div class="coach coach--${option.quality}">
        ${iconSpan(COACH_ICON[option.quality])}
        <div>
          <p class="coach__verdict"><span class="visually-hidden">Feedback: </span>${option.verdict}</p>
          <p>${option.feedback}</p>
          ${added}
        </div>
      </div>`;
  }

  function renderConversation({ newestIndex = -1 } = {}) {
    const convo = deriveConversation();

    let html = msgHTML('alex', OPENING_LINE);
    convo.entries.forEach((entry, i) => {
      const isNew = i === newestIndex;
      const L = entry.listening;
      html += `<div class="exchange${isNew ? ' is-entering' : ''}"${isNew ? ' tabindex="-1" data-newest' : ''}>
        ${msgHTML('you', entry.option.text)}
        ${msgHTML('alex', L ? listenReplyHTML(L) : entry.option.reply)}
        ${L ? listenAfterHTML(entry) : coachHTML(entry)}
      </div>`;
    });
    if (convo.complete) {
      html += `<p class="dialogue__close${newestIndex >= 0 ? ' is-entering' : ''}">${iconSpan('check-circle')}You now have a clear picture of what Alex is looking for.</p>`;
    }
    $('[data-transcript]').innerHTML = html;

    // Response choices: hidden while the listening task is open or once complete
    const choices = $('[data-choices]');
    choices.hidden = convo.complete || convo.listeningActive;
    if (!choices.hidden) {
      const decision = DECISIONS[convo.step];
      const remaining = decision.options.filter((o) => !convo.used[convo.step].has(o.id));
      $('[data-choices-list]').innerHTML = remaining
        .map((o, i) => `<button type="button" class="choice" data-action="pick" data-option="${o.id}">
            <span class="choice__key" aria-hidden="true">${String.fromCharCode(65 + i)}</span>
            <span>${o.text}</span>
            <span class="choice__go">${icon('arrow-right')}</span>
          </button>`)
        .join('');
      $('[data-choices-legend]').textContent = convo.entries.length ? 'What do you say next?' : 'How do you respond?';
    }

    // During the task on narrow screens, the profile sits just below the task
    $('[data-screen="conversation"] .workspace').classList.toggle('is-listening', convo.listeningActive);

    const newest = newestIndex >= 0 ? convo.entries[newestIndex] : null;
    const highlight = (newest ? newest.newly : []).concat(ui.newNotes);
    renderProfiles(convo, { highlight, interactive: convo.listeningActive ? convo.listening : null });
    ui.newNotes = [];
    updateGate();
  }

  function pickOption(id) {
    state.picks.push(id);
    saveState();
    ui.selectedPhrase = null;
    ui.listenFeedback = null;
    renderConversation({ newestIndex: deriveConversation().entries.length - 1 });
    const newest = $('[data-newest]');
    if (newest) {
      newest.focus({ preventScroll: true });
      scrollToEl(newest);
    }
  }

  // Starting over clears the conversation, the listening notes, and the
  // recommendation that depended on them.
  function restartConversation() {
    state.picks = [];
    state.notes = [];
    state.listenDone = false;
    state.recommended = null;
    state.inspected = null;
    ui = freshUI();
    saveState();
    renderConversation();
    const first = $('[data-choices-list] .choice');
    if (first) first.focus();
  }

  /* ---------- 7. Active listening task (inside Decision 2) ---------- */

  // Categories that can receive a phrase right now: unfinished and applicable.
  function openCategories(L) {
    if (!L || L.done) return [];
    const open = [];
    if (!(L.captured.includes('atmosphere') && L.captured.includes('characters'))) open.push('experience');
    if (L.path === 'standard' && !L.captured.includes('violence')) open.push('avoid');
    return open;
  }

  function listenReplyHTML(L) {
    return LISTEN_REPLY[L.path].map((seg) => {
      if (typeof seg === 'string') return seg;
      const p = PHRASES[seg.id];
      if (L.captured.includes(seg.id)) {
        // Keep the check mark on the same line as the phrase's last word
        const cut = p.text.lastIndexOf(' ') + 1;
        return `<mark class="phrase is-captured">${p.text.slice(0, cut)}<span class="phrase__last">${p.text.slice(cut)}</span><span class="visually-hidden"> (noted)</span></mark>`;
      }
      if (L.done) return p.text;
      const selected = ui.selectedPhrase === seg.id;
      // An inline element (not <button>) so a long phrase wraps with the sentence.
      // It carries button semantics and keyboard support; see onKeydown.
      return `<span class="phrase${selected ? ' is-selected' : ''}" role="button" tabindex="0" data-action="phrase" data-phrase="${seg.id}" aria-pressed="${selected}">${p.text}</span>`;
    }).join('');
  }

  // Below Alex's reply: the task while it is open, then the acknowledgement and coaching.
  function listenAfterHTML(entry) {
    const L = entry.listening;
    if (L.done) {
      return `<p class="listen__done" tabindex="-1" data-listen-done>${iconSpan('check-circle')}<span>${LISTEN_TEXT.done[L.path]}</span></p>
        ${coachHTML(entry)}`;
    }
    const fb = ui.listenFeedback;
    const feedback = fb
      ? `<p class="listen__feedback listen__feedback--${fb.tone}">${iconSpan(fb.tone === 'ok' ? 'check-circle' : 'info')}<span>${fb.text}</span></p>`
      : '';
    return `<div class="listen" data-listen>
        <p class="instruction">${LISTEN_TEXT.instruction}</p>
        ${feedback}
        <div class="listen__actions">
          <button type="button" class="btn btn--secondary" data-action="done-notes">${iconSpan('check')}Done taking notes</button>
        </div>
      </div>`;
  }

  function setListenFeedback(tone, text) {
    ui.listenFeedback = { tone, text };
    announce(text);
  }

  function selectPhrase(id) {
    const L = deriveConversation().listening;
    if (!L || L.done || !L.phraseIds.includes(id) || L.captured.includes(id)) return;
    const open = openCategories(L);

    // Nothing left to place into (only possible for an incidental detail)
    if (!open.length) {
      ui.selectedPhrase = null;
      setListenFeedback('retry', PHRASES[id].coaching || LISTEN_TEXT.notYet);
      renderConversation();
      focusPhrase(id);
      return;
    }

    ui.selectedPhrase = ui.selectedPhrase === id ? null : id;
    ui.listenFeedback = null;
    renderConversation();
    if (ui.selectedPhrase) {
      announce(`Selected: ${PHRASES[id].text}. Now select a category in Alex’s reader profile.`);
      const target = $('[data-screen="conversation"] [data-action="place"]:not([disabled])');
      if (target) target.focus();
    } else {
      focusPhrase(id);
    }
  }

  function placePhrase(category) {
    const id = ui.selectedPhrase;
    const L = deriveConversation().listening;
    if (!id || !L || L.done) return;
    if (!openCategories(L).includes(category)) return; // inactive: no error, no penalty

    const phrase = PHRASES[id];
    ui.selectedPhrase = null;

    if (phrase.category === category) {
      state.notes.push(id);
      state.notes = Array.from(new Set(state.notes));
      saveState();
      ui.newNotes = [id];
      const label = PROFILE_FIELDS.find((f) => f.key === category).label;
      setListenFeedback('ok', phrase.correct);
      announce(`${phrase.correct} Added to ${label}: ${phrase.note}.`);
      renderConversation();
      const next = $('[data-screen="conversation"] .phrase:not(.is-captured)') || $('[data-action="done-notes"]');
      if (next) next.focus();
      return;
    }

    const text = phrase.category
      ? (WRONG_CATEGORY[phrase.category] || {})[category] || LISTEN_TEXT.notYet
      : phrase.coaching;
    setListenFeedback('retry', text);
    renderConversation();
    focusPhrase(id);
  }

  function focusPhrase(id) {
    const el = $(`[data-screen="conversation"] [data-phrase="${id}"]`);
    if (el) el.focus();
  }

  function finishNotes() {
    const L = deriveConversation().listening;
    if (!L || L.done) return;
    if (!L.complete) {
      ui.selectedPhrase = null;
      setListenFeedback('retry', LISTEN_TEXT.notYet);
      renderConversation();
      const btn = $('[data-action="done-notes"]');
      if (btn) btn.focus();
      return;
    }
    state.listenDone = true;
    ui.selectedPhrase = null;
    ui.listenFeedback = null;
    saveState();
    renderConversation();
    const done = $('[data-listen-done]');
    if (done) {
      done.focus({ preventScroll: true });
      scrollToEl(done);
    }
  }

  /* ---------- 8. Alex's reader profile ---------- */

  // interactive: the open listening task, when categories act as targets.
  function renderProfiles(convo, { highlight = [], interactive = null } = {}) {
    const profile = profileFrom(convo);
    const open = openCategories(interactive);
    const done = profile.filter((c) => c.complete).length;
    const dots = profile.map((c) => `<span${c.complete ? ' class="is-on"' : ''}></span>`).join('');

    $$('[data-profile]').forEach((host, n) => {
      const canTarget = !!interactive && !!host.closest('[data-screen="conversation"]');
      const rows = profile.map((c) => {
        const isTarget = canTarget && open.includes(c.key);
        const values = c.notes.length
          ? c.notes.map((note) => `<span class="notes__value${highlight.includes(note.id) ? ' is-new' : ''}">${note.text}</span>`).join('')
          : '<span class="notes__value notes__value--empty">Not yet noted</span>';
        const inner = `
          <span class="notes__status">${iconSpan(c.complete ? 'check-circle' : 'circle')}<span class="visually-hidden">${c.complete ? 'Complete' : 'Incomplete'}: </span></span>
          <span class="notes__text">
            <span class="notes__label">${c.label}</span>
            ${values}
          </span>`;
        if (isTarget) {
          const ready = !!ui.selectedPhrase;
          return `<li class="notes__item is-target${ready ? ' is-ready' : ''}">
              <button type="button" class="notes__row" data-action="place" data-category="${c.key}"${ready ? '' : ' disabled'}>
                ${inner}
                <span class="visually-hidden">${ready ? '. Place the selected phrase here.' : ''}</span>
              </button>
            </li>`;
        }
        return `<li class="notes__item${c.complete ? ' is-complete' : ''}${canTarget ? ' is-inactive' : ''}"><div class="notes__row">${inner}</div></li>`;
      }).join('');

      host.innerHTML = `
        <section class="notes" aria-labelledby="notes-title-${n}">
          <div class="notes__head">
            <img class="avatar avatar--lg" src="assets/alex-portrait.jpg" alt="" width="119" height="120">
            <h3 class="notes__title" id="notes-title-${n}">Alex’s reader profile</h3>
          </div>
          <p class="notes__meter"><span class="notes__dots" aria-hidden="true">${dots}</span>${done} of ${profile.length} categories complete</p>
          <ul class="notes__list">${rows}</ul>
        </section>`;
    });

    if (highlight.length) {
      window.setTimeout(() => $$('.notes__value.is-new').forEach((r) => r.classList.remove('is-new')), 2400);
    }
  }

  /* ---------- 9. Screen 4: the book display ---------- */

  function labelHTML(book, isPick, explored) {
    let status = '';
    if (isPick) status = `<span class="talker__status">${iconSpan('bookmark')}Recommended</span>`;
    else if (explored) status = `<span class="talker__status talker__status--quiet">${iconSpan('check')}Explored</span>`;
    return `<span class="talker__title">${book.title}</span>
      <span class="talker__author">${book.author}</span>
      ${status}`;
  }

  function renderRecommendation() {
    renderProfiles(deriveConversation());

    $('[data-shelf]').innerHTML = BOOKS.map((b) => {
      const isPick = state.recommended === b.id;
      const explored = state.explored.includes(b.id);
      return `<li>
        <button type="button" class="book" data-action="inspect" data-book="${b.id}" aria-pressed="${state.inspected === b.id}">
          <span class="book__flag" aria-hidden="true">${iconSpan('check')}Selected</span>
          <span class="book__frame">${coverImg(b)}</span>
          ${isPick ? '<svg class="book__ribbon" viewBox="0 0 24 32" aria-hidden="true" focusable="false"><path d="M0 0h24v32l-12-8-12 8z" fill="currentColor"/></svg>' : ''}
          <span class="book__label visually-hidden">${labelHTML(b, isPick, explored)}</span>
        </button>
      </li>`;
    }).join('');

    $('[data-talkers]').innerHTML = BOOKS.map((b) => `<li class="talker">${labelHTML(b, state.recommended === b.id, state.explored.includes(b.id))}</li>`).join('');

    const n = state.explored.length;
    $('[data-explored]').innerHTML = `<span class="notes__dots" aria-hidden="true">${BOOKS.map((b) => `<span${state.explored.includes(b.id) ? ' class="is-on"' : ''}></span>`).join('')}</span>${n} of ${BOOKS.length} books explored`;

    renderDetail();
    updateGate();
  }

  const allExplored = () => BOOKS.every((b) => state.explored.includes(b.id));

  function renderDetail() {
    const host = $('[data-detail]');
    const book = BOOKS.find((b) => b.id === state.inspected);
    if (!book) {
      host.innerHTML = `<p class="detail__empty">${iconSpan('search')}Select a book from the display to read its description.</p>`;
      return;
    }

    const isPick = state.recommended === book.id;
    let action = '';
    let note = '';
    if (!isPick) {
      const label = state.recommended ? 'Recommend this one instead' : 'Recommend to Alex';
      if (allExplored()) {
        action = `<button type="button" class="btn btn--primary" data-action="recommend" data-book="${book.id}">${label}${iconSpan('arrow-right')}</button>`;
      } else {
        const left = BOOKS.length - state.explored.length;
        action = `<button type="button" class="btn btn--primary" data-action="recommend" data-book="${book.id}" aria-disabled="true" aria-describedby="recommend-note">${label}${iconSpan('arrow-right')}</button>`;
        note = `<p class="detail__note" id="recommend-note" data-recommend-note>Explore ${left} more ${left === 1 ? 'book' : 'books'} before recommending.</p>`;
      }
    }

    host.innerHTML = `
      <article class="detail__card" aria-labelledby="detail-title">
        <div>
          <p class="detail__kicker">${isPick ? 'Your recommendation' : 'Selected'}</p>
          <h3 class="detail__title" id="detail-title">${book.title}</h3>
          <p class="detail__author">${book.author}</p>
          <p class="detail__desc">${book.description}</p>
        </div>
        <p class="instruction instruction--sub">Select Book details if you need more information.</p>
        <div class="detail__actions">
          ${action}
          <div class="details-anchor">
            <button type="button" class="btn btn--secondary btn--quiet" data-action="toggle-details" aria-expanded="${ui.detailsOpen}" aria-controls="book-details">${iconSpan('list')}Book details</button>
            ${ui.detailsOpen ? detailsHTML(book) : ''}
          </div>
        </div>
        ${note}
      </article>
      ${isPick ? verdictHTML(book) : ''}`;
  }

  // The optional Book details layer: the same four labels for every book.
  function detailsHTML(book) {
    const rows = DETAIL_FIELDS.map((f) => `<div class="details-pop__row"><dt>${f.label}</dt><dd>${book.details[f.key]}</dd></div>`).join('');
    return `<div class="details-pop" id="book-details" role="dialog" aria-modal="false" aria-labelledby="book-details-title" tabindex="-1" data-details>
        <div class="details-pop__head">
          <h4 class="details-pop__title" id="book-details-title">Book details<span class="visually-hidden">: ${book.title}</span></h4>
          <button type="button" class="details-pop__close" data-action="close-details" aria-label="Close book details">${iconSpan('x')}</button>
        </div>
        <dl class="details-pop__list">${rows}</dl>
      </div>`;
  }

  function verdictHTML(book) {
    const rows = PROFILE_FIELDS.map((f) => {
      const [status, text] = book.match[f.key];
      return `<tr>
        <td><span class="match-table__cat">${f.label}</span>${f.want}</td>
        <td><span class="match match--${status}">${iconSpan(MATCH_ICON[status])}<span><span class="visually-hidden">${MATCH_LABEL[status]}: </span>${text}</span></span></td>
      </tr>`;
    }).join('');

    const next = book.fit === 'strong'
      ? '<p class="verdict__next">Continue when you’re ready.</p>'
      : `<p class="verdict__next">Take another look at the display and choose a different book.</p>
         <p><button type="button" class="link-btn" data-action="back-to-shelf">Back to the display${iconSpan('arrow-right')}</button></p>`;

    return `
      <section class="verdict verdict--${book.fit}" tabindex="-1" data-verdict aria-labelledby="verdict-title">
        <div class="verdict__head">
          ${iconSpan(FIT_ICON[book.fit])}
          <div>
            <p class="verdict__kicker">Feedback</p>
            <h4 class="verdict__title" id="verdict-title">${book.verdict}</h4>
          </div>
        </div>
        <p class="verdict__body">${book.feedback}</p>
        <table class="match-table">
          <caption class="visually-hidden">How ${book.title} compares with Alex’s reader profile</caption>
          <thead><tr><th scope="col">Alex’s reader profile</th><th scope="col">This book</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${next}
      </section>`;
  }

  function inspectBook(id) {
    if (!BOOKS.some((b) => b.id === id)) return;
    const wasNew = !state.explored.includes(id);
    state.inspected = id;
    if (wasNew) state.explored.push(id);
    ui.detailsOpen = false;
    saveState();
    renderRecommendation();
    $(`.book[data-book="${id}"]`).focus({ preventScroll: true });
    scrollToEl($('[data-detail]'), 'nearest');
    if (wasNew) announce(`${state.explored.length} of ${BOOKS.length} books explored.`);
  }

  function recommendBook(id) {
    // The exploration gate is enforced here, not only in the interface
    if (!allExplored()) {
      const note = $('[data-recommend-note]');
      if (note) {
        note.classList.remove('is-nudged');
        void note.offsetWidth;
        note.classList.add('is-nudged');
        announce(note.textContent);
      }
      return;
    }
    state.recommended = id;
    state.inspected = id;
    ui.detailsOpen = false;
    saveState();
    renderRecommendation();
    const verdict = $('[data-verdict]');
    if (verdict) {
      verdict.focus({ preventScroll: true });
      scrollToEl(verdict, 'nearest');
    }
  }

  function openDetails() {
    ui.detailsOpen = true;
    renderDetail();
    const pop = $('[data-details]');
    if (pop) {
      pop.focus({ preventScroll: true });
      pop.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function closeDetails({ returnFocus = true } = {}) {
    if (!ui.detailsOpen) return;
    ui.detailsOpen = false;
    renderDetail();
    if (returnFocus) {
      const toggle = $('[data-action="toggle-details"]');
      if (toggle) toggle.focus();
    }
  }

  /* ---------- 10. Event wiring and start-up ---------- */

  function onClick(event) {
    // A click outside the Book details layer closes it
    if (ui.detailsOpen && !event.target.closest('[data-details], [data-action="toggle-details"]')) {
      closeDetails({ returnFocus: false });
    }

    const el = event.target.closest('[data-action]');
    if (!el) return;

    switch (el.dataset.action) {
      case 'next': goNext(el); break;
      case 'back': showScreen(state.screen - 1); break;
      case 'restart': restartCourse(); break;
      case 'tab-next': selectTab(el.dataset.target, { focusTab: true }); break;
      case 'pick': pickOption(el.dataset.option); break;
      case 'restart-conversation': restartConversation(); break;
      case 'phrase': selectPhrase(el.dataset.phrase); break;
      case 'place': placePhrase(el.dataset.category); break;
      case 'done-notes': finishNotes(); break;
      case 'inspect': inspectBook(el.dataset.book); break;
      case 'recommend': recommendBook(el.dataset.book); break;
      case 'toggle-details': if (ui.detailsOpen) closeDetails(); else openDetails(); break;
      case 'close-details': closeDetails(); break;
      case 'back-to-shelf': {
        const target = $('.book[aria-pressed="true"]') || $('.book');
        if (target) { target.focus({ preventScroll: true }); scrollToEl($('.display'), 'start'); }
        break;
      }
      default: break;
    }
  }

  function onKeydown(event) {
    // Inline phrase controls behave like buttons: Enter and Space select them
    const phraseEl = event.target.closest && event.target.closest('span[role="button"][data-action="phrase"]');
    if (phraseEl && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      selectPhrase(phraseEl.dataset.phrase);
      return;
    }
    if (event.key !== 'Escape') return;
    if (ui.detailsOpen) {
      event.preventDefault();
      closeDetails();
    } else if (ui.selectedPhrase && state.screen === 2) {
      const id = ui.selectedPhrase;
      ui.selectedPhrase = null;
      renderConversation();
      focusPhrase(id);
    }
  }

  function init() {
    fillIcons();
    buildProgressTrack();
    $$('[role="tab"]').forEach((tab) => {
      tab.addEventListener('click', () => selectTab(tab.dataset.tab));
      tab.addEventListener('keydown', onTabKeydown);
    });
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);

    // Guard against a saved screen whose prerequisites are no longer met
    if (state.screen >= 3 && !isGateOpen('conversation')) state.screen = 2;
    if (state.screen >= 4 && !isGateOpen('recommendation')) state.screen = 3;

    showScreen(state.screen, { moveFocus: false });
  }

  init();
})();
