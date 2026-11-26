import { ImageSlot } from '../components/ImageSlot'

/** Full-bleed car image before Contact (as on the current site). Set `src` to a real install photo. */
export function ImageBand() {
  return (
    <ImageSlot
      src={undefined}
      alt="Car protected with Armure paint protection film"
      label="Full-width car image"
      className="h-[42vh] min-h-[16rem] w-full md:h-[62vh]"
    />
  )
}
