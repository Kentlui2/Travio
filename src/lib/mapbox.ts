import Mapbox from '@rnmapbox/maps'

const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN!

export const initMapbox = () => {
    Mapbox.setAccessToken(mapboxToken)
}