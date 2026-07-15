import { nextTrack, useMusic } from '../audio/music'

/** Animated equalizer; bars dance while music plays, click skips to next track. */
export function Equalizer() {
  const { playing } = useMusic()
  return (
    <button
      type="button"
      className={`equalizer${playing ? '' : ' paused'}`}
      onClick={nextTrack}
      aria-label="Piste suivante"
      title="Piste suivante"
    >
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
      <span className="eq-bar" />
    </button>
  )
}
