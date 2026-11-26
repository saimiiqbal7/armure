import { useEffect, useRef, useState } from 'react'
import { CHAPTERS, subFor } from './stages'

/** Payoff chapters get the letter "stamp" treatment and a tone colour. */
const TONE: Record<number, 'bad' | 'good'> = { 2: 'bad', 6: 'good' }
const EXIT_MS = 520

type Slide = { key: number; chapter: number; leaving: boolean; animate: boolean; late?: boolean }

type Props = {
  chapter: number
  chipsWithout: number
  /** play the first slide's entrance too (after the play button) */
  intro?: boolean
}

/**
 * Slide-show captions. Each chapter change plays the outgoing slide's exit and the incoming
 * slide's entrance at the same time, stacked in one grid cell. An act change adds a wipe.
 * All motion is CSS keyframes; prefers-reduced-motion disables it globally.
 */
export function HeroCaption({ chapter, chipsWithout, intro }: Props) {
  const [slides, setSlides] = useState<Slide[]>([{ key: 0, chapter, leaving: false, animate: !!intro }])
  const [wipe, setWipe] = useState(0)
  const counter = useRef(0)
  const prevAct = useRef(CHAPTERS[chapter].act)
  const shown = useRef(chapter)

  useEffect(() => {
    if (shown.current === chapter) return
    shown.current = chapter
    const act = CHAPTERS[chapter].act
    // act 1 → 2, or the loop restarting at chapter 0: the new slide enters behind a wipe
    const actChange = act !== prevAct.current || chapter === 0
    prevAct.current = act
    counter.current += 1
    const key = counter.current
    setSlides((cur) => [
      ...cur.filter((s) => !s.leaving).map((s) => ({ ...s, leaving: true })),
      { key, chapter, leaving: false, animate: true, late: actChange },
    ])
    if (actChange) setWipe((w) => w + 1)
    // Not cleared on cleanup on purpose: leaving slides must always be removed.
    window.setTimeout(() => setSlides((cur) => cur.filter((s) => !s.leaving)), EXIT_MS + 50)
  }, [chapter])

  return (
    <div className="cap" aria-live="polite">
      {wipe > 0 && <span key={wipe} className="cap-wipe" aria-hidden="true" />}
      {slides.map((s) => {
        const c = CHAPTERS[s.chapter]
        const tone = TONE[s.chapter]
        const words = c.head.split(' ')
        return (
          <div
            key={s.key}
            className="cap-slide"
            data-state={s.leaving ? 'out' : s.animate ? 'in' : 'static'}
            style={{ ['--d' as string]: s.late ? '0.5s' : '0s' }}
            data-tone={tone}
            data-long={c.head.length > 18 || undefined}
            aria-hidden={s.leaving || undefined}
          >
            <span className="cap-ghost" aria-hidden="true">
              {String(s.chapter + 1).padStart(2, '0')}
            </span>
            <p className="cap-step">
              <span className="cap-rule" aria-hidden="true" />
              <span className="cap-step-text">{c.step}</span>
              <span className="cap-rule cap-rule--end" aria-hidden="true" />
            </p>
            <p className="cap-head">
              <span className="sr-only">{c.head}</span>
              <span aria-hidden="true">
                {words.map((w, wi) => (
                  <span key={wi} className="cap-word" data-accent={wi === c.accent ? (c.act === 1 ? 'bad' : 'good') : undefined} style={{ ['--w' as string]: wi }}>
                    <span className="cap-word-in">
                      {tone
                        ? [...w].map((ch, ci) => (
                            <span key={ci} className="cap-char" style={{ ['--c' as string]: ci + wi * 4 }}>
                              {ch}
                            </span>
                          ))
                        : w}
                    </span>
                  </span>
                ))}
              </span>
            </p>
            <p className="cap-sub">{subFor(c, chipsWithout)}</p>
          </div>
        )
      })}
    </div>
  )
}
