# Who's COVER? — Google Stitch RWD & Mechanical Redesign Prompt Spec (v3)

> Governed by `DESIGN_RULES.md`: Always apply `taste-skill` + `no-ai-design-slop` + `skeuomorphic-ui` + `animation-systems` + `dream-loop`, and use Google Stitch + Google Nano Banana (`image-generator`) + Google AI Studio.

## Architectural Changes (v3 — User-Directed)
1. **Top Hero Song Drum Showcase (Promotional Centerpiece)**:
   - Move MV cover artwork, vintage song info plaque, `PLAY/PAUSE`, `NEXT`, `YouTube MV`, and `AI Song Trivia` into the wide upper marquee bay inside the neon arch.
   - Give the MV cover a tactile **3D mechanical split-flap / rotating drum roller flip transition** (`rotateX` top/bottom flaps with side gear rollers & center seam) whenever tracks switch.
2. **Detached Top-Left / Top-Right Identity & Utility Bar**:
   - Move the approved `Who's COVER?` Wurlitzer Arch + COVER prism logo to the top-left corner and `ZH | EN | JP | ID` + `Guide / AI Trivia / About` to the top-right corner (either floating sleek dark-chrome pills [Concept A] or full-width CNC brushed-aluminum top crown bar [Concept B]).
3. **100% Unobstructed Lower-Left Mechanical Vinyl Record-Changer Theatre**:
   - Clear all cards/buttons out of the lower-left curved glass dome so the user sees the full 5-stage 1950s mechanical changer:
     1. Chrome tonearm lifts off vinyl (`arm-parked`)
     2. Articulated chrome mechanical gripper lifts current vinyl off platter, rotates vertical, returns it to rear vertical rack
     3. Target rear rack slot highlights; chrome gripper extracts new vinyl record forward
     4. New vinyl tilts horizontal (`rotateX(0deg → 69deg)`) and drops onto stepped chrome platter spindle
     5. Chrome S-curve tonearm swings onto groove, vinyl spins, neon arch pulses with rhythm
4. **Audio-Reactive Neon Arch & Bottom Jewel LEDs**:
   - While music plays (`isPlaying === true`), the hololive cyan (`#27C7FF`) → HOLOSTARS indigo (`#4F6BFF`) neon arch tubes emit GPU-composited rhythmic pulse waves (`transform` + `opacity`, respecting `prefers-reduced-motion`), and the 26 bottom jewel LEDs chase in sync; when paused, lights settle into a calm studio idle glow.
5. **Integrated Multilingual CNC Collab Switch**:
   - Replace plain checkbox with a recessed CNC hardware switch + glowing pinpoint status LED flush inside the brushed-aluminum panel, localized across `ZH` (`含多人合唱`), `EN` (`Collabs`), `JP` (`コラボ含む`), and `ID` (`Kolab`).
6. **True Responsive RWD Across All Viewports**:
   - **Desktop (`>= 1024px`)**: Full dual-bay lower chassis + full-width upper mechanical drum showcase, gracefully scaling within `100dvh` with crisp fluid proportions.
   - **Tablet (`640px – 1023px`)**: Compact arched chrome frame, upper drum showcase + tighter 2-column lower theatre & console.
   - **Mobile (`< 640px`)**: Native vertical retro arched jukebox chassis (Top Logo/Lang Bar → Full-width Drum MV Showcase + 1-row Chrome Keys → Compact Panoramic Mechanical Vinyl Changer → Touch-friendly CNC Console + Full-width Glowing `START` + Jewel LEDs).

## Google Stitch Prompt — Desktop 16:9 (Concept A / Concept B)
- **Theme**: Dark studio stage `#060b14` + mid-tone satin CNC brushed aluminum `#b8c2ce -> #778394` + dual-brand luminous hololive cyan `#27C7FF` & HOLOSTARS indigo `#4F6BFF` glass neon arch.
- **Typography**: `Outfit` (display & hardware labels) + `Noto Sans TC` / `Noto Sans JP`, tabular numerals, zero truncation.
- **Motion Tokens (`animation-systems`)**:
  - Micro key press: `110ms ease`
  - Toggle/knob/slider snap: `200ms cubic-bezier(0.22, 1, 0.36, 1)`
  - Mechanical drum flip: `480ms cubic-bezier(0.32, 0.72, 0, 1)`
  - 5-stage vinyl record transfer choreography: `1,350ms` total staged timeline
  - Reduced motion (`prefers-reduced-motion: reduce`): instant crossfade swap, static ambient neon glow.
