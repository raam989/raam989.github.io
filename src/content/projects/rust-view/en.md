---
tagline: "Fast image viewer and editor"
intro: "The first image is on screen in about 0.2 seconds, and paging through a folder never makes you wait. Everyday edits need no second app."
features:
  - { title: "Opens almost anything", text: "JPEG, PNG, HEIC, AVIF, WebP, GIF, TIFF, SVG, EXR and more. Video and music play in the same window." }
  - { title: "Sort out your photos", text: "Mark favourites and rejects with one key, compare two pictures side by side." }
  - { title: "Crop and rotate", text: "Cropping a JPEG is lossless." }
  - { title: "Pixelate and retouch", text: "Hide faces and plates, remove distracting spots." }
  - { title: "Batch work", text: "Convert and rename many images at once." }
  - { title: "Thumbnails and metadata", text: "Grid view, EXIF date and IPTC editing." }
captions:
  viewer: "Viewer with folder slider and info panel"
  compare: "Two pictures side by side"
  grid: "Thumbnails with favourites and rejects"
  pixelate: "Pixelate a turned area"
  adjust: "Colour corrections, tool panel on top"
  watermark: "Text watermark"
install:
  - platform: mac
    needs: "Apple Silicon, macOS 11 or newer"
    text: "Drag the app into Applications, then run this in Terminal before the first start. Repeat it after installing a new version:"
    command: "xattr -cr /Applications/Rust-View.app"
notes:
  - "It collects nothing about you or your files."
  - "Video and music also need mpv: brew install mpv"
  - "Sample photos: pexels.com"
news:
  version: "1.1.0"
  items:
    - "Mark favourites and rejects, then move the rejects to the Trash together"
    - "Compare two pictures side by side"
    - "Folder slider, recent files and favourite folders"
    - "Keep the zoom while paging"
    - "Control bar for animations, adjustable speed for videos too"
---
