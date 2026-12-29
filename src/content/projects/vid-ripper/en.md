---
tagline: "Video and music downloader"
intro: "Paste a link, pick the quality, and the app does the rest. It downloads from YouTube and hundreds of other sites, up to 4K and HDR."
features:
  - { title: "Music as mp3", text: "Only the sound of a video, in the quality you choose, with cover art." }
  - { title: "Playlists and channels", text: "A whole playlist or channel, with only the videos you pick." }
  - { title: "Smart video detection", text: "Finds the main video on unknown sites too and filters out ads. If a page hides its video, you can point it out in a browser window." }
  - { title: "Live recording", text: "On YouTube even from the start of the stream." }
  - { title: "Just the part you need", text: "Download a selected part and cut out sponsored segments." }
  - { title: "Merging", text: "Several videos in one file, each as its own chapter." }
  - { title: "Library", text: "Searchable history that you can lock with a password. Videos already on your computer can be added too." }
captions:
  downloader: "Downloader"
  several: "Several videos at once"
  browser: "Search in a browser window"
  downloads: "Downloads in progress"
  library: "Library"
  merge: "Merging videos"
  settings: "Settings"
install:
  - platform: mac
    needs: "Apple Silicon, macOS 15 or newer"
    text: "Drag the app to Applications, then run this in Terminal before the first start. Repeat it after installing a new version:"
    command: "xattr -cr /Applications/Vid-Ripper.app"
  - platform: windows
    needs: "64-bit"
    text: "Setup.exe installs it, the portable zip runs from any folder. If SmartScreen warns you, choose More info, then Run anyway."
  - platform: linux
    needs: "x86_64"
    text: "Extract the tar.gz and start the AppImage."
notes:
  - "Settings and history stay on your own computer."
  - "FFmpeg and mpv are included, nothing else needs to be installed."
  - "Download only what you are allowed to."
  - "The videos in the screenshots are made-up examples. Photos from pexels.com"
news:
  version: "6.2"
  items:
    - "Smarter video detection on unknown sites, you choose if there are several matches"
    - "Search in a browser window when the app cannot find the video by itself"
    - "New thumbnail from a random frame of the video"
    - "New icon: meet the Vid-Ripper raccoon"
    - "Bug fixes and security updates"
---
