---
tagline: "Fast image viewer and editor"
intro: "The first image is on screen in about 0.2 seconds, and paging through a folder never makes you wait. Everyday edits need no second app."
features:
  - { title: "Opens almost anything", text: "JPEG, PNG, HEIC, AVIF, WebP, GIF, TIFF, SVG, EXR and more." }
  - { title: "Video and music", text: "In the same window, as you page through your images." }
  - { title: "Crop and rotate", text: "Cropping a JPEG is lossless." }
  - { title: "Pixelate and retouch", text: "Hide faces and plates, remove distracting spots." }
  - { title: "Batch work", text: "Convert and rename many images at once." }
  - { title: "Thumbnails and metadata", text: "Grid view, EXIF date and IPTC editing." }
captions:
  pixelate: "Pixelate an area"
  adjust: "Brightness, contrast, saturation"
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
  version: "1.0.1"
  items:
    - "Security fixes, no new features"
---
