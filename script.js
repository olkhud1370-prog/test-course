/* ==========================================================================
   Find their next great read · The Linden Bookshop
   Vanilla JavaScript. No build step, no dependencies.

   1. Content data (screens, profile, conversation, listening task, books)
   2. Icons and images
   3. Learner state (sessionStorage)
   4. Navigation, progress, and the course nav bar
   5. Step 2: framework tabs
   6. Step 3: branching conversation
   7. Active listening task (inside Decision 2)
   8. Alex's reader profile
   9. Step 4: the book display, book details, feedback, and model
   10. Event wiring and start-up
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 1. Content data ---------- */

  // nav: label and gate for the Continue button in the course nav bar.
  const SCREENS = [
    { id: 'welcome', title: 'Welcome', nav: null },
    { id: 'framework', title: 'The art of recommending', nav: { label: 'Continue', gate: 'framework', hint: 'Explore all three steps to continue.' } },
    { id: 'conversation', title: 'Behind the counter', nav: { label: 'Find a book for Alex', gate: 'conversation', hint: 'Complete all four profile categories to continue.' } },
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
  const fieldLabel = (key) => PROFILE_FIELDS.find((f) => f.key === key).label;

  // Dialogue is shown in speech bubbles, so it carries no surrounding quotation marks.
  const OPENING_LINE = 'I’m looking for something to read this weekend, but I have no idea what I want.';

  // Each decision has exactly one option that moves the conversation on
  // (advances: true). Other options stay low stakes: Alex replies, the learner
  // gets coaching, and the option is removed so they can try again.
  // listen: Alex's reply (LISTEN_REPLIES) opens a listening task. Nothing reaches
  // the reader profile automatically: the learner captures every note.
  // quality: 'strong' | 'reasonable' | 'early' (recommending before listening)
  const DECISIONS = [
    {
      options: [
        {
          id: 'recent',
          text: 'What’s a book you’ve really enjoyed recently?',
          quality: 'strong',
          advances: true,
          verdict: 'Strong opening question',
          listen: true,
          reply: null, // see LISTEN_REPLIES
          feedback: 'A strong opening. Asking about a book Alex enjoyed invites a conversation about past reading experiences and gives you a starting point for exploring preferences.',
        },
        {
          id: 'bestseller',
          text: 'Have you seen the new thriller on our bestseller table? It’s been really popular.',
          quality: 'early',
          verdict: 'Too soon to recommend',
          reply: 'Maybe? I think I saw it in the window. Isn’t it a big thriller? I’m not sure that’s really me.',
          feedback: 'Knowing what’s popular is useful, but popularity alone doesn’t tell you whether a book is right for Alex. Find out a little more about Alex’s reading preferences before suggesting a title.',
        },
        {
          id: 'fiction',
          text: 'Are you in the mood for fiction or nonfiction?',
          quality: 'reasonable',
          verdict: 'Reasonable starting point',
          reply: 'Fiction, I think. Something I can get lost in.',
          feedback: 'A perfectly reasonable starting point. You’ve narrowed down the selection to fiction, but there are still many possibilities. A more open-ended question could help you discover several preferences at once.',
        },
      ],
    },
    {
      options: [
        {
          id: 'what-enjoyed',
          text: 'A mystery! What did you enjoy most about it?',
          quality: 'strong',
          advances: true,
          listen: true,
          verdict: 'Strong follow-up',
          reply: null, // see LISTEN_REPLIES
          feedback: 'Asking what Alex enjoyed helps you understand more than just the preferred genre. You’ve discovered the kind of reading experience Alex is looking for and something to avoid.',
        },
        {
          id: 'thrillers',
          text: 'Do you usually read mysteries, or do you enjoy other genres too?',
          quality: 'reasonable',
          verdict: 'Useful, but keep exploring',
          reply: 'Oh, I read a bit of everything. But I’ve been enjoying mysteries lately.',
          feedback: 'Exploring other genres can be useful, but you’ve already established a promising starting point. Before broadening your search, find out what made Alex’s previous reading experience enjoyable.',
        },
        {
          id: 'front-table',
          text: 'We have a new crime thriller on our front table. Would you be interested in something like that?',
          quality: 'early',
          verdict: 'Too soon to recommend',
          listen: true,
          reply: null, // see LISTEN_REPLIES
          feedback: 'You’ve learned something useful about what Alex wants to avoid. However, enjoying mysteries doesn’t necessarily mean Alex enjoys crime thrillers. Explore what Alex liked about the previous book before suggesting another title.',
        },
      ],
    },
    {
      options: [
        {
          id: 'standalone',
          text: 'Are you hoping for a standalone, or would you like to start a series?',
          quality: 'strong',
          advances: true,
          verdict: 'Strong follow-up',
          listen: true,
          reply: null, // see LISTEN_REPLIES
          feedback: 'You’ve identified one more preference that could make or break your recommendation. A book might match Alex’s taste perfectly but still be a poor choice if it leaves the story unfinished.',
        },
        {
          id: 'avoid',
          text: 'Is there anything else you particularly enjoy in a mystery?',
          quality: 'reasonable',
          verdict: 'Useful, but keep exploring',
          reply: 'I do like a good twist, but I think the characters and atmosphere are what really draw me in.',
          feedback: 'You’ve reinforced what you already know about Alex’s taste. Rather than exploring the same preferences further, consider what you haven’t learned yet that could influence your recommendation.',
        },
        {
          id: 'paperback',
          text: 'Would you prefer a hardcover or a paperback?',
          quality: 'reasonable',
          verdict: 'Useful later',
          reply: 'Paperback is perfect. Easier to carry around.',
          feedback: 'A practical question, and worth asking eventually. But it won’t help you choose the right story. Before you match, check for any remaining preferences.',
        },
      ],
    },
  ];

  const COACH_ICON = { strong: 'check-circle', reasonable: 'info', early: 'alert' };

  // Active listening: the selectable phrases in Alex's replies.
  // category: where the phrase belongs (null = incidental detail, no valid destination).
  // coaching: for incidental details, feedback by the category the learner chose
  // (default: any other category, or when no category is open).
  const PHRASES = {
    // Decision 1A: genre
    mystery: {
      text: 'a mystery',
      category: 'genre',
      note: 'Enjoys mysteries',
      correct: 'Yes. Alex enjoys mysteries.',
    },
    sister: {
      text: 'borrowed it from my sister',
      category: null,
      coaching: { default: 'Where Alex got the book doesn’t tell you anything about their reading preferences.' },
    },
    train: {
      text: 'finished it on the train to work',
      category: null,
      coaching: { default: 'Where Alex reads doesn’t tell you what kind of book they want.' },
    },
    // Decision 2C: Alex objects to a crime thriller
    graphic: {
      text: 'I’d rather skip anything graphic',
      category: 'avoid',
      note: 'Avoids graphic violence',
      correct: 'Yes. This is something Alex wants to avoid.',
    },
    // Decision 2A: what Alex enjoyed (the main listening task)
    atmosphere: {
      text: 'the atmosphere',
      category: 'experience',
      note: 'Atmospheric stories',
      correct: 'Yes. Alex enjoys atmospheric stories.',
    },
    vacation: {
      text: 'on vacation last summer',
      category: null,
      coaching: {
        experience: 'When Alex picked up the book doesn’t tell us what kind of story Alex prefers.',
        avoid: 'This tells you when Alex picked up the book, not what they want to avoid.',
        default: 'This tells you when Alex picked up the book, not what they’re looking for in their next read.',
      },
    },
    'two-days': {
      text: 'finishing it in two days',
      category: null,
      coaching: {
        experience: 'Finishing a book quickly suggests engagement, but doesn’t necessarily mean Alex prefers fast-paced stories.',
        avoid: 'How quickly Alex finished the book doesn’t indicate what they want to avoid in their next read.',
        default: 'How quickly Alex finished the book doesn’t tell you what they’re looking for in their next read.',
      },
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
    // Decision 3A: series preference
    'one-book': {
      text: 'A standalone, please',
      category: 'series',
      note: 'Wants a standalone novel',
      correct: 'Yes. Alex wants a standalone novel.',
    },
    weekend: {
      text: 'going away for a long weekend',
      category: null,
      coaching: { default: 'Alex’s weekend plans don’t tell you what kind of book they want.' },
    },
    beach: {
      text: 'usually read on the beach',
      category: null,
      coaching: { default: 'Where Alex likes to read doesn’t tell you what kind of book they want.' },
    },
  };

  // Feedback when a relevant phrase goes to the wrong category: [phrase category][chosen category].
  // Other combinations use wrongCategoryText() below.
  const WRONG_CATEGORY = {
    experience: { avoid: 'This describes what Alex enjoys about a story, rather than what Alex wants to avoid.' },
    avoid: { experience: 'This describes something Alex wants to avoid, rather than what Alex enjoys about a story.' },
  };
  const CATEGORY_DESCRIBES = {
    genre: 'the kind of book Alex likes',
    experience: 'what Alex enjoys about a story',
    avoid: 'something Alex wants to avoid',
    series: 'whether Alex wants a standalone or a series',
  };
  const CATEGORY_RATHER = { ...CATEGORY_DESCRIBES, avoid: 'what Alex wants to avoid' };
  const wrongCategoryText = (from, to) => (WRONG_CATEGORY[from] || {})[to]
    || `This describes ${CATEGORY_DESCRIBES[from]}, rather than ${CATEGORY_RATHER[to]}.`;

  // Alex's replies as natural paragraphs. Objects mark the selectable phrases.
  const REPLY_START = [
    'Oh, definitely ', { id: 'atmosphere' }, '. It was set in this little harbor town where everyone seemed to know everyone else’s business. I actually picked it up ',
    { id: 'vacation' }, ' and ended up ', { id: 'two-days' }, '. I really liked ', { id: 'characters' },
    '. They felt like real people, you know? And there was enough mystery to keep me interested without getting too gruesome',
  ];
  const LISTEN_REPLIES = {
    recent: ['Oh, good question. I read ', { id: 'mystery' }, ' last month that I couldn’t put down. I ', { id: 'sister' }, ', and I ', { id: 'train' }, '.'],
    'front-table': ['Is that the one with the bloodstained cover? ', { id: 'graphic' }, ', honestly.'],
    'what-enjoyed': {
      standard: [...REPLY_START, '. ', { id: 'violence' }, '.'],
      // Used when the learner already captured the deal-breaker after Decision 2C
      alternate: [...REPLY_START, ', which, like I said, is important to me.'],
    },
    standalone: [{ id: 'one-book' }, '. I’m ', { id: 'weekend' }, ', and I ', { id: 'beach' }, '.'],
  };
  const replyFor = (optionId, path) => {
    const reply = LISTEN_REPLIES[optionId];
    return Array.isArray(reply) ? reply : reply[path];
  };
  const LISTEN_TASK_IDS = Object.keys(LISTEN_REPLIES);

  const LISTEN_TEXT = {
    readCue: 'Read Alex’s response.',
    heading: 'Capture Alex’s preferences',
    instruction: 'Select a highlighted phrase, then select its category in Alex’s reader profile. Leave unrelated details unselected.',
    // Narrow screens: the category picker appears directly below the reply
    instructionInline: 'Select a highlighted phrase, then select its category below. Leave unrelated details unselected.',
    // Every task after the first in an attempt
    instructionShort: 'Capture what Alex just told you. Leave unrelated details unselected.',
    notYet: 'There’s still useful information in Alex’s response. Take another look before continuing.',
    done: {
      standard: 'You’ve captured what matters.',
      alternate: 'You’ve captured what matters. You identified the reading experience Alex enjoys, and Alex confirmed the deal-breaker you’d already noted.',
    },
  };
  // Pause after Alex's reply and the coaching appear, so the learner can read both
  // before the instruction and highlights arrive. Longer for the first task.
  const LISTEN_INTRO_MS = { first: 4200, later: 3400 };
  const LISTEN_SWAP_MS = 320; // feedback fades out before the instruction slides in

  // fit: strong | close | poor. match: [status, what this book offers]
  // description: approved jacket copy, split into paragraphs for scanning.
  // details: the optional Book details layer (factual, never evaluative).
  const BOOKS = [
    {
      id: 'lantern',
      title: 'The Lantern House',
      author: 'Maren Ellery',
      cover: 'assets/lantern-house.jpg',
      size: [222, 301],
      description: [
        'When a resident of a quiet coastal town disappears, a retired librarian finds herself drawn into a mystery that reaches deep into the community’s past. Against a backdrop of sea mist and shuttered cottages, the story unfolds through old friendships, complicated loyalties and long-kept secrets.',
        'With little on-page violence, this intimate mystery builds toward a satisfying conclusion in a single volume.',
      ],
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
      description: [
        'A detective has forty-eight hours to find the only surviving witness before a ruthless killer strikes again. As the body count rises, each new discovery sends the investigation hurtling in an unexpected direction.',
        'Packed with relentless action, shocking twists and graphic depictions of violent crime, this thriller barely gives its readers time to catch their breath.',
      ],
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
      description: [
        'When an ancient crown resurfaces in a kingdom divided by rival houses, an unlikely heir must journey across enchanted forests and forgotten cities to uncover its power.',
        'Rich in mythology, magic and political intrigue, this sweeping adventure opens a five-volume fantasy saga.',
      ],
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
      description: [
        'Returning to her childhood village, a woman becomes entangled in the disappearance of a former friend. Beneath Ashwood’s quiet streets and familiar faces lies a web of strained relationships and buried secrets.',
        'The tension comes from the people and their past rather than violent encounters. This opening novel in an ongoing series leaves its central mystery unresolved, with answers still to come.',
      ],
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

  // Model recommendation: concludes Alex's scenario after the strongest match.
  // Alex's reaction to the strongest recommendation, closing the scenario
  const ALEX_THANKS = 'Yes, please! Thanks, this looks great. I’ll give it a try this weekend.';
  const MODEL_QUOTE = '“Based on what you’ve told me, I think you might enjoy <cite>The Lantern House</cite>. It’s an atmospheric mystery with richly developed characters and very little violence. It’s also a standalone, so you’ll get a complete story. Would you like to take a look?”';

  const FIT_ICON = { strong: 'check-circle', close: 'info', poor: 'x-circle' };
  const MATCH_ICON = { yes: 'check-circle', partial: 'info', no: 'x-circle', unknown: 'minus-circle' };
  const MATCH_LABEL = { yes: 'Match', partial: 'Partial match', no: 'Mismatch', unknown: 'Not specified' };

  /* ---------- 2. Icons and images ---------- */

  // One outline icon family: 24px grid, 1.8 stroke, rounded caps and joins.
  const ICON_PATHS = {
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chat: '<path d="M20.5 11.5a8 8 0 0 1-11.8 7l-4.2 1.3 1.3-3.9a8 8 0 1 1 14.7-4.4z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01" stroke-width="2.4"/>',
    // Framework icons, also used on the summary
    ask: '<path d="M20.5 11.5a8 8 0 0 1-11.8 7l-4.2 1.3 1.3-3.9a8 8 0 1 1 14.7-4.4z"/><path d="M10.4 9.4a2.2 2.2 0 1 1 3.2 2c-.75.4-1.1.9-1.1 1.7v.3"/><path d="M12.5 16h.01" stroke-width="2.4"/>',
    listen: '<path d="M4 3.5h8.5A1.5 1.5 0 0 1 14 5v14a1.5 1.5 0 0 1-1.5 1.5H4z"/><path d="M7 3.5v17M9.5 8.5H11.5M9.5 12h2"/><path d="M17.5 5h2.5v10.5l-1.25 2.75-1.25-2.75z"/><path d="M17.5 7.75h2.5"/>',
    match: '<path d="M5 18.5V5a1.5 1.5 0 0 1 1.5-1.5H19v15H6.5A1.5 1.5 0 0 0 5 20a1.5 1.5 0 0 0 1.5 1.5H19"/><path d="M12 14.2l-2.7-2.6a1.65 1.65 0 0 1 2.4-2.3l.3.3.3-.3a1.65 1.65 0 0 1 2.4 2.3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.5-4.5"/>',
    quote: '<path d="M10 7H6.5A1.5 1.5 0 0 0 5 8.5V12h5V7zM10 12c0 3-1.5 4.5-4 5.5M19 7h-3.5A1.5 1.5 0 0 0 14 8.5V12h5V7zM19 12c0 3-1.5 4.5-4 5.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8L16.2 9.6"/>',
    'x-circle': '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    'minus-circle': '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    circle: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 3.3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01" stroke-width="2.2"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.2M12 16.2h.01" stroke-width="2.2"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    restart: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
    list: '<path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="2.4"/>',
    note: '<path d="M5 4.5h10l4 4V19.5H5z"/><path d="M15 4.5v4h4M8.5 12.5h7M8.5 16h5"/>',
    guide: '<path d="M6.5 3.5h8l3.5 3.5v13.5h-11.5z"/><path d="M14.5 3.5V7H18M9 11h6M9 14.5h6M9 18h4"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5.2 5.5-5.2s4.9 1.9 5.5 5.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M15.6 14.3c2.6-.2 4.5 1.5 4.9 4.6"/>',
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

  // v3: a listening task follows every strong question (and Alex's objection in 2C).
  // Sessions saved by earlier versions are ignored rather than migrated, so no
  // listening work is ever invented from an old choice.
  const STORAGE_KEY = 'linden-next-great-read:v3';

  function freshState() {
    return {
      screen: 0,
      activeTab: 'ask',
      tabsViewed: ['ask'],
      picks: [],               // conversation option ids chosen, in order
      notes: [],               // listening phrases the learner placed correctly
      tasksDone: [],           // listening tasks (option ids) the learner closed (all required notes captured)
      listenIntroSeen: false,  // the "Read Alex's response" intro has played for this attempt
      explored: [],            // distinct book ids whose description has been opened
      inspected: null,         // book id currently open on the display
      recommended: null,       // book id the learner recommended
    };
  }

  const uniq = (list, allowed) => Array.from(new Set(list.filter((x) => allowed.includes(x))));

  function loadState() {
    try {
      try {
        sessionStorage.removeItem('linden-next-great-read:v1');
        sessionStorage.removeItem('linden-next-great-read:v2');
      } catch (e) { /* ignore */ }
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
      if (!saved || typeof saved !== 'object') return freshState();
      const s = Object.assign(freshState(), saved);
      const bookIds = BOOKS.map((b) => b.id);
      s.screen = Math.min(Math.max(Number(s.screen) || 0, 0), SCREENS.length - 1);
      if (!TABS.includes(s.activeTab)) s.activeTab = 'ask';
      s.tabsViewed = Array.isArray(s.tabsViewed) ? uniq(s.tabsViewed, TABS) : ['ask'];
      s.picks = Array.isArray(s.picks) ? s.picks.filter((x) => typeof x === 'string') : [];
      s.notes = Array.isArray(s.notes) ? uniq(s.notes, Object.keys(PHRASES)) : [];
      s.tasksDone = Array.isArray(s.tasksDone) ? uniq(s.tasksDone, LISTEN_TASK_IDS) : [];
      s.listenIntroSeen = s.listenIntroSeen === true;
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
  const freshUI = () => ({ selectedPhrase: null, listenFeedback: null, newNotes: [], detailsOpen: false, listenStage: null });
  let ui = freshUI();
  let introTimer = null;

  /* ---------- Helpers ---------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Matches the CSS breakpoint where the reader profile leaves the side column
  const isNarrow = () => window.matchMedia('(max-width: 960px)').matches;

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
    document.body.classList.toggle('has-nav', !!config);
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
    document.title = `${SCREENS[state.screen].title} · Find their next great read`;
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
      announce(navHint.textContent);
      return;
    }
    showScreen(state.screen + 1);
  }

  function restartCourse() {
    window.clearTimeout(introTimer);
    state = freshState();
    ui = freshUI();
    saveState();
    showScreen(0);
  }

  /* ---------- 5. Step 2: framework tabs ---------- */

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

  /* ---------- 6. Step 3: branching conversation ---------- */

  // Replays the learner's picks and notes to work out where the conversation
  // stands. Choosing a dialogue option and capturing information are kept
  // separate: options marked listen open a listening task, and only the
  // learner's own placements (state.notes) fill the reader profile. Nothing can
  // follow an unfinished task. The main task (2A) has an alternate reply when the
  // deal-breaker was already captured after 2C.
  function deriveConversation() {
    const used = DECISIONS.map(() => new Set());
    const entries = [];
    const captured = [];   // phrases captured in the tasks reached so far, in order
    let step = 0;
    let listening = null;  // the open task, if any

    for (const id of state.picks) {
      if (listening) break;
      const decision = DECISIONS[step];
      if (!decision) break;
      const option = decision.options.find((o) => o.id === id);
      if (!option || used[step].has(id)) break;
      used[step].add(id);

      const entry = { option, step };
      if (option.listen) {
        const knowsAvoid = captured.some((p) => PHRASES[p].category === 'avoid');
        const path = option.id === 'what-enjoyed' && knowsAvoid ? 'alternate' : 'standard';
        const segments = replyFor(option.id, path);
        const phraseIds = segments.filter((seg) => typeof seg === 'object').map((seg) => seg.id);
        const required = phraseIds.filter((p) => PHRASES[p].category);
        const got = state.notes.filter((p) => required.includes(p));
        const L = {
          id: option.id,
          path,
          segments,
          phraseIds,
          required,
          captured: got,
          complete: required.every((p) => got.includes(p)),
          first: !entries.some((e) => e.listening), // the first task of this attempt
        };
        L.done = L.complete && state.tasksDone.includes(option.id);
        captured.push(...got);
        entry.listening = L;
        if (!L.done) listening = L;
      }
      entries.push(entry);
      if (option.advances && (!option.listen || entry.listening.done)) step += 1;
    }

    return {
      used,
      entries,
      step,
      captured,
      listening,
      listeningActive: !!listening,
      complete: step >= DECISIONS.length,
    };
  }

  // Builds the four profile categories from the learner's captured notes.
  function profileFrom(convo) {
    return PROFILE_FIELDS.map((f) => {
      const notes = Object.keys(PHRASES)
        .filter((p) => PHRASES[p].category === f.key && convo.captured.includes(p))
        .map((p) => ({ id: p, text: PHRASES[p].note }));
      return { ...f, notes, complete: notes.length >= f.need };
    });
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
    const { option } = entry;
    return `<div class="coach coach--${option.quality}">
        <div class="coach__main">
          ${iconSpan(COACH_ICON[option.quality])}
          <div>
            <p class="coach__verdict"><span class="visually-hidden">Feedback: </span>${option.verdict}</p>
            <p>${option.feedback}</p>
          </div>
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
        ${L ? listenHTML(entry) : msgHTML('alex', entry.option.reply) + coachHTML(entry)}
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

    // During the task on narrow screens, the profile sits below the task as a reference
    $('[data-screen="conversation"] .workspace').classList.toggle('is-listening', convo.listeningActive);

    const highlight = ui.newNotes;
    renderProfiles(convo, { highlight, interactive: convo.listeningActive && ui.listenStage !== 'read' ? convo.listening : null });
    ui.newNotes = [];
    updateGate();
    alignListeningProfile();
  }

  // Wide screens: during the listening task, line the reader profile up with the
  // task so the categories sit level with Alex's reply. Cleared otherwise.
  function alignListeningProfile() {
    const main = $('[data-screen="conversation"] .workspace__main');
    const side = $('[data-screen="conversation"] .workspace__side');
    const task = $('[data-listen-task]');
    side.style.marginTop = '';
    if (!task || isNarrow() || state.screen !== 2) return;
    const offset = task.getBoundingClientRect().top - main.getBoundingClientRect().top;
    if (offset > 0) side.style.marginTop = `${Math.round(offset)}px`;
  }

  function pickOption(id) {
    state.picks.push(id);
    saveState();
    ui.selectedPhrase = null;
    ui.listenFeedback = null;
    const convo = deriveConversation();
    // First arrival at the listening task: play the short "read first" intro once per attempt
    // A new task: feedback and reply first, then the capture stage after a pause
    if (convo.listeningActive && convo.listening.captured.length === 0) startListenIntro(convo.listening.first);
    renderConversation({ newestIndex: convo.entries.length - 1 });
    const newest = $('[data-newest]');
    if (newest) {
      newest.focus({ preventScroll: true });
      scrollToEl(newest);
    }
  }

  // Starting over clears the conversation, the listening notes, and the
  // recommendation that depended on them.
  function restartConversation() {
    window.clearTimeout(introTimer);
    state.picks = [];
    state.notes = [];
    state.tasksDone = [];
    state.listenIntroSeen = false;
    state.recommended = null;
    state.inspected = null;
    ui = freshUI();
    saveState();
    renderConversation();
    const first = $('[data-choices-list] .choice');
    if (first) first.focus();
  }

  /* ---------- 7. Active listening tasks ---------- */

  // Stage 1 ("read"): Alex's reply appears as plain text under "Read Alex's response."
  // Stage 2 ("capture"): after a short pause the heading and instruction replace the
  // cue and the phrases become selectable. The switch happens in place (no re-render)
  // so the highlights can fade in and the paragraph never moves.
  function startListenIntro(first) {
    ui.listenStage = 'read';
    window.clearTimeout(introTimer);
    introTimer = window.setTimeout(finishListenIntro, first ? LISTEN_INTRO_MS.first : LISTEN_INTRO_MS.later);
  }

  function finishListenIntro() {
    if (ui.listenStage !== 'read') return;
    const task = $('[data-listen-task]');
    // The feedback and read cue fade out first; then the instruction takes their place
    if (task && !prefersReducedMotion() && !task.classList.contains('is-leaving')) {
      task.classList.add('is-leaving');
      introTimer = window.setTimeout(finishListenIntro, LISTEN_SWAP_MS);
      return;
    }
    revealCapture(task);
  }

  function revealCapture(task) {
    ui.listenStage = null;
    state.listenIntroSeen = true;
    saveState();
    if (!task) return;
    task.classList.remove('is-leaving');
    task.classList.add('is-capturing', 'is-revealing');
    $$('.phrase[data-phrase]', task).forEach((el) => {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', 'false');
    });
    $$('[data-stage-hidden]', task).forEach((el) => el.removeAttribute('data-stage-hidden'));
    const convo = deriveConversation();
    renderProfiles(convo, { interactive: convo.listening });
    const L = convo.listening;
    const instruction = !L || !L.first ? LISTEN_TEXT.instructionShort
      : isNarrow() ? LISTEN_TEXT.instructionInline : LISTEN_TEXT.instruction;
    announce(`${LISTEN_TEXT.heading}. ${instruction}`);
    // Bring the instruction into view if it arrived below the fold
    const panel = $('.listen-task__panel', task);
    const box = panel.getBoundingClientRect();
    if (box.bottom > window.innerHeight - 90) {
      panel.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  // Categories that can receive a phrase during a task: every incomplete one,
  // so the learner decides where each detail belongs.
  function openCategories(L) {
    if (!L || L.done) return [];
    return profileFrom(deriveConversation()).filter((c) => !c.complete).map((c) => c.key);
  }

  function phraseHTML(id, L, live, order = 0) {
    const p = PHRASES[id];
    if (L.captured.includes(id)) {
      // Keep the check mark on the same line as the phrase's last word
      const cut = p.text.lastIndexOf(' ') + 1;
      return `<mark class="phrase is-captured">${p.text.slice(0, cut)}<span class="phrase__last">${p.text.slice(cut)}</span><span class="visually-hidden"> (noted)</span></mark>`;
    }
    if (L.done) return p.text;
    const selected = ui.selectedPhrase === id;
    // An inline element (not <button>) so a long phrase wraps with the sentence.
    // It carries button semantics and keyboard support once the task is live; see onKeydown.
    const attrs = live ? ` role="button" tabindex="0" aria-pressed="${selected}"` : '';
    // --i staggers the highlighter sweep when the capture stage begins
    return `<span class="phrase${selected ? ' is-selected' : ''}" style="--i:${order}" data-action="phrase" data-phrase="${id}"${attrs}>${p.text}</span>`;
  }

  function listenReplyHTML(L, live) {
    let order = 0;
    return L.segments.map((seg) => (typeof seg === 'string' ? seg : phraseHTML(seg.id, L, live, order++))).join('');
  }

  // Order: Alex's reply, then the coaching for the choice with a short "read" cue.
  // After a pause the coaching fades out and the heading and instruction take its
  // place while the highlights sweep in. Once done, only the reply (with the captured
  // notes) and the acknowledgement line remain.
  // The first task of an attempt carries the full instruction; later ones a short reminder.
  // The closing button says "Done taking notes" only on the last task (series),
  // which completes the profile; earlier tasks move the conversation on.
  function listenHTML(entry) {
    const L = entry.listening;
    if (L.done) {
      return `${msgHTML('alex', listenReplyHTML(L, false))}
        <p class="listen__done" tabindex="-1" data-listen-done>${iconSpan('check-circle')}<span>${LISTEN_TEXT.done[L.path]}</span></p>`;
    }
    const live = ui.listenStage !== 'read';
    const hide = live ? '' : ' data-stage-hidden';
    const fb = ui.listenFeedback;
    const feedback = fb
      ? `<p class="listen__feedback listen__feedback--${fb.tone}">${iconSpan(fb.tone === 'ok' ? 'check-circle' : 'info')}<span>${fb.text}</span></p>`
      : '';
    const intro = live ? '' : `<div class="listen-task__intro">
          ${coachHTML(entry)}
          <p class="listen-task__read">${iconSpan('listen')}<span>${LISTEN_TEXT.readCue}</span></p>
        </div>`;
    return `<div class="listen-task${live ? ' is-capturing' : ''}" data-listen-task>
        ${msgHTML('alex', listenReplyHTML(L, live))}
        ${intro}
        <div class="listen-task__panel">
          <div class="listen-task__capture">
            <h3 class="listen-task__title">${iconSpan('listen')}<span>${LISTEN_TEXT.heading}</span></h3>
            <p class="instruction">${L.first
              ? `<span class="only-wide">${LISTEN_TEXT.instruction}</span><span class="only-narrow">${LISTEN_TEXT.instructionInline}</span>`
              : LISTEN_TEXT.instructionShort}</p>
          </div>
          ${pickerHTML(L)}
          ${feedback}
          <div class="listen__actions"${hide}>
            <button type="button" class="btn btn--secondary" data-action="done-notes">${L.id === 'standalone' ? `${iconSpan('check')}Done taking notes` : `Continue the conversation${iconSpan('arrow-right')}`}</button>
          </div>
        </div>
      </div>`;
  }

  // Narrow screens only: a compact category picker right below Alex's reply.
  // It calls the same placement logic as the sidebar profile on wider screens.
  function pickerHTML(L) {
    if (!ui.selectedPhrase) return '';
    const open = openCategories(L);
    const buttons = PROFILE_FIELDS.map((f) => {
      const enabled = open.includes(f.key);
      return `<button type="button" class="picker__option" data-action="place" data-category="${f.key}"${enabled ? '' : ' disabled'}>
          ${iconSpan(enabled ? 'arrow-right' : 'minus-circle')}<span>${f.label}</span>
        </button>`;
    }).join('');
    return `<div class="picker" role="group" aria-labelledby="picker-label" data-picker>
        <p class="picker__label" id="picker-label">Choose a category for “${PHRASES[ui.selectedPhrase].text}”</p>
        <div class="picker__options">${buttons}</div>
      </div>`;
  }

  function setListenFeedback(tone, text) {
    ui.listenFeedback = { tone, text };
    announce(text);
  }

  // Feedback for an incidental detail, by the category the learner chose
  function incidentalCoaching(phrase, category) {
    return phrase.coaching[category] || phrase.coaching.default;
  }

  function selectPhrase(id) {
    if (ui.listenStage === 'read') return;
    const L = deriveConversation().listening;
    if (!L || L.done || !L.phraseIds.includes(id) || L.captured.includes(id)) return;
    const open = openCategories(L);

    // Nothing left to place into (only possible for an incidental detail)
    if (!open.length) {
      ui.selectedPhrase = null;
      setListenFeedback('retry', PHRASES[id].coaching ? incidentalCoaching(PHRASES[id], null) : LISTEN_TEXT.notYet);
      renderConversation();
      focusPhrase(id);
      return;
    }

    ui.selectedPhrase = ui.selectedPhrase === id ? null : id;
    ui.listenFeedback = null;
    renderConversation();
    if (ui.selectedPhrase) {
      announce(`Selected: ${PHRASES[id].text}. Now select its category${isNarrow() ? ' below' : ' in Alex’s reader profile'}.`);
      // Narrow screens: stay beside the reply. Wide screens: the sidebar profile.
      const scope = isNarrow() ? '[data-picker]' : '[data-screen="conversation"] [data-profile]';
      const target = $(`${scope} [data-action="place"]:not([disabled])`);
      if (target) target.focus({ preventScroll: !isNarrow() });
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
      ui.listenFeedback = { tone: 'ok', text: phrase.correct };
      announce(`${phrase.correct} Added to ${fieldLabel(category)}: ${phrase.note}.`);
      renderConversation();
      const next = $('[data-screen="conversation"] .phrase[data-phrase]') || $('[data-action="done-notes"]');
      if (next) next.focus();
      return;
    }

    const text = phrase.category
      ? wrongCategoryText(phrase.category, category)
      : incidentalCoaching(phrase, category);
    setListenFeedback('retry', text);
    renderConversation();
    focusPhrase(id);
  }

  function focusPhrase(id) {
    const el = $(`[data-screen="conversation"] [data-phrase="${id}"]`);
    if (el) el.focus();
  }

  function finishNotes() {
    if (ui.listenStage === 'read') return;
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
    state.tasksDone = Array.from(new Set([...state.tasksDone, L.id]));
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
        const disabled = canTarget && !c.complete;
        return `<li class="notes__item${c.complete ? ' is-complete' : ''}${canTarget ? ' is-inactive' : ''}"><div class="notes__row"${disabled ? ' aria-disabled="true"' : ''}>${inner}</div></li>`;
      }).join('');

      host.innerHTML = `
        <section class="notes" aria-labelledby="notes-title-${n}">
          <div class="notes__head">
            <img class="avatar avatar--lg" src="assets/alex-portrait.jpg" alt="" width="119" height="120">
            <div>
              <h3 class="notes__title" id="notes-title-${n}">Alex’s reader profile</h3>
              <p class="notes__meter"><span class="notes__dots" aria-hidden="true">${dots}</span>${done} of ${profile.length} categories complete</p>
            </div>
          </div>
          <ul class="notes__list">${rows}</ul>
        </section>`;
    });

    if (highlight.length) {
      window.setTimeout(() => $$('.notes__value.is-new').forEach((r) => r.classList.remove('is-new')), 2400);
    }
  }

  /* ---------- 9. Step 4: the book display ---------- */

  function labelHTML(book, isPick, explored) {
    let status = '<span class="talker__status talker__status--empty" aria-hidden="true">&nbsp;</span>';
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
      return `<li class="shelf__item">
        <button type="button" class="book" data-action="inspect" data-book="${b.id}" aria-pressed="${state.inspected === b.id}">
          <span class="book__frame">${coverImg(b)}
            ${isPick ? '<svg class="book__ribbon" viewBox="0 0 24 32" aria-hidden="true" focusable="false"><path d="M0 0h24v32l-12-8-12 8z" fill="currentColor"/></svg>' : ''}
          </span>
          <span class="book__check" aria-hidden="true">${iconSpan('check')}</span>
          <span class="book__label">${labelHTML(b, isPick, explored)}</span>
        </button>
      </li>`;
    }).join('');

    // Wide screens: titles sit under the shelf ledge, aligned to each cover
    $('[data-talkers]').innerHTML = BOOKS.map((b) => `<li class="talker">${labelHTML(b, state.recommended === b.id, state.explored.includes(b.id))}</li>`).join('');

    const n = state.explored.length;
    $('[data-explored]').innerHTML = `<span class="notes__dots" aria-hidden="true">${BOOKS.map((b) => `<span${state.explored.includes(b.id) ? ' class="is-on"' : ''}></span>`).join('')}</span>${n} of ${BOOKS.length} books explored`;

    renderDetail();
    updateGate();
  }

  const allExplored = () => BOOKS.every((b) => state.explored.includes(b.id));

  function renderDetail() {
    const host = $('[data-detail]');
    const main = $('[data-rec-main]');
    const book = BOOKS.find((b) => b.id === state.inspected);
    main.classList.toggle('is-dimmed', !!book && ui.detailsOpen && !isNarrow());
    if (!book) {
      host.innerHTML = `<p class="detail__empty">${iconSpan('search')}No book selected yet.</p>`;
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
        <div class="detail__intro">
          <p class="detail__kicker">${isPick ? 'Your recommendation' : 'Selected book'}</p>
          <h3 class="detail__title" id="detail-title">${book.title}</h3>
          <p class="detail__author">${book.author}</p>
          <div class="detail__desc">${book.description.map((para) => `<p>${para}</p>`).join('')}</div>
        </div>
        <p class="instruction instruction--sub">Select Book details if you need more information.</p>
        <div class="detail__actions">
          ${action}
          <div class="details-anchor">
            <button type="button" class="btn btn--secondary" data-action="toggle-details" aria-expanded="${ui.detailsOpen}" aria-controls="book-details">${iconSpan('list')}Book details</button>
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
      return `<tr class="match-row match-row--${status}">
        <td><span class="match-table__cat">${f.label}</span>${f.want}</td>
        <td><span class="match match--${status}">${iconSpan(MATCH_ICON[status])}<span><span class="match__label">${MATCH_LABEL[status]}</span>${text}</span></span></td>
      </tr>`;
    }).join('');

    const strong = book.fit === 'strong';
    const next = strong
      ? `${modelHTML(book)}<div class="verdict__reply">${msgHTML('alex', ALEX_THANKS)}</div><p class="verdict__next verdict__next--done">${iconSpan('check-circle')}Continue when you’re ready.</p>`
      : `<div class="verdict__retry">
           <p class="verdict__next">Take another look at the display and choose a different book.</p>
           <button type="button" class="btn btn--secondary" data-action="back-to-shelf">${iconSpan('arrow-left')}Back to the display</button>
         </div>`;

    return `
      <section class="verdict verdict--${book.fit}" tabindex="-1" data-verdict aria-labelledby="verdict-title">
        <div class="verdict__head">
          <div class="verdict__headline">
            ${iconSpan(FIT_ICON[book.fit])}
            <div>
              <p class="verdict__kicker">Feedback</p>
              <h4 class="verdict__title" id="verdict-title">${book.verdict}</h4>
              <p class="verdict__book"><cite>${book.title}</cite> · ${book.author}</p>
            </div>
          </div>
          <span class="verdict__thumb">${coverImg(book)}</span>
          <p class="verdict__body">${book.feedback}</p>
        </div>
        <table class="match-table">
          <caption class="visually-hidden">How ${book.title} compares with Alex’s reader profile</caption>
          <thead><tr><th scope="col">Alex’s reader profile</th><th scope="col">This book</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${next}
      </section>`;
  }

  // The model recommendation concludes the scenario, shown only after the strongest match.
  function modelHTML(book) {
    return `<figure class="model">
        <div class="model__cover">${coverImg(book)}</div>
        <div class="model__body">
          <figcaption class="model__label">A thoughtful recommendation for Alex</figcaption>
          <blockquote class="model__quote">${MODEL_QUOTE}</blockquote>
        </div>
      </figure>`;
  }

  function inspectBook(id) {
    if (!BOOKS.some((b) => b.id === id)) return;
    const wasNew = !state.explored.includes(id);
    state.inspected = id;
    if (wasNew) state.explored.push(id);
    ui.detailsOpen = false;
    saveState();
    renderRecommendation();
    const bookEl = $(`.book[data-book="${id}"]`);
    bookEl.focus({ preventScroll: true });
    // Keep the chosen cover in view inside the swipeable shelf (narrow screens)
    const shelf = $('[data-shelf]');
    if (shelf.scrollWidth > shelf.clientWidth) {
      const li = bookEl.parentElement;
      const left = li.offsetLeft - (shelf.clientWidth - li.offsetWidth) / 2;
      shelf.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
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
      scrollToEl(verdict, 'start');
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

  function backToShelf() {
    const target = $('.book[aria-pressed="true"]') || $('.book');
    if (target) { target.focus({ preventScroll: true }); scrollToEl($('.task'), 'start'); }
  }

  /* ---------- 10. Event wiring and start-up ---------- */

  function onClick(event) {
    // A click outside the Book details layer closes it
    if (ui.detailsOpen && !event.target.closest('[data-details], [data-action="toggle-details"]')) {
      closeDetails({ returnFocus: false });
    }

    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) return;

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
      case 'back-to-shelf': backToShelf(); break;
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
    // Dimming behind Book details applies only on wide screens
    window.matchMedia('(max-width: 960px)').addEventListener('change', () => {
      if (state.screen === 3) renderDetail();
      alignListeningProfile();
    });
    window.addEventListener('resize', alignListeningProfile);
    if (document.fonts) document.fonts.ready.then(alignListeningProfile);

    // Guard against a saved screen whose prerequisites are no longer met
    if (state.screen >= 3 && !isGateOpen('conversation')) state.screen = 2;
    if (state.screen >= 4 && !isGateOpen('recommendation')) state.screen = 3;

    showScreen(state.screen, { moveFocus: false });
  }

  init();
})();
