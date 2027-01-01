"""Generate SteamPipe build scripts only. Does not upload or set a branch live."""
import argparse
import pathlib

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--appid", required=True, type=int)
    parser.add_argument("--depot", required=True, type=int)
    parser.add_argument("--content", required=True, type=pathlib.Path)
    parser.add_argument("--scripts", required=True, type=pathlib.Path)
    parser.add_argument("--preview", action="store_true", help="Ask SteamCMD for a local preview only")
    args = parser.parse_args()
    root = args.content.resolve()
    scripts = args.scripts.resolve()
    if args.appid <= 0 or args.depot <= 0:
        parser.error("Use positive IDs assigned by Steamworks")
    if not (root/"Dustwake.exe").is_file() or not (root/"resources/app/main.cjs").is_file():
        parser.error("Content must be the unpacked Windows package directory")
    def vdf(path):
        value = path.as_posix()
        if any(c in value for c in ('"', '\r', '\n')):
            parser.error("A path contains an unsupported character")
        return value
    if scripts == root or root in scripts.parents:
        parser.error("Keep scripts and build logs outside depot content")
    scripts.mkdir(parents=True, exist_ok=True)
    (scripts/"logs").mkdir(exist_ok=True)
    (scripts/f"depot_{args.depot}.vdf").write_text(f'''"DepotBuild"
{{
    "DepotID" "{args.depot}"
    "FileMapping"
    {{
        "LocalPath" "*"
        "DepotPath" "."
        "Recursive" "1"
    }}
}}
''',encoding="utf-8")
    (scripts/f"app_{args.appid}.vdf").write_text(f'''"AppBuild"
{{
    "AppID" "{args.appid}"
    "Desc" "Dustwake Windows x64 candidate"
    "ContentRoot" "{vdf(root)}"
    "BuildOutput" "{vdf(scripts / 'logs')}"
    "Preview" "{int(args.preview)}"
    "Depots"
    {{
        "{args.depot}" "depot_{args.depot}.vdf"
    }}
}}
''',encoding="utf-8")
    print(scripts/f"app_{args.appid}.vdf")

if __name__ == "__main__":
    main()
