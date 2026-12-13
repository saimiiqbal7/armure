import { useState } from 'react'

const VIDEO_ID = '6w13W0xGCoU'
const VIDEO_TITLE = 'We Tested PPF On Camera! | Podcast with Malik Arzanish, Founder of Armure PPF'
const WATCH_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`

/**
 * PakWheels podcast feature. The video is a click-to-load facade: a self-hosted thumbnail until
 * the visitor presses play, then a youtube-nocookie iframe. Nothing loads from YouTube before that.
 */
export function Podcast() {
  const [playing, setPlaying] = useState(false)

  return (
    <section id="podcast" aria-labelledby="podcast-heading" className="section relative overflow-hidden" data-scene="podcast" data-veil="0.55">
      <div className="container-x grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5" data-reveal>
          <p className="eyebrow">
            <span className="text-mustard">Featured</span> · PakWheels Podcast
          </p>
          <h2 id="podcast-heading" className="heading mt-3">
            We tested PPF on camera
          </h2>
          <p className="lead mt-5">
            Armure founder Malik Arzanish sat down with PakWheels founder Suneel Munj to put paint protection film to the
            test: stones, scratches and all.
          </p>
          <a href={WATCH_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-8">
            Watch on YouTube
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M14 4h6v6h-2V7.4l-7.3 7.3-1.4-1.4L16.6 6H14zM5 6h6v2H6v10h10v-5h2v7H4V6z" fill="currentColor" />
            </svg>
          </a>
        </div>

        <div className="lg:col-span-7" data-reveal>
          <div className="podcast-frame">
            {playing ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
                title={VIDEO_TITLE}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button type="button" className="podcast-poster" onClick={() => setPlaying(true)}>
                <img
                  src="/podcast/thumbnail.webp"
                  alt=""
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                />
                <span className="podcast-play" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="30" height="30">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
                <span className="sr-only">Play video: {VIDEO_TITLE}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
