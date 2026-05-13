# Example ~/.zshrc

A clean, well-organized zsh configuration from the Modular Misfits.  
Copy sections you want, adapt paths to your machine, and drop it in `~/.zshrc`.

> **Note:** This is a sanitized reference. Personal paths, SSH hosts, project-specific
> shortcuts, and machine-specific `PATH` entries have been removed. Fill in your own.

---

```zsh
#=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+
#            A N O T H E R   M I S F I T   C R E A T I O N
#=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+=+

# ~/.zshrc - Rationally Organized, Productivity-Driven

### Kitty Splash
if [[ "$TERM" == xterm-kitty ]]; then
  clear
  cd $HOME

  # Query terminal cell dimensions in pixels via kitten icat --print-window-size
  # Output format: WxH (pixels), e.g. 1280x800
  _win_size=$(kitten icat --print-window-size 2>/dev/null)
  _win_px_w=${_win_size%%x*}
  _win_px_h=${_win_size##*x}

  # Derive cell size in pixels from known column/row counts
  _cell_px_w=$(( _win_px_w / COLUMNS ))
  _cell_px_h=$(( _win_px_h / LINES ))
  [[ $_cell_px_w -le 0 ]] && _cell_px_w=8
  [[ $_cell_px_h -le 0 ]] && _cell_px_h=16

  # Target: 180px wide, aspect-locked — adjust the ratio to match your image
  _img_cols=$(( 180 / _cell_px_w ))
  _img_rows=$(( (_img_cols * _cell_px_w * 1186 / 994 + _cell_px_h - 1) / _cell_px_h ))
  [[ $_img_cols -lt 1 ]] && _img_cols=1
  [[ $_img_rows -lt 1 ]] && _img_rows=1

  # Center horizontally; start at row 1 (0-indexed)
  _x_pos=$(( (COLUMNS - _img_cols) / 2 ))
  [[ $_x_pos -lt 0 ]] && _x_pos=0

  kitten icat \
    --place ${_img_cols}x${_img_rows}@${_x_pos}x0 \
    --align left \
    --stdin no \
    "${HOME}/Pictures/your-splash-image.png"   # <-- replace with your image path

  # Advance cursor past the image rows so content flows below it
  for _r in $(seq 1 $_img_rows); do print; done

  unset _win_size _win_px_w _win_px_h _cell_px_w _cell_px_h
  unset _img_cols _img_rows _x_pos _r

  echo
  echo "Welcome back, Misfit. What fuckery are we brewing today?"
  if command -v eza >/dev/null 2>&1; then
    eza --color=always --icons ~
  else
    ls -la ~
  fi
fi


### Environment
export HISTFILE="${HOME}/.zsh_history"
export HISTSIZE=100000
export SAVEHIST=100000
# Add your own PATH entries below, e.g.:
# export PATH="/usr/local/bin:${PATH}"

### Shell Options
setopt AUTO_CD AUTO_LIST AUTO_MENU AUTO_PUSHD AUTO_RESUME APPEND_HISTORY
setopt COMPLETE_IN_WORD CORRECT_ALL EXTENDED_GLOB EXTENDED_HISTORY
setopt HIST_EXPIRE_DUPS_FIRST HIST_FIND_NO_DUPS HIST_IGNORE_DUPS
setopt HIST_IGNORE_SPACE HIST_REDUCE_BLANKS HIST_VERIFY HIST_SAVE_NO_DUPS
setopt INC_APPEND_HISTORY INTERACTIVE_COMMENTS NO_BEEP NO_CASE_GLOB
setopt NO_NOMATCH NO_SH_WORD_SPLIT NOTIFY NUMERIC_GLOB_SORT
setopt PROMPT_SUBST PUSHD_IGNORE_DUPS SHARE_HISTORY LONG_LIST_JOBS

### Interactive Guard
[[ $- == *i* ]] || return 0

### Command Overrides
if command -v bat >/dev/null 2>&1; then
  alias cat='bat'
elif command -v batcat >/dev/null 2>&1; then
  alias cat='batcat'
fi
command -v eza >/dev/null 2>&1 && alias ls='eza --group-directories-first --color=auto --icons'
command -v htop >/dev/null 2>&1 && alias top='htop'
command -v prettyping >/dev/null 2>&1 && alias ping='prettyping --nolegend'

### Common Aliases
alias ..='cd ../'
alias ...='cd ../../'
alias ~='cd ~'
alias ax='chmod a+x'
alias build='npm run build'
alias cd..='cd ../'
alias cls='clear'
alias cp='cp -iv'
alias grep='grep --color=always'
alias home='cd ~'
alias kill='kill_force'
alias mkdir='mkdir -pv'
alias mv='mv -iv'
alias path='print -l ${(@s/:/)PATH}'
alias pip='pip3'
alias reload='source ~/.zshrc'
alias rm='rm -i'
alias rmd='rm -rf'
alias start='npm run start'
alias venv="python3 -m venv .venv"

### Virtual Env Aliases
alias activate='source .venv/bin/activate'
# Add named venv aliases for your own projects, e.g.:
# alias myprojectenv='source ~/Projects/myproject/venv/bin/activate'

### AWS Logins
# Add your own SSH aliases here — never commit real hostnames or key paths
# alias myserver='ssh -i "~/.ssh/your-key.pem" ec2-user@your-hostname'

### Git Shortcuts
alias diff='git difftool'
alias fetch='git fetch origin'
alias ga='git add "${@:-.}"'
alias gamend='git commit --amend'
alias gap='git add -p'
alias gba='git branch -a'
alias gc='git --no-pager commit'
alias gcm='git --no-pager commit -m'
alias gcv='git --no-pager commit --no-verify'
alias ginitsubs='git submodule update --init --recursive'
alias gl='git log --pretty=format:"%C(yellow)%h\ %ad%Cred%d\ %Creset%s%Cblue\ [%cn]" --decorate --date=short'
alias gp='git push'
alias gs='git --no-pager status -s --untracked-files=all'
alias gsearch='git rev-list --all | xargs git grep -F'
alias gss='git remote update && git status -uno'
alias gsubs='git submodule update --recursive --remote'
alias gundo='git reset --soft HEAD^'
alias gup='git remote update -p; git merge --ff-only @{u}'
alias gsync='ga && gcm "Incremental sync" && gup && gp'
alias undopush='git push -f origin HEAD^:master'
alias unstage='git reset HEAD'

### Git Extras
alias changelog='git changelog'
alias del-sub='git delete-submodule'
alias del-tag='git delete-tag'
alias garchive='git archive'
alias gbrowse='git browse'
alias gclear='git clear-soft'
alias ginfo='git info --no-config'
alias greset='git reset'
alias gtimes='git utimes'
alias ignore='git ignore'
alias obliterate='git obliterate'
alias release='git-release'
alias rename-branch='git rename-branch'
alias rename-tag='git rename-tag'

### Utility Functions
applyignore() {
  command -v git >/dev/null 2>&1 || { printf 'applyignore: git not found\n' >&2; return 1; }
  git ls-files -ci --exclude-standard -z | xargs -0 git rm --cached
}

buf() {
  [[ -z $1 ]] && { printf 'buf: provide a file or directory\n' >&2; return 1; }
  cp -a "$1" "${1}_$(date +%Y%m%d_%H%M%S)"
}

chgext() {
  [[ $# -ne 2 ]] && { printf 'chgext: provide source and target extensions\n' >&2; return 1; }
  for f in *."$1"; do
    [[ -e $f ]] || continue
    mv "$f" "${f%.$1}.$2"
  done
}

copyfile() {
  command -v pbcopy >/dev/null 2>&1 || { printf 'copyfile: pbcopy not found\n' >&2; return 1; }
  [[ -f $1 ]] || { printf 'copyfile: %s not found\n' "$1" >&2; return 1; }
  pbcopy <"$1"
}

_extract_need() {
  local tool="$1" file="$2"
  if ! command -v "$tool" >/dev/null 2>&1; then
    printf 'extract: missing %s for %s\n' "$tool" "$file" >&2
    return 1
  fi
  return 0
}

extract() {
  local OPTIND=1 verbose=''
  while getopts 'v' opt; do
    [[ $opt == v ]] && verbose='v'
  done
  shift $((OPTIND - 1))
  [[ $# -gt 0 ]] || { printf 'extract: provide archive name(s)\n' >&2; return 1; }
  local f
  for f in "$@"; do
    if [[ ! -f $f ]]; then
      printf 'extract: invalid file %s\n' "$f" >&2
      continue
    fi
    case "$f" in
      *.tar.bz2|*.tbz|*.tbz2)
        _extract_need tar "$f" && tar x${verbose}jf "$f"
        ;;
      *.tar.gz|*.tgz)
        _extract_need tar "$f" && tar x${verbose}zf "$f"
        ;;
      *.tar.xz|*.txz)
        _extract_need tar "$f" && tar x${verbose}Jf "$f"
        ;;
      *.zip|*.war|*.jar)
        _extract_need unzip "$f" && unzip "$f"
        ;;
      *.rar)
        _extract_need unrar "$f" && unrar x "$f"
        ;;
      *.7z)
        _extract_need 7za "$f" && 7za x "$f"
        ;;
      *.gz)
        _extract_need gunzip "$f" && gunzip "$f"
        ;;
      *.bz2)
        _extract_need bunzip2 "$f" && bunzip2 "$f"
        ;;
      *.xz)
        _extract_need xz "$f" && xz --decompress "$f"
        ;;
      *.Z)
        _extract_need uncompress "$f" && uncompress "$f"
        ;;
      *)
        printf 'extract: cannot extract %s\n' "$f" >&2
        ;;
    esac
  done
}

gurl() {
  command -v git >/dev/null 2>&1 || return 1
  local url
  url=$(git remote get-url origin 2>/dev/null | sed -e 's/^git@/https:\/\//' -e 's/:/\//' -e 's/\.git$//')
  [[ -n $url ]] && printf '%s\n' "$url"
}

j2y() {
  python -c 'import json, sys, yaml; yaml.safe_dump(json.load(sys.stdin), sys.stdout)' <"$1"
}

kill_force() {
  (( $# )) || { printf 'kill: provide a PID\n' >&2; return 1; }
  command kill -9 "$@"
}

md5Check() {
  command -v md5sum >/dev/null 2>&1 || return 1
  [[ -f $2 ]] || return 1
  [[ $(md5sum "$2" | awk '{print $1}') == "$1" ]]
}

rollback() {
  [[ -n $1 ]] || { printf 'rollback: commit hash required\n' >&2; return 1; }
  git rev-parse --quiet --verify "$1" >/dev/null || { printf 'rollback: invalid commit\n' >&2; return 1; }
  read -q "REPLY?Rollback to $1 (Y/N)? " && echo
  [[ $REPLY =~ [Yy] ]] && git reset --hard "$1"
}

y2j() {
  python -c 'import json, sys, yaml; json.dump(yaml.load(sys.stdin, Loader=yaml.FullLoader), sys.stdout, indent=2)' <"$1"
}

zipf() {
  [[ -n $1 ]] || { printf 'zipf: provide a target\n' >&2; return 1; }
  command -v zip >/dev/null 2>&1 || { printf 'zipf: zip not found\n' >&2; return 1; }
  zip -r "$1.zip" "$1"
}

### macOS Utilities
if [[ "$OSTYPE" == darwin* ]]; then
  alias caff='caffeinate -ism'
  alias capc='screencapture -c'
  alias capic='screencapture -i -c'
  alias capiwc='screencapture -i -w -c'
  alias cleanDS="find . -type f -name '*.DS_Store' -ls -delete"
  alias cl='fc -e -|pbcopy'
  alias cpwd='pwd | tr -d "\n" | pbcopy'
  alias hideHidden='defaults write com.apple.finder AppleShowAllFiles FALSE'
  alias showHidden='defaults write com.apple.finder AppleShowAllFiles TRUE'
  alias spot-file="lsof -c '/mds$/'"
  alias spot-off='sudo launchctl unload -w /System/Library/LaunchDaemons/com.apple.metadata.mds.plist'
  alias spot-on='sudo launchctl load -w /System/Library/LaunchDaemons/com.apple.metadata.mds.plist'

  CAPTURE_FOLDER="${HOME}/Desktop"
  cap() { screencapture "${CAPTURE_FOLDER}/capture-$(date +%Y%m%d_%H%M%S).png"; }
  capi() { screencapture -i "${CAPTURE_FOLDER}/capture-$(date +%Y%m%d_%H%M%S).png"; }
  capiw() { screencapture -i -w "${CAPTURE_FOLDER}/capture-$(date +%Y%m%d_%H%M%S).png"; }

  f() { open -a Finder "${1:-.}"; }
  ql() { qlmanage -p "$@" &>/dev/null; }

  unquarantine() {
    local attr
    for attr in com.apple.metadata:kMDItemDownloadedDate com.apple.metadata:kMDItemWhereFroms com.apple.quarantine; do
      xattr -rd "$attr" "$@"
    done
  }

  browser() {
    local file
    file=$(mktemp -t browser.XXXXXX.html)
    cat /dev/stdin >"$file"
    open -a Safari "$file"
  }

  finderpath() {
    osascript -e 'tell app "Finder" to get POSIX path of (target of front window as alias)' 2>/dev/null
  }

  spotlight() { mdfind "kMDItemDisplayName == '${1}'wc"; }
fi

### System Monitoring
alias cpuHogs='ps wwaxr -o pid,stat,%cpu,time,command | head -10'
alias memHogs='ps wwaxm -o pid,stat,vsize,rss,time,command | head -10'
colors() { for i in {0..255}; do print -Pn "%K{$i}  %k%F{$i}${(l:3::0:)i}%f " ${${(M)$((i%6)):#3}:+$'\n'}; done; }
mine() { ps "$@" -u "$USER" -o pid,%cpu,%mem,start,time,bsdtime,command; }

### Plugins
if [[ -r "/opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh" ]]; then
  source /opt/homebrew/share/zsh-autosuggestions/zsh-autosuggestions.zsh
fi

if [[ -r "/opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh" ]]; then
  source /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
fi
```

---

## What was removed from the live version

The following categories of content exist in the real `~/.zshrc` but are intentionally omitted here:

| Category | Why removed |
|---|---|
| AWS SSH aliases | Contained real EC2 hostnames, IP addresses, and `.pem` key filenames |
| Personal project shortcuts | Hard-coded `/Users/tony/Projects/...` paths specific to this machine |
| Work cloud storage path | Contained an organization name in the OneDrive path |
| Third-party tool PATH entries | Machine-specific binary locations not useful as a generic reference |
| Internal demo script aliases | Pointed to private project scripts not included in this repo |

---

## Recommended plugins

The config sources these two Homebrew-installed plugins if present — both are optional but highly recommended:

```zsh
brew install zsh-autosuggestions zsh-syntax-highlighting
```

- **zsh-autosuggestions** — suggests commands from history as you type
- **zsh-syntax-highlighting** — colors valid commands green and invalid ones red as you type

---

## Utility function reference

| Function | What it does |
|---|---|
| `buf <path>` | Creates a timestamped backup copy of a file or directory |
| `chgext <from> <to>` | Batch-renames all `*.from` files in the current directory to `*.to` |
| `copyfile <file>` | Copies file contents to the macOS clipboard via `pbcopy` |
| `extract <archive>` | Universal extractor — handles `.tar.gz`, `.zip`, `.rar`, `.7z`, `.bz2`, `.xz`, and more |
| `gurl` | Prints the HTTPS URL of the current git remote |
| `j2y <file>` | Converts a JSON file to YAML (requires PyYAML) |
| `y2j <file>` | Converts a YAML file to JSON (requires PyYAML) |
| `kill_force <pid>` | Sends `KILL -9` to the given PID |
| `md5Check <hash> <file>` | Verifies a file's MD5 hash against an expected value |
| `rollback <hash>` | Interactively hard-resets the current branch to a given commit |
| `zipf <target>` | Creates a `.zip` archive of a file or directory |
| `applyignore` | Removes files matching `.gitignore` from git tracking without deleting them |
| `finderpath` *(macOS)* | Prints the path of the frontmost Finder window |
| `unquarantine` *(macOS)* | Strips quarantine and download metadata from files |
| `browser` *(macOS)* | Pipes stdin HTML into a temp file and opens it in Safari |
| `spotlight` *(macOS)* | Searches for a file by display name via `mdfind` |
| `colors` | Prints a full 256-color terminal palette |
| `mine` | Lists all processes owned by the current user |
