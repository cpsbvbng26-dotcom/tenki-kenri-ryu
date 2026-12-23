# Design

Last updated: 2026-12-24.

## The idea

The colours are paper, ink and an indigo-tinged steel. Only calm colours are used.
The head of the page is an ink plate printed with one cut line and the window of the moment.
The window is the narrow interval from 1/φ to 2/3 on a line from 0 to 1.
The cut line passes through the middle of that window, with slope 1/φ.
The window and the cut line give direct form to the meanings of tenki and kenri.
The precepts are printed large, four characters each, on ink plaques.

## Depth

Depth comes from one rule: light falls from above, in one direction.
There are four heights: the ground; the paper on it (the sheet of the text); the cards on the paper (one for each form, essential or precept, and the two of the range of the machine check); and on top the ink plate (the top bar, the head of the page, the plaques of the precepts).
The depth of the shading is set separately for each colour scheme.
The checks confirm the contrast of the colour pairs (WCAG ratios) in both schemes.

## Where the shapes come from

Every shape is drawn from numbers by `build.js` in this repository.
In the header picture, the ends of the window are 1/φ and 2/3, with φ = (1+√5)/2.
The slope of its cut line is also 1/φ.
The height of the head plate is 1/φ³ of its width.
The five figures of the body art (the centre line, posture, body movement, distance, the three ranges) are drawn from numbers by the same script.
The figures on the Forms, Stage guide, Chronology, System and About pages are drawn by the same script as well.
The figure of the support base on the System page computes the convex polygon and the largest inscribed circle from the shapes of the feet, and the chronology figure computes the place of each point from the dates of the timeline.
The window band of the mark is a little wider than the window of the header picture.
On a mark of side S, the band runs from S/φ − 4 to 2S/3 + 4.
The figure below shows how the mark is made.

{{FIG:shirushi}}
The proportions follow φ for the sake of how they look; this is not a claim that φ is the best proportion for moving the body.

## What is not used

No external font files, stock images, icon fonts or images made by generative models are used.
Nothing imitates the techniques or school designs of manga, anime or games, the crest of any real school, or any trademark or signboard.
Text is shown in the fonts on the reader's device.
The pages request nothing from any outside server.

## The mark as pixels, and the share card

The marks for browser tabs, search results and home screens (favicon.ico at 16, 32 and 48, icon-192.png, apple-touch-icon.png) are drawn by the build script, which counts pixels from the same three shapes as the mark.
The share card (og.png, 1200×630) is drawn the same way, with the window and cut line of the head plate.
The card carries no text, because turning text into pixels needs a font, and fonts carry their own rights.
No outside tools or images are used.

## Motion

Only when the reader has not asked for reduced motion is the cut line drawn once, and the cards lift slightly.
With reduced motion, the finished shape is shown and nothing moves.
In print, the head picture and the bands are left out, the shading is removed, and only ink lines on paper are printed.

## Rights

The text and figures are under CC BY 4.0, and the code under the MIT licence.
Every figure is drawn by the code in this repository and copies no one else's work.
