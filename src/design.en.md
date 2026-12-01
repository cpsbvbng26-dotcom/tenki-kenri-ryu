# Design

Last updated: 2026-12-01.

## The idea

The colours are paper, ink and an indigo-tinged steel. Only calm colours are used.
The head of each page carries one cut line and the window of the moment.
The window is the narrow stretch from 1/φ to 2/3 on a line that runs the discount value from 0 to 1.
The cut line passes through the middle of that window, with a slope of 1/φ.
The window and the cut are the characters Tenki and Kenri, given form as they are.

## Where the shapes come from

Every shape is drawn from numbers by `build.js` in this repository.
The ends of the window are 1/φ and 2/3, where φ is (1+√5)/2.
The slope of the cut line is also 1/φ.
The ornaments of the pages are only lines and flat colour.

## What is not used

No font files from elsewhere, no image assets, no icon fonts and no images made by generative models are used.
Nothing imitates the techniques or school designs of manga, anime or games, the crest of any real school, or any trademark or sign.
Text is shown in the fonts already on the reader's device.
The pages request nothing from any other server.

## The mark as pixels

The icons for browser tabs, search results and home screens (favicon.ico at 16, 32 and 48, icon-192.png and apple-touch-icon.png) are drawn by the build script, which counts the pixels from the same three shapes as the mark.
No outside tool or image is used.

## Motion

Only when the reader has not asked for reduced motion is the cut line drawn, once.
With reduced motion, it appears already drawn.
In print, the picture at the head is not shown.

## Rights

The text and figures are under CC BY 4.0, and the code under the MIT licence.
Every figure is drawn by the code in this repository and copies no one else's work.
