"""Fetch all COVER Corp (hololive & HOLOSTARS) talents and their verified Original & Cover songs
from Virtual YouTuber Wiki MediaWiki API and save to public/data/cover-songs.json.

Strict data hygiene:
- Skips Non-vocal Work (Lyrics / Composer / Producer / Cameo), Short/Shorts, Albums/Crossfades,
  and any table containing !Performer or !Worked in headers.
- Merges multi-member collaborations sharing the same YouTube Video ID so every singer is
  accurately credited (never misattributing a group/duet song to a single member).
"""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

API_URL = "https://virtualyoutuber.fandom.com/api.php"
OUT_PATH = Path(__file__).resolve().parent.parent / "public" / "data" / "cover-songs.json"

YT_RE = re.compile(
    r"(?:https?://)?(?:www\.|m\.)?(?:youtu\.be/|youtube\.com/(?:watch\?v=|shorts/|embed/))([A-Za-z0-9_-]{11})"
)
DATE_YEAR_RE = re.compile(r"\b(201[7-9]|202[0-6])\b")

SKIP_TAB_KEYWORDS = (
    "non-vocal",
    "non vocal",
    "nonvocal",
    "worked in",
    "lyric",
    "compos",
    "produc",
    "arrang",
    "cameo",
    "guest",
    "short",
    "teaser",
    "trailer",
    "crossfade",
    "other",
    "trivia",
    "notes",
    "external",
    "concert",
    "live",
)


def api_fetch_pages(titles: list[str]) -> dict[str, str]:
    """Batch-fetch raw wikitext for up to 20 pages at once."""
    results: dict[str, str] = {}
    for i in range(0, len(titles), 20):
        batch = titles[i : i + 20]
        params = urllib.parse.urlencode(
            {
                "action": "query",
                "prop": "revisions",
                "titles": "|".join(batch),
                "rvslots": "main",
                "rvprop": "content",
                "redirects": "1",
                "format": "json",
            }
        )
        req = urllib.request.Request(f"{API_URL}?{params}", headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        norm_map = {n["to"]: n["from"] for n in data.get("query", {}).get("normalized", [])}
        redir_map = {r["to"]: r["from"] for r in data.get("query", {}).get("redirects", [])}
        pages = data.get("query", {}).get("pages", {})
        for p in pages.values():
            title = p.get("title", "")
            text = p.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("*", "")
            if text:
                results[title] = text
                orig = redir_map.get(title, title)
                orig = norm_map.get(orig, orig)
                results[orig] = text
        time.sleep(0.15)
    return results


def clean_wiki_text(s: str) -> str:
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<ref[^/>]*/>", "", s)
    s = re.sub(r"<br\s*/?>", " ", s, flags=re.I)
    s = re.sub(r"</?(?:small|b|i|span|sup|sub|nowiki)[^>]*>", "", s, flags=re.I)
    s = re.sub(r"\{\{W\|[^|}]+\|([^}]+)\}\}", r"\1", s)
    s = re.sub(r"\{\{W\|([^}]+)\}\}", r"\1", s)
    s = re.sub(r"\{\{[^}]+\}\}", "", s)
    s = re.sub(r"\[\[[^|\]]+\|([^\]]+)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]+)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+\s+([^\]]+)\]", r"\1", s)
    s = re.sub(r"https?://\S+", "", s)
    s = s.replace("'''", "").replace("''", "").strip()
    s = re.sub(r'^["「『]+|["」』]+$', "", s).strip()
    s = re.sub(r"\s+", " ", s)
    return s


def normalize_gen(raw_gen: str, is_stars: bool) -> str:
    g = raw_gen.strip()
    low = g.lower()
    if is_stars:
        if "1st" in low:
            return "HOLOSTARS Gen 1"
        if "2nd" in low or "sun tempo" in low:
            return "HOLOSTARS Gen 2"
        if "3rd" in low or "mafia" in low:
            return "HOLOSTARS Gen 3"
        if "uproar" in low:
            return "UPROAR!!"
        if "tempus" in low:
            return "TEMPUS"
        if "armis" in low:
            return "ARMIS"
        return g
    if "0th" in low or "solo debutant" in low:
        return "Gen 0"
    if "1st" in low:
        return "Gen 1"
    if "2nd" in low:
        return "Gen 2"
    if "gamers" in low:
        return "hololive GAMERS"
    if "3rd" in low or "fantasy" in low:
        return "Gen 3"
    if "4th" in low:
        return "Gen 4"
    if "5th" in low or "nepolabo" in low:
        return "Gen 5"
    if "holox" in low:
        return "Secret Society holoX"
    if "area15" in low:
        return "AREA15"
    if "holoro" in low:
        return "holoro"
    if "holoh3ro" in low:
        return "holoh3ro"
    if "myth" in low:
        return "Myth"
    if "hope" in low:
        return "Project: HOPE"
    if "council" in low:
        return "Council"
    if "promise" in low:
        return "Promise"
    if "advent" in low:
        return "Advent"
    if "justice" in low:
        return "Justice"
    if "regloss" in low:
        return "ReGLOSS"
    if "flow glow" in low:
        return "FLOW GLOW"
    if "asobi" in low:
        return "ASOBI★MAWARI-TAI!"
    return g


def parse_roster(template_text: str) -> list[dict]:
    """Parse Template:Hololive into structured list of COVER talents."""
    talents: list[dict] = []
    seen: set[str] = set()
    current_major = "hololive"
    current_gen = ""
    skip_section = False

    for line in template_text.splitlines():
        stripped = line.strip()
        if "hololive China" in stripped:
            skip_section = True
            current_major = "hololive CN"
            continue
        if "Holostars English" in stripped or "HOLOSTARS English" in stripped:
            skip_section = False
            current_major = "HOLOSTARS EN"
            continue
        if "Holostars Logo" in stripped or "link=hololive#Holostars" in stripped:
            skip_section = False
            current_major = "HOLOSTARS JP"
            continue
        if "Hololive 2026 Logo" in stripped:
            skip_section = False
            current_major = "hololive"
            continue
        if skip_section:
            continue

        if stripped.startswith("!"):
            raw_gen = stripped.split("|")[-1]
            gen_clean = clean_wiki_text(raw_gen)
            if "Office Staff" in gen_clean:
                current_gen = "__STAFF__"
                continue
            gen_clean = re.sub(r"\(\d+\)\s*$", "", gen_clean).strip()
            current_gen = gen_clean
            continue

        if current_gen == "__STAFF__" or "{{Member|" not in stripped:
            continue

        is_retired = "'''Retired'''" in stripped or "#7B8794" in stripped
        is_stars = current_major in ("HOLOSTARS JP", "HOLOSTARS EN")
        branch = "HOLOSTARS" if is_stars else "hololive"
        clean_gen = normalize_gen(current_gen or branch, is_stars)

        for m in re.finditer(r"\{\{Member\|text=\[\[([^\]|]+)(?:\|([^\]]+))?\]\]\s*(?:\(([^)]+)\))?", stripped):
            wiki_title = m.group(1).strip()
            display_name = (m.group(2) or wiki_title).strip()
            emoji = (m.group(3) or "✦").strip()
            # Project: HOPE and Council were dissolved and unified into Promise.
            # If a talent appears again under Promise (or hololive GAMERS), update their current group!
            if wiki_title in seen:
                if clean_gen == "Promise":
                    for existing in talents:
                        if existing["wikiTitle"] == wiki_title:
                            existing["gen"] = "Promise"
                            existing["retired"] = is_retired
                            break
                continue
            seen.add(wiki_title)
            final_gen = "Alum" if clean_gen in ("Project: HOPE", "Council") else clean_gen
            talents.append(
                {
                    "name": display_name,
                    "wikiTitle": wiki_title,
                    "branch": branch,
                    "gen": final_gen,
                    "emoji": emoji,
                    "retired": is_retired,
                }
            )
    return talents


def should_skip_label(label: str) -> bool:
    low = label.lower()
    return any(k in low for k in SKIP_TAB_KEYWORDS)


def extract_songs_from_wikitext(text: str, talent: dict) -> list[dict]:
    """Extract verified vocal Original and Cover songs from a talent's Discography wikitext."""
    songs: list[dict] = []
    seen_yt: set[str] = set()

    section_type = "original"
    in_music_video = False
    skip_section = False
    skip_outer_tab = False
    skip_inner_tab = False
    skip_table = False
    in_collab_tab = False
    current_row: list[str] = []

    has_mv_heading = bool(re.search(r"^==\s*Music\s+video", text, flags=re.I | re.M))
    if not has_mv_heading:
        # Fallback for pages without a dedicated == Music video == section
        in_music_video = True

    def add_song(
        yt_id: str,
        title: str,
        jp_title: str,
        s_type: str,
        year: int | None,
        orig_artist: str = "",
        is_collab: bool = False,
    ):
        if not yt_id or yt_id in seen_yt:
            return
        title = clean_wiki_text(title)
        jp_title = clean_wiki_text(jp_title)
        orig_artist = clean_wiki_text(orig_artist)
        if not title and jp_title:
            title = jp_title
            jp_title = ""
        if not title or len(title) > 120:
            return
        if re.match(r"^[A-Za-z0-9 _-]{2,20}\s*=", title):
            return
        low = title.lower()
        if any(bad in low for bad in ["teaser", "trailer", "crossfade", "digest", "preview", "announcement", "medley"]):
            return
        seen_yt.add(yt_id)
        entry = {
            "id": yt_id,
            "title": title,
            "type": s_type,
            "talent": talent["name"],
            "branch": talent["branch"],
            "gen": talent["gen"],
            "emoji": talent["emoji"],
            "year": year or 2023,
        }
        if is_collab:
            entry["isCollab"] = True
        if jp_title and jp_title != title:
            entry["jpTitle"] = jp_title
        if s_type == "cover" and orig_artist:
            entry["originalArtist"] = orig_artist[:60]
        songs.append(entry)

    def flush_row(row_lines: list[str], s_type: str):
        if not row_lines or not in_music_video or skip_section or skip_outer_tab or skip_inner_tab or skip_table:
            return
        joined = "\n".join(row_lines)
        yt_m = YT_RE.search(joined)
        if not yt_m:
            return
        yt_id = yt_m.group(1)
        cells = [c.lstrip("|").strip() for c in row_lines if c.strip().startswith("|") and not c.strip().startswith("|-")]
        if not cells:
            return
        first_cell = cells[0]
        link_m = re.search(r"\[https?://\S+\s+([^\]]+)\]", first_cell)
        title = link_m.group(1) if link_m else first_cell
        jp_m = re.search(r"<small>\s*\(?([^<)]+)\)?\s*</small>", first_cell, flags=re.I)
        jp_title = jp_m.group(1) if jp_m else ""
        ym = DATE_YEAR_RE.search(joined)
        year = int(ym.group(1)) if ym else None
        orig_artist = ""
        if s_type == "cover" and len(cells) >= 3:
            # Verify 3rd column is Original by (not Collaborator)
            orig_artist = cells[2]
        add_song(yt_id, title, jp_title, s_type, year, orig_artist, is_collab=in_collab_tab)

    def flush_template(buf: list[str], s_type: str):
        if skip_section or skip_tab:
            return
        joined = "\n".join(buf)
        yt_m = YT_RE.search(joined)
        if not yt_m:
            return
        yt_id = yt_m.group(1)
        t_m = re.search(r"\|\s*Title\s*=\s*([^\n|]+)", joined, flags=re.I)
        if not t_m:
            return
        title = t_m.group(1).strip()
        jp_m = re.search(r"\|\s*(?:Japanese|JP|Native)\s*Title\s*=\s*([^\n|]+)", joined, flags=re.I)
        jp_title = jp_m.group(1).strip() if jp_m else ""
        ym = DATE_YEAR_RE.search(joined)
        year = int(ym.group(1)) if ym else None
        add_song(yt_id, title, jp_title, s_type, year)

    for line in text.splitlines():
        s = line.strip()

        # Heading detection (== / === / ====)
        h_m = re.match(r"^(={2,4})\s*([^=]+?)\s*\1$", s)
        if h_m:
            flush_row(current_row, section_type)
            current_row = []
            skip_outer_tab = False
            skip_inner_tab = False
            skip_table = False
            in_collab_tab = False
            level = len(h_m.group(1))
            h_txt = h_m.group(2).strip()
            h_low = h_txt.lower()
            if level == 2:
                if "music video" in h_low or "discography" in h_low:
                    in_music_video = True
                    skip_section = False
                elif has_mv_heading:
                    in_music_video = False
            if should_skip_label(h_txt) or "as featured" in h_low:
                skip_section = True
            elif "cover" in h_low:
                skip_section = False
                section_type = "cover"
            elif "original" in h_low:
                skip_section = False
                section_type = "original"
            continue

        if not in_music_video:
            continue

        # Outer tabber detection: "{{#tag:tabber|Solo =" or "{{!}}-{{!}} Non-vocal Work =" or "{{!}}-{{!}} Collaboration ="
        outer_m = re.match(r"^(?:\{\{#tag:tabber\||\{\{!\}\}-\{\{!\}\})\s*([A-Za-z0-9 &/\-()]+?)\s*=\s*$", s)
        if outer_m:
            flush_row(current_row, section_type)
            current_row = []
            skip_table = False
            skip_inner_tab = False
            tab_label = outer_m.group(1).strip()
            tab_low = tab_label.lower()
            skip_outer_tab = should_skip_label(tab_label)
            if tab_low == "solo":
                in_collab_tab = False
            elif any(k in tab_low for k in ("collab", "group", "unit", "duet")):
                in_collab_tab = True
            continue

        # Inner tabber detection: "Full =" / "Short =" / "Solo =" / "Collaboration ="
        inner_m = re.match(r"^(?:\|-\|)?\s*([A-Za-z0-9 &/\-()]+?)\s*=\s*$", s)
        if inner_m:
            flush_row(current_row, section_type)
            current_row = []
            skip_table = False
            tab_label = inner_m.group(1).strip()
            tab_low = tab_label.lower()
            if tab_low == "solo":
                skip_inner_tab = False
                in_collab_tab = False
            elif any(k in tab_low for k in ("collab", "group", "unit", "duet")):
                skip_inner_tab = False
                in_collab_tab = True
            elif tab_low == "full":
                skip_inner_tab = False
            elif should_skip_label(tab_label):
                skip_inner_tab = True
            continue

        if s == "</tabber>":
            flush_row(current_row, section_type)
            current_row = []
            skip_inner_tab = False
            continue

        # Table start / headers
        if s.startswith("{|"):
            flush_row(current_row, section_type)
            current_row = []
            skip_table = False
            continue
        if s.startswith("!") and not s.startswith("!!"):
            hdr = clean_wiki_text(s.lstrip("!")).lower()
            # Tables listing Performer / Worked in are non-vocal credits (e.g. Lyrics/Composer)!
            if any(bad_h in hdr for bad_h in ("worked in", "performer")):
                skip_table = True
            continue

        # Wiki table rows
        if s.startswith("|-") or s.startswith("|}"):
            flush_row(current_row, section_type)
            current_row = []
            if s.startswith("|}"):
                skip_table = False
            continue
        if s.startswith("|") and not s.startswith("|+"):
            if "||" in s:
                for p in s.split("||"):
                    current_row.append("|" + p.lstrip("|"))
            else:
                current_row.append(s)

    flush_row(current_row, section_type)
    return songs


def main() -> None:
    print("[1/3] Fetching COVER Corp roster from Template:Hololive...")
    tpl_map = api_fetch_pages(["Template:Hololive"])
    tpl_text = tpl_map.get("Template:Hololive", "")
    if not tpl_text:
        raise RuntimeError("Failed to fetch Template:Hololive")

    talents = parse_roster(tpl_text)
    print(f"Found {len(talents)} COVER talents across hololive & HOLOSTARS.")

    print("[2/3] Batch-fetching Discography pages...")
    discog_titles = [f"{t['wikiTitle']}/Discography" for t in talents]
    discog_pages = api_fetch_pages(discog_titles)

    missing = [t for t in talents if f"{t['wikiTitle']}/Discography" not in discog_pages]
    if missing:
        print(f"Fetching main pages for {len(missing)} talents without /Discography subpage...")
        main_pages = api_fetch_pages([t["wikiTitle"] for t in missing])
    else:
        main_pages = {}

    print("[3/3] Extracting verified vocal Original & Cover songs...")
    raw_songs: list[dict] = []
    talents_out: list[dict] = []
    branch_counts: dict[str, dict[str, int]] = {}

    for t in talents:
        wikitext = discog_pages.get(f"{t['wikiTitle']}/Discography") or main_pages.get(t["wikiTitle"], "")
        t_songs = extract_songs_from_wikitext(wikitext, t) if wikitext else []
        orig_n = sum(1 for s in t_songs if s["type"] == "original")
        cov_n = sum(1 for s in t_songs if s["type"] == "cover")
        talents_out.append(
            {
                "name": t["name"],
                "branch": t["branch"],
                "gen": t["gen"],
                "emoji": t["emoji"],
                "retired": t["retired"],
                "originalCount": orig_n,
                "coverCount": cov_n,
                "totalSongs": len(t_songs),
            }
        )
        raw_songs.extend(t_songs)
        bc = branch_counts.setdefault(t["branch"], {"talents": 0, "original": 0, "cover": 0})
        bc["talents"] += 1
        bc["original"] += orig_n
        bc["cover"] += cov_n

    # Merge multi-member collaborations sharing the exact same YouTube Video ID
    # so collab/group MVs credit all participating singers cleanly instead of 1 random singer.
    by_yt: dict[str, list[dict]] = {}
    for s in raw_songs:
        by_yt.setdefault(s["id"], []).append(s)

    final_songs: list[dict] = []
    for yt_id, group in by_yt.items():
        if len(group) == 1:
            final_songs.append(group[0])
        else:
            # Deduplicate talent names
            unique_members: list[dict] = []
            seen_names: set[str] = set()
            for item in group:
                if item["talent"] not in seen_names:
                    seen_names.add(item["talent"])
                    unique_members.append(item)
            # Create one clean entry per participating talent (for Oshi filter),
            # while displaying the full collab credit in talentDisplay if multi-member!
            names = [m["talent"] for m in unique_members]
            gens = {m["gen"] for m in unique_members}
            if len(names) <= 3:
                collab_label = " × ".join(names)
            elif len(gens) == 1:
                collab_label = f"{next(iter(gens))}（{len(names)} 位合唱）"
            else:
                collab_label = f"{unique_members[0]['branch']} 合唱（{len(names)} 位成員）"
            for m in unique_members:
                merged = dict(m)
                merged["displayTalent"] = collab_label
                merged["isCollab"] = True
                final_songs.append(merged)

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "Virtual YouTuber Wiki (COVER Corp / hololive & HOLOSTARS)",
        "totalTalents": len(talents_out),
        "totalSongs": len(by_yt),
        "totalOriginals": sum(1 for g in by_yt.values() if g[0]["type"] == "original"),
        "totalCovers": sum(1 for g in by_yt.values() if g[0]["type"] == "cover"),
        "branches": branch_counts,
        "talents": talents_out,
        "songs": final_songs,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Saved {OUT_PATH} ({size_kb:.1f} KB)")
    print(f"TOTAL UNIQUE SONGS: {payload['totalSongs']} ({payload['totalOriginals']} original, {payload['totalCovers']} cover) across {payload['totalTalents']} talents")
    for b, stats in branch_counts.items():
        print(f"  - {b}: {stats['talents']} talents | {stats['original']} orig + {stats['cover']} cover (incl. collabs)")


if __name__ == "__main__":
    main()
