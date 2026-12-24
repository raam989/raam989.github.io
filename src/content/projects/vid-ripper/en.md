---
tagline: "Video and music downloader"
intro: "Paste a link, pick the quality, and the app does the rest. It downloads from YouTube and hundreds of other sites, up to 4K and HDR."
features:
  - { title: "Music as mp3", text: "Only the sound of a video, in the quality you choose, with cover art." }
  - { title: "Playlists and channels", text: "A whole playlist or channel, with only the videos you pick." }
  - { title: "Live recording", text: "On YouTube even from the start of the stream." }
  - { title: "Just the part you need", text: "Download a selected part and cut out sponsored segments." }
  - { title: "Merging", text: "Several videos in one file, each as its own chapter." }
  - { title: "Library", text: "Searchable history that you can lock with a password." }
captions:
  downloader: "Downloader"
  library: "Library"
  settings: "Settings"
install:
  - platform: mac
    needs: "Apple Silicon, macOS 15 or newer"
    text: "Download the dmg and install_mac.sh into your Downloads folder, then run this in Terminal:"
    command: "bash ~/Downloads/install_mac.sh"
  - platform: windows
    needs: "64-bit"
    text: "Setup.exe installs it, the portable zip runs from any folder. If SmartScreen warns you, choose More info, then Run anyway."
  - platform: linux
    needs: "x86_64"
    text: "Extract the tar.gz and start the AppImage."
notes:
  - "Settings and history stay on your own computer."
  - "Download only what you are allowed to."
news:
  version: "6.1"
  items:
    - "Merge videos while downloading or from the Library"
    - "Add videos already on your computer to the Library"
    - "Find moved videos again"
---
