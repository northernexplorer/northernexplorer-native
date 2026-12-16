#!/usr/bin/env bash

SOURCE=${BASH_SOURCE[0]}
while [ -L "$SOURCE" ]; do # resolve $SOURCE until the file is no longer a symlink
  DIR=$( cd -P "$( dirname "$SOURCE" )" >/dev/null 2>&1 && pwd )
  SOURCE=$(readlink "$SOURCE")
  [[ $SOURCE != /* ]] && SOURCE=$DIR/$SOURCE # if $SOURCE was a relative symlink, we need to resolve it relative to the path where the symlink file was located
done
DIR=$( cd -P "$( dirname "$SOURCE" )/.." >/dev/null 2>&1 && pwd )

LCYAN='\033[1;36m'
NC='\033[0m'

source "$DIR/dev/lib/yaklib.sh"

show_help () {
  printf "${LCYAN}Development Environment${NC}\n\n"
  printf "Usage:  dev/start.sh [COMMAND]\n\n"
	printf "Build packages and open development environments in Yakuake\n\n"
	printf "Commands:\n"
	printf "  default             Build/watch packages and run all apps\n"
	printf "  --close             Close all tabs starting with NE\n"
	printf "  --exit              Close all tabs starting with NE\n"
	printf "  --core              Build/watch packages and run server and web\n"
	printf "\n"
}

packages () {
  local package tid quoted_package quoted_label
  local -a terminals=()

  for package in "$DIR"/packages/*; do
    [ -f "$package/tsconfig.json" ] || continue
    (cd "$DIR" && yarn exec tsc --project "$package") || return 1
  done

  for package in "$DIR"/packages/*; do
    [ -f "$package/tsconfig.json" ] || continue
    printf -v quoted_package '%q' "$package"
    printf -v quoted_label '%q' "${package##*/}"
    if [ ${#terminals[@]} -eq 0 ]; then
      tid=$(newTabWithNamePath "NE - Packages" "$DIR")
    else
      tid=$(splitTerminalTopBottom "${terminals[(${#terminals[@]} - 1) / 2]}" "$DIR")
    fi
    terminals+=("$tid")
    runCommand "$tid" "printf '\033[1;36m%s\033[0m\n' $quoted_label; nvm use && yarn exec tsc --project $quoted_package --watch --preserveWatchOutput 2>&1 | while IFS= read -r line; do printf '\033[1;36m%s\033[0m %s\n' $quoted_label \"\$line\"; done"
  done
}

all () {
  packages || return 1
  core_apps
  app
}

core () {
  packages || return 1
  core_apps
}

core_apps () {
  local tid

  tid=$(newTabWithNamePath "NE - Web" "$DIR")
  runCommand "$tid" "nvm use && yarn start.web"

  tid=$(newTabWithNamePath "NE - Server" "$DIR")
  runCommand "$tid" "nvm use && yarn start.server"
}

app () {
  local tid

  tid=$(newTabWithNamePath "NE - Migrate" "$DIR")
  runCommand "$tid" "nvm use && yarn start.migrate"

  tid=$(newTabWithNamePath "NE - Image Processor" "$DIR")
  runCommand "$tid" "nvm use && yarn start.image-processor"

  tid=$(newTabWithNamePath "NE - Android" "$DIR")
  runCommand "$tid" "nvm use && EXPO_NO_METRO=true yarn start.android"
}

close () {
  local sessions
  getByUsername sessions
  for el in "${sessions[@]}"; do
    closeTabIfNameMatches "$el" "^NE.*"
  done
}

case "$1" in
  "--core")
    core
    exit $?;
  ;;
  "--close")
    close
    exit 0;
  ;;
  "--exit")
    close
    exit 0;
  ;;
  "--help")
    show_help
    exit 0;
  ;;
  *)
    all
  ;;
esac
