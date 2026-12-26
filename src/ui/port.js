// UI part: the port screen (shipwright, quest board and the pen pal's and his old crew's cards on it, tailor, harbor talk) and
// the journal (its Sightings tab is ui/sightings.js, its Honours tab ui/honours.js). (The paint yard, the Stores and Grandma's porch are tabs with files of their own.) Methods are mixed into UI (see ../ui.js), so `this` is the UI
// instance.
import { UPGRADES } from '../config.js';
import { STYLES, owns } from '../cosmetics.js';
import { MAX_ACTIVE, fmtDist } from '../quests.js';
import { JOURNALS, LETTERS, LINES } from '../story-text.js';
import { $, ROMAN, esc, fmt } from './shared.js';
import { ICONS } from './icons.js';
import { RESTORE } from '../restore-text.js';
import { PEN_PAL } from '../pen-pal-text.js';
import { CREW_TEXT } from '../crew-text.js';
import { FLOWER_TEXT } from '../home-text.js';
import { REFUGEES } from '../eruption-text.js';
import { HONOUR_PAGE } from '../honours-text.js';
import { FAR_TEXT, fillFar } from '../far-text.js';

// First-visit tips for the port tabs, shown as a note in the tab (flags saved in story.flags)
const PORT_TAB_HINTS = {
  quests: {
    flag: 'hintQuestBoard',
    text: `Quest board: take up to ${MAX_ACTIVE} jobs at a time. Finish a job, then dock to collect the reward. Press J to see your quests and pin one.`,
    touch: `Quest board: take up to ${MAX_ACTIVE} jobs at a time. Finish a job, then dock to collect the reward. Tap the scroll button to see your quests and pin one.`,
  },
  tailor: {
    flag: 'hintTailor',
    text: 'New to the Tailor? Pieces sold here cost banked gold. Others are quest rewards, and the rarest are hidden in island chests.',
  },
};
PORT_TAB_HINTS.tailor.touch = PORT_TAB_HINTS.tailor.text;

export class PortUI {
  // ------------------------------------------------------------ port
  openPort(island, tab = 'shipwright') {
    this.portIsland = island || this.game.dockedIsland || null;
    this.setPortTab(tab);
    if (this.el.portName) this.el.portName.textContent = this.portIsland ? this.portIsland.name : 'Harbor';
    // walking its town, a place opens its own pane over it: no tabs, and the way out is back to the town (towns.js)
    const T = this.game.towns, town = !!T?.walking;
    this.el.portScreen?.classList.toggle('town', town);
    this.el.btnStepAshore?.classList.toggle('hidden', town || !T?.canWalk(this.portIsland));
    this.el.portScreen?.classList.remove('hidden');
    this.refreshPort();
  }
  closePort() {
    this.el.portScreen?.classList.add('hidden');
    this.el.portScreen?.classList.remove('town');
    this.endPaintTry();
  }

  setPortTab(tab) {
    if (this.portTab === 'paintyard' && tab !== 'paintyard') this.endPaintTry();
    this.portTab = tab;
    this.el.portTabs?.querySelectorAll('button[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    // each tab's pane says which tab it belongs to (data-pane in index.html)
    this.el.portScreen?.querySelectorAll('.tabPane[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== tab));
    const body = this.el.portScreen?.querySelector('.sheetBody');
    if (body) body.scrollTop = 0;
    if (tab === 'paintyard') this.refreshPaintYard();
    if (tab === 'grandma') this.refreshPorch();
    this.portTabHint(tab);
  }

  /** A one-time tip the first time the quest board or the Tailor is opened. */
  portTabHint(tab) {
    const hint = PORT_TAB_HINTS[tab], g = this.game, flags = g.state?.story?.flags;
    if (!hint || !flags || flags[hint.flag] || (tab === 'quests' && g.far?.port.here)) return; // (a far port posts no work)
    flags[hint.flag] = true;
    if (g.inPort) g.savePortState();
    // a note at the top of the tab: toasts sit under the port sheet
    const pane = tab === 'quests' ? this.el.paneQuests : this.el.paneTailor;
    if (!pane) return;
    const note = document.createElement('div');
    note.className = 'tabHint';
    note.innerHTML = `<p>${esc(this.touch ? hint.touch : hint.text)}</p><button class="btn">Got it</button>`;
    note.querySelector('button').addEventListener('click', () => { this.click(); note.remove(); });
    pane.prepend(note);
  }

  // ------------------------------------------------------------ quests
  avatar(giver) {
    const hue = [...giver.name].reduce((h, c) => h + c.charCodeAt(0) * 37, 0) % 360;
    return `<span class="avatar" style="background:hsl(${hue} 70% 72%)">${esc(giver.name[0])}</span>`;
  }

  questCard(q, mode) {
    const g = this.game, Qs = g.quests;
    const cos = q.reward.cosmetic ? STYLES.find((s) => s.id === q.reward.cosmetic) : null;
    const meta = [`<span class="gold">${ICONS.coin.replace('<svg', '<svg class="ico" style="width:13px;height:13px;vertical-align:-2px"')} ${fmt(q.reward.gold)}</span>`];
    if (q.type === 'deliver' && q.days) meta.push(`<span>+${fmt(q.bonus)} within ${q.days} day${q.days === 1 ? '' : 's'}</span>`);
    if (cos) meta.push(`<span class="cos">+ ${esc(cos.name)}</span>`);
    if (q.fragment) meta.push('<span class="cos">+ charts a new island</span>');
    if (q.dist) meta.push(`<span>${fmtDist(q.dist)}</span>`);
    let foot = '';
    if (q.type === 'story') {
      const pinned = Qs.pinned?.id === q.id;
      return `<div class="card qCard storyQ${pinned ? ' pinned' : ''}">
        <div class="giver">${this.avatar(q.giver)}<span><b>${esc(q.giver.role)}</b> · ${esc(q.giver.label || "Grandfather's Journals")}</span></div>
        <div class="qTitle">${esc(q.title)}</div>
        <div class="qText">${esc(q.text)}</div>
        <div class="qStatus">${esc(Qs.status(q))}</div>
        <div class="row2"><button class="btn" data-pin="${q.id}" ${pinned ? 'disabled' : ''}>${pinned ? 'Tracking' : 'Track'}</button></div></div>`;
    }
    if (mode === 'offer') {
      const can = Qs.canAccept();
      foot = `<button class="btn${can ? ' primary' : ''}" data-accept="${q.id}" ${can ? '' : 'disabled'}>${can ? 'Accept' : `${MAX_ACTIVE} quests already`}</button>`;
    } else {
      const pinned = Qs.pinned?.id === q.id;
      foot = `<div class="qStatus">${esc(Qs.status(q))}</div>
        <div class="row2"><button class="btn" data-pin="${q.id}" ${pinned ? 'disabled' : ''}>${pinned ? 'Tracking' : 'Track'}</button>
        ${q.crew || q.refugee ? '' : `<button class="btn danger" data-abandon="${q.id}">Abandon</button>`}</div>`;
    }
    const from = g.world.islands[q.from];
    if (q.refugee) {
      // one of the town's (eruption-quests.js): asked by a role, not a name, and the bell pays no gold
      return `<div class="card qCard storyQ${Qs.pinned?.id === q.id ? ' pinned' : ''}">
        <div class="giver">${this.avatar({ name: q.giver.name.replace(/^The /, '').toUpperCase() })}<span><b>${esc(q.giver.name)}</b> · ${esc(q.giver.role)}</span></div>
        <div class="qTitle">${esc(q.title)}</div>
        <div class="qText">${esc(q.text)}</div>
        ${q.reward.gold ? `<div class="qMeta">${meta[0]}</div>` : ''}
        ${foot}</div>`;
    }
    return `<div class="card qCard${mode !== 'offer' && Qs.pinned?.id === q.id ? ' pinned' : ''}">
      <div class="giver">${this.avatar(q.giver)}<span><b>${esc(q.giver.name)}</b> · ${esc(q.giver.role)}${mode !== 'offer' && from ? `, ${esc(from.name)}` : ''}</span></div>
      <div class="qTitle">${esc(q.title)}</div>
      <div class="qText">${esc(q.text)}</div>
      <div class="qMeta">${meta.join('')}</div>
      ${foot}</div>`;
  }

  refreshQuests() {
    const g = this.game, Qs = g.quests, port = this.portIsland;
    if (!Qs || !port || !this.el.questOffers) return;
    // (a far port posts no work: its board is what the harbour says, above, and the house on the hill)
    if (this.game.far?.port.here === port) {
      this.el.questCount.innerHTML = '';
      this.el.questOffers.innerHTML = this.hillHouseHTML();
      this.el.questBadge?.classList.add('hidden');
      return;
    }
    const offers = Qs.board(port);
    const n = Qs.side.length;   // (his old crew's favours take no slot)
    this.el.questCount.innerHTML = `Active quests: <b>${n}/${MAX_ACTIVE}</b>${n ? ' · open the journal (<kbd>J</kbd>) to track or abandon them' : ''}. Rewards are paid when you dock.`;
    // (the pen pal's card, to write back to Lanternfall, sits above the work: it takes no slot)
    // (and the town's own quest at New Saltmarsh, under its own heading: eruption-quests.js)
    const pal = this.penPalCard() + this.yetiBoardHTML(port), crew = this.crewBoardHTML(port) + this.refugeeBoardHTML(port);
    this.el.questOffers.innerHTML = pal + crew + (crew ? '<h3 class="sectionTitle">Work posted today</h3>' : '') + (offers.length
      ? offers.map((o) => this.questCard(o, 'offer')).join('')
      : '<div class="qEmpty">No work posted today. Check back tomorrow.</div>');
    const badge = this.el.questBadge;
    if (badge) { badge.textContent = offers.length; badge.classList.toggle('hidden', !offers.length || !Qs.canAccept()); }
  }

  /** The house on the far harbour's hill, for sale in three shares (far-port.js houseCard): what is paid, and the next one's button. */
  hillHouseHTML() {
    const C = this.game.far.port.houseCard();
    if (!C) return '';
    const coin = ICONS.coin.replace('<svg', '<svg class="ico" style="width:13px;height:13px;vertical-align:-2px"');
    const pips = C.shares.map((s) => `<span class="pip${s.paid ? ' on' : ''}"></span>`).join('');
    return `<div class="card qCard storyQ" style="grid-column:1/-1"><div class="cardHead"><div class="cardIcon">${ICONS.lantern}</div><div><div class="cardName">${esc(C.title)}</div></div><div class="pips">${pips}</div></div>
      <div class="qText">${esc(C.text)}</div>
      <div class="qMeta">${C.shares.map((s) => `<span${s.paid ? ' class="cos"' : ''}>${esc(s.name)}${s.paid ? ` ${ICONS.check.replace('<svg', '<svg class="ico" style="width:13px;height:13px;vertical-align:-2px"')}` : ` ${coin} ${fmt(s.gold)}`}</span>`).join('')}</div>
      <div class="row2"><button class="btn${C.can ? ' primary' : ''}" data-house="pay" ${C.can ? '' : 'disabled'}>${esc(fillFar(FAR_TEXT.house.pay, { share: C.share, gold: fmt(C.gold) }))}</button></div></div>`;
  }

  /** The old salt's rumour on Frostharbor's board (yeti.js): a card to take, once the ice spikes are fitted. It takes no slot. */
  yetiBoardHTML(port) {
    const C = this.game.yeti?.card(port);
    if (!C) return '';
    const coin = ICONS.coin.replace('<svg', '<svg class="ico" style="width:13px;height:13px;vertical-align:-2px"');
    return `<div class="card qCard storyQ"><div class="giver">${this.avatar({ name: C.giver.replace(/^The /, '').toUpperCase() })}<span><b>${esc(C.giver)}</b> · ${esc(C.label)}</span></div>
      <div class="qTitle">${esc(C.title)}</div><div class="qText">${esc(C.text)}</div>
      <div class="qMeta"><span class="gold">${coin} ${fmt(C.gold)}</span></div>
      <div class="row2"><button class="btn primary" data-yeti="take">${esc(C.button)}</button></div></div>`;
  }

  /** The refugees' quest on New Saltmarsh's board (eruption-quests.js): one card under its own heading, to take, being done, or waiting on your anchor. */
  refugeeBoardHTML(port) {
    const C = this.game.eruption?.refugees.card(port);
    if (!C) return '';
    const coin = ICONS.coin.replace('<svg', '<svg class="ico" style="width:13px;height:13px;vertical-align:-2px"');
    const foot = C.state === 'offer' ? `<div class="row2"><button class="btn primary" data-refugee="${esc(C.id)}">${esc(REFUGEES.accept)}</button></div>` : `<div class="qStatus">${esc(C.status)}</div>`;
    return `<h3 class="sectionTitle crewHead">${esc(REFUGEES.heading)}</h3><div class="card qCard storyQ">
      <div class="giver">${this.avatar({ name: C.giver.replace(/^The /, '').toUpperCase() })}<span><b>${esc(C.giver)}</b> · ${esc(port.name)}</span></div>
      <div class="qTitle">${esc(C.title)}</div><div class="qText">${esc(C.text)}</div>
      ${C.gold ? `<div class="qMeta"><span class="gold">${coin} ${fmt(C.gold)}</span></div>` : ''}${foot}</div>`;
  }

  /** The pen pal's card on the Quest Board (pen-pal.js): three things to tell them, or the letter you wrote. */
  penPalCard() {
    const B = this.game.penPal?.board(), W = PEN_PAL.board;
    if (!B) return '';
    const head = `<div class="giver">${this.avatar({ name: W.giver })}<span><b>${esc(W.giver)}</b> · ${esc(W.role)}</span></div>`;
    if (B.phase === 'aboard') {
      return `<div class="card qCard storyQ">${head}<div class="qTitle">${esc(W.ready)}</div>
        ${B.letter.map((l) => `<div class="qText">${esc(l)}</div>`).join('')}<div class="qStatus">${esc(W.readyText)}</div></div>`;
    }
    const put = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
    return `<div class="card qCard storyQ">${head}<div class="qTitle">${esc(W.title)}</div><div class="qText">${esc(W.text)}</div>
      ${B.choices.map((c) => `<button class="btn" data-penpal="${esc(c.topic)}">${esc(put(W.pick, { about: c.about }))}</button>`).join('')}</div>`;
  }

  // ------------------------------------------------------------ journal
  get isJournalOpen() { return !!this.journalOpen; }
  /** tab: 'quests' | 'story'; page: a journal id ('I'..'VII') or 'letters'. */
  openJournal(tab, page) {
    if (!this.game.quests) return;
    if (tab) this.journalTab = tab;
    if (page) this.journalPage = page;
    this.sightingOpen = null;
    this.game.honours?.check(); // (anything earned just now is on the page, and on the tab's dot)
    this.journalOpen = true;
    this.renderJournal();
    this.el.journalScreen?.classList.remove('hidden');
    this.el.journalBody.scrollTop = 0;
  }
  closeJournal() { this.journalOpen = false; this.sightingOpen = null; this.el.journalScreen?.classList.add('hidden'); this.honoursDot(); }
  toggleJournal() { if (this.journalOpen) this.closeJournal(); else this.openJournal(); }

  renderJournal() {
    const sable = this.game.rival?.journal();
    let tab = this.journalTab || 'quests';
    if (tab === 'sable' && !sable) tab = this.journalTab = 'quests';
    this.el.journalTabs?.querySelectorAll('button[data-jtab]').forEach((b) => {
      b.classList.toggle('on', b.dataset.jtab === tab);
      if (b.dataset.jtab === 'sable') b.classList.toggle('hidden', !sable);
    });
    this.el.journalTitle.textContent = { story: "Grandfather's Journals", sable: 'Captain Sable', sightings: 'Sightings', honours: HONOUR_PAGE.tab }[tab] || 'Quests';
    if (tab === 'honours') this.game.honours?.seen(); // (the page is open: its dot goes)
    this.honoursDot();
    if (tab === 'story') { this.el.journalBody.innerHTML = this.renderStoryPages(); return; }
    if (tab === 'sightings') { this.el.journalBody.innerHTML = this.renderSightings(); return; }
    if (tab === 'honours') { this.el.journalBody.innerHTML = this.renderHonours(); return; }
    if (tab === 'sable') { this.el.journalBody.innerHTML = this.renderSable(sable); return; }
    const Qs = this.game.quests;
    let html = '';
    const sq = Qs.storyQuests;
    if (sq.length) html += `<h3 class="sectionTitle">Main story</h3><div class="grid">${sq.map((q) => this.questCard(q, 'active')).join('')}</div>`;
    const crew = Qs.active.filter((q) => q.crew), town = Qs.active.filter((q) => q.refugee), side = Qs.side;
    if (crew.length) html += `<h3 class="sectionTitle">${esc(CREW_TEXT.board.heading)}</h3><div class="grid">${crew.map((q) => this.questCard(q, 'active')).join('')}</div>`;
    if (town.length) html += `<h3 class="sectionTitle">${esc(REFUGEES.heading)}</h3><div class="grid">${town.map((q) => this.questCard(q, 'active')).join('')}</div>`;
    html += `<h3 class="sectionTitle">Active (${side.length}/${MAX_ACTIVE})</h3>`;
    html += side.length
      ? `<div class="grid">${side.map((q) => this.questCard(q, 'active')).join('')}</div>`
      : '<div class="qEmpty">No quests yet. Quest boards are posted in every port.</div>';
    const done = (this.game.state.stats?.quests || 0);
    html += `<h3 class="sectionTitle">Completed</h3><div class="qEmpty">${done ? `${done} quest${done === 1 ? '' : 's'} completed.` : 'None yet.'}</div>`;
    this.el.journalBody.innerHTML = html;
  }

  renderStoryPages() {
    const story = this.game.story, S = story?.S;
    if (!S) return '';
    const found = new Set(S.journals);
    // (his old crew's page follows the letters, once Grandma has given you their cards: ui/crew.js)
    const pages = [...ROMAN.map((id) => ({ id, j: JOURNALS.find((x) => x.id === id) })), { id: 'letters', j: LETTERS }];
    if (this.crewPageOpen) pages.push({ id: 'crew', j: { title: CREW_TEXT.page.title } });
    // (and the pressed-flower book, once there's a flower for it: ui/book.js)
    if (this.bookPageOpen) pages.push({ id: 'book', j: { title: FLOWER_TEXT.book.tab } });
    const have = (id) => (id === 'letters' ? !!S.flags.letters : id === 'crew' ? this.crewPageOpen : id === 'book' ? this.bookPageOpen : found.has(id));
    let cur = this.journalPage;
    if (!cur || !have(cur)) cur = [...pages].reverse().find((p) => have(p.id))?.id || null;
    this.journalPage = cur;
    const list = pages.map((p) => {
      const ok = have(p.id);
      const label = p.id === 'crew' || p.id === 'book' ? esc(p.j.title) : p.id === 'letters' ? (ok ? esc(p.j.title) : 'A sealed chest…') : `<span class="num">${p.id}</span>${ok ? esc(p.j.title) : 'Not yet found'}`;
      return `<button data-page="${p.id}" class="${ok ? '' : 'missing'}${p.id === cur ? ' on' : ''}">${label}</button>`;
    }).join('');
    let page;
    if (!cur) page = '<div class="jPage torn">His first journal is still aboard the wreck, just past the point.</div>';
    else if (cur === 'crew') page = this.crewPage();
    else if (cur === 'book') page = this.bookPage();
    else {
      const p = pages.find((x) => x.id === cur).j;
      const paras = p.body.split('\n\n');
      const sign = cur === 'letters' ? '' : paras.pop();
      page = `<div class="jPage"><div class="jNo">${cur === 'letters' ? 'From the chest under the bunk' : `Journal ${cur}`}</div><h3>${esc(p.title)}</h3>
        ${paras.map((x) => `<p>${esc(x)}</p>`).join('')}${sign ? `<p class="sign">${esc(sign)}</p>` : ''}
        ${p.clue ? `<p class="clue">${esc(p.clue)}</p>` : ''}</div>`;
    }
    return `<div class="jStory"><div class="jList">${list}</div>${page}</div>`;
  }

  /** The Captain Sable tab: the record, what you've learned, and everything they've said to you (newest first). */
  renderSable(s) {
    let html = `<div class="card qCard rivalLog"><div class="giver"><span class="avatar" style="background:#e8413a">S</span><span><b>Captain Sable</b> · ${s.friend ? 'a friend' : 'a rival'}</span></div>
      <div class="qTitle">${esc(s.record)}</div>
      ${s.title ? `<div class="qStatus">Your title: ${esc(s.title)}</div>` : ''}
      ${s.step ? `<div class="qText"><b>${esc(s.step.title)}:</b> ${esc(s.step.text)}</div>` : ''}</div>`;
    html += `<h3 class="sectionTitle">What you know</h3><div class="card qCard rivalLog">${s.learned.length
      ? `<ul>${s.learned.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`
      : '<div class="qText">Nothing yet, except that they are fast.</div>'}</div>`;
    html += '<h3 class="sectionTitle">Conversations</h3>';
    html += s.log.length
      ? s.log.map((e) => `<div class="card sableTalk${e.scene ? ' scene' : ''}"><div class="talkHead"><b>${esc(e.title)}</b>${e.day ? `<span>Day ${e.day}</span>` : ''}</div>
        ${e.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`).join('')
      : '<div class="qEmpty">Nothing said yet.</div>';
    return html;
  }

  /** Harbor talk about the Redwing, or Sable in person, above the quest offers. */
  refreshRivalNotes() {
    const box = this.el.rivalNotes, rv = this.game.rival, port = this.portIsland;
    if (!box) return;
    const F = this.game.far?.port, out = !!port && F?.here === port; // (a far port: Sable is by the third pier, a line a day, and has no rematch there)
    const n = rv && port && !out ? rv.portNotes(port) : null, line = out ? F.sableLine() : null;
    let html = '';
    // (towns.js gathers it: in a town on foot its people say the same)
    // what the harbor is saying about its mountain (eruption.js): at Saltmarsh before it wakes, the call
    // anywhere else once it has (with a button to track it), and the camp's talk at New Saltmarsh afterwards
    // (and at Frostharbor, the Haugen brothers telling of the wailing, then of you: yeti.js)
    for (const talk of this.game.towns?.harborTalk(port) || []) {
      const sails = talk.title === n?.rumour?.title;   // (the crimson sails: Sable's, and marked so)
      html += `<div class="card qCard rivalNote"><div class="giver"><span class="avatar" style="background:${sails ? '#e8413a' : '#7d8a6a'}">${sails ? '!' : '…'}</span><span><b>${esc(talk.eyebrow)}</b></span></div>
        <div class="qTitle">${esc(talk.title)}</div><div class="qText">${esc(talk.text)}</div>${talk.button ? `<div class="row2"><button class="btn" data-eruption="track">${esc(talk.button)}</button></div>` : ''}</div>`;
    }
    if (n?.friend) {
      const f = n.friend;
      html += `<div class="card qCard rivalNote"><div class="giver"><span class="avatar" style="background:#e8413a">S</span><span><b>Captain Sable</b> · a friend</span></div>
        <div class="qTitle">${esc(f.title)}</div><div class="qText">${esc(f.text)}</div>
        <div class="qMeta"><span class="gold">${f.gold ? `${fmt(f.gold)} gold for a win` : 'Just for fun until tomorrow'}</span></div>
        <div class="row2">${f.races.map((r) => `<button class="btn" data-rematch="${r.id}">${esc(r.title)}</button>`).join('')}</div></div>`;
    }
    if (line) html += `<div class="card qCard rivalNote"><div class="giver"><span class="avatar" style="background:#e8413a">S</span><span><b>Captain Sable</b> · a friend</span></div>
        <div class="qTitle">${esc(FAR_TEXT.sable.card)}</div><div class="qText">${esc(line)}</div></div>`;
    box.innerHTML = html;
  }

  refreshTailor() {
    const st = this.game.state, grid = this.el.tailorGrid;
    if (!grid) return;
    const SLOT = { hat: 'Hat', top: 'Top', bottom: 'Bottoms', boots: 'Boots', neck: 'Neck', extra: 'Bag' };
    grid.innerHTML = STYLES.filter((s) => s.source === 'tailor').map((s) => {
      const have = owns(st.wardrobe, s.slot, s.style);
      const afford = st.banked >= s.price;
      const btn = have ? '<button class="btn" disabled>Owned</button>'
        : `<button class="btn${afford ? ' primary' : ''}" data-buy="${s.id}" ${afford ? '' : 'disabled'}>Buy <span class="ico">${ICONS.coin}</span> ${fmt(s.price)}</button>`;
      return `<div class="card${have ? ' owned' : ''}">
        <div class="cardHead"><div class="cardIcon">${ICONS.needle}</div>
          <div><div class="cardName">${esc(s.name)}</div><div class="cardStat">${SLOT[s.slot] || s.slot}</div></div></div>
        <div class="cardCur">${have ? 'In your wardrobe' : 'Sold at every port tailor'}</div>
        ${btn}</div>`;
    }).join('');
  }

  refreshPort() {
    const g = this.game, st = g.state, b = g.boat;
    if (!st || !this.el.upgradeGrid) return;
    this.el.portGold.textContent = fmt(st.banked);
    this.refreshTailor();
    this.refreshQuests();
    this.refreshRivalNotes();
    this.refreshPaintYard();
    this.refreshStores();
    this.refreshPorch();
    const maxH = (b && b.maxHealth) || 100;
    this.el.portHull.textContent = `Hull ${Math.ceil(st.health || 0)}/${maxH}`;
    const cost = g.repairCost ? g.repairCost() : 0;
    const full = (st.health || 0) >= maxH - 0.5;
    const rb = this.el.btnRepair;
    rb.disabled = full || (cost > 0 && st.banked <= 0);
    rb.innerHTML = full ? `${ICONS.check.replace('<svg', '<svg class="ico"')} Hull sound`
      : `Repair <span class="ico">${ICONS.coin}</span> ${fmt(cost)}${cost > st.banked ? ' (partial)' : ''}`;

    this.el.upgradeGrid.innerHTML = UPGRADES.map((u) => {
      const lvl = Math.min(st.upgrades?.[u.key] || 0, u.tiers.length - 1);
      const cur = u.tiers[lvl], next = u.tiers[lvl + 1];
      const pips = u.tiers.map((_, i) => `<span class="pip${i <= lvl ? ' on' : ''}"></span>`).join('');
      const afford = next && st.banked >= next.cost;
      const found = u.key === 'spyglass' && lvl === 0; // the first spyglass is grandfather's, not for sale
      const btn = found ? `<button class="btn" disabled>${esc(LINES.shipwrightSpyglass)}</button>`
        : next
          ? `<button class="btn${afford ? ' primary' : ''}" data-key="${u.key}" ${afford ? '' : 'disabled'}>Buy <span class="ico">${ICONS.coin}</span> ${fmt(next.cost)}</button>`
          : '<button class="btn" disabled>Fully upgraded</button>';
      return `<div class="card${next ? '' : ' maxed'}">
        <div class="cardHead"><div class="cardIcon">${ICONS[u.icon] || ''}</div>
          <div><div class="cardName">${esc(u.name)}</div><div class="cardStat">${esc(u.stat)}</div></div>
          <div class="pips">${pips}</div></div>
        <div class="cardCur">${esc(cur.label)}</div>
        <div class="cardNext">${next ? `Next: <b>${esc(next.label)}</b>` : 'The finest on the seas.'}</div>
        ${btn}</div>`;
    }).join('') + this.anchorCard() + this.gearCard() + this.restoreCard();
  }

  /** Grandfather's anchor at the shipwright: its refit tier, and the refit button when the fitting is aboard. */
  anchorCard() {
    const c = this.game.refits?.card();
    if (!c) return '';
    const pips = Array.from({ length: c.tiers }, (_, i) => `<span class="pip${i <= c.tier ? ' on' : ''}"></span>`).join('');
    const b = c.button;
    const btn = !b ? '' : b.cost != null
      ? `<button class="btn${b.enabled ? ' primary' : ''}" data-refit="1" ${b.enabled ? '' : 'disabled'}>${esc(b.label)} <span class="ico">${ICONS.coin}</span> ${fmt(b.cost)}</button>`
      : `<button class="btn" disabled>${esc(b.label)}</button>`;
    return `<div class="card${c.next ? '' : ' maxed'}">
      <div class="cardHead"><div class="cardIcon">${ICONS.anchor}</div>
        <div><div class="cardName">Anchor</div><div class="cardStat">Where you can land</div></div>
        <div class="pips">${pips}</div></div>
      <div class="cardCur">${esc(c.cur)}</div>
      <div class="cardNext">${c.next ? `Next: <b>${esc(c.next)}</b>` : esc(c.note || '')}</div>
      ${btn}</div>`;
  }

  /** Grandfather's ship at the shipwright, once the restoration is open: the stages paid for, and the next one's button (restore.js). */
  restoreCard() {
    const c = this.game.restore?.card();
    if (!c) return '';
    const pips = Array.from({ length: c.stages }, (_, i) => `<span class="pip${i < c.stage ? ' on' : ''}"></span>`).join('');
    const b = c.button;
    // (once she is launched the button changes ships: launch.js)
    const btn = !b ? '' : b.cost != null
      ? `<button class="btn${b.enabled ? ' primary' : ''}" data-restore="1" ${b.enabled ? '' : 'disabled'}>${esc(b.label)} <span class="ico">${ICONS.coin}</span> ${fmt(b.cost)}</button>`
      : b.act === 'ship' ? `<button class="btn primary" data-ship="1">${esc(b.label)}</button>`
        : `<button class="btn" disabled>${esc(b.label)}</button>`;
    return `<div class="card${c.next ? '' : ' maxed'}">
      <div class="cardHead"><div class="cardIcon">${ICONS.hull}</div>
        <div><div class="cardName">${esc(RESTORE.card.name)}</div><div class="cardStat">${esc(RESTORE.card.stat)}</div></div></div>
      <div class="pips row">${pips}</div>
      <div class="cardCur">${esc(c.cur)}</div>
      <div class="cardNext">${c.next ? `Next: <b>${esc(c.next)}</b>` : esc(c.note || '')}</div>
      ${btn}</div>`;
  }
}
