/**
 * Automated Onboarding & Replacement Verification Suite for Who's COVER? (Plan A: Context-in-Place Hybrid)
 * Verifies:
 *  1. First-visit Welcome Split-Intent Card shows once, skips on ?room=, resets on ?ftue=1
 *  2. Lobby 3-Step Spatial Spotlight has strictly 3 steps with valid targetIds across all 4 languages
 *  3. Contextual element-anchored Coach Bubbles are strictly once-per-player (persisted in localStorage)
 *  4. First-Game Guarantee Seed front-loads 3 iconic solo originals (distinct talents & titles) into a REAL 10-song pool
 *  5. Consecutive blocked-track replacements ALWAYS preserve 4 unique options (worst-case distractor collision regression)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'public/data/cover-songs.json'), 'utf8'));

const ftue = await import(new URL('../src/ftue.ts', import.meta.url));
const i18n = await import(new URL('../src/i18n.ts', import.meta.url));

class MemoryStorage {
  #map = new Map();
  getItem(k) { return this.#map.has(k) ? this.#map.get(k) : null; }
  setItem(k, v) { this.#map.set(k, String(v)); }
  removeItem(k) { this.#map.delete(k); }
}

// 1. Welcome Split-Intent Card rules
{
  const mem = new MemoryStorage();
  assert.equal(ftue.shouldShowWelcomeOnLoad('', mem), true, 'First visit must show Welcome Split Card');
  assert.equal(ftue.shouldShowWelcomeOnLoad('?room=ABCD', mem), false, 'Party invite link must bypass Welcome');
  assert.equal(ftue.shouldShowWelcomeOnLoad('?ftue=0', mem), false, 'Explicit ftue=0 suppresses Welcome');
  ftue.markWelcomeDone(mem);
  assert.equal(ftue.shouldShowWelcomeOnLoad('', mem), false, 'Returning visitor lands directly in Lobby');
  ftue.markCoachHintSeen('quiz_q1_cue', mem);
  assert.equal(ftue.shouldShowWelcomeOnLoad('?ftue=1', mem), true, 'ftue=1 resets and shows fresh flow');
  assert.equal(ftue.hasSeenCoachHint('quiz_q1_cue', mem), false, 'ftue=1 also resets seen coach bubbles');
}

// 2. Concise 3-Step Spatial Spotlight & All 4 Languages completeness
{
  const validTargets = new Set(['marquee', 'setup-deck', 'start']);
  for (const lang of ['ZH', 'EN', 'JP', 'ID']) {
    const tr = i18n.TRANSLATIONS[lang];
    assert.ok(tr.welcomeModal.title && tr.welcomeModal.playNowBtn && tr.welcomeModal.tourBtn, `Missing welcomeModal copy for ${lang}`);
    assert.equal(tr.lobbyTour3Steps.length, 3, `${lang} lobbyTour3Steps must be strictly 3 steps`);
    for (const step of tr.lobbyTour3Steps) {
      assert.ok(validTargets.has(step.targetId), `Invalid targetId ${step.targetId} in ${lang}`);
      assert.ok(step.title.length > 0 && step.desc.length > 0);
    }
    for (const key of ['quiz_q1_cue', 'quiz_q1_reveal', 'quiz_q2_controls', 'hesitate_extend', 'result_rank_share', 'first_arch_knock', 'lobby_setup_first']) {
      assert.ok(tr.coachBubbles[key]?.tag && tr.coachBubbles[key]?.message, `Missing coachBubble ${lang}.${key}`);
    }
    // Copy must never rank features for the player ("primary / secondary" style system language)
    const banned = /主要功能|次要功能|PRIMARY|SECONDARY|メイン|サブ機能|サブ ·|UTAMA|SEKUNDER|雙用途|dual-purpose|fitur utama|主軸/;
    const welcomeCopy = Object.values(tr.welcomeModal).join(' ');
    assert.equal(banned.test(welcomeCopy), false, `${lang} welcomeModal still ranks features: ${welcomeCopy}`);
    for (const steps of [tr.tourSteps, tr.standbyTourSteps]) {
      for (const step of steps || []) {
        const text = [step.title, step.desc, ...(step.bullets || []).flatMap((b) => [b.tag, b.text])].join(' ');
        assert.equal(banned.test(text), false, `${lang} tour copy still ranks features: ${text}`);
      }
    }
  }
  // Onboarding / guide dialog headers must never hard-truncate titles with CSS ellipsis
  for (const rel of ['src/components/WelcomeChoiceModal.tsx', 'src/components/SpotlightTour.tsx', 'src/components/RulesModal.tsx', 'src/components/AnchoredCoachBubble.tsx']) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.equal(/\btruncate\b/.test(src), false, `${rel} must not use CSS truncate on guide/modal labels`);
  }
}

// 3. Once-per-player Coach Bubbles persistence
{
  const mem = new MemoryStorage();
  const ids = ['quiz_q1_cue', 'quiz_q1_reveal', 'quiz_q2_controls', 'hesitate_extend', 'result_rank_share', 'first_arch_knock'];
  for (const id of ids) {
    assert.equal(ftue.hasSeenCoachHint(id, mem), false);
    assert.equal(ftue.markCoachHintSeen(id, mem), true);
    assert.equal(ftue.markCoachHintSeen(id, mem), false, `Second trigger of ${id} must be ignored`);
  }
  assert.equal(JSON.parse(mem.getItem(ftue.COACH_HINTS_KEY)).length, ids.length);
}

// 4. First-Game Guarantee Seed (front-loads 3 iconic solo originals into real pool while preserving pool size)
{
  const soloPool = catalog.songs.filter((s) => !s.isCollab);
  for (const lang of ['ZH', 'EN', 'JP', 'ID']) {
    const seeded = ftue.applyFirstGameGuaranteeSeed(soloPool, lang, new Set(), 3);
    assert.equal(seeded.length, soloPool.length, 'Seed reordering must preserve full pool length');
    const top3 = seeded.slice(0, 3);
    const talents = new Set(top3.map((s) => s.talent));
    assert.equal(talents.size, 3, `Top 3 seeded tracks for ${lang} must have 3 distinct talents`);
    assert.ok(top3.every((s) => s.type === 'original' && !s.isCollab), 'Top 3 seeded tracks must be solo originals');
  }
}

// 5. Regression test: 5 consecutive worst-case distractor-colliding replacements ALWAYS preserve 4 unique options
{
  const soloPool = catalog.songs.filter((s) => !s.isCollab);
  const seeded = ftue.applyFirstGameGuaranteeSeed(soloPool, 'ZH', new Set(), 3);
  let curQ = { answer: seeded[0], options: [seeded[0], seeded[1], seeded[2], seeded[3]] };
  const badIds = new Set();
  for (let step = 0; step < 5; step++) {
    badIds.add(curQ.answer.id);
    const collidingNext = curQ.options.find((o) => o.id !== curQ.answer.id);
    curQ = ftue.buildReplacementQuestion(curQ, collidingNext, [seeded.slice(4, 30), catalog.songs], badIds);
    assert.equal(curQ.options.length, 4, `Replacement #${step + 1} shrank options to ${curQ.options.length}!`);
    assert.ok(curQ.options.some((o) => o.id === curQ.answer.id));
    assert.equal(new Set(curQ.options.map((o) => o.id)).size, 4);
  }
}

console.log('PLAN_A_ONBOARDING_TESTS_PASSED=true');
const seededZh = ftue.applyFirstGameGuaranteeSeed(catalog.songs.filter((s) => !s.isCollab), 'ZH', new Set(), 3).slice(0, 3);
const seededId = ftue.applyFirstGameGuaranteeSeed(catalog.songs.filter((s) => !s.isCollab), 'ID', new Set(), 3).slice(0, 3);
console.log('SEED_ZH_TOP3:', seededZh.map((s, i) => `Q${i + 1}:${s.talent}-${s.title}`).join(' ; '));
console.log('SEED_ID_TOP3:', seededId.map((s, i) => `Q${i + 1}:${s.talent}-${s.title}`).join(' ; '));
