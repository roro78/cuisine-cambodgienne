#!/usr/bin/env python3
"""Habillage CDC-SHORTS-V9 d'un montage vertical finalisé, sans publication."""
import argparse
import json
import math
import shutil
import subprocess
import tempfile
from pathlib import Path

ASSETS = Path(__file__).resolve().parent / "assets"
SITE = "www.cuisine-du-cambodge.com"
HANDLE = "@cuisineducambodge"


def checked_text(value, field):
    if not isinstance(value, str) or not value.strip() or "\n" in value or "\r" in value:
        raise ValueError(f"{field}: une ligne de texte non vide requise")
    return value


def checked_number(value, field):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"{field}: nombre fini requis")
    return float(value)


def probe(path):
    data = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_type,width,height,duration,sample_aspect_ratio:format=duration",
        "-of", "json", str(path)
    ]))
    video = next((s for s in data["streams"] if s["codec_type"] == "video"), None)
    if not video or (video["width"], video["height"]) != (1080, 1920):
        raise ValueError("Le montage source doit être vertical, 1080 × 1920.")
    if video.get("sample_aspect_ratio") not in (None, "1:1", "N/A"):
        raise ValueError("Le montage source doit avoir des pixels carrés.")
    if not any(s["codec_type"] == "audio" for s in data["streams"]):
        raise ValueError("Aucune piste audio : préparer au préalable le montage son.")
    duration = float(video.get("duration") or data["format"]["duration"])
    if not math.isfinite(duration) or duration <= 6.0:
        raise ValueError("Durée insuffisante pour l'introduction et le générique V9.")
    return duration


def validate(brief, duration):
    lines = brief.get("title_lines")
    if not isinstance(lines, list) or not 1 <= len(lines) <= 2:
        raise ValueError("title_lines : 1 ou 2 lignes requises.")
    for line in lines:
        checked_text(line, "title_lines")
    checked_text(brief.get("subtitle"), "subtitle")
    intro = checked_number(brief.get("intro_end"), "intro_end")
    final = checked_number(brief.get("final_scene_start"), "final_scene_start")
    if not 0.05 < intro < final <= duration - 4.0:
        raise ValueError("Vérifier l'introduction et réserver au moins 4 s au plan final.")
    cards = brief.get("cards", [])
    if not isinstance(cards, list):
        raise ValueError("cards doit être une liste.")
    previous_end = intro
    for card in cards:
        checked_text(card.get("label"), "card.label")
        start = checked_number(card.get("start"), "card.start")
        end = checked_number(card.get("end"), "card.end")
        width = checked_number(card.get("width"), "card.width")
        if not previous_end <= start < end <= duration - 4.0:
            raise ValueError("Repères hors préparation ou chevauchants.")
        if card.get("y") not in (410, 850) or not 100 <= width <= 750 or width % 1:
            raise ValueError("Position ou largeur d'un repère hors gabarit.")
        previous_end = end


def render(args):
    source, output = args.source.resolve(), args.output.resolve()
    if source == output or output.exists():
        raise ValueError("Choisir un nouveau fichier de sortie (pas d'écrasement).")
    if output.suffix.lower() != ".mp4":
        raise ValueError("La sortie doit être un MP4.")
    if not output.parent.is_dir():
        raise ValueError("Le dossier de sortie doit exister.")
    duration = probe(source)
    brief = json.loads(args.brief.read_text(encoding="utf-8"))
    validate(brief, duration)
    logo_start, handle_start, subscribe_start = duration - 4, duration - 3, duration - 2
    intro = brief["intro_end"]

    # Noms locaux fixes : aucun texte utilisateur interprété comme filtre ffmpeg.
    with tempfile.TemporaryDirectory(prefix="cdc-shorts-") as directory:
        work = Path(directory)
        for file, name in [(args.raleway_regular, "regular.ttf"),
                           (args.raleway_bold, "bold.ttf"),
                           (args.playfair_bold, "serif.ttf")]:
            shutil.copyfile(file, work / name)
        def enabled(start, end):
            return f"enable='between(t,{start:.3f},{end:.3f})'"
        def text(name, value, x, y, size, start, end, font="bold.ttf",
                 color="white", shadow=2, opacity=None, fade=False):
            (work / f"{name}.txt").write_text(value, encoding="utf-8")
            result = (f"drawtext=fontfile={font}:textfile={name}.txt:expansion=none:"
                      f"fontsize={size}:fontcolor={color}:x={x}:y={y}:"
                      f"shadowcolor=black@0.80:shadowx={shadow}:shadowy={shadow}:"
                      f"bordercolor=black@0.45:borderw=1:{enabled(start,end)}")
            if opacity is not None:
                result += f":alpha={opacity}"
            if fade:
                result += f":alpha='clip((t-{start:.3f})/0.25,0,1)'"
            return result
        def box(x, y, w, h, color, start, end):
            return f"drawbox=x={x}:y={y}:w={w}:h={h}:color={color}:t=fill:{enabled(start,end)}"

        title = brief["title_lines"]
        top = 1003 if len(title) == 2 else 1095
        filters = [box(90, top+5, 8, 225 if len(title) == 2 else 133, "0xE2B65C", 0.05, intro)]
        for idx, line in enumerate(title):
            filters.append(text(f"title{idx}", line, 118, top+idx*92, 77, 0.05, intro, "serif.ttf", shadow=3))
        filters.append(text("subtitle", brief["subtitle"], 118, 1198, 46, 0.05, intro,
                            color="0xFFF7E4", shadow=3))
        for idx, card in enumerate(brief.get("cards", [])):
            start, end, y, width = card["start"], card["end"], card["y"], int(card["width"])
            filters.extend([box(96, y, width, 76, "0x143929@0.87", start, end),
                            box(96, y, 7, 76, "0xE2B65C", start, end),
                            text(f"card{idx}", card["label"], 120, y+13, 45, start, end, shadow=1)])
        # Filigrane identique au V9 validé.
        (work / "site.txt").write_text(SITE, encoding="utf-8")
        filters.append("drawtext=fontfile=regular.ttf:textfile=site.txt:expansion=none:"
                       "fontsize=36:fontcolor=white@0.88:x=118:y=1260:shadowcolor=black@0.72:"
                       "shadowx=2:shadowy=2:bordercolor=black@0.45:borderw=1:"
                       +enabled(intro+0.04,logo_start-0.04))
        graph = [
            "[0:v]setpts=PTS-STARTPTS,fps=25,setsar=1,"+",".join(filters)+"[clean]",
            f"[1:v]scale=530:-1,format=rgba,fade=t=in:st={logo_start:.3f}:d=0.25:alpha=1[mark]",
            f"[clean][mark]overlay=210:850:format=auto:shortest=1:{enabled(logo_start,duration)}[marked]",
            f"[2:v]scale=66:47,format=rgba,fade=t=in:st={handle_start:.3f}:d=0.25:alpha=1[play]",
            f"[marked][play]overlay=174:1103:format=auto:shortest=1:{enabled(handle_start,duration)}[endbase]",
            "[endbase]"+",".join([
                text("endline","Recette complète avec Dara","475-text_w/2",1034,47,
                     handle_start,duration,color="0xFFF7E4",fade=True),
                text("handle",HANDLE,256,1100,48,handle_start,duration,fade=True),
                text("subscribe","Abonnez-vous","475-text_w/2",1195,46,subscribe_start,duration,
                     color="0xF5D589",fade=True),
                "format=yuv420p"
            ])+"[outv]"
        ]
        temporary_output = work / "render.mp4"
        cmd = ["ffmpeg", "-v", "error", "-nostdin", "-i", str(source),
               "-loop","1","-framerate","25","-i",str(ASSETS/"logo-fond-transparent-ivoire.png"),
               "-loop","1","-framerate","25","-i",str(ASSETS/"youtube-play.png"),
               "-filter_complex_threads","3","-filter_complex",";".join(graph),
               "-map","[outv]","-map","0:a:0","-c:v","libx264","-preset","fast","-crf","20",
               "-threads","4","-r","25","-c:a","aac","-b:a","160k","-movflags","+faststart",
               "-t",f"{duration:.3f}",str(temporary_output)]
        subprocess.run(cmd, check=True, cwd=work)
        # Copie locale exclusive : aucun écrasement du fichier cible.
        with output.open("xb") as target, temporary_output.open("rb") as rendered:
            shutil.copyfileobj(rendered, target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--brief", type=Path, required=True)
    for name in ("raleway-regular", "raleway-bold", "playfair-bold"):
        parser.add_argument("--"+name, type=Path, required=True)
    try:
        render(parser.parse_args())
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"CDC-SHORTS-V9 : {error}\n")


if __name__ == "__main__":
    main()
